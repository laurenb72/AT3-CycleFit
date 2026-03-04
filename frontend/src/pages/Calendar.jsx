import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";

// Convert JS Date -> YYYY-MM-DD for backend query params and schedule keys
function toISO(d) {
  return d.toISOString().slice(0, 10);
}

// Normalise a given date to the Monday of its week (backend schedules are keyed by weekStart Monday)
function startOfWeekMonday(d) {
  const x = new Date(d);
  const day = x.getDay(); // 0 Sun, 1 Mon
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
}

// Small helper for walking week-by-week or day-by-day ranges
function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export default function Calendar() {
  // Navigation used to open a specific day detail route
  const nav = useNavigate();

  // FullCalendar expects an array of event objects
  const [events, setEvents] = useState([]);

  // weekStartISO is used when generating a schedule (POST /schedule/generate)
  const [weekStartISO, setWeekStartISO] = useState(toISO(startOfWeekMonday(new Date())));

  // Feedback messages for user actions
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  function dayToEvent(day, schedWeekStart, index) {
    // day is a schedule entry: { date, workoutId, status, intensityTarget, ... }
    const title = day.workoutName || "Workout";
    const intensity = day.intensityTarget || "";
    const status = day.status || "planned";

    // Event id includes weekStart + date + index to keep it stable within the rendered month
    return {
      id: `${schedWeekStart}-${day.date}-${index}`,
      title,
      date: day.date, // all-day event in FullCalendar
      extendedProps: {
        workoutId: day.workoutId,
        status,
        intensity,
      },
    };
  }

  async function loadMonthSchedules(viewStart, viewEnd) {
    setErr("");
    setMsg("");

    // Build a list of Monday weekStart values that overlap the visible month range
    const firstMonday = startOfWeekMonday(viewStart);
    const mondays = [];
    for (let d = new Date(firstMonday); d <= viewEnd; d = addDays(d, 7)) {
      mondays.push(toISO(d));
    }

    const allEvents = [];
    for (const ws of mondays) {
      try {
        // GET /schedule?weekStart=YYYY-MM-DD returns a schedule document for that week
        const sched = await apiFetch(`/schedule?weekStart=${ws}`);

        // Flatten schedule.days[] into calendar events
        (sched.days || []).forEach((day, idx) => {
          allEvents.push(dayToEvent(day, ws, idx));
        });
      } catch (e) {
        // 404 is expected for weeks the user has not generated yet, so it gets ignored
      }
    }

    setEvents(allEvents);
  }

  async function handleDatesSet(arg) {
    // FullCalendar passes the visible range as JS Dates
    await loadMonthSchedules(arg.start, arg.end);
  }

  async function generateThisWeek() {
    setErr("");
    setMsg("");

    try {
      // POST /schedule/generate creates/overwrites the selected week schedule for the user
      await apiFetch("/schedule/generate", {
        method: "POST",
        body: JSON.stringify({ weekStart: weekStartISO }),
      });

      setMsg("Plan generated");

      // Refresh the calendar events after generation
      const today = new Date();
      await loadMonthSchedules(today, addDays(today, 35));
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div className="card">
      <h2 className="pageTitle calendar">Calendar</h2>
      <p className="p">
        View this months workouts planned for you. Click a day for details.
      </p>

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

      {/* Week selector is only used for schedule generation; events still show for all generated weeks */}
      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <div
          className="badge big borderPink borderStrong"
          style={{
            background: "rgba(238, 232, 238, 0.2)",
            borderRadius: 6,
          }}
        >
          Generate week starting (Mon)
        </div>

        <input
          className="input"
          type="date"
          value={weekStartISO}
          onChange={(e) => setWeekStartISO(e.target.value)}
          style={{ maxWidth: 220 }}
        />

        <button className="btn" onClick={generateThisWeek}>
          Generate plan
        </button>
      </div>

      <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
        <FullCalendar
          plugins={[dayGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          height="auto"
          datesSet={handleDatesSet}
          events={events}
          dayMaxEventRows={3}
          eventContent={(info) => {
            // Read custom metadata from extendedProps for compact rendering
            const { intensity, status } = info.event.extendedProps;

            return (
              <div
                style={{
                  padding: "6px 8px",
                  borderRadius: 12,
                  border: "2px solid rgba(0,0,0,.08)",
                  background: "rgba(255,255,255,.85)",
                  fontSize: 12,
                  lineHeight: 1.5,
                }}
              >
                <div style={{ fontWeight: 900 }}>{info.event.title}</div>
                <div style={{ opacity: 1 }}>
                  {intensity} • {status}
                </div>
              </div>
            );
          }}
          dateClick={(arg) => {
            // Clicking a date drills into the detail page which loads schedule + workout info
            nav(`/calendar/day/${arg.dateStr}`);
          }}
        />
      </div>
    </div>
  );
}