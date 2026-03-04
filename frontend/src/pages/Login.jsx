import { useState } from "react";
import { apiFetch, setToken } from "../api";
import { Link, useNavigate } from "react-router-dom";
import PublicLayout from "../components/PublicLayout";

// Static asset import is bundled by Vite and referenced by <img src=...>
import logo from "../assets/cyclefit-logo-transparent.png";

export default function Login() {
  // Controlled inputs for credentials
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Error message is populated from backend error payloads (via apiFetch)
  const [err, setErr] = useState("");

  const nav = useNavigate();

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");

    try {
      // POST /auth/login returns { token, userId, email } on success
      const data = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      // Persist token so future apiFetch calls can attach Authorisation header
      setToken(data.token);

      // Navigate to the authenticated area after login
      nav("/dashboard");
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <PublicLayout
      title="Welcome back"
      subtitle="Log in to your cycle-aware fitness dashboard."
      rightSlot={<img src={logo} alt="CycleFit" className="authTitleLogo" />}
    >
      {err && (
        <div className="error" style={{ marginBottom: 12 }}>
          {err}
        </div>
      )}

      {/* Form submission is handled entirely in JS to keep SPA navigation smooth */}
      <form onSubmit={onSubmit} className="row">
        <input
          className="input"
          autoComplete="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          className="input"
          autoComplete="current-password"
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="btn" type="submit">
          Login
        </button>
      </form>

      {/* Link uses client-side routing (no full page reload) */}
      <p className="p" style={{ marginTop: 14 }}>
        New here?{" "}
        <Link to="/register" style={{ color: "var(--primary)" }}>
          Create an account
        </Link>
      </p>
    </PublicLayout>
  );
}