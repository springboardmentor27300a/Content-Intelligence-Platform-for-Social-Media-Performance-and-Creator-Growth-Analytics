import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(form.name, form.email, form.password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Could not create account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo"><span className="brand-mark">C</span><span>CreatorIQ</span></div>
        <h1>Create your creator account</h1>
        <p className="muted">Register to start exploring your dashboard.</p>
        <form onSubmit={handleSubmit} className="form-stack">
          <label>Full name<input required minLength="2" value={form.name} onChange={e => setForm({...form, name:e.target.value})} placeholder="Your name"/></label>
          <label>Email address<input type="email" required value={form.email} onChange={e => setForm({...form, email:e.target.value})} placeholder="you@example.com"/></label>
          <label>Password<input type="password" required minLength="8" value={form.password} onChange={e => setForm({...form, password:e.target.value})} placeholder="At least 8 characters"/></label>
          <div className="info-message">Public registration creates a Creator account. Other roles are created by an administrator using the backend CLI.</div>
          {error && <div className="error-message">{error}</div>}
          <button className="primary-button" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
        </form>
        <p className="auth-footer">Already registered? <Link to="/login">Sign in</Link></p>
      </div>
    </div>
  );
}
