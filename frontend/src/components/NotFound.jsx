export function NotFoundPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#0f172a",
        color: "#e5e7eb",
        flexDirection: "column",
      }}
    >
      <h1 style={{ fontSize: "32px", marginBottom: "12px" }}>
        404 – Session Not Found
      </h1>
      <p style={{ fontSize: "14px", color: "#94a3b8" }}>
        The session you are trying to access does not exist.
      </p>
    </div>
  );
}
