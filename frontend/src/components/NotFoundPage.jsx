export function NotFoundPage() {
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#0f172a",
        color: "#e5e7eb",
        textAlign: "center",
        padding: "20px",
        boxSizing: "border-box",
      }}
    >
      <h1
        style={{
          fontSize: "36px",
          fontWeight: "700",
          marginBottom: "16px",
        }}
      >
        Session ID not found
      </h1>
      <p
        style={{
          fontSize: "18px",
          color: "#94a3b8",
        }}
      >
        Or the session is open on another tab
      </p>
    </div>
  );
}
