export default function PublicLayout({ title, subtitle, children }) {
  return (
    <div className="container" style={{ display: "grid", placeItems: "center", minHeight: "90vh" }}>
      <div className="card" style={{ width: "min(520px, 92vw)" }}>
        <div style={{ marginBottom: 14 }}>
          <div className="badge">Cycle-aware fitness</div>
          <h1 className="h1">{title}</h1>
          {subtitle && <p className="p">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
