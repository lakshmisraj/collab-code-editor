const { readJSON, writeJSON } = require("../utils/db");

exports.handler = async (event) => {
  const body = JSON.parse(event.body || "{}");
  const { projectId, userEmail } = body;
  if (!projectId || !userEmail) return { statusCode: 400, body: JSON.stringify({ error: "projectId & userEmail required" }) };

  let users = readJSON("users.json");
  let projects = readJSON("projects.json");

  const project = projects.find(p => p.id === projectId);
  if (!project) return { statusCode: 400, body: JSON.stringify({ error: "Project not found" }) };

  let user = users.find(u => u.email === userEmail);
  if (!user) {
    // create user
    user = { id: require("crypto").randomUUID(), email: userEmail, projects: [] };
    users.push(user);
  }

  // add collaborator if missing
  if (!project.collaborators.includes(user.id)) project.collaborators.push(user.id);
  if (!user.projects.includes(projectId)) user.projects.push(projectId);

  writeJSON("projects.json", projects);
  writeJSON("users.json", users);

  return { statusCode: 200, body: JSON.stringify({ message: "User added", project }) };
};
