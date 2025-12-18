const { WebSocketServer } = require("ws");
const http = require("http");
const { setupWSConnection, getYDoc } = require("y-websocket/bin/utils");
const Y = require("yjs");
const { sendYjsUpdate } = require("./Versioning");

// Create HTTP server (for ALB health checks)
const server = http.createServer((req, res) => {
  if (req.url === "/") {
    res.writeHead(200)
    res.end("OK")
  }
})

const PORT = process.env.PORT || 1234

// Attach WebSocket server to HTTP server
// const wss = new WebSocketServer({ port: PORT })
const wss = new WebSocketServer({ server })
console.log(`Yjs WebSocket server running on ws://0.0.0.0:${PORT}`)

const roomState = new Map(); // { roomId: { patchBuffer: [], snapshotTimeout: null }}
USER = "not_used";

// Yjs connection handling
wss.on("connection", async (conn, req) => {
  console.log("--- New Connection Detected ---");

  setupWSConnection(conn, req);

  const roomId = req.url.slice(1).split("?")[0];
  console.log(`roomId: ${roomId}`);

  if (roomState.has(roomId) && roomState.get(roomId).saveInterval) {
    console.log(
      `Room ${roomId} already has a tracker. Skipping listener attachment.`
    );
    return;
  }

  const doc = getYDoc(roomId);

  // 1. IMMEDIATE FULL SNAPSHOT on connection
  console.log(`Initial connection: Saving full snapshot for ${roomId}`);
  const initialSnapshot = Y.encodeStateAsUpdate(doc);
  await sendYjsUpdate(initialSnapshot, "snapshot", USER, roomId);

  if (!doc.isObserved) {
    doc.isObserved = true;

    // Initialize state for this room
    roomState.set(roomId, {
      patchBuffer: [],
      hasUnsavedChanges: false,
      cycleCount: 0,
      saveInterval: null,
    });

    const state = roomState.get(roomId);

    // Track updates in the buffer
    doc.on("update", (update) => {
      state.patchBuffer.push(update);
      state.hasUnsavedChanges = true;
    });

    // 2. FIXED INTERVAL LOGIC (Every 15 Seconds)
    state.saveInterval = setInterval(async () => {
      if (!state.hasUnsavedChanges) return;

      state.cycleCount++;

      // Every 4th cycle = 1 minute (15s * 4)
      if (state.cycleCount >= 4) {
        console.log(`1-minute interval: Saving full snapshot for ${roomId}`);
        const fullState = Y.encodeStateAsUpdate(doc);
        await sendYjsUpdate(fullState, "snapshot", USER, roomId);

        // Reset both buffer and cycle
        state.patchBuffer = [];
        state.cycleCount = 0;
      }
      // Regular 15s Patch
      else if (state.patchBuffer.length > 0) {
        console.log(`15s interval: Saving patch for ${roomId}`);
        const mergedUpdate = Y.mergeUpdates(state.patchBuffer);
        await sendYjsUpdate(mergedUpdate, "patch", USER, roomId);

        state.patchBuffer = [];
      }

      state.hasUnsavedChanges = false;
    }, 15000); // 15,000ms = 15 seconds
  }
});


server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server listening on ${PORT}`)
})
// console.log("Yjs WebSocket server running on ws://localhost:1234");
