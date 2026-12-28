(function () {
  const CONTACT_EMAIL = "prestige.arisma@gmail.com";
  const SUBJECTS = {
    full: "Coaching sign-up: Pay in full",
    weekly: "Coaching sign-up: Weekly payments",
    later: "Coaching sign-up: Pay in full",
  };

  const checkout = window.PAYMENT_CHECKOUT || {};

  function checkoutUrl(kind) {
    if (kind === "weekly") {
      return String(checkout.WEEKLY_URL || "").trim();
    }
    return String(checkout.PAY_IN_FULL_URL || "").trim();
  }

  function isCheckoutUrl(url) {
    return /^https?:\/\//i.test(url);
  }

  function mailtoHref(subject) {
    return (
      "mailto:" +
      CONTACT_EMAIL +
      "?subject=" +
      encodeURIComponent(subject)
    );
  }

  function wireButton(button) {
    const kind = button.getAttribute("data-pay");
    if (!kind || !SUBJECTS[kind]) return;

    const url = checkoutUrl(kind);
    if (isCheckoutUrl(url)) {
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
    note.hidden = isCheckoutUrl(checkoutUrl(kind));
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

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
