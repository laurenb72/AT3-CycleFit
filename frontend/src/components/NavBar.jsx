import { NavLink, useNavigate } from "react-router-dom";
import { setToken } from "../api";

const linkStyle = ({ isActive }) => ({
  padding: "10px 12px",
  borderRadius: 14,
  background: isActive ? "rgba(122,92,255,.14)" : "transparent",
  border: isActive ? "1px solid rgba(122,92,255,.20)" : "1px solid transparent",
});

export default function NavBar() {
  const nav = useNavigate();

  function logout() {
    setToken(""); // clear
    localStorage.removeItem("token");
    nav("/login");
  }

  return (
    <div style={{ position: "sticky", top: 0, zIndex: 50, backdropFilter: "blur(10px)" }}>
      <div className="container">
        <div
          className="card"
          style={{
            padding: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 14,
              background: "linear-gradient(135deg, var(--pink), var(--blue))"
            }} />
            <div>
              <div style={{ fontWeight: 800, letterSpacing: -0.2 }}>CycleFit</div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>Menstrual-aware training</div>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
            <NavLink to="/dashboard" style={linkStyle}>Dashboard</NavLink>
            <NavLink to="/profile" style={linkStyle}>Profile</NavLink>
            <NavLink to="/cycle" style={linkStyle}>Cycle</NavLink>
            <NavLink to="/calendar" style={linkStyle}>Calendar</NavLink>
            <NavLink to="/progress" style={linkStyle}>Progress</NavLink>
            <NavLink to="/workouts" style={linkStyle}>Workouts</NavLink>
            <NavLink to="/learning" style={linkStyle}>Learning</NavLink>
          </div>

          <button className="btn danger" onClick={logout}>Logout</button>
        </div>
      </div>
    </div>
  );
}
