const MAX_BODY = 16 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_POSTS = 8;
const DEFAULT_LEAD_ENDPOINT_URL =
  "https://services.leadconnectorhq.com/hooks/Ybepb5fnE0QZrT73PK9R/webhook-trigger/a3501f94-2ed3-5395-bf8c-641b09f8ed21";
const DEFAULT_FORMSUBMIT_URL =
  "https://formsubmit.co/ajax/prestige.arisma@gmail.com";
const hits = new Map();

function clean(value, max) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function digits(value) {
  return String(value || "").replace(/\D/g, "");
}

function sendJson(res, status, payload) {
  if (typeof res.status === "function" && typeof res.json === "function") {
    res.status(status).json(payload);
    return;
  }
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(payload));
}

function clientIp(req) {
  const forwarded = String((req.headers && req.headers["x-forwarded-for"]) || "")
    .split(",")[0]
    .trim();
  return forwarded || (req.socket && req.socket.remoteAddress) || "unknown";
}

function allowPost(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(function (stamp) {
    return now - stamp < WINDOW_MS;
  });
  if (recent.length >= MAX_POSTS) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  return true;
}

function readBody(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === "string") {
    return Promise.resolve(JSON.parse(req.body || "{}"));
  }
  return new Promise(function (resolve, reject) {
    const chunks = [];
    let size = 0;
    req.on("data", function (chunk) {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error("too-large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", function () {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function validateLead(body) {
  const details = body.details && typeof body.details === "object" ? body.details : {};
  const lead = {
    honeypot: clean(body.companyWebsite, 80),
    name: clean(body.name, 120),
    email: clean(body.email, 160).toLowerCase(),
    phone: clean(body.phone, 40),
    businessName: clean(details.businessName, 160),
    automateFirst: clean(details.automateFirst, 2000),
    preferredContact: clean(details.preferredContact, 40),
    paymentOption: clean(details.paymentOption, 40),
    contactConsent: body.emailConsent === true,
  };
  if (lead.honeypot) return { honeypot: true };
  if (lead.name.length < 2) return { error: "Enter your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
    return { error: "Enter a valid email address." };
  }
  if (digits(lead.phone).length < 10) return { error: "Enter a valid phone number." };
  if (!lead.businessName) return { error: "Enter your business name." };
  if (!lead.automateFirst) return { error: "Tell us what you want to automate first." };
  if (!lead.preferredContact) return { error: "Choose how you prefer to be contacted." };
  if (lead.paymentOption !== "Pay in full" && lead.paymentOption !== "4 weekly payments") {
    return { error: "Choose pay in full or 4 weekly payments." };
  }
  if (!lead.contactConsent) {
    return { error: "Confirm that our coaches may contact you about this request." };
  }
  return { lead: lead };
}

function leadPayload(lead) {
  const wantsText = lead.preferredContact === "Text message";
  const message = [
    "Coaching Lead",
    "Source: Coaching landing page",
    "Business: " + lead.businessName,
    "Automate first: " + lead.automateFirst,
    "Preferred contact: " + lead.preferredContact,
    "Payment option: " + lead.paymentOption,
  ].join("\n");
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
      message: message,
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

function httpsUrl(value, fallback) {
  const endpoint = String(value || fallback || "").trim();
  if (/^https:\/\//i.test(endpoint)) return endpoint;
  if (/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//i.test(endpoint)) return endpoint;
  return "";
}

function leadEndpoint() {
  return httpsUrl(process.env.LEAD_ENDPOINT_URL, DEFAULT_LEAD_ENDPOINT_URL);
}

function formSubmitEndpoint() {
  return httpsUrl(process.env.FORMSUBMIT_URL, DEFAULT_FORMSUBMIT_URL);
}

async function postJson(endpoint, payload) {
  const controller = new AbortController();
  const timer = setTimeout(function () {
    controller.abort();
  }, 8000);
  try {
    const response = await fetch(endpoint, {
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

async function forwardLead(lead) {
  const endpoint = leadEndpoint();
  if (!endpoint) return false;
  const response = await postJson(endpoint, leadPayload(lead));
  return response.ok;
}

async function sendFormSubmit(lead) {
  const endpoint = formSubmitEndpoint();
  if (!endpoint) return false;
  const response = await postJson(endpoint, {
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

async function deliverLead(lead) {
  const results = await Promise.allSettled([forwardLead(lead), sendFormSubmit(lead)]);
  return results.some(function (result) {
    return result.status === "fulfilled" && result.value === true;
  });
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false });
    return;
  }
  if (!allowPost(clientIp(req))) {
    sendJson(res, 429, { ok: false });
    return;
  }

  let parsed;
  try {
    parsed = await readBody(req);
  } catch (err) {
    sendJson(res, 400, { ok: false });
    return;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    sendJson(res, 400, { ok: false });
    return;
  }

  const checked = validateLead(parsed);
  if (checked.honeypot) {
    sendJson(res, 200, { ok: true });
    return;
  }
  if (checked.error) {
    sendJson(res, 400, { ok: false });
    return;
  }

  try {
    const sent = await deliverLead(checked.lead);
    sendJson(res, sent ? 200 : 502, { ok: sent });
  } catch (err) {
    sendJson(res, 502, { ok: false });
  }
};
