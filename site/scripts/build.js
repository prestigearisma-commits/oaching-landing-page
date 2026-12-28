const fs = require("fs");
const path = require("path");

const indexPath = path.join(__dirname, "..", "public", "index.html");
if (!fs.existsSync(indexPath)) {
  console.error("Missing public/index.html");
  process.exit(1);
}
console.log("Static pages are in public/");
