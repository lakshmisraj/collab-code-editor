const { readJSON, writeJSON } = require("../utils/db");
const crypto = require("crypto");

exports.handler = async (event) => {
  const body = JSON.parse(event.body || "{}");
  const email = body.email;
  if (!email) return { statusCode: 400, body: JSON.stringify({ error: "email required" }) };

  let users = readJSON("users.json");
  let user = users.find(u => u.email === email);
  if (!user) {
    user = { id: crypto.randomUUID(), email, projects: [] };
    users.push(user);
    writeJSON("users.json", users);
  }
  return { statusCode: 200, body: JSON.stringify(user) };
};
