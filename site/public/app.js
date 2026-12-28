(function () {
  const leadEndpoint = "/api/lead";
  const formSubmitEndpoint = "https://formsubmit.co/ajax/prestige.arisma@gmail.com";
  const PAYMENT_OPTIONS = ["Pay in full", "4 weekly payments"];
  const SEND_ERROR =
    "We could not send your application. Please try again, or call or text (313) 910-8454.";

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
      paymentOption: clean(data.get("paymentOption"), 40),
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
    if (PAYMENT_OPTIONS.indexOf(lead.paymentOption) === -1) {
      return "Choose pay in full or 4 weekly payments.";
    }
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
      "Payment option: " + lead.paymentOption,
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
        paymentOption: lead.paymentOption,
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

  async function postJson(url, payload) {
    const controller = new AbortController();
    const timer = setTimeout(function () {
      controller.abort();
    }, 20000);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      return response;
    } finally {
      clearTimeout(timer);
    }
  }

  async function postFormSubmit(lead) {
    const response = await postJson(formSubmitEndpoint, {
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      businessName: lead.businessName,
      automateFirst: lead.automateFirst,
      preferredContact: lead.preferredContact,
      paymentOption: lead.paymentOption,
      contactConsent: "yes",
      _subject: "New coaching application: " + lead.name,
      _template: "table",
      _captcha: "false",
    });
    if (!response.ok) return false;
    const text = await response.text();
    if (!text) return true;
    try {
      const data = JSON.parse(text);
      if (data && (data.success === false || data.success === "false")) return false;
    } catch (err) {
      return true;
    }
    return true;
  }

  async function postLead(lead) {
    const response = await postJson(leadEndpoint, leadPayload(lead));
    return response.ok;
  }

  async function sendApplication(lead) {
    const results = await Promise.allSettled([postFormSubmit(lead), postLead(lead)]);
    return results.some(function (result) {
      return result.status === "fulfilled" && result.value === true;
    });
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
        const sent = await sendApplication(lead);
        if (!sent) throw new Error("lead-post-failed");
        showThanks(form);
        return;
      } catch (err) {
        showStatus(form, SEND_ERROR, false);
      } finally {
        if (button) button.disabled = false;
      }
    });
  });

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
