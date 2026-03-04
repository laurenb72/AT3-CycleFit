import { useEffect, useState } from "react";
import { apiFetch } from "../api";

export default function Profile() {
  // me stores /users/me response (passwordHash excluded server-side)
  const [me, setMe] = useState(null);

  // Controlled selects match backend enums validated in PUT /users/profile
  const [goal, setGoal] = useState("strength");
  const [experienceLevel, setExperienceLevel] = useState("beginner");
  const [lifestyle, setLifestyle] = useState("moderate");

  // Feedback state for save/refresh operations
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function load({ clearMsg = false } = {}) {
    setErr("");
    if (clearMsg) setMsg("");

    // GET /users/me returns the user document including nested profile fields
    const data = await apiFetch("/users/me");
    setMe(data);

    // Initialise form controls from stored profile values (fallback to defaults)
    setGoal(data.profile?.goal || "strength");
    setExperienceLevel(data.profile?.experienceLevel || "beginner");
    setLifestyle(data.profile?.lifestyle || "moderate");
  }

  useEffect(() => {
    // Load profile once on mount; errors are routed into page-level error state
    load({ clearMsg: true }).catch((e) => setErr(e.message));
    // eslint-disable-next-line
  }, []);

  async function save(e) {
    e.preventDefault();
    setErr("");
    setMsg("");

    try {
      // PUT /users/profile updates nested fields under profile.* in Mongo
      await apiFetch("/users/profile", {
        method: "PUT",
        body: JSON.stringify({ goal, experienceLevel, lifestyle }),
      });

      setMsg("Profile saved");

      // Reload to ensure UI reflects the persisted server state
      await load(); // keep msg visible
    } catch (e) {
      setErr(e.message);
    }
  }

  async function refresh() {
    setErr("");
    setMsg("");

    try {
      // Refresh is a read-only sync from backend into the form controls
      await load({ clearMsg: false });
      setMsg("Profile refreshed");
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div className="card">
      <h2 className="pageTitle profile">Profile</h2>
      <p className="p">Edit your goals and lifestyle so workouts can adapt to you.</p>

      {err && (
        <div className="error" style={{ marginBottom: 12 }}>
          {err}
        </div>
      )}
      {msg && (
        <div className="card" style={{ background: "rgba(215,248,215,.55)", marginBottom: 12 }}>
          {msg}
        </div>
      )}

      {/* Account identifier is shown read-only; edits happen only on profile fields */}
      {me && (
        <div
          className="card"
          style={{
            background: "rgba(255,255,255,.65)",
            marginBottom: 12,
            maxWidth: 700,
          }}
        >
          <div style={{ fontWeight: 600 }}>Your Account : {me.email}</div>
        </div>
      )}

      {/* Form posts selected enums to the backend which validates allowed values */}
      <form onSubmit={save} className="row2">
        <div className="row">
          <label style={{ fontWeight: 700 }}>Goal</label>
          <select className="input" value={goal} onChange={(e) => setGoal(e.target.value)}>
            <option value="fat_loss">Fat loss</option>
            <option value="strength">Strength</option>
            <option value="endurance">Endurance</option>
          </select>
        </div>

        <div className="row">
          <label style={{ fontWeight: 700 }}>Experience level</label>
          <select
            className="input"
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value)}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>

        <div className="row" style={{ gridColumn: "1 / -1" }}>
          <label style={{ fontWeight: 700 }}>Lifestyle</label>
          <select className="input" value={lifestyle} onChange={(e) => setLifestyle(e.target.value)}>
            <option value="low">Low activity</option>
            <option value="moderate">Moderate</option>
            <option value="high_activity">High activity</option>
          </select>
        </div>

        {/* Buttons are type-aware: submit triggers save(), refresh is a non-submit action */}
        <div style={{ gridColumn: "1 / -1", display: "flex", gap: 10 }}>
          <button className="btn" type="submit">
            Save
          </button>
          <button className="btn" type="button" onClick={refresh}>
            Refresh
          </button>
        </div>
      </form>
    </div>
  );
}