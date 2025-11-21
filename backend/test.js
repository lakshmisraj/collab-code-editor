const login = require("./lambda/login").handler;
const createProject = require("./lambda/createProject").handler;
const inviteUser = require("./lambda/inviteUser").handler;

(async () => {
  console.log("== login test ==");
  const r1 = await login({ body: JSON.stringify({ email: "me@example.com" }) });
  console.log(r1);

  const user = JSON.parse(r1.body);
  console.log("== create project ==");
  const r2 = await createProject({ body: JSON.stringify({ userId: user.id, projectName: "First Project" }) });
  console.log(r2);

  const project = JSON.parse(r2.body);
  console.log("== invite collaborator ==");
  const r3 = await inviteUser({ body: JSON.stringify({ projectId: project.id, userEmail: "collab@example.com" }) });
  console.log(r3);

  console.log("done");
})();
