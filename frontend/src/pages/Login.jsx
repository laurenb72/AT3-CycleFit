import { useState } from "react";
import { apiFetch, setToken } from "../api";
import { Link, useNavigate } from "react-router-dom";
import PublicLayout from "../components/PublicLayout";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const nav = useNavigate();

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");
    try {
      const data = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setToken(data.token);
      nav("/dashboard");
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <PublicLayout title="Welcome back" subtitle="Log in to your cycle-aware fitness dashboard.">
      {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}

      <form onSubmit={onSubmit} className="row">
        <input className="input" autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="input" autoComplete="current-password" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn" type="submit">Login</button>
      </form>

      <p className="p" style={{ marginTop: 14 }}>
        New here? <Link to="/register" style={{ color: "var(--primary)" }}>Create an account</Link>
      </p>
    </PublicLayout>
  );
}
