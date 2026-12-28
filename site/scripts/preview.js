const http = require("http");
const fs = require("fs");
const path = require("path");
const leadHandler = require("../api/lead.js");

const ROOT = path.join(__dirname, "..", "public");
const PORT = Number(process.env.PORT || 8080);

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

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(body);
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
    Promise.resolve(leadHandler(req, res)).catch(function () {
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false }));
      }
    });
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
