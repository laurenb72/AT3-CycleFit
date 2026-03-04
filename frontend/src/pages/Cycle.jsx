import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { formatUKDate } from "../utils/date";
import SymptomForm from "../components/SymptomForm.jsx";

export default function Cycle() {
  // User inputs match backend schema: lastPeriodDate (YYYY-MM-DD), cycleLength, periodLength
  const [lastPeriodDate, setLastPeriodDate] = useState("");
  const [cycleLength, setCycleLength] = useState(28);
  const [periodLength, setPeriodLength] = useState(5);

  // status is derived server-side from lastPeriodDate + cycleLength
  const [status, setStatus] = useState(null);

  // Feedback messages for save/load operations
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function loadStatus() {
    setErr("");
    try {
      // GET /cycle/status returns: cycleDay, phase, nextPhase, lastPeriodDate, cycleLength
      const s = await apiFetch("/cycle/status");
      setStatus(s);
    } catch (e) {
      // Missing cycle data is handled by leaving status null and showing the empty-state UI
      setStatus(null);
    }
  }

  useEffect(() => {
    // Initial load tries to show current phase immediately if the user already configured cycle data
    loadStatus();
    // eslint-disable-next-line
  }, []);

  async function onSubmit(e) {
    e.preventDefault();

    // Clear old feedback so the user sees the result of this submission only
    setErr("");
    setMsg("");

    try {
      // PUT /cycle performs an upsert into cycles collection keyed by userId
      await apiFetch("/cycle", {
        method: "PUT",
        body: JSON.stringify({
          lastPeriodDate,
          cycleLength: Number(cycleLength),
          periodLength: Number(periodLength),
        }),
      });

      setMsg("Cycle details saved");

      // Reload status so the wheel/phase reflect the saved server-side calculation
      await loadStatus();
    } catch (e) {
      setErr(e.message);
    }
  }

  // Convert cycle progress into an angle used by the CSS conic gradient + dot rotation
  const progressAngle = status
    ? `${Math.round(
        ((Number(status.cycleDay) - 1) / Number(status.cycleLength)) * 360
      )}deg`
    : "0deg";

  // Phase boundaries are aligned to backend PHASES; mapped into degrees for the conic-gradient slices
  const mEnd = status ? Math.round((5 / Number(status.cycleLength)) * 360) : 64;
  const fEnd = status
    ? Math.round((13 / Number(status.cycleLength)) * 360)
    : 167;
  const oEnd = status
    ? Math.round((16 / Number(status.cycleLength)) * 360)
    : 206;

  return (
    <div className="card">
      <h2 className="pageTitle cycle">Cycle</h2>

      {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}
      {msg && (
        <div
          className="card"
          style={{ background: "rgba(215,248,215,.55)", marginBottom: 12 }}
        >
          {msg}
        </div>
      )}

      <div className="row2" style={{ alignItems: "stretch" }}>
        {/* Left panel: user inputs that write to cycles collection */}
        <div
          className="card"
          style={{ background: "rgba(255,255,255,.65)", height: "100%" }}
        >
          <h3 style={{ marginTop: 0 }}>Update cycle information</h3>
          <p className="p">
            Set your cycle details so the platform can predict your phase.
          </p>

          <form className="row" onSubmit={onSubmit}>
            <label style={{ fontWeight: 700, marginTop: 20 }}>
              Last period start date
            </label>
            <input
              className="input"
              type="date"
              value={lastPeriodDate}
              onChange={(e) => setLastPeriodDate(e.target.value)}
            />

            <label style={{ fontWeight: 700, marginTop: 20 }}>
              Cycle length (days)
            </label>
            <input
              className="input"
              type="number"
              min="15"
              max="60"
              value={cycleLength}
              onChange={(e) => setCycleLength(e.target.value)}
            />

            <label style={{ fontWeight: 700, marginTop: 20 }}>
              Period length (days)
            </label>
            <input
              className="input"
              type="number"
              min="2"
              max="10"
              value={periodLength}
              onChange={(e) => setPeriodLength(e.target.value)}
            />

            {/* Submit triggers backend validation + upsert */}
            <button
              className="btn"
              style={{
                marginTop: 20,
                width: "calc(100% - 16px)",
                marginLeft: 8,
                marginRight: 8,
              }}
              type="submit"
            >
              Save
            </button>
          </form>
        </div>

        {/* Right panel: server-derived phase information + visual wheel */}
        <div
          className="card"
          style={{ background: "rgba(255,255,255,.65)", height: "100%" }}
        >
          <h3 style={{ marginTop: 0 }}>Current status</h3>

          {status ? (
            <>
              <div
                className="badge big textPurple2 borderPink borderStrong"
                style={{
                  background: "rgba(245, 240, 245, 0.2)",
                  marginBottom: 10,
                  borderRadius: 6,
                }}
              >
                Phase: {status.phase}
              </div>

              {/* CSS variables control the conic gradient segment sizes and dot rotation */}
              <div className="cycleWheelWrap">
                <div
                  className="cycleWheel"
                  style={{
                    "--angle": progressAngle,
                    "--mEnd": `${mEnd}deg`,
                    "--fEnd": `${fEnd}deg`,
                    "--oEnd": `${oEnd}deg`,
                  }}
                >
                  <div className="cycleWheelDot" />
                  <div className="cycleWheelLabel">
                    <div>
                      <div className="big">{status.phase}</div>
                      <div className="small">
                        Day {status.cycleDay} of {status.cycleLength}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Plain-text summary is useful as an accessible alternative to the visual wheel */}
              <div className="row" style={{ gap: 12, marginTop: 20 }}>
                <div>
                  <b>Cycle day:</b> {status.cycleDay}
                </div>
                <div>
                  <b>Next phase:</b> {status.nextPhase}
                </div>
                <div>
                  <b>Last period:</b> {formatUKDate(status.lastPeriodDate)}
                </div>
                <div>
                  <b>Cycle length:</b> {status.cycleLength} days
                </div>
              </div>
            </>
          ) : (
            <p className="p">
              No cycle data yet. Save your details to see phase predictions.
            </p>
          )}

          {/* Manual refresh re-queries /cycle/status so the UI can update without a full reload */}
          <button
            className="btn"
            style={{
              marginTop: 20,
              width: "calc(100% - 16px)",
              marginLeft: 8,
              marginRight: 8,
            }}
            onClick={loadStatus}
          >
            Refresh status
          </button>
        </div>
      </div>

      {/* Embedded SymptomForm uses compact mode to keep the Cycle page layout tight */}
      <div
        className="card"
        style={{ background: "rgba(255,255,255,.65)", marginTop: 14 }}
      >
        <SymptomForm compact={true} title="Symptom log" />
      </div>
    </div>
  );
}