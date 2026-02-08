export default function Learning() {
  return (
    <div className="card">
      <h2 className="h2">Learning Hub</h2>
      <p className="p">Short, evidence-informed guidance on training across the menstrual cycle.</p>
      <div className="row2">
        <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
          <h3 style={{ marginTop: 0 }}>Follicular</h3>
          <p className="p">Energy often increases — great for building intensity gradually.</p>
        </div>
        <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
          <h3 style={{ marginTop: 0 }}>Luteal</h3>
          <p className="p">Recovery and symptoms vary — adjust intensity and prioritise sleep.</p>
        </div>
      </div>
    </div>
  );
}
