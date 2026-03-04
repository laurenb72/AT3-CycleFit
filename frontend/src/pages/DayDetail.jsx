import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../api";
import { formatUKDate } from "../utils/date";
import { startOfWeekMonday, toISODate } from "../utils/week";

export default function DayDetail() {
  // URL param is a date key used by schedules.days[].date (YYYY-MM-DD)
  const { date } = useParams();
  const nav = useNavigate();

  // schedule holds the full week document from GET /schedule?weekStart=...
  const [schedule, setSchedule] = useState(null);

  // day is a single entry within schedule.days[] that matches the route date
  const [day, setDay] = useState(null);

  // workout is loaded from GET /workouts/<id> using day.workoutId
  const [workout, setWorkout] = useState(null);

  // Swap UI state: options list + chosen replacement workoutId
  const [swapOptions, setSwapOptions] = useState([]);
  const [swapWorkoutId, setSwapWorkoutId] = useState("");

  // Reschedule UI state: destination date within the same week schedule
  const [newDate, setNewDate] = useState(date);

  // Feedback and loading flags for async flows
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  // Backend schedule is keyed by Monday weekStart, derived deterministically from the route date
  const weekStartISO = useMemo(() => {
    const d = new Date(date);
    const monday = startOfWeekMonday(d);
    return toISODate(monday);
  }, [date]);

  async function load() {
    setErr("");
    setMsg("");
    setLoading(true);

    try {
      // 1) Pull the schedule for this weekStart to locate the target day entry
      const sched = await apiFetch(`/schedule?weekStart=${weekStartISO}`);
      setSchedule(sched);

      // 2) Find the specific day within the schedule array by date key
      const dayEntry = (sched.days || []).find((x) => x.date === date);
      if (!dayEntry) {
        setDay(null);
        setWorkout(null);
        setErr("No scheduled workout found for this date.");
        setLoading(false);
        return;
      }
      setDay(dayEntry);

      // 3) Load the full workout document (includes instructions)
      const w = await apiFetch(`/workouts/${dayEntry.workoutId}`);
      setWorkout(w.doc ? w.doc : w);

      // 4) Build a simple phase-based query for swap options (client-side rule mapping)
      const phase = dayEntry.phase || sched.generatedFromPhase || "";
      const allowedTypes =
        phase === "Menstrual"
          ? ["mobility", "yoga", "cardio", "strength"]
          : phase === "Follicular"
          ? ["strength", "cardio", "mobility"]
          : phase === "Ovulation"
          ? ["strength", "cardio"]
          : ["strength", "cardio", "mobility", "yoga"];

      // Prefer keeping the same workout type to reduce "surprise" changes in the plan
      const targetType = (w.doc ? w.doc.type : w.type) || null;
      const typeForQuery =
        targetType && allowedTypes.includes(targetType)
          ? targetType
          : allowedTypes[0];

      // Swap list uses the existing /workouts list endpoint with type filtering
      const list = await apiFetch(`/workouts?type=${typeForQuery}`);
      setSwapOptions(list.items || []);
      setSwapWorkoutId("");

      // Keep reschedule input synced to the current route date by default
      setNewDate(date);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Reload any time the route date or derived weekStart changes
    load();
    // eslint-disable-next-line
  }, [date, weekStartISO]);

  async function setStatus(status) {
    setErr("");
    setMsg("");

    try {
      // PUT /schedule/day updates a single day entry and triggers workout log upsert server-side
      await apiFetch("/schedule/day", {
        method: "PUT",
        body: JSON.stringify({ weekStart: weekStartISO, date, status }),
      });

      setMsg(`Marked as ${status} + log saved`);
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function swapWorkout() {
    setErr("");
    setMsg("");

    if (!swapWorkoutId) {
      setErr("Please select a workout to swap to.");
      return;
    }

    try {
      // Swap is implemented as updating workoutId for the same date (status resets to planned)
      await apiFetch("/schedule/day", {
        method: "PUT",
        body: JSON.stringify({
          weekStart: weekStartISO,
          date,
          workoutId: swapWorkoutId,
          status: "planned",
        }),
      });

      setMsg("Workout swapped");
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function reschedule() {
    setErr("");
    setMsg("");

    if (!newDate || newDate === date) {
      setErr("Choose a different date to reschedule to.");
      return;
    }

    try {
      // PUT /schedule/reschedule swaps workoutIds between two dates inside the same schedule document
      await apiFetch("/schedule/reschedule", {
        method: "PUT",
        body: JSON.stringify({
          weekStart: weekStartISO,
          fromDate: date,
          toDate: newDate,
        }),
      });

      setMsg("Rescheduled");

      // Navigate so the UI route matches the newly-selected date context
      nav(`/calendar/day/${newDate}`);
    } catch (e) {
      setErr(e.message);
    }
  }

  if (loading) {
    // Early return prevents rendering actions against null day/workout state
    return (
      <div className="card">
        <h2 className="pageTitle workouts">Workout Detail</h2>
        <p className="p">Loading...</p>
      </div>
    );
  }

  return (
    <div className="card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        {/* Page header and back navigation do not depend on loaded data */}
        <h2 className="pageTitle workouts" style={{ margin: 0 }}>
          Workout Detail
        </h2>
        <button className="btn" onClick={() => nav("/calendar")}>
          ← Back to Calendar
        </button>
      </div>

      {err && (
        <div className="error" style={{ marginTop: 12, marginBottom: 12 }}>
          {err}
        </div>
      )}
      {msg && (
        <div
          className="card"
          style={{
            background: "rgba(215,248,215,.55)",
            marginTop: 12,
            marginBottom: 12,
          }}
        >
          {msg}
        </div>
      )}

      {/* If schedule day entry or workout fetch failed, show a safe empty-state */}
      {!day || !workout ? (
        <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
          <p className="p" style={{ margin: 0 }}>
            No workout found for this day.
          </p>
        </div>
      ) : (
        <>
          {/* Top card shows schedule metadata + workout summary fields */}
          <div
            className="card"
            style={{ background: "rgba(255,255,255,.65)", marginTop: 10, marginBottom: 12 }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 130,
                flexWrap: "wrap",
              }}
            >
              <div>
                <div
                  style={{
                    fontWeight: 900,
                    fontSize: 18,
                    marginBottom: 10,
                  }}
                >
                  {workout.name}
                </div>
                <p className="p">
                  Day: <b>{formatUKDate(date)}</b> (Week start:{" "}
                  <b>{formatUKDate(weekStartISO)}</b>)
                </p>

                {/* These fields come directly from the workout document stored in workouts collection */}
                <div className="p" style={{ margin: "6px 0 0" }}>
                  Type: <b>{workout.type}</b> • Difficulty:{" "}
                  <b>{workout.difficulty}</b> • Duration:{" "}
                  <b>{workout.duration} mins</b>
                </div>
              </div>

              {/* Right-side stack uses schedule day fields for the current plan context */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                  marginLeft: "auto",
                }}
              >
                {day.intensityTarget && (
                  <span
                    className="badge big textIndigo borderPink borderStrong"
                    style={{
                      background: "rgba(245, 240, 245, 0.2)",
                      borderRadius: 6,
                      textAlign: "center",
                      minWidth: 160,
                    }}
                  >
                    {day.intensityTarget} intensity
                  </span>
                )}

                <span
                  className={`tag big textIndigo borderPink borderStrong ${day.status}`}
                  style={{
                    background: "rgba(251, 246, 251, 0.2)",
                    borderRadius: 6,
                    textAlign: "center",
                    minWidth: 120,
                  }}
                >
                  {day.status}
                </span>
              </div>
            </div>
          </div>

          {/* Instructions are stored as an array of strings; ordered list preserves intended sequence */}
          <div
            className="card"
            style={{ background: "rgba(255,255,255,.65)", marginBottom: 12 }}
          >
            <h3 style={{ marginTop: 0 }}>Instructions</h3>
            {Array.isArray(workout.instructions) &&
            workout.instructions.length > 0 ? (
              <ol style={{ marginTop: 0 }}>
                {workout.instructions.map((line, idx) => (
                  <li key={idx} style={{ marginBottom: 6 }}>
                    {line}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="p">No instructions provided.</p>
            )}
          </div>

          {/* Actions update the schedule doc and for completed/skipped create a workout_logs record */}
          <div className="row2">
            <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
              <h3 style={{ marginTop: 0 }}>Update status</h3>
              <p className="p" style={{ marginBottom: 20 }}>
                Update your workout status here.
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: 10,
                  alignItems: "stretch",
                }}
              >
                <button
                  className="btn"
                  style={{ width: "100%", minHeight: 44 }}
                  onClick={() => setStatus("completed")}
                >
                  Mark Completed
                </button>
                <button
                  className="btn danger"
                  style={{ width: "100%", minHeight: 44 }}
                  onClick={() => setStatus("skipped")}
                >
                  Mark Skipped
                </button>
                <button
                  className="btn"
                  style={{ width: "100%", minHeight: 44 }}
                  onClick={() => setStatus("planned")}
                >
                  Reset to Planned
                </button>
                <button
                  className="btn"
                  style={{ width: "100%", minHeight: 44 }}
                  onClick={() => nav("/progress")}
                >
                  View Progress
                </button>
              </div>
            </div>

            <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
              <h3 style={{ marginTop: 0 }}>Swap workout</h3>

              {/* Dropdown binds to swapWorkoutId which is sent to /schedule/day */}
              <select
                className="input"
                value={swapWorkoutId}
                onChange={(e) => setSwapWorkoutId(e.target.value)}
              >
                <option value="">Choose an alternative workout…</option>
                {swapOptions.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.name} ({w.difficulty}, {w.duration}m)
                  </option>
                ))}
              </select>

              <button
                className="btn"
                style={{ marginTop: 20, marginBottom: 10 }}
                onClick={swapWorkout}
              >
                Swap
              </button>

              <p className="p" style={{ marginBottom: 0, marginTop: 8 }}>
                Your choice of workouts has already been filtered for your current phase.
              </p>
            </div>
          </div>

          {/* Reschedule swaps workouts between two dates within the week schedule */}
          <div
            className="card"
            style={{ background: "rgba(255,255,255,.65)", marginTop: 12, minWidth: 700 }}
          >
            <h3 style={{ marginTop: 0 }}>Reschedule</h3>
            <p className="p">
              Dont worry! You can reschedule your workout for a different day that
              suits.<br />
              Select a date and it will swap the workouts between the two days.
            </p>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <input
                className="input"
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                style={{ maxWidth: 220 }}
              />
              <button className="btn" onClick={reschedule}>
                Move to this date
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}