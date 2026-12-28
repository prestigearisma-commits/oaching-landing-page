/**
 * Payment checkout URLs for the 1:1 Business Automation Coaching page.
 *
 * Paste the Stripe Payment Links here when they are ready.
 * Leave a value as "" to keep the email sign-up fallback.
 *
 * PAY_IN_FULL_URL  → Pay in full ($1,500) and the Klarna / Affirm option
 * WEEKLY_URL       → 4 weekly payments of $400
 */
window.PAYMENT_CHECKOUT = {
  PAY_IN_FULL_URL: "",
  WEEKLY_URL: "",
};

/**
 * Lyte-X inbound webhook used by the Prestige Financial website.
 * The coaching form posts the same JSON shape to this URL.
 * Leave it as "" to fall back to email at prestige.arisma@gmail.com.
 */
window.LEAD_ENDPOINT_URL =
  "https://services.leadconnectorhq.com/hooks/Ybepb5fnE0QZrT73PK9R/webhook-trigger/a3501f94-2ed3-5395-bf8c-641b09f8ed21";
