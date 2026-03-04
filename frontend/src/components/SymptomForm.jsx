import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { formatUKDate } from "../utils/date";

// Static symptom catalogue used to render checkbox inputs
const SYMPTOMS = [
  "cramps",
  "bloating",
  "headache",
  "fatigue",
  "acne",
  "sore breasts",
  "cravings",
];

export default function SymptomForm({ compact = false, title = "Symptoms" }) {
  // Normalise to YYYY-MM-DD (matches backend validators and query params)
  const todayISO = new Date().toISOString().slice(0, 10);

  // Form state mirrors the payload shape sent to PUT /symptoms
  const [date, setDate] = useState(todayISO);
  const [selected, setSelected] = useState([]);
  const [mood, setMood] = useState("okay");
  const [energy, setEnergy] = useState(3);
  const [sleepHours, setSleepHours] = useState(7);
  const [notes, setNotes] = useState("");

  // UI feedback state (success/info/error + loading flags)
  const [loadedMsg, setLoadedMsg] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  function toggleSymptom(sym) {
    // Functional update avoids stale reads when multiple clicks happen quickly
    setSelected((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  }

  async function loadLogForDate(d) {
    // Clear messages so the UI reflects only the latest request outcome
    setErr("");
    setMsg("");
    setLoadedMsg("");
    setLoading(true);

    try {
      // GET /symptoms?date=YYYY-MM-DD returns the saved document for that day
      const log = await apiFetch(`/symptoms?date=${d}`);

      // Populate controls with persisted values (fallback to defaults for missing fields)
      setSelected(log.symptoms || []);
      setMood(log.mood || "okay");
      setEnergy(log.energy ?? 3);
      setSleepHours(log.sleepHours ?? 7);
      setNotes(log.notes || "");

      setLoadedMsg(`Loaded saved log for ${formatUKDate(d)}`);
    } catch (e) {
      // If no record exists, reset to defaults so the form is still usable
      setSelected([]);
      setMood("okay");
      setEnergy(3);
      setSleepHours(7);
      setNotes("");

      // 404 (“not found”) is expected when the user hasn't logged for that date yet
      if (!String(e.message).toLowerCase().includes("not found")) {
        setErr(e.message);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Date acts as the primary key for symptom logs in the backend
    loadLogForDate(date);
    // eslint-disable-next-line
  }, [date]);

  async function save(e) {
    e.preventDefault();

    // Prevent mixing messages from a previous save/load sequence
    setErr("");
    setMsg("");
    setLoadedMsg("");

    try {
      // PUT /symptoms performs an upsert (update if exists, insert if not)
      await apiFetch("/symptoms", {
        method: "PUT",
        body: JSON.stringify({
          date,
          symptoms: selected,
          mood,
          energy: Number(energy),
          sleepHours: Number(sleepHours),
          notes,
        }),
      });

      setMsg(`Saved symptom log for ${formatUKDate(date)}`);

      // Reload ensures UI matches the canonical saved document
      await loadLogForDate(date);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div className={compact ? "" : "card"}>
      {/* Non-compact mode provides full page context; compact mode is used as an embedded widget */}
      {!compact && (
        <>
          <h2 className="pageTitle cycle">{title}</h2>
          <p className="p">
            Log how you feel each day to track patterns across your cycle.
          </p>
        </>
      )}

      {compact && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <h3 className="sectionTitle cycle" style={{ margin: 0 }}>
            {title}
          </h3>

          {/* Badge is purely informational; it does not affect behaviour */}
          <div
            className="badge big textPurple2 borderPink borderStrong"
            style={{
              background: "rgba(244, 238, 245, 0.2)",
              marginBottom: 10,
              borderRadius: 6,
            }}
          >
            Quick daily log
          </div>
        </div>
      )}

      {/* Feedback blocks render conditionally so layout stays clean when idle */}
      {err && (
        <div className="error" style={{ marginBottom: 12 }}>
          {err}
        </div>
      )}
      {msg && (
        <div
          className="card"
          style={{ background: "rgba(215,248,215,.55)", marginBottom: 12 }}
        >
          {msg}
        </div>
      )}
      {loadedMsg && (
        <div
          className="card"
          style={{ background: "rgba(255,255,255,.65)", marginBottom: 12 }}
        >
          {loadedMsg}
        </div>
      )}

      {/* Form submission triggers save() which upserts into symptom_logs */}
      <form
        onSubmit={save}
        className="row"
        style={{ gap: 14, marginTop: compact ? 12 : 0 }}
      >
        <div>
          <label style={{ fontWeight: 700, marginRight: 20 }}>Date</label>
          <input
            className="input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{ maxWidth: 240 }}
          />
        </div>

        <div>
          <label
            style={{
              fontWeight: 700,
              display: "block",
              marginTop: 10,
              marginBottom: 10,
            }}
          >
            Symptoms
          </label>

          {/* Checkbox group is generated from SYMPTOMS so UI and data options stay in sync */}
          <div className="row2">
            {SYMPTOMS.map((sym) => (
              <label
                key={sym}
                className="card"
                style={{ background: "rgba(255,255,255,.65)", padding: 12 }}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(sym)}
                  onChange={() => toggleSymptom(sym)}
                  style={{ marginRight: 10 }}
                />
                {sym}
              </label>
            ))}
          </div>
        </div>

        <div>
          <label style={{ fontWeight: 700, marginTop: 20 }}>Mood</label>
          <select
            className="input"
            style={{ marginTop: 10, marginBottom: 10 }}
            value={mood}
            onChange={(e) => setMood(e.target.value)}
          >
            <option value="good">Good</option>
            <option value="okay">Okay</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div>
          {/* Range slider stores a 1..5 value; it shows live in a badge */}
          <label style={{ fontWeight: 700 }}>
            Energy: <span className="badge">{energy}/5</span>
          </label>
          <input
            type="range"
            min="1"
            max="5"
            value={energy}
            onChange={(e) => setEnergy(e.target.value)}
            style={{ width: "100%", marginTop: 20 }}
          />
        </div>

        <div>
          {/* Backend validator accepts 0..24 (float), so the input permits half-hour steps */}
          <label style={{ fontWeight: 700, marginRight: 20 }}>Sleep hours</label>
          <input
            className="input"
            type="number"
            min="0"
            max="24"
            step="0.5"
            value={sleepHours}
            onChange={(e) => setSleepHours(e.target.value)}
            style={{ maxWidth: 80 }}
          />
        </div>

        <div>
          <label style={{ fontWeight: 700 }}>Notes</label>
          <textarea
            className="input"
            style={{ marginTop: 10 }}
            rows="4"
            placeholder="Optional notes (cravings, pain level, stress, etc.)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {/* Button reuses loading flag so the user can't spam requests mid-flight */}
        <button className="btn" type="submit" disabled={loading}>
          {loading ? "Loading..." : "Save Log"}
        </button>
      </form>
    </div>
  );
}