import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [goal, setGoal] = useState("strength");
  const [experienceLevel, setExperienceLevel] = useState("beginner");
  const [lifestyle, setLifestyle] = useState("moderate");
  const [err, setErr] = useState("");
  const nav = useNavigate();

  async function loadMe() {
    try {
      const me = await apiFetch("/users/me");
      setUser(me);
      if (me.profile?.goal) setGoal(me.profile.goal);
      if (me.profile?.experienceLevel) setExperienceLevel(me.profile.experienceLevel);
      if (me.profile?.lifestyle) setLifestyle(me.profile.lifestyle);
    } catch (e) {
      // token missing/invalid -> go login
      nav("/login");
    }
  }

  useEffect(() => {
    loadMe();
    // eslint-disable-next-line
  }, []);

  async function saveProfile(e) {
    e.preventDefault();
    setErr("");
    try {
      await apiFetch("/users/profile", {
        method: "PUT",
        body: JSON.stringify({ goal, experienceLevel, lifestyle }),
      });
      await loadMe();
    } catch (e) {
      setErr(e.message);
    }
  }

  if (!user) return <p>Loading...</p>;

  return (
    <div>
      <h2>Dashboard</h2>
      <p>Logged in as: {user.email}</p>

      <h3>Profile setup</h3>
      {err && <p style={{ color: "red" }}>{err}</p>}

      <form onSubmit={saveProfile}>
        <label>
          Goal:
          <select value={goal} onChange={(e) => setGoal(e.target.value)}>
            <option value="fat_loss">Fat loss</option>
            <option value="strength">Strength</option>
            <option value="endurance">Endurance</option>
          </select>
        </label>

        <br />

        <label>
          Experience:
          <select value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>

        <br />

        <label>
          Lifestyle:
          <select value={lifestyle} onChange={(e) => setLifestyle(e.target.value)}>
            <option value="low">Low</option>
            <option value="moderate">Moderate</option>
            <option value="high_activity">High activity</option>
          </select>
        </label>

        <br />
        <button type="submit">Save Profile</button>
      </form>

      <pre>{JSON.stringify(user.profile, null, 2)}</pre>
    </div>
  );
}
