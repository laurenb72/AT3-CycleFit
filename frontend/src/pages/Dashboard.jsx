import { useEffect, useState } from "react";
import { apiFetch } from "../api";

export default function Dashboard() {
  const [me, setMe] = useState(null);

  useEffect(() => {
    apiFetch("/users/me").then(setMe).catch(() => setMe(null));
  }, []);

  return (
    <div className="card">
      <h2 className="h2">Dashboard</h2>
      <p className="p">Your cycle-aware overview will live here.</p>

      {me ? (
        <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontWeight: 700 }}>{me.email}</div>
              <div className="p" style={{ margin: 0 }}>Welcome back 👋</div>
            </div>
            <div className="badge">
              Goal: {me.profile?.goal || "not set"}
            </div>
          </div>
        </div>
      ) : (
        <div className="error">Could not load your profile.</div>
      )}
    </div>
  );
}
