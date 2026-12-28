const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8080);
const LEAD_ENDPOINT_URL = String(process.env.LEAD_ENDPOINT_URL || "").trim();
const MAX_BODY = 16 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_POSTS = 8;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

const hits = new Map();

function send(res, status, body, type) {
  res.writeHead(status, {
    "Content-Type": type || "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function sendJson(res, status, payload) {
  send(res, status, JSON.stringify(payload), "application/json; charset=utf-8");
}

function clientIp(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "")
    .split(",")[0]
    .trim();
  return forwarded || req.socket.remoteAddress || "unknown";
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

function clean(value, max) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function digits(value) {
  return String(value || "").replace(/\D/g, "");
}

function readBody(req) {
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
      resolve(Buffer.concat(chunks).toString("utf8"));
    });
    req.on("error", reject);
  });
}

function validateLead(body) {
  const lead = {
    honeypot: clean(body.companyWebsite, 80),
    name: clean(body.name, 120),
    email: clean(body.email, 160).toLowerCase(),
    phone: clean(body.phone, 40),
    businessName: clean(body.details && body.details.businessName, 160),
    automateFirst: clean(body.details && body.details.automateFirst, 2000),
    preferredContact: clean(body.details && body.details.preferredContact, 40),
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

function endpointReady() {
  return /^https:\/\//i.test(LEAD_ENDPOINT_URL);
}

async function forwardLead(lead) {
  const controller = new AbortController();
  const timer = setTimeout(function () {
    controller.abort();
  }, 8000);
  try {
    const response = await fetch(LEAD_ENDPOINT_URL, {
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

async function handleLead(req, res) {
  if (!allowPost(clientIp(req))) {
    sendJson(res, 429, { ok: false });
    return;
  }
  const type = String(req.headers["content-type"] || "");
  if (!type.toLowerCase().includes("application/json")) {
    sendJson(res, 415, { ok: false });
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(await readBody(req));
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
  if (!endpointReady()) {
    sendJson(res, 503, { ok: false });
    return;
  }

  try {
    const sent = await forwardLead(checked.lead);
    sendJson(res, sent ? 200 : 502, { ok: sent });
  } catch (err) {
    sendJson(res, 502, { ok: false });
  }
}

function serveFile(req, res) {
  let urlPath = "/";
  try {
    urlPath = decodeURIComponent(String(req.url || "/").split("?")[0]);
  } catch (err) {
    send(res, 400, "Bad request");
    return;
  }
  if (urlPath === "/") urlPath = "/index.html";
  const filePath = path.normalize(path.join(ROOT, urlPath));
  if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
    send(res, 403, "Forbidden");
    return;
  }
  const base = path.basename(filePath);
  if (base === "server.js" || base === "package.json") {
    send(res, 404, "Not found");
    return;
  }
  fs.readFile(filePath, function (err, data) {
    if (err) {
      send(res, 404, "Not found");
      return;
    }
    const type = TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  });
}

const server = http.createServer(function (req, res) {
  const urlPath = String(req.url || "/").split("?")[0];
  if (urlPath === "/api/lead") {
    if (req.method !== "POST") {
      sendJson(res, 405, { ok: false });
      return;
    }
    handleLead(req, res);
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    send(res, 405, "Method not allowed");
    return;
  }
  serveFile(req, res);
});

server.listen(PORT, "0.0.0.0", function () {
  console.log("Listening on " + PORT);
});
