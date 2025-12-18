const Y = require("yjs");

const API_GATEWAY_URL =
  "https://ij4gxmncmf.execute-api.us-east-1.amazonaws.com/dev";

async function sendYjsUpdate(yjsBytes, saveType, userId, projectId) {
  const base64Update = Buffer.from(yjsBytes).toString("base64");
  const url = `${API_GATEWAY_URL}/snapshot?userId=${userId}&projectId=${projectId}&saveType=${saveType}`;

  console.log(
    `\n--- Sending ${saveType.toUpperCase()} (${yjsBytes.length} bytes) ---`
  );

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream",
      },
      body: Buffer.from(yjsBytes),
    });

    const result = await response.json();

    if (response.ok) {
      console.log(`SUCCESS: ${result.message} | Key: ${result.s3Key}`);
      return result.s3Key;
    } else {
      console.error(`API FAILED (${response.status}): ${result.message}`);
      return null;
    }
  } catch (error) {
    console.error("FETCH ERROR:", error.message);
    return null;
  }
}

module.exports = {
  sendYjsUpdate,
};
