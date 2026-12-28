(function () {
  const CONTACT_EMAIL = "prestige.arisma@gmail.com";
  const SUBJECTS = {
    full: "Coaching sign-up: Pay in full",
    weekly: "Coaching sign-up: Weekly payments",
    later: "Coaching sign-up: Pay in full",
  };

  const checkout = window.PAYMENT_CHECKOUT || {};
  const leadEndpoint = String(window.LEAD_ENDPOINT_URL || "").trim();

  function checkoutUrl(kind) {
    if (kind === "weekly") {
      return String(checkout.WEEKLY_URL || "").trim();
    }
    return String(checkout.PAY_IN_FULL_URL || "").trim();
  }

  function isHttpUrl(url) {
    return /^https?:\/\//i.test(url);
  }

  function mailtoHref(subject, body) {
    let href =
      "mailto:" +
      CONTACT_EMAIL +
      "?subject=" +
      encodeURIComponent(subject);
    if (body) href += "&body=" + encodeURIComponent(body);
    return href;
  }

  function wireButton(button) {
    const kind = button.getAttribute("data-pay");
    if (!kind || !SUBJECTS[kind]) return;

    const url = checkoutUrl(kind);
    if (isHttpUrl(url)) {
      button.setAttribute("href", url);
      button.setAttribute("target", "_blank");
      button.setAttribute("rel", "noopener noreferrer");
    } else {
      button.setAttribute("href", mailtoHref(SUBJECTS[kind]));
      button.removeAttribute("target");
      button.removeAttribute("rel");
    }
  }

  function wireNote(note) {
    const kind = note.getAttribute("data-checkout-soon");
    if (!kind) return;
    note.hidden = isHttpUrl(checkoutUrl(kind));
  }

  document.querySelectorAll("[data-pay]").forEach(wireButton);
  document.querySelectorAll("[data-checkout-soon]").forEach(wireNote);

  const menuBtn = document.querySelector(".menu-btn");
  const nav = document.getElementById("site-nav");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      const open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  function clean(value, max) {
    return String(value || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max);
  }

  function digits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function readLead(form) {
    const data = new FormData(form);
    return {
      honeypot: clean(data.get("companyWebsite"), 80),
      name: clean(data.get("name"), 120),
      email: clean(data.get("email"), 160).toLowerCase(),
      phone: clean(data.get("phone"), 40),
      businessName: clean(data.get("businessName"), 160),
      automateFirst: clean(data.get("automateFirst"), 2000),
      preferredContact: clean(data.get("preferredContact"), 40),
      contactConsent: data.get("contactConsent") === "on",
    };
  }

  function validateLead(lead) {
    if (lead.name.length < 2) return "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
      return "Enter a valid email address.";
    }
    if (digits(lead.phone).length < 10) return "Enter a valid phone number.";
    if (!lead.businessName) return "Enter your business name.";
    if (!lead.automateFirst) return "Tell us what you want to automate first.";
    if (!lead.preferredContact) return "Choose how you prefer to be contacted.";
    if (!lead.contactConsent) {
      return "Confirm that our coaches may contact you about this request.";
    }
    return "";
  }

  function leadMessage(lead) {
    return [
      "Coaching Lead",
      "Source: Coaching landing page",
      "Business: " + lead.businessName,
      "Automate first: " + lead.automateFirst,
      "Preferred contact: " + lead.preferredContact,
    ].join("\n");
  }

  function leadPayload(lead) {
    const wantsText = lead.preferredContact === "Text message";
    return {
      source: "Coaching landing page",
      formType: "coaching",
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      smsConsent: wantsText && lead.contactConsent,
      marketingConsent: false,
      emailConsent: lead.contactConsent,
      details: {
        topic: "Coaching Lead",
        message: leadMessage(lead),
        businessName: lead.businessName,
        automateFirst: lead.automateFirst,
        preferredContact: lead.preferredContact,
        tag: "Coaching Lead",
        label: "Coaching Lead",
        leadType: "Coaching Lead",
      },
      utm: {
        source: "Coaching landing page",
        medium: "",
        campaign: "Coaching Lead",
        content: "",
        term: "",
      },
      submittedAt: new Date().toISOString(),
    };
  }

  function showStatus(form, message, ok) {
    const status = form.querySelector("[data-lead-status]");
    if (!status) return;
    status.hidden = !message;
    status.textContent = message || "";
    status.classList.toggle("ok", Boolean(ok));
  }

  function showThanks(form) {
    const thanks = form.querySelector("[data-lead-thanks]");
    form.classList.add("is-sent");
    if (thanks) thanks.hidden = false;
    form.reset();
  }

  function openMailto(lead) {
    window.location.href = mailtoHref(
      "Coaching inquiry: Coaching Lead",
      leadMessage(lead) +
        "\nName: " +
        lead.name +
        "\nEmail: " +
        lead.email +
        "\nPhone: " +
        lead.phone
    );
  }

  async function postLead(lead) {
    const controller = new AbortController();
    const timer = setTimeout(function () {
      controller.abort();
    }, 8000);
    try {
      const response = await fetch(leadEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(leadPayload(lead)),
        signal: controller.signal,
      });
      return response.ok;
    } finally {
      clearTimeout(timer);
    }
  }

  document.querySelectorAll("[data-lead-form]").forEach(function (form) {
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const lead = readLead(form);
      if (lead.honeypot) {
        showThanks(form);
        return;
      }

      const error = validateLead(lead);
      if (error) {
        showStatus(form, error, false);
        return;
      }

      const button = form.querySelector('button[type="submit"]');
      if (button) button.disabled = true;
      showStatus(form, "Sending…", true);

      try {
        if (isHttpUrl(leadEndpoint)) {
          const sent = await postLead(lead);
          if (!sent) throw new Error("lead-post-failed");
          showThanks(form);
          return;
        }
        openMailto(lead);
        showStatus(
          form,
          "Your email app should open with this request. If it does not, email " +
            CONTACT_EMAIL +
            ".",
          true
        );
      } catch (err) {
        openMailto(lead);
        showStatus(
          form,
          "We could not send that just now. Your email app should open so you can send it to " +
            CONTACT_EMAIL +
            ".",
          false
        );
      } finally {
        if (button) button.disabled = false;
      }
    });
  });

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
