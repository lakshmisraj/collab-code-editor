const { readJSON, writeJSON } = require("../utils/db");
const crypto = require("crypto");

exports.handler = async (event) => {
  const body = JSON.parse(event.body || "{}");
  const { userId, projectName } = body;
  if (!userId || !projectName) return { statusCode: 400, body: JSON.stringify({ error: "userId & projectName required" }) };

  let users = readJSON("users.json");
  let projects = readJSON("projects.json");

  const user = users.find(u => u.id === userId);
  if (!user) return { statusCode: 400, body: JSON.stringify({ error: "User not found" }) };

  const projectId = crypto.randomUUID();
  const projectUrl = `/project/${projectId}`;
  const project = { id: projectId, name: projectName, url: projectUrl, owner: userId, collaborators: [userId] };

  projects.push(project);
  writeJSON("projects.json", projects);

  user.projects = user.projects || [];
  user.projects.push(projectId);
  writeJSON("users.json", users);

  return { statusCode: 200, body: JSON.stringify(project) };
};
