import * as Y from "yjs"
import { WebsocketProvider } from "y-websocket"
import { useState, useEffect, useRef } from "react"

export default function ServerlessFrontend() {
  const [code, setCode] = useState("// Write your function or request here\n\n")
  const [output, setOutput] = useState("")
  const [versions, setVersions] = useState([])
  const [title, setTitle] = useState("Untitled Version")

  const ydocRef = useRef(null)
  const ytextRef = useRef(null)
  const providerRef = useRef(null)

  useEffect(() => {
    console.log("-----Initializing Yjs")
    const ydoc = new Y.Doc()

    const provider = new WebsocketProvider(
      "ws://localhost:1234",   // local collab server for now
      "demo-room",             // later: session-id from URL
      ydoc
    )

    const ytext = ydoc.getText("code")

    console.log("----- Yjs doc created:", ydoc)
    console.log("----- Yjs text created:", ytext)


    ydocRef.current = ydoc
    ytextRef.current = ytext
    providerRef.current = provider

    return () => {
      console.log("----- Cleaning up Yjs")
      provider.destroy()
      ydoc.destroy()
    }
  }, [])

  useEffect(() => {
    if (!ytextRef.current) return

    const ytext = ytextRef.current

    const updateCode = () => {
      setCode(ytext.toString())
    }

    ytext.observe(updateCode)

    return () => {
      ytext.unobserve(updateCode)
    }
  }, [])

  const handleChange = (e) => {
    const newValue = e.target.value
    console.log("Local edit length:", newValue.length)
    const ytext = ytextRef.current
    if (!ytext) return

    ytext.doc.transact(() => {
      ytext.delete(0, ytext.length)
      ytext.insert(0, newValue)
    })
  }


  const handleRun = async () => {
    setOutput("Running...\n")

    try {
      const response = await fetch("https://YOUR_API_URL_HERE/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: code })
      })

      const data = await response.json()
      setOutput(JSON.stringify(data, null, 2))
    } catch (error) {
      setOutput("Error: " + error.message)
    }
  }

  const handleSave = () => {
    const newVersion = {
      id: Date.now(),
      title,
      code,
      timestamp: new Date().toLocaleString()
    }

    setVersions([newVersion, ...versions])
    setTitle("Untitled Version")
  }

  const loadVersion = (version) => {
    setCode(version.code)
    setTitle(version.title)
  }

  return (
    <div style={{ minHeight: '100vh', margin: 0, padding: '8px', backgroundColor: '#f3f4f6', boxSizing: 'border-box', width: '100vw' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '60% 40%', gap: '16px' }}>

        {/* Editor Section */}
        <div style={{ backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', padding: '24px', border: '2px solid #e5e7eb' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '16px', color: '#1f2937' }}>Code Editor</h2>

          <div style={{ position: 'relative', marginBottom: '16px' }}>
            <textarea
              className="font-mono text-sm"
              value={code}
              onChange={handleChange}
              placeholder="Write your code here..."
              spellCheck="false"
              style={{
                width: '95%',
                height: '500px',
                padding: '16px',
                tabSize: 2,
                lineHeight: '1.5',
                backgroundColor: '#1a1a1a',
                color: '#e0e0e0',
                border: '2px solid #404040',
                borderRadius: '8px',
                resize: 'none',
                outline: 'none',
                fontFamily: 'monospace'
              }}
            />
            <div style={{
              position: 'absolute',
              top: '8px',
              right: '8px',
              fontSize: '12px',
              color: '#d0d0d0',
              backgroundColor: '#2a2a2a',
              padding: '4px 8px',
              borderRadius: '4px',
              fontFamily: 'monospace'
            }}>
              {code.split('\n').length} lines
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
            <button
              onClick={handleRun}
              style={{
                padding: '10px 24px',
                backgroundColor: '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '14px'
              }}
              onMouseOver={(e) => e.target.style.backgroundColor = '#1d4ed8'}
              onMouseOut={(e) => e.target.style.backgroundColor = '#2563eb'}
            >
              ▶ Run
            </button>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Version title..."
              style={{
                flex: 1,
                padding: '10px 16px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '14px',
                outline: 'none'
              }}
            />

            <button
              onClick={handleSave}
              style={{
                padding: '10px 24px',
                backgroundColor: '#16a34a',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '14px'
              }}
              onMouseOver={(e) => e.target.style.backgroundColor = '#15803d'}
              onMouseOut={(e) => e.target.style.backgroundColor = '#16a34a'}
            >
              💾 Save
            </button>
          </div>

          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>Output</h3>
            <pre style={{
              backgroundColor: '#000000',
              color: '#00ff00',
              padding: '16px',
              borderRadius: '8px',
              overflow: 'auto',
              maxHeight: '300px',
              fontFamily: 'monospace',
              fontSize: '13px',
              border: '2px solid #1a1a1a'
            }}>
              {output || "No output yet. Click Run to execute."}
            </pre>
          </div>
        </div>

        {/* Version History Section */}
        <div style={{ backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', padding: '24px', border: '2px solid #e5e7eb', width: '90%' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '16px', color: '#1f2937' }}>Version History</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {versions.length === 0 ? (
              <p style={{ color: '#6b7280', fontSize: '14px' }}>No saved versions yet.</p>
            ) : (
              versions.map((v) => (
                <div
                  key={v.id}
                  onClick={() => loadVersion(v)}
                  style={{
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    padding: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.backgroundColor = '#eff6ff'
                    e.currentTarget.style.borderColor = '#3b82f6'
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.backgroundColor = 'white'
                    e.currentTarget.style.borderColor = '#d1d5db'
                  }}
                >
                  <div style={{ fontWeight: '600', color: '#1f2937' }}>{v.title}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>{v.timestamp}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}