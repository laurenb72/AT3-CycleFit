import { useState } from "react";
import { apiFetch } from "../api";
import { Link, useNavigate } from "react-router-dom";
import PublicLayout from "../components/PublicLayout";

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const nav = useNavigate();

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");
    try {
      await apiFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      nav("/login");
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <PublicLayout title="Create your account" subtitle="Start tracking your cycle and tailoring training.">
      {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}

      <form onSubmit={onSubmit} className="row">
        <input className="input" autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="input" autoComplete="new-password" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn" type="submit">Sign up</button>
      </form>

      <p className="p" style={{ marginTop: 14 }}>
        Already have an account? <Link to="/login" style={{ color: "var(--primary)" }}>Log in</Link>
      </p>
    </PublicLayout>
  );
}
