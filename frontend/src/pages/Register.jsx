import { useState } from "react";
import { apiFetch } from "../api";
import { Link, useNavigate } from "react-router-dom";
import PublicLayout from "../components/PublicLayout";

// Bundled image asset for consistent branding on auth screens
import logo from "../assets/cyclefit-logo-transparent.png";

export default function Register() {
  // Controlled fields map directly to backend registration payload
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Backend error messages are surfaced here (e.g. duplicate email)
  const [err, setErr] = useState("");

  const nav = useNavigate();

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");

    try {
      // POST /auth/register creates a user; login is a separate step in this MVP
      await apiFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      // Redirect to login so the user can authenticate and receive a JWT
      nav("/login");
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <PublicLayout
      title="Create your account"
      subtitle="Start tracking your cycle and tailoring training."
      rightSlot={<img src={logo} alt="CycleFit" className="authTitleLogo" />}
    >
      {err && (
        <div className="error" style={{ marginBottom: 12 }}>
          {err}
        </div>
      )}

      {/* Uses SPA submission to avoid full-page reload */}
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
          autoComplete="new-password"
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="btn" type="submit">
          Sign up
        </button>
      </form>

      {/* Client-side navigation to login route */}
      <p className="p" style={{ marginTop: 14 }}>
        Already have an account?{" "}
        <Link to="/login" style={{ color: "var(--primary)" }}>
          Log in
        </Link>
      </p>
    </PublicLayout>
  );
}