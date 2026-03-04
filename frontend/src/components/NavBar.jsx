import { NavLink, useNavigate } from "react-router-dom";
import { setToken } from "../api";

// Static asset import so Vite can fingerprint + bundle the image correctly
import logo from "../assets/cyclefit-logo-transparent.png";

// React Router passes { isActive } into style callbacks for NavLink
const linkStyle = ({ isActive }) => ({
  padding: "10px 12px",
  borderRadius: 14,
  // Active link uses a translucent tint to visually indicate current route
  background: isActive ? "rgba(122,92,255,.14)" : "transparent",
  // Border appears only for active route to create a subtle "pill" effect
  border: isActive ? "1px solid rgba(122,92,255,.20)" : "1px solid transparent",
});

export default function NavBar() {
  // Programmatic navigation after logout
  const nav = useNavigate();

  function logout() {
    // Clear token in both app state helper + browser storage
    setToken("");
    localStorage.removeItem("token");

    // Redirect back to the public login route
    nav("/login");
  }

  return (
    <div style={{ position: "static" }}>
      <div className="container">
        <div
          className="card"
          style={{
            padding: 20,
            borderRadius: 26,
            // Flex layout splits: brand (left) / nav links (middle) / logout (right)
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* Brand image is purely presentational; text label is handled elsewhere in UI */}
            <img
              src={logo}
              alt="CycleFit"
              style={{
                height: 60,
                width: "auto",
                display: "block",
                borderRadius: 12,
              }}
            />
          </div>

          <div
            style={{
              // Wrap ensures links don't overflow on smaller widths
              display: "flex",
              flexWrap: "wrap",
              gap: 14,
              rowGap: 10,
              justifyContent: "center",
            }}
          >
            {/* NavLink auto-applies active state based on current URL */}
            <NavLink to="/dashboard" style={linkStyle}>
              Dashboard
            </NavLink>
            <NavLink to="/profile" style={linkStyle}>
              Profile
            </NavLink>
            <NavLink to="/cycle" style={linkStyle}>
              Cycle
            </NavLink>
            <NavLink to="/calendar" style={linkStyle}>
              Calendar
            </NavLink>
            <NavLink to="/progress" style={linkStyle}>
              Progress
            </NavLink>
            <NavLink to="/workouts" style={linkStyle}>
              Workouts
            </NavLink>
            <NavLink to="/learning" style={linkStyle}>
              Learning
            </NavLink>
          </div>

          {/* Logout is a UI action (clears auth) rather than a route change */}
          <button className="btn danger" onClick={logout}>
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}