(function () {
  const leadEndpoint = "/api/lead";
  const formSubmitEndpoint = "https://formsubmit.co/ajax/prestige.arisma@gmail.com";
  const PAYMENT_OPTIONS = ["Pay in full", "4 weekly payments"];
  const SEND_ERROR =
    "We could not send your application. Please try again, or call or text (313) 910-8454.";
  const SALE_ENDS_AT = Date.parse("2027-01-06T04:59:00Z");
  const SALE_PRICE = "$1,127 New Year's sale";
  const REGULAR_PRICE = "$1,300";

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

  function saleIsActive() {
    return Date.now() <= SALE_ENDS_AT;
  }

  function priceQuoted() {
    return saleIsActive() ? SALE_PRICE : REGULAR_PRICE;
  }

  function formatCountdown(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(total / 86400);
    const hours = Math.floor((total % 86400) / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    return (
      "Ends in " +
      days +
      "d " +
      String(hours).padStart(2, "0") +
      "h " +
      String(minutes).padStart(2, "0") +
      "m " +
      String(seconds).padStart(2, "0") +
      "s"
    );
  }

  function applySaleState() {
    const active = saleIsActive();
    document.documentElement.classList.toggle("sale-on", active);
    const banner = document.getElementById("sale-banner");
    if (banner) {
      document.documentElement.style.setProperty(
        "--sale-banner-height",
        active ? banner.offsetHeight + "px" : "0px"
      );
    }
    document.querySelectorAll("[data-pay-full]").forEach(function (option) {
      option.textContent = active ? "Pay in full ($1,127)" : "Pay in full ($1,300)";
    });
    document.querySelectorAll("[data-pay-weekly]").forEach(function (option) {
      option.textContent = active
        ? "4 weekly payments of $281.75"
        : "4 weekly payments of $325";
    });
    document.querySelectorAll("[data-price-quoted]").forEach(function (input) {
      input.value = priceQuoted();
    });
    const countdown = document.querySelector("[data-sale-countdown]");
    if (countdown && active) {
      countdown.textContent = formatCountdown(SALE_ENDS_AT - Date.now());
    }
  }

  applySaleState();
  window.addEventListener("resize", applySaleState);
  window.addEventListener("load", applySaleState);
  setInterval(applySaleState, 1000);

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
      priceQuoted: priceQuoted(),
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
      "Price quoted: " + lead.priceQuoted,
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
        priceQuoted: lead.priceQuoted,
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
      priceQuoted: lead.priceQuoted,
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
