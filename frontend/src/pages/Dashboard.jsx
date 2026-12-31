import {InsightArea,spreadSingle} from "../components/InsightArea";
import { useEffect, useState } from "react";
import { Activity, Eye, Users, Heart, RefreshCw, ArrowUpRight } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Link } from "react-router-dom";

const fmt = v => Number(v || 0).toLocaleString("en-IN");
export default function Dashboard() {
  const { user } = useAuth();
  if (user?.role !== "creator") return <RoleDashboard user={user} />;
  return <CreatorDashboard user={user} />;
}

function RoleDashboard({ user }) {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/dashboard/summary")
      .then(response => setSummary(response.data))
      .catch(err => setError(err.response?.data?.detail || "Unable to load this workspace."));
  }, []);
  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return <div className="center-message">Loading your workspace…</div>;
  const admin = user?.role === "administrator";
  const agency = user?.role === "agency";
  return <>
    <div className="page-heading">
      <div><p className="eyebrow">{admin ? "PLATFORM CONTROL" : agency ? "CREATOR PARTNERSHIPS" : "CAMPAIGN OPERATIONS"}</p>
        <h1>{summary.title}</h1><p className="muted">{summary.description}</p></div>
      <span className="date-pill">{user?.name} · {user?.role?.replace("_", " ")}</span>
    </div>
    <div className="metric-grid">
      {(summary.metrics || []).map((metric) => <div className="metric-card" key={metric.label}>
        <div className="metric-top"><span>{metric.label}</span></div>
        <div className="metric-value">{Number(metric.value || 0).toLocaleString("en-IN")}</div>
        <div className="metric-sub">Current database count</div>
      </div>)}
    </div>
    <div className="content-grid">
      <section className="panel">
        <div className="panel-heading"><div><h2>Your workspace</h2><p className="muted">Tools available for your account role.</p></div></div>
        <div className="module-list">
          {(summary.sections || []).map((section, index) => <div className="module-item" key={section}>
            <span className="module-number">{String(index + 1).padStart(2, "0")}</span><span>{section}</span>
          </div>)}
        </div>
        {admin ? <Link className="primary-button role-action-link" to="/admin/users">Open user management</Link>
          : <Link className="primary-button role-action-link" to="/workspace">{agency ? "Manage creator partnerships" : "Open campaign workspace"}</Link>}
      </section>
      <section className="panel">
        <div className="panel-heading"><div><h2>Workspace access</h2><p className="muted">Your account is signed in with role-based permissions.</p></div></div>
        <p className="small-note">Records created in this workspace are saved to PostgreSQL and are visible only to the account that created them. Administrators can review user accounts and assigned roles.</p>
      </section>
    </div>
  </>;
}

function CreatorDashboard({ user }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    try { const response = await api.get("/analytics/overview"); setData(response.data); setError(""); }
    catch (err) { setError(err.response?.data?.detail || "Could not load live analytics."); }
  }
  useEffect(() => { load(); const timer = setInterval(load, 60000); return () => clearInterval(timer); }, []);
  async function sync() {
    setBusy(true); setError("");
    try { await api.post("/analytics/sync"); await load(); }
    catch (err) { setError(err.response?.data?.detail || "Sync failed. Check your connected account and API key."); }
    finally { setBusy(false); }
  }
  if (error && !data) return <div className="error-message">{error}</div>;
  if (!data) return <div className="center-message">Loading CreatorIQ…</div>;
  const m = data.metrics || {};
  const cards = [
    ["Total views", m.views, Eye, "Views returned by connected APIs"],
    ["Likes", m.likes, Heart, "Public / authorized likes"],
    ["Comments", m.comments, Activity, "Comments returned by APIs"],
    ["Followers / subscribers", data.metric_availability?.followers ? m.followers : "—", Users, "Combined visible platform follower counts"]
  ];
  const trend = spreadSingle(data.growth || []);
  return <>
    <div className="page-heading">
      <div><p className="eyebrow">CREATOR INTELLIGENCE</p><h1>Creator overview</h1>
      <p className="muted">Your connected platform performance, based on the latest records fetched by CreatorIQ.</p></div>
      <span className="date-pill">{data.source_summary || "Waiting for sync"}</span>
    </div>
    <div className="analytics-actions">
      <button className="primary-button" disabled={busy} onClick={sync}><RefreshCw size={15}/> {busy ? "Syncing…" : "Sync connected APIs"}</button>
    </div>
    {error && <div className="error-message">{error}</div>}
    <div className="metric-grid">{cards.map(([label,value,Icon,sub])=><div className="metric-card" key={label}>
      <div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={18}/></span></div>
      <div className="metric-value">{value === "—" ? "—" : fmt(value)}</div><div className="metric-sub">{sub}</div>
    </div>)}</div>
    <div className="content-grid">
      <section className="panel chart-panel">
        <div className="panel-heading"><div><h2>Performance over time</h2><p className="muted">Monthly views from synced content records; a single point uses an illustrative curve, not measured daily data</p></div><span className="panel-tag">{data.source_summary}</span></div>
        <div className="chart-wrap"><InsightArea data={trend}/></div>
      </section>
      <section className="panel">
        <div className="panel-heading"><div><h2>Data integrity</h2><p className="muted">What these numbers represent</p></div></div>
        <div className="module-list">
          <div className="module-item"><span className="module-number">01</span><span>Live records take priority over demo records</span><ArrowUpRight size={16}/></div>
          <div className="module-item"><span className="module-number">02</span><span>Unavailable platform metrics are not invented</span><ArrowUpRight size={16}/></div>
          <div className="module-item"><span className="module-number">03</span><span>Use Social media accounts to review sync status</span><ArrowUpRight size={16}/></div>
        </div>
        <p className="small-note">A public YouTube API key provides public video statistics. Private channel analytics such as watch time and audience demographics need channel-owner OAuth authorization.</p>
      </section>
    </div>
    <div className="notice-strip"><Activity size={18}/><span>Signed in as <strong>{user?.role?.replace("_"," ")}</strong>. Dashboard figures are sourced from your synced records, not a fixed sample chart.</span></div>
  </>;
}
