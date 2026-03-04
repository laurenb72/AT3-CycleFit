import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../api";
import { formatUKDate } from "../utils/date";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

function isoToday() {
  // Normalise to an ISO date key (YYYY-MM-DD) to match backend query params
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(iso, delta) {
  // Date arithmetic is done in JS Date then converted back to the ISO date key
  const d = new Date(iso);
  d.setDate(d.getDate() + delta);
  return d.toISOString().slice(0, 10);
}

export default function Progress() {
  // rangeDays controls the date window for /progress endpoints
  const [rangeDays, setRangeDays] = useState(7);

  // summary comes from GET /progress/summary and aggregates completed workouts + symptoms
  const [summary, setSummary] = useState(null);

  // series comes from GET /progress/timeseries and is graphed as a line chart
  const [series, setSeries] = useState([]);

  // Shared request state for both endpoints
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  // "to" is stable for the lifetime of the component render tree (initial mount)
  const to = useMemo(() => isoToday(), []);

  // "from" moves backwards based on rangeDays, inclusive window size
  const from = useMemo(() => addDaysISO(to, -(rangeDays - 1)), [to, rangeDays]);

  async function load() {
    setErr("");
    setLoading(true);

    try {
      // Two endpoints: one aggregated summary + one per-day timeseries
      const s = await apiFetch(`/progress/summary?from=${from}&to=${to}`);
      const t = await apiFetch(`/progress/timeseries?from=${from}&to=${to}`);

      setSummary(s);
      setSeries(t.items || []);
    } catch (e) {
      // Any failure clears both datasets to keep UI consistent
      setErr(e.message);
      setSummary(null);
      setSeries([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Re-fetch when the computed date window changes
    load();
    // eslint-disable-next-line
  }, [from, to]);

  // Recharts expects plain arrays of objects; creates a short x-axis label
  const energyData = useMemo(() => {
    return (series || []).map((p) => ({
      ...p,
      dateLabel: formatUKDate(p.date).slice(0, 5), // "dd/mm" extracted from formatted date
      energy: p.energy ?? null, // preserve nulls so gaps render correctly
    }));
  }, [series]);

  // Convert summary buckets into a fixed 3-row dataset so bars always render in the same order
  const intensityData = useMemo(() => {
    const by = summary?.byIntensity || {};
    return [
      { name: "Low", value: by.Low || 0 },
      { name: "Moderate", value: by.Moderate || 0 },
      { name: "High", value: by.High || 0 },
    ];
  }, [summary]);

  // Human-readable top symptom label derived from summary.topSymptoms[0]
  const topSymptom = useMemo(() => {
    const top = summary?.topSymptoms?.[0];
    if (!top) return "—";
    return `${top.symptom} (${top.count})`;
  }, [summary]);

  return (
    <div className="card">
      <h2 className="pageTitle progress">Progress</h2>
      <p className="p">
        Your Progress Range: <b>{formatUKDate(from)}</b> → <b>{formatUKDate(to)}</b>
      </p>

      <div
        className="card"
        style={{
          background: "rgba(255,255,255,.65)",
          marginBottom: 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 18,
          flexWrap: "wrap",
        }}
      >
        {/* Static “motivation” block: not tied to API data */}
        <div style={{ flex: "1 1 320px" }}>
          <div style={{ fontWeight: 900, fontSize: 16 }}>Motivation Matters✨</div>
          <p className="p" style={{ marginTop: 10, marginBottom: 0 }}>
            Even the small steps count! <br />
            Showing up for 10 minutes is better than not showing up at all!
          </p>
        </div>
      </div>

      {/* Range selector updates state which recomputes (from,to) and triggers load() */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 20,
          marginBottom: 12,
          alignItems: "stretch",
        }}
      >
        <button
          className={`btn`}
          onClick={() => setRangeDays(7)}
          style={{ width: "100%", opacity: rangeDays === 7 ? 1 : 0.7 }}
        >
          Last 7 days
        </button>
        <button
          className={`btn`}
          onClick={() => setRangeDays(30)}
          style={{ width: "100%", opacity: rangeDays === 30 ? 1 : 0.7 }}
        >
          Last 30 days
        </button>
        <button className="btn" style={{ width: "100%" }} onClick={load} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}

      {/* Summary cards read directly from the summary payload */}
      <div className="row2" style={{ marginBottom: 12 }}>
        <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
          <div style={{ fontWeight: 800 }}>Workouts Completed</div>
          <div style={{ fontSize: 28, fontWeight: 900 }}>
            {summary?.workoutsCompleted ?? "—"}
          </div>
        </div>

        <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
          <div style={{ fontWeight: 800 }}>Completion Rate</div>
          <div style={{ fontSize: 28, fontWeight: 900 }}>
            {summary ? `${Math.round((summary.completionRate || 0) * 100)}%` : "—"}
          </div>
        </div>

        <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
          <div style={{ fontWeight: 800 }}>Average Energy Levels</div>
          <div style={{ fontSize: 28, fontWeight: 900 }}>
            {summary?.avgEnergy ?? "—"}
          </div>
          <div className="p" style={{ margin: 0 }}>out of 5</div>
        </div>

        <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
          <div style={{ fontWeight: 800 }}>Top Symptom</div>
          <div style={{ fontSize: 18, fontWeight: 900, marginTop: 6 }}>
            {topSymptom}
          </div>
        </div>
      </div>

      {/* Charts use derived datasets to match Recharts expected shape */}
      <div className="row2">
        <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
          <h3 style={{ marginTop: 0 }}>Energy Over Time</h3>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={energyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="dateLabel" />
                <YAxis domain={[1, 5]} allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="energy" strokeWidth={3} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
          <h3 style={{ marginTop: 0 }}>Workouts by Intensity</h3>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={intensityData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* List is rendered only if summary includes topSymptoms; otherwise show a null-state */}
      <div
        className="card"
        style={{
          background: "rgba(255,255,255,.65)",
          marginTop: 12,
          textAlign: "center",
        }}
      >
        <h3 style={{ marginTop: 0 }}>Top Symptoms</h3>

        {summary?.topSymptoms?.length ? (
          <ul style={{ marginTop: 0, listStylePosition: "inside", paddingLeft: 0 }}>
            {summary.topSymptoms.map((s) => (
              <li key={s.symptom} style={{ marginBottom: 6 }}>
                <b>{s.symptom}</b> — {s.count}
              </li>
            ))}
          </ul>
        ) : (
          <p className="p" style={{ margin: 0 }}>No symptom logs in this range yet.</p>
        )}
      </div>
    </div>
  );
}