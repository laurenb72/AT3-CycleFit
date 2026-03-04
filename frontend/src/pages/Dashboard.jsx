import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import dashboard from "../assets/dashboard.jpg";
import dashboard2 from "../assets/dashboard2.jpg";

export default function Dashboard() {
  // Remote data pulled from /users/me, /cycle/status and /workouts/recommendation
  const [me, setMe] = useState(null);
  const [cycleStatus, setCycleStatus] = useState(null);
  const [recommendation, setRecommendation] = useState(null);

  // Single error channel for the page-level load
  const [err, setErr] = useState("");

  async function loadAll() {
    setErr("");

    try {
      // Parallel fetch reduces total load time while keeping each call independent
      const [user, status, rec] = await Promise.all([
        apiFetch("/users/me"),
        apiFetch("/cycle/status").catch(() => null), // cycle may not be configured yet
        apiFetch("/workouts/recommendation").catch(() => null), // depends on cycle data
      ]);

      setMe(user);
      setCycleStatus(status);
      setRecommendation(rec);
    } catch (e) {
      // If /users/me fails, treat the whole dashboard as not loadable
      setErr(e.message);
      setMe(null);
      setCycleStatus(null);
      setRecommendation(null);
    }
  }

  useEffect(() => {
    // Initial data hydration for the dashboard view
    loadAll();
  }, []);

  return (
    <div className="card">
      <h2 className="pageTitle dashboard">Dashboard</h2>
      <p className="p">Your cycle-aware overview.</p>

      {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}

      {/* User card is gated on /users/me, which is required for the rest of the personalised UI */}
      {me ? (
        <div className="card" style={{ background: "rgba(255,255,255,.65)", marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontWeight: 700 }}>{me.email}</div>

              {/* Friendly display name falls back to the email local-part */}
              <div className="p" style={{ margin: 0 }}>
                Welcome back{" "}
                {me?.profile?.firstName || (me?.email ? me.email.split("@")[0] : "")}!
              </div>
            </div>

            {/* Goal is stored under users.profile in Mongo and updated via PUT /users/profile */}
            <div
              className="badge big textPurple2 borderPink borderStrong"
              style={{
                background: "rgba(238, 232, 238, 0.2)",
                marginBottom: 10,
                borderRadius: 6,
              }}
            >
              Your Personal Goal: {me.profile?.goal || "not set"}
            </div>
          </div>
        </div>
      ) : (
        <div className="error" style={{ marginBottom: 12 }}>Could not load your profile.</div>
      )}

      {/* These two cards are optional: they render null-states when backend returns 404 or cycle not set */}
      <div className="row2">
        <div className="card" style={{ background: "rgba(255,255,255,.65)", marginTop: 20 }}>
          <h3 style={{ marginTop: 0 }}>Cycle status</h3>

          {cycleStatus ? (
            <>
              <div
                className="badge big textPurple2 borderPink borderStrong"
                style={{
                  background: "rgba(241, 223, 223, 0.2)",
                  marginBottom: 10,
                  borderRadius: 6,
                }}
              >
                Your Current Phase: {cycleStatus.phase}
              </div>

              <div className="row" style={{ gap: 8 }}>
                <div><b>Cycle day:</b> {cycleStatus.cycleDay}</div>
                <div><b>Next phase:</b> {cycleStatus.nextPhase}</div>
              </div>

              <p className="p" style={{ marginTop: 30 }}>
                Please update your cycle details in the <b>Cycle</b> page if this doesn’t look right.
              </p>
            </>
          ) : (
            <p className="p">
              No cycle data yet. Go to <b>Cycle</b> and add your last period date to see predictions.
            </p>
          )}
        </div>

        <div className="card" style={{ background: "rgba(255, 255, 255, 0.77)", marginTop: 20 }}>
          <h3 style={{ marginTop: 0 }}>Today’s recommendation</h3>

          {recommendation ? (
            <>
              {/* Recommendation is computed server-side using phase rules in /workouts/recommendation */}
              <div
                className="badge big textPurple2 borderPink borderStrong"
                style={{
                  background: "rgba(245, 239, 246, 0.2)",
                  marginBottom: 10,
                  borderRadius: 6,
                }}
              >
                Intensity: {recommendation.recommendedIntensity}
              </div>

              <div className="row" style={{ gap: 8 }}>
                <div><b>Phase:</b> {recommendation.phase}</div>
                <div><b>Workout:</b> {recommendation.recommendedWorkout?.name}</div>
                <div><b>Duration:</b> {recommendation.recommendedWorkout?.duration} mins</div>
              </div>

              <p className="p" style={{ marginTop: 30 }}>
                This is just some guidance, if your feeling stronger or weaker then have a look at the workouts page and make some workout swaps!
              </p>
            </>
          ) : (
            <p className="p">
              Set your cycle first to generate a workout recommendation.
            </p>
          )}
        </div>
      </div>

      {/* Static motivation card: no API dependency */}
      <div className="card" style={{ background: "rgba(255,255,255,.65)", marginTop: 30, marginBottom: 20 }}>
        <div style={{ fontWeight: 900 }}>Today’s reminder 💛</div>
        <p className="p" style={{ marginTop: 10, marginBottom: 0 }}>
          Consistency beats perfection ... a 20 minute session still counts!
        </p>

        {/* Image import resolves at build time via Vite */}
        <div
          style={{
            display: "flex",
            gap: 14,
            marginTop: 20,
            justifyContent: "space-between",
            alignItems: "stretch",
            flexWrap: "wrap",
          }}
        >
          <img
            src={dashboard}
            alt="Motivation 1"
            style={{
              flex: "1 1 260px",
              width: "100%",
              height: 320,
              objectFit: "cover",
              borderRadius: 10,
            }}
          />
          <img
            src={dashboard2}
            alt="Motivation 2"
            style={{
              flex: "1 1 260px",
              width: "100%",
              height: 320,
              objectFit: "cover",
              borderRadius: 10,
            }}
          />
        </div>
      </div>

      {/* Manual refresh replays the same fetch pipeline used on mount */}
      <div style={{ marginTop: 12, display: "flex", gap: 10 }}>
        <button className="btn" onClick={loadAll}>Refresh</button>
      </div>
    </div>
  );
}