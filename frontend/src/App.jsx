import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { useState, useEffect, useRef } from "react";
import { getHistory } from "./Versioning";
import {
  generateFiveCharId,
  reconstructDocumentStates,
} from "./VersioningHelpers";
import { joinProject } from "./Project";

// env variables
const EXECUTE_API = import.meta.env.VITE_EXECUTE_API
const COLLAB_WSS = import.meta.env.VITE_COLLAB_WSS

// session id helper functions -----------------

function getSessionIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("session");
}

function setSessionIdInURL(sessionId) {
  const params = new URLSearchParams(window.location.search);
  params.set("session", sessionId);
  window.history.replaceState(
    {},
    "",
    `${window.location.pathname}?${params.toString()}`
  );
}

function getTabId() {
  let tabId = sessionStorage.getItem("tabId");
  if (!tabId) {
    tabId = crypto.randomUUID();
    sessionStorage.setItem("tabId", tabId);
  }
  return tabId;
}

// helper function to convert index to line/col
function indexToLineCol(text, index) {
  const upTo = text.slice(0, index);
  const lines = upTo.split("\n");
  return { line: lines.length, col: lines[lines.length - 1].length + 1 };
}

function getCaretCoordinates(textarea, index) {
  const div = document.createElement("div");
  const style = window.getComputedStyle(textarea);

  div.style.position = "absolute";
  div.style.visibility = "hidden";
  div.style.whiteSpace = "pre-wrap";
  div.style.wordWrap = "break-word";
  div.style.overflow = "hidden";

  // Mirror textarea styles
  div.style.fontFamily = style.fontFamily;
  div.style.fontSize = style.fontSize;
  div.style.fontWeight = style.fontWeight;
  div.style.fontStyle = style.fontStyle;
  div.style.letterSpacing = style.letterSpacing;
  div.style.lineHeight = style.lineHeight;
  div.style.tabSize = style.tabSize;

  // Mirror box model
  div.style.padding = style.padding;
  div.style.border = style.border;
  div.style.boxSizing = style.boxSizing;
  div.style.width = textarea.clientWidth + "px";

  // Put text up to caret
  const before = textarea.value.slice(0, index);
  const after = textarea.value.slice(index) || " ";

  // If caret is at end of a line, add a zero-width char so span has a position
  div.textContent = before.endsWith("\n") ? before + "\u200b" : before;

  const span = document.createElement("span");
  span.textContent = after[0] || " ";
  div.appendChild(span);

  document.body.appendChild(div);

  const spanRect = span.getBoundingClientRect();
  const divRect = div.getBoundingClientRect();

  document.body.removeChild(div);

  return {
    left: spanRect.left - divRect.left,
    top: spanRect.top - divRect.top,
  };
}

function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    // for https or localhost
    return navigator.clipboard.writeText(text)
  } else {
    // Fallback for HTTP / S3
    const textArea = document.createElement("textarea")
    textArea.value = text
    textArea.style.position = "fixed" // avoid scroll
    textArea.style.opacity = "0"
    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()
    document.execCommand("copy")
    document.body.removeChild(textArea)
  }
}


// Login Component -----------------------------------------------------------
function LoginPage({ onJoin, initialSessionId }) {
  const [sessionId, setSessionId] = useState(initialSessionId || "");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const generateNewSessionId = () => {
    const randomId = Math.random().toString(36).substring(2, 10);
    setSessionId(randomId);
  };

  const handleJoinSession = async () => {
    setError("");

    if (!sessionId.trim()) {
      setError("Please enter or generate a Session ID");
      return;
    }

    if (!username.trim()) {
      setError("Please enter your username");
      return;
    }

    try {
      setLoading(true);
      await onJoin(sessionId, username);
    } catch (err) {
      console.error(err);
      setError("Failed to join session. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#ffffff",
      }}
    >
      <div
        style={{
          backgroundColor: "#1e293b",
          borderRadius: "12px",
          boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
          padding: "48px",
          width: "100%",
          maxWidth: "440px",
          border: "1px solid #334155",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <h1
            style={{
              fontSize: "28px",
              fontWeight: "700",
              margin: "0 0 8px 0",
              color: "#f1f5f9",
            }}
          >
            Code Editor
          </h1>
          <p
            style={{
              fontSize: "14px",
              margin: 0,
              color: "#94a3b8",
            }}
          >
            Collaborate in real-time
          </p>
        </div>

        <div style={{ marginBottom: "20px" }}>
          <label
            style={{
              display: "block",
              fontSize: "13px",
              fontWeight: "600",
              color: "#cbd5e1",
              marginBottom: "8px",
            }}
          >
            Session ID
          </label>
          <div style={{ display: "flex", gap: "8px" }}>
            <input
              type='text'
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              placeholder='Enter Session ID'
              style={{
                flex: 1,
                padding: "12px 14px",
                border: "1px solid #475569",
                borderRadius: "6px",
                fontSize: "14px",
                outline: "none",
                backgroundColor: "#0f172a",
                color: "#e2e8f0",
              }}
            />
            <button
              onClick={generateNewSessionId}
              disabled={loading}
              style={{
                padding: "12px 18px",
                backgroundColor: "#475569",
                color: "#e2e8f0",
                border: "none",
                borderRadius: "6px",
                fontSize: "13px",
                fontWeight: "600",
                cursor: loading ? "not-allowed" : "pointer",
              }}
            >
              Generate
            </button>
          </div>
        </div>

        <div style={{ marginBottom: "28px" }}>
          <label
            style={{
              display: "block",
              fontSize: "13px",
              fontWeight: "600",
              color: "#cbd5e1",
              marginBottom: "8px",
            }}
          >
            Username
          </label>
          <input
            type='text'
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder='Enter your username'
            style={{
              width: "100%",
              padding: "12px 14px",
              border: "1px solid #475569",
              borderRadius: "6px",
              fontSize: "14px",
              outline: "none",
              boxSizing: "border-box",
              backgroundColor: "#0f172a",
              color: "#e2e8f0",
            }}
          />
        </div>

        {error && (
          <div
            style={{
              padding: "12px 14px",
              backgroundColor: "#450a0a",
              border: "1px solid #7f1d1d",
              borderRadius: "6px",
              color: "#fca5a5",
              fontSize: "13px",
              marginBottom: "20px",
            }}
          >
            {error}
          </div>
        )}

        <button
          // onClick={handleJoinSession}
          onClick={() => {
            console.log("JOIN CLICKED", sessionId, username)
            handleJoinSession();
          }}
          style={{
            width: "100%",
            padding: "13px",
            backgroundColor: loading ? "#64748b" : "#3b82f6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            fontSize: "15px",
            fontWeight: "600",
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Joining..." : "Join Session"}
        </button>

        <div
          style={{
            marginTop: "28px",
            padding: "14px",
            backgroundColor: "#0f172a",
            borderRadius: "6px",
            fontSize: "12px",
            color: "#94a3b8",
            textAlign: "center",
            border: "1px solid #334155",
          }}
        >
          Share the Session ID with others to collaborate
        </div>
      </div>
    </div>
  );
}

// Main Editor Component ---------------------------------------------------
function EditorPage({ sessionId, username }) {
  console.log("EditorPage rendered", { sessionId, username })
  const [code, setCode] = useState(
    "// Write your function or request here\n\n"
  );
  const [output, setOutput] = useState("");
  const [versions, setVersions] = useState([]);
  const [title, setTitle] = useState("Untitled Version");
  const [presenceUsers, setPresenceUsers] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [editMode, setEditMode] = useState(true);
  const [versionCode, setVersionCode] = useState("");
  const [lastEdit, setLastEdit] = useState(new Date());

  const ydocRef = useRef(null);
  const ytextRef = useRef(null);
  const providerRef = useRef(null);
  const textareaRef = useRef(null);

  console.log("EDITOR ENV", {
  COLLAB_WSS,
  EXECUTE_API
})

  // Initialize Yjs and WebSocket provider----------------------------------
  useEffect(() => {
    console.log("-----Initializing Yjs");
    
    if (!sessionId || !username) return;

    const ydoc = new Y.Doc();
    const provider = new WebsocketProvider(
      // "ws://localhost:1234", // local collab server for now
      // COLLAB_WSS,
      "ws://collab-server-lb-1497555051.us-east-1.elb.amazonaws.com",
      sessionId,
      ydoc
    );

    const ytext = ydoc.getText("code");

    // Set a random user name and color for awareness
    if (username) {
      provider.awareness.setLocalState({
        user: {
          name: username,
          color: "#" + Math.floor(Math.random() * 16777215).toString(16),
        },
      });
    }

    console.log("----- Yjs doc created:", ydoc);
    console.log("----- Yjs text created:", ytext);

    ydocRef.current = ydoc;
    ytextRef.current = ytext;
    providerRef.current = provider;

    return () => {
      console.log("----- Cleaning up Yjs");
      provider.destroy();
      ydoc.destroy();
    };
  }, [sessionId, username]);

  // Handle presence awareness updates ---------------------------------------------------
  useEffect(() => {
    if (!providerRef.current) return;

    // const provider = providerRef.current
    // if (!provider) return

    const awareness = providerRef.current.awareness;

    const handleAwarenessChange = () => {
      const states = Array.from(awareness.getStates().entries());

      // Extract user objects only
      const users = states
        .map(([clientId, state]) => ({
          clientId,
          user: state.user,
          cursor: state.cursor,
        }))
        .filter((x) => x.user);

      setPresenceUsers(users);
    };

    awareness.on("change", handleAwarenessChange);
    handleAwarenessChange();

    return () => {
      awareness.off("change", handleAwarenessChange);
    };
  }, [providerRef.current]);

  // Clear awareness on tab close/refresh ----------------------------------
  useEffect(() => {
    const provider = providerRef.current;
    if (!provider) return;

    const handleUnload = () => {
      provider.awareness.setLocalState(null);
    };

    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, []);

  // Sync Yjs text changes to local state ----------------------------------
  useEffect(() => {
    if (!sessionId || !ytextRef.current) return;

    const ytext = ytextRef.current;

    const updateCode = () => {
      setCode(ytext.toString());
    };

    // Initial sync
    setCode(ytext.toString());
    ytext.observe(updateCode);

    return () => {
      ytext.unobserve(updateCode);
    };
  }, [sessionId]);

  // Handle local code edits--------------------------------
  const handleChange = (e) => {
    const newValue = e.target.value;
    console.log("Local edit length:", newValue.length);
    const ytext = ytextRef.current;
    if (!ytext) return;

    ytext.doc.transact(() => {
      ytext.delete(0, ytext.length);
      ytext.insert(0, newValue);
    });

    setLastEdit(new Date());
  };

  // Handle Run and Save actions---------------------------
  const handleRun = async () => {
    setOutput("Running...\n");
    console.log("Execute payload:", {
      sessionId,
      code,
    });
    try {
      const response = await fetch(
        `${EXECUTE_API}/execute`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input: code }),
        }
      );

      const data = await response.json();

      if (data.stdout) {
        setOutput(data.stdout);
      } else if (data.stderr) {
        setOutput("Error: " + data.stderr);
      } else {
        setOutput("No output");
      }
    } catch (error) {
      setOutput("Error: " + error.message);
    }
  };

  const handleSave = () => {
    const newVersion = {
      id: Date.now(),
      title,
      code,
      timestamp: new Date().toLocaleString(),
    };

    setVersions([newVersion, ...versions]);
    setTitle("Untitled Version");
  };

  // Load version from history---------------------------
  const loadVersion = (version) => {
    setEditMode(false);
    setVersionCode(version.code);
    setTitle(version.title);
  };

  const updateCursorAwareness = () => {
    const provider = providerRef.current;
    const el = textareaRef.current;
    if (!provider || !el) return;

    const anchor = el.selectionStart ?? 0;
    const head = el.selectionEnd ?? anchor;
    const { line, col } = indexToLineCol(el.value, head);

    provider.awareness.setLocalStateField("cursor", {
      anchor,
      head,
      line,
      col,
      // keep a timestamp to show “active” users
      ts: Date.now(),
    });
  };

  // // Calculate textarea border offsets for cursor positioning
  // const ta = textareaRef.current
  // const cs = window.getComputedStyle(ta)

  // const borderLeft = parseFloat(cs.borderLeftWidth) || 0
  // const borderTop = parseFloat(cs.borderTopWidth) || 0

  // const x = left - ta.scrollLeft + borderLeft
  // const y = top - ta.scrollTop + borderTop

  // Filter out local user from remote cursors
  const remoteCursors = presenceUsers.filter(
    (u) => u.user?.name && u.user.name !== username && u.cursor
  );

  const handleVersionHistory = async () => {
    const { snapshots, patches } = await getHistory(username, sessionId);
    const decodedHistory = reconstructDocumentStates(snapshots, patches);
    const versionList = [];
    const timestampSet = new Set();

    for (let i = 0; i < decodedHistory.length; i++) {
      if (!timestampSet.has(decodedHistory[i].timestamp)) {
        timestampSet.add(decodedHistory[i].timestamp);
        const newVersion = {
          id: `${decodedHistory[i].timestamp}_${generateFiveCharId()}`,
          title: decodedHistory[i].timestamp,
          code: decodedHistory[i].data,
          timestamp: new Date(decodedHistory[i].timestamp).toLocaleString(),
        };
        versionList.push(newVersion);
      }
    }
    versionList.sort((a, b) => b.title > a.title);
    setVersions(versionList);
  };

  const onRefreshClick = async () => {
    setIsRefreshing(true);

    // Trigger your existing function
    await handleVersionHistory();

    // Remove the animation class after it completes (600ms matches the CSS)
    setTimeout(() => setIsRefreshing(false), 600);
  };

  const handleUpdateCode = () => {
    setEditMode(true);
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        margin: 0,
        padding: "8px",
        backgroundColor: "#f3f4f6",
        boxSizing: "border-box",
        width: "100vw",
      }}
    >
      <div
        style={{ display: "grid", gridTemplateColumns: "60% 40%", gap: "16px" }}
      >
        <div
          style={{
            backgroundColor: "white",
            borderRadius: "12px",
            boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
            padding: "24px",
            border: "2px solid #e5e7eb",
          }}
        >
          <h2
            style={{
              fontSize: "24px",
              fontWeight: "bold",
              marginBottom: "16px",
              color: "#1f2937",
            }}
          >
            Code Editor
          </h2>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "10px 14px",
              marginBottom: "16px",
              backgroundColor: "#f9fafb",
              border: "1px solid #e5e7eb",
              borderRadius: "8px",
              fontSize: "14px",
            }}
          >
            <span style={{ fontWeight: "600", color: "#374151" }}>
              Share Session ID
            </span>

            <code
              style={{
                flex: 1,
                backgroundColor: "#111827",
                color: "#e5e7eb",
                padding: "6px 10px",
                borderRadius: "6px",
                fontSize: "13px",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                fontFamily: "monospace",
              }}
              title={sessionId}
            >
              {sessionId}
            </code>
            <button
              onClick={() => copyToClipboard(sessionId)}
              style={{
                padding: "6px 10px",
                backgroundColor: "#2563eb",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
              onMouseOver={(e) =>
                (e.currentTarget.style.backgroundColor = "#1d4ed8")
              }
              onMouseOut={(e) =>
                (e.currentTarget.style.backgroundColor = "#2563eb")
              }
              title='Copy session ID'
            >
              <svg
                xmlns='http://www.w3.org/2000/svg'
                width='16'
                height='16'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth='2'
                strokeLinecap='round'
                strokeLinejoin='round'
              >
                <rect x='9' y='9' width='13' height='13' rx='2' ry='2'></rect>
                <path d='M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'></path>
              </svg>
            </button>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "12px",
            }}
          >
            <span
              style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}
            >
              In this session
            </span>

            <div style={{ display: "flex", alignItems: "right", gap: "6px" }}>
              {presenceUsers.map(({ clientId, user }) => (
                <div
                  key={clientId}
                  title={user?.name || "User"}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: "999px",
                    backgroundColor: user.color || "#6b7280",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "white",
                    fontSize: 12,
                    fontWeight: 700,
                    border: "2px solid white",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
                    userSelect: "none",
                  }}
                >
                  {(user?.name?.[0] || "?").toUpperCase()}
                </div>
              ))}
            </div>
          </div>

          {editMode ? (
            <div style={{ position: "relative", marginBottom: "16px" }}>
              <textarea
                ref={textareaRef}
                value={code}
                onChange={(e) => {
                  handleChange(e);
                  // selection might move as you type
                  requestAnimationFrame(updateCursorAwareness);
                }}
                onSelect={() => requestAnimationFrame(updateCursorAwareness)}
                onKeyUp={() => requestAnimationFrame(updateCursorAwareness)}
                onMouseUp={() => requestAnimationFrame(updateCursorAwareness)}
                className='font-mono text-sm'
                placeholder='Write your code here...'
                spellCheck='false'
                style={{
                  width: "95%",
                  height: "500px",
                  padding: "16px",
                  tabSize: 2,
                  lineHeight: "1.5",
                  backgroundColor: "#1a1a1a",
                  color: "#e0e0e0",
                  border: "2px solid #404040",
                  borderRadius: "8px",
                  resize: "none",
                  outline: "none",
                  fontFamily: "monospace",
                }}
              />

              {/* Remote cursor overlay */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  pointerEvents: "none",
                }}
              >
                {textareaRef.current &&
                  remoteCursors.map((u) => {
                    const ta = textareaRef.current;
                    const { left, top } = getCaretCoordinates(
                      ta,
                      u.cursor.head
                    );

                    const cs = window.getComputedStyle(ta);
                    const borderLeft = parseFloat(cs.borderLeftWidth) || 0;
                    const borderTop = parseFloat(cs.borderTopWidth) || 0;

                    const x = left - ta.scrollLeft + borderLeft;
                    const y = top - ta.scrollTop + borderTop;

                    return (
                      <div
                        key={u.clientId}
                        style={{
                          position: "absolute",
                          left: x,
                          top: y,
                        }}
                      >
                        {/* caret */}
                        <div
                          style={{
                            width: 2,
                            height: 18,
                            backgroundColor: u.user.color,
                            borderRadius: 2,
                          }}
                        />

                        {/* name tag */}
                        <div
                          style={{
                            marginTop: 2,
                            padding: "2px 6px",
                            backgroundColor: u.user.color,
                            color: "white",
                            fontSize: 11,
                            borderRadius: 999,
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {u.user.name}
                        </div>
                      </div>
                    );
                  })}
              </div>

              <div
                style={{
                  position: "absolute",
                  top: "8px",
                  right: "8px",
                  fontSize: "12px",
                  color: "#d0d0d0",
                  backgroundColor: "#2a2a2a",
                  padding: "4px 8px",
                  borderRadius: "4px",
                  fontFamily: "monospace",
                }}
              >
                {code.split("\n").length} lines
              </div>
            </div>
          ) : (
            <div style={{ position: "relative", marginBottom: "16px" }}>
              <textarea
                ref={textareaRef}
                value={versionCode}
                onSelect={() => requestAnimationFrame(updateCursorAwareness)}
                onKeyUp={() => requestAnimationFrame(updateCursorAwareness)}
                onMouseUp={() => requestAnimationFrame(updateCursorAwareness)}
                className='font-mono text-sm'
                placeholder='Write your code here...'
                spellCheck='false'
                style={{
                  width: "95%",
                  height: "500px",
                  padding: "16px",
                  tabSize: 2,
                  lineHeight: "1.5",
                  backgroundColor: "rgba(26, 26, 26, 0.85)", // slightly transparent dark
                  color: "#b0b0b0", // muted gray text
                  border: "2px solid #333333", // darker, less prominent border
                  borderRadius: "8px",
                  resize: "none",
                  outline: "none",
                  fontFamily: "monospace",
                  cursor: "default", // signals non-editable
                  userSelect: "text", // can still copy
                  pointerEvents: "auto",
                  transition: "background-color 0.2s, border-color 0.2s",
                }}
              />

              <div
                style={{
                  position: "absolute",
                  top: "8px",
                  right: "8px",
                  fontSize: "12px",
                  color: "#d0d0d0",
                  backgroundColor: "#2a2a2a",
                  padding: "4px 8px",
                  borderRadius: "4px",
                  fontFamily: "monospace",
                }}
              >
                View only mode
              </div>

              <div
                style={{
                  position: "absolute",
                  top: "40px",
                  right: "8px",
                  fontSize: "12px",
                  color: "#d0d0d0",
                  backgroundColor: "#2a2a2a",
                  padding: "4px 8px",
                  borderRadius: "4px",
                  fontFamily: "monospace",
                }}
              >
                {versionCode.split("\n").length} lines
              </div>
            </div>
          )}

          <div style={{ display: "flex", gap: "12px", marginBottom: "24px" }}>
            <button
              onClick={handleRun}
              style={{
                padding: "10px 24px",
                backgroundColor: "#2563eb",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "14px",
              }}
              onMouseOver={(e) => (e.target.style.backgroundColor = "#1d4ed8")}
              onMouseOut={(e) => (e.target.style.backgroundColor = "#2563eb")}
            >
              ▶ Run
            </button>

            <input
              type='text'
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder='Version title...'
              style={{
                flex: 1,
                padding: "10px 16px",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                fontSize: "14px",
                outline: "none",
              }}
            />

            <button
              onClick={handleSave}
              style={{
                padding: "10px 24px",
                backgroundColor: "#16a34a",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "14px",
              }}
              onMouseOver={(e) => (e.target.style.backgroundColor = "#15803d")}
              onMouseOut={(e) => (e.target.style.backgroundColor = "#16a34a")}
            >
              Save
            </button>
          </div>

          <div>
            <h3
              style={{
                fontSize: "18px",
                fontWeight: "600",
                marginBottom: "8px",
                color: "#374151",
              }}
            >
              Output
            </h3>
            <pre
              style={{
                backgroundColor: "#000000",
                color: "#00ff00",
                padding: "16px",
                borderRadius: "8px",
                overflow: "auto",
                maxHeight: "300px",
                fontFamily: "monospace",
                fontSize: "13px",
                border: "2px solid #1a1a1a",
              }}
            >
              {output || "No output yet. Click Run to execute."}
            </pre>
          </div>
        </div>

        <div
          style={{
            backgroundColor: "white",
            borderRadius: "12px",
            boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
            padding: "24px",
            border: "2px solid #e5e7eb",
            width: "90%",
          }}
        >
          {/* Header Container */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
            }}
          >
            <h2
              style={{
                fontSize: "24px",
                fontWeight: "bold",
                color: "#1f2937",
                margin: 0,
              }}
            >
              Version History
            </h2>

            {/* Refresh Button */}
            <button
              onClick={onRefreshClick}
              onMouseOver={(e) =>
                (e.currentTarget.style.backgroundColor = "#f3f4f6")
              }
              onMouseOut={(e) =>
                (e.currentTarget.style.backgroundColor = "transparent")
              }
              onMouseDown={(e) => (e.currentTarget.style.outline = "none")} // Removes focus ring on click
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "8px",
                borderRadius: "50%",
                border: "none",
                outline: "none", // Ensures no border appears when clicked
                backgroundColor: "transparent",
                cursor: "pointer",
                transition: "background-color 0.2s ease",
                color: "#4b5563",
                WebkitTapHighlightColor: "transparent", // Removes mobile highlight
              }}
              title='Refresh History'
            >
              <svg
                className={isRefreshing ? "spin-animation" : ""} // Trigger animation
                xmlns='http://www.w3.org/2000/svg'
                width='20'
                height='20'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth='2'
                strokeLinecap='round'
                strokeLinejoin='round'
              >
                <path d='M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8'></path>
                <path d='M21 3v5h-5'></path>
                <path d='M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16'></path>
                <path d='M8 16H3v5'></path>
              </svg>
            </button>
          </div>

          {/** Current Version */}
          <div
            style={{ display: "flex", flexDirection: "column", gap: "12px" }}
          >
            <div
              onClick={handleUpdateCode}
              style={{
                border: editMode ? "2px solid #3b82f6" : "2px solid #d1d5db",
                borderRadius: "8px",
                padding: "12px",
                backgroundColor: editMode ? "#eff6ff" : "#ffffff",
                cursor: "pointer",
                marginBottom: "8px",
                transition: "all 0.2s",
              }}
            >
              <div style={{ fontWeight: "600", color: "#1f2937" }}>
                {"Current Code"}
              </div>
              <div
                style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}
              >
                {`Last edit: ${lastEdit.toLocaleString([], {
                  year: "numeric",
                  month: "2-digit",
                  day: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })}`}
              </div>
            </div>
            <hr style={{ border: "1px solid #d1d5db", margin: "8px 0" }} />

            {versions.length === 0 ? (
              <p style={{ color: "#6b7280", fontSize: "14px" }}>
                No saved versions yet.
              </p>
            ) : (
              versions.map((v) => (
                <div
                  key={v.id}
                  onClick={() => loadVersion(v)}
                  style={{
                    border: "1px solid #d1d5db",
                    borderRadius: "8px",
                    padding: "12px",
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.backgroundColor = "#eff6ff";
                    e.currentTarget.style.borderColor = "#3b82f6";
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.backgroundColor = "white";
                    e.currentTarget.style.borderColor = "#d1d5db";
                  }}
                >
                  <div style={{ fontWeight: "600", color: "#1f2937" }}>
                    {v.title}
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#6b7280",
                      marginTop: "4px",
                    }}
                  >
                    {v.timestamp}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Main App Component
export default function ServerlessFrontend() {
  const [sessionId, setSessionId] = useState(getSessionIdFromURL() || "");
  const [username, setUsername] = useState(null);

  const handleJoin = async (newSessionId, newUsername) => {
    await joinProject(newSessionId, newUsername);

    setSessionId(newSessionId);
    setUsername(newUsername);

    // Persist username for this session
    localStorage.setItem(`username:${newSessionId}`, newUsername);

    // Update URL with session
    setSessionIdInURL(newSessionId);
  };

  // If username is set, show EditorPage, else show LoginPage
  if (!username) {
    return (
      <LoginPage
        onJoin={handleJoin}
        initialSessionId={sessionId} // Pass prefilled session ID
      />
    );
  }

  return (
    <EditorPage
      sessionId={sessionId}
      username={username}
    />
  )
}
