// frontend/src/pages/Workouts.jsx
import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../api";
import { formatUKDate } from "../utils/date";
import { startOfWeekMonday, toISODate } from "../utils/week";

const PHASES = ["Menstrual", "Follicular", "Ovulation", "Luteal"];

function badgeClassForDifficulty(d) {
  // Convert difficulty to a CSS class so styling stays declarative in JSX
  const v = String(d || "").toLowerCase();
  if (v === "low") return "badge low";
  if (v === "high") return "badge high";
  return "badge moderate";
}

function titleCase(s) {
  // Normalises backend values (usually lower-case) to a UI-friendly label
  const v = String(s || "").toLowerCase();
  if (!v) return "";
  return v.charAt(0).toUpperCase() + v.slice(1);
}

function formatType(t) {
  return titleCase(t);
}

// Client-side phase heuristic used for grouping (MVP: does not require phaseTags in DB)
function phaseMatchesWorkout(phase, w) {
  const type = String(w.type || "").toLowerCase();
  const diff = String(w.difficulty || "").toLowerCase();

  if (phase === "Menstrual") return diff === "low" || type === "mobility" || type === "yoga";
  if (phase === "Follicular") return diff !== "low" && (type === "strength" || type === "cardio" || type === "mobility");
  if (phase === "Ovulation") return diff === "high" || (type === "strength" && diff !== "low") || (type === "cardio" && diff !== "low");
  // Luteal tends to avoid the highest intensity in this simple rule set
  return diff !== "high" && (type === "strength" || type === "cardio" || type === "mobility" || type === "yoga");
}

function getThisMondayISO() {
  // Schedules are keyed by Monday weekStart, so defaults to the current week
  const monday = startOfWeekMonday(new Date());
  return toISODate(monday);
}

export default function Workouts() {
  // Workout library list payload from GET /workouts
  const [items, setItems] = useState([]);

  // Page request state
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  // Filter controls map directly to backend query params
  const [type, setType] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [durationMax, setDurationMax] = useState("all");

  // Drawer state: open toggles overlay; selectedId drives detail fetch
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState(null);

  // Detail request state is separate from list request state
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailErr, setDetailErr] = useState("");

  // Add-to-calendar state uses schedule endpoints to write into a given week/day slot
  const [weekStart, setWeekStart] = useState(getThisMondayISO());
  const [schedule, setSchedule] = useState(null);
  const [dayDate, setDayDate] = useState("");
  const [addMsg, setAddMsg] = useState("");
  const [addErr, setAddErr] = useState("");
  const [adding, setAdding] = useState(false);

  async function load() {
    setErr("");
    setLoading(true);

    try {
      // Only include params that are not "all" to keep the URL minimal
      const params = new URLSearchParams();
      if (type !== "all") params.set("type", type);
      if (difficulty !== "all") params.set("difficulty", difficulty);
      if (durationMax !== "all") params.set("durationMax", durationMax);

      const qs = params.toString();
      const res = await apiFetch(`/workouts${qs ? `?${qs}` : ""}`);
      setItems(res.items || []);
    } catch (e) {
      setErr(e.message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Re-run list fetch when any filter changes
    load();
    // eslint-disable-next-line
  }, [type, difficulty, durationMax]);

  const grouped = useMemo(() => {
    // Build a phase -> workouts[] mapping for the UI columns/sections
    const base = items || [];
    const out = {};
    for (const p of PHASES) out[p] = [];
    for (const w of base) {
      for (const p of PHASES) {
        if (phaseMatchesWorkout(p, w)) out[p].push(w);
      }
    }
    return out;
  }, [items]);

  async function loadScheduleForWeek(ws) {
    setAddErr("");
    setAddMsg("");
    setSchedule(null);
    setDayDate("");

    try {
      // GET /schedule returns a week doc with days[] used to populate the day dropdown
      const sched = await apiFetch(`/schedule?weekStart=${ws}`);
      setSchedule(sched);

      // Default selection chooses first day entry for convenience
      const first = (sched.days || [])[0]?.date;
      if (first) setDayDate(first);
    } catch (e) {
      setAddErr(e.message);
      setSchedule(null);
      setDayDate("");
    }
  }

  async function openWorkout(id) {
    // Opening the drawer sets up a clean state before requesting detail + schedule
    setOpen(true);
    setSelectedId(id);
    setDetail(null);
    setDetailErr("");
    setDetailLoading(true);

    // Reset add-to-calendar feedback when switching workouts
    setAddMsg("");
    setAddErr("");
    setAdding(false);

    try {
      // GET /workouts/:id returns full workout doc including instructions
      const w = await apiFetch(`/workouts/${id}`);
      setDetail(w.doc ? w.doc : w);

      // Preload schedule so the user can immediately add to a day
      await loadScheduleForWeek(weekStart);
    } catch (e) {
      setDetailErr(e.message);
    } finally {
      setDetailLoading(false);
    }
  }

  function closeDrawer() {
    // Closing clears selection so next open starts from a neutral state
    setOpen(false);
    setSelectedId("");
    setDetail(null);
    setDetailErr("");
    setDetailLoading(false);
    setAddMsg("");
    setAddErr("");
    setAdding(false);
  }

  async function addToDay() {
    setAddErr("");
    setAddMsg("");

    // Guard clauses prevent sending incomplete payloads to the backend
    if (!detail?._id) return setAddErr("Workout not loaded yet.");
    if (!weekStart) return setAddErr("Choose a week start date.");
    if (!dayDate) return setAddErr("Choose a day to add this workout to.");

    try {
      setAdding(true);

      // PUT /schedule/day writes workoutId into the selected day slot
      await apiFetch("/schedule/day", {
        method: "PUT",
        body: JSON.stringify({
          weekStart,
          date: dayDate,
          workoutId: detail._id,
          status: "planned",
        }),
      });

      setAddMsg(`Added to ${formatUKDate(dayDate)}`);
      await loadScheduleForWeek(weekStart);
    } catch (e) {
      setAddErr(e.message);
    } finally {
      setAdding(false);
    }
  }

  useEffect(() => {
    // Keyboard accessibility: ESC closes the modal overlay
    function onKeyDown(e) {
      if (e.key === "Escape") closeDrawer();
    }
    if (open) window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line
  }, [open]);

  return (
    <div className="card">
      <h2 className="pageTitle workouts">Workouts</h2>
      <p className="p">
        Browse the workout library. You can use the filters to narrow your search. <br />
        In the section below, the workouts are grouped by cycle phase to help you find exactly what your looking for.
      </p>

      {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}

      <div className="card" style={{ background: "rgba(255,255,255,.65)", marginBottom: 14 }}>
        <div className="row2">
          <div className="row">
            <label style={{ fontWeight: 800 }}>Type</label>
            <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="all">All</option>
              <option value="strength">Strength</option>
              <option value="cardio">Cardio</option>
              <option value="mobility">Mobility</option>
              <option value="yoga">Yoga</option>
            </select>
          </div>

          <div className="row">
            <label style={{ fontWeight: 800 }}>Difficulty</label>
            <select className="input" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="all">All</option>
              <option value="low">Low</option>
              <option value="moderate">Moderate</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="row" style={{ gridColumn: "1 / -1" }}>
            <label style={{ fontWeight: 800 }}>Max duration</label>
            <select className="input" value={durationMax} onChange={(e) => setDurationMax(e.target.value)}>
              <option value="all">Any</option>
              <option value="20">20 mins</option>
              <option value="30">30 mins</option>
              <option value="40">40 mins</option>
              <option value="45">45 mins</option>
              <option value="60">60 mins</option>
            </select>
          </div>

          <div style={{ gridColumn: "1 / -1", display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn" onClick={load} disabled={loading}>
              {loading ? "Loading..." : "Refresh"}
            </button>
            <button
              className="btn"
              type="button"
              onClick={() => {
                // Reset filters back to defaults; effect hook triggers reload
                setType("all");
                setDifficulty("all");
                setDurationMax("all");
              }}
            >
              Clear filters
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="p">Loading workouts...</p>
      ) : items.length === 0 ? (
        <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
          <p className="p" style={{ margin: 0 }}>No workouts found.</p>
        </div>
      ) : (
        <div className="row" style={{ gap: 18, flexDirection: "column" }}>
          {PHASES.map((phase) => (
            <div key={phase}>
              <h3 style={{ margin: "6px 0 10px" }}>{phase}</h3>

              {grouped[phase].length === 0 ? (
                <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
                  <p className="p" style={{ margin: 0 }}>No matches for this phase with current filters.</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {grouped[phase].map((w) => (
                    <div
                      key={w._id}
                      className="card dayCard"
                      style={{
                        background: "rgba(255,255,255,.65)",
                        width: "100%",
                        cursor: "pointer",
                      }}
                      role="button"
                      tabIndex={0}
                      onClick={() => openWorkout(w._id)}
                      onKeyDown={(e) => {
                        // Keyboard activation matches click behaviour for accessibility
                        if (e.key === "Enter" || e.key === " ") openWorkout(w._id);
                      }}
                      title="Click to view full workout details"
                    >
                      <div style={{ fontWeight: 900, fontSize: 16, marginBottom: 6 }}>{w.name}</div>

                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                        <span className="badge big" style={{ borderRadius: 6 }}>
                          {formatType(w.type)}
                        </span>
                        <span className={`${badgeClassForDifficulty(w.difficulty)} big`} style={{ borderRadius: 6 }}>
                          {titleCase(w.difficulty)}
                        </span>
                        <span
                          className="badge big borderBlue borderStrong"
                          style={{ borderRadius: 6, background: "rgba(207,234,255,.55)" }}
                        >
                          {w.duration} mins
                        </span>
                      </div>

                      <p className="p" style={{ marginBottom: 0, marginTop: 10 }}>
                        Click to view full instructions + add to your calendar.
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Drawer overlay is conditionally mounted to keep DOM small when closed */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={closeDrawer}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,.22)",
            zIndex: 1000,
          }}
        >
          {/* Stop click bubbling so inside panel clicks don’t close the overlay */}
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "absolute",
              top: 18,
              right: 18,
              bottom: 18,
              width: "min(560px, 92vw)",
              overflow: "auto",
              background: "rgba(255,255,255,.88)",
              borderRadius: 26,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <h2 className="pageTitle workouts" style={{ margin: 0 }}>Workout Details</h2>
              <button className="btn secondary" onClick={closeDrawer}>Close</button>
            </div>

            {detailLoading ? (
              <p className="p" style={{ marginTop: 12 }}>Loading workout…</p>
            ) : detailErr ? (
              <div className="error" style={{ marginTop: 12 }}>{detailErr}</div>
            ) : !detail ? (
              <div className="error" style={{ marginTop: 12 }}>Could not load workout.</div>
            ) : (
              <>
                <div className="card" style={{ background: "rgba(255,255,255,.65)", marginTop: 12 }}>
                  <div style={{ fontWeight: 900, fontSize: 18 }}>{detail.name}</div>

                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginTop: 10 }}>
                    <span className="badge big" style={{ borderRadius: 6 }}>
                      {formatType(detail.type)}
                    </span>
                    <span className={`${badgeClassForDifficulty(detail.difficulty)} big`} style={{ borderRadius: 6 }}>
                      {titleCase(detail.difficulty)}
                    </span>
                    <span
                      className="badge big borderBlue borderStrong"
                      style={{ borderRadius: 6, background: "rgba(207,234,255,.55)" }}
                    >
                      {detail.duration} mins
                    </span>
                  </div>
                </div>

                <div className="card" style={{ background: "rgba(255,255,255,.65)", marginTop: 12 }}>
                  <h3 style={{ marginTop: 0 }}>Instructions</h3>
                  {Array.isArray(detail.instructions) && detail.instructions.length > 0 ? (
                    <ol style={{ marginTop: 0 }}>
                      {detail.instructions.map((line, idx) => (
                        <li key={idx} style={{ marginBottom: 6 }}>{line}</li>
                      ))}
                    </ol>
                  ) : (
                    <p className="p" style={{ marginBottom: 0 }}>No instructions provided.</p>
                  )}
                </div>

                <div className="card" style={{ background: "rgba(255,255,255,.65)", marginTop: 12 }}>
                  <h3 style={{ marginTop: 0 }}>Add to calendar</h3>
                  <p className="p" style={{ marginTop: 0 }}>
                    Choose a week and day to add this workout to your plan.
                  </p>

                  {addErr && <div className="error" style={{ marginBottom: 12 }}>{addErr}</div>}
                  {addMsg && <div className="card" style={{ background: "rgba(215,248,215,.55)", marginBottom: 12 }}>{addMsg}</div>}

                  <div className="row2" style={{ alignItems: "end" }}>
                    <div className="row">
                      <label style={{ fontWeight: 800 }}>Week start (Monday)</label>
                      <input
                        className="input"
                        type="date"
                        value={weekStart}
                        onChange={async (e) => {
                          // Changing weekStart triggers a schedule reload for the dropdown options
                          const v = e.target.value;
                          setWeekStart(v);
                          await loadScheduleForWeek(v);
                        }}
                      />
                    </div>

                    <div className="row">
                      <label style={{ fontWeight: 800 }}>Day</label>
                      <select
                        className="input"
                        value={dayDate}
                        onChange={(e) => setDayDate(e.target.value)}
                        disabled={!schedule}
                      >
                        {!schedule ? (
                          <option value="">No schedule loaded</option>
                        ) : (
                          (schedule.days || []).map((d) => (
                            <option key={d.date} value={d.date}>
                              {formatUKDate(d.date)} • {d.status}
                            </option>
                          ))
                        )}
                      </select>

                      {!schedule && (
                        <p className="p" style={{ marginBottom: 0 }}>
                          There is no schedule saved for this week yet. Generate one on the Calendar page first.
                        </p>
                      )}
                    </div>

                    <div
                      style={{
                        gridColumn: "1 / -1",
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 10,
                        marginTop: 4,
                      }}
                    >
                      <button
                        className="btn"
                        style={{ width: "100%" }}
                        onClick={addToDay}
                        disabled={!schedule || adding}
                      >
                        {adding ? "Adding..." : "Add workout to day"}
                      </button>
                      <button
                        className="btn"
                        style={{ width: "100%" }}
                        onClick={() => loadScheduleForWeek(weekStart)}
                        disabled={adding}
                      >
                        Reload week
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}