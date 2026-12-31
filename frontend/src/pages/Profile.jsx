import { useEffect, useState } from "react";
import api from "../api/client";

export default function Profile() {
  const [form, setForm] = useState({ display_name: "", niche: "", platform: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/profile/me")
      .then(({data}) => setForm({
        display_name: data.display_name || "",
        niche: data.niche || "",
        platform: data.platform || ""
      }))
      .catch(err => setError(err.response?.data?.detail || "Could not load profile."));
  }, []);

  async function save(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await api.put("/profile/me", form);
      setMessage("Profile saved successfully.");
    } catch (err) {
      setError(err.response?.data?.detail || "Could not save profile.");
    }
  }

  return (
    <div className="narrow-page">
      <div className="page-heading"><div><p className="eyebrow">CREATOR ACCOUNT</p><h1>My profile</h1><p className="muted">Add basic information about your creator account.</p></div></div>
      <section className="panel">
        <form className="form-stack" onSubmit={save}>
          <label>Display name<input value={form.display_name} onChange={e => setForm({...form, display_name:e.target.value})}/></label>
          <label>Content niche<input value={form.niche} onChange={e => setForm({...form, niche:e.target.value})} placeholder="e.g. Technology, Beauty, Food"/></label>
          <label>Main platform<input value={form.platform} onChange={e => setForm({...form, platform:e.target.value})} placeholder="e.g. Instagram, YouTube"/></label>
          {message && <div className="success-message">{message}</div>}
          {error && <div className="error-message">{error}</div>}
          <button className="primary-button">Save profile</button>
        </form>
      </section>
    </div>
  );
}
