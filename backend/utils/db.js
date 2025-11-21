const fs = require("fs");
const path = require("path");

function readJSON(filename) {
  const filePath = path.join(__dirname, "..", "db", filename);
  const data = fs.readFileSync(filePath, "utf8");
  return JSON.parse(data || "[]");
}

function writeJSON(filename, data) {
  const filePath = path.join(__dirname, "..", "db", filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

module.exports = { readJSON, writeJSON };
