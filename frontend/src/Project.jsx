const API_GATEWAY_URL =
  "https://ij4gxmncmf.execute-api.us-east-1.amazonaws.com/dev";

export async function joinProject(sessionId, username) {
  const url = `${API_GATEWAY_URL}/join-project`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      session_id: sessionId,
      username: username,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Join failed");
  }

  const data = await response.json();
  return data.project;
}

export async function validateSessionExists(sessionId) {
  const res = await fetch(
    `${API_GATEWAY_URL}/join-project?sessionId=${sessionId}`
  );

  if (!res.ok) {
    throw new Error("Failed to validate session");
  }

  const data = await res.json();
  return data.exists === true;
}
