import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BarChart3, LockKeyhole } from "lucide-react";
import { useAuth } from "../auth/AuthContext";

const roles = [
  ["creator", "Creator"],
  ["agency", "Agency"],
  ["marketing_team", "Marketing Team"],
  ["administrator", "Administrator"]
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "", role: "creator" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(form.email, form.password, form.role);
      navigate("/dashboard");
    } catch (err) {
      const detail = err.response?.data?.detail;
      const message = Array.isArray(detail)
        ? detail.map((item) => item.msg || "Invalid input").join(", ")
        : (typeof detail === "string" ? detail : "");
      setError(message || (err.code === "ERR_NETWORK"
        ? "Cannot reach CreatorIQ API. Make sure the backend is running on port 8000."
        : "Sign-in failed. Check the email, password and selected role."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo"><span className="brand-mark">C</span><span>CreatorIQ</span></div>
        <div className="auth-icon"><BarChart3 size={25}/></div>
        <h1>Welcome back</h1>
        <p className="muted">Sign in to your analytics workspace.</p>
        <form onSubmit={handleSubmit} className="form-stack">
          <label>Email address<input type="email" required value={form.email} onChange={e => setForm({...form, email:e.target.value})} placeholder="you@example.com"/></label>
          <label>Password<input type="password" required value={form.password} onChange={e => setForm({...form, password:e.target.value})} placeholder="Enter your password"/></label>
          <label>Login as
            <select value={form.role} onChange={e => setForm({...form, role:e.target.value})}>
              {roles.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          {error && <div className="error-message">{error}</div>}
          <button className="primary-button" disabled={busy}>{busy ? "Signing in…" : "Sign in"} <LockKeyhole size={16}/></button>
        </form>
        <p className="auth-footer">New creator? <Link to="/register">Create a creator account</Link></p>
        <p className="security-note">Your selected role is checked against your account on the server.</p>
      </div>
    </div>
  );
}
