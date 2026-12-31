import { useEffect, useState } from "react";
import { BriefcaseBusiness, Megaphone, Trash2, Plus, RefreshCw } from "lucide-react";
import api from "../api/client";
import { useAuth } from "../auth/AuthContext";

export default function Workspace() {
  const { user } = useAuth();
  const agency = user?.role === "agency";
  const noun = agency ? "partnership" : "campaign";
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title: "", partner_or_platform: "", description: "", budget: "", status: "planned" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const response = await api.get("/workspace/items");
      setItems(response.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load workspace records.");
    }
  }
  useEffect(() => { load(); }, []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/workspace/items", { ...form, budget: Number(form.budget || 0) });
      setForm({ title: "", partner_or_platform: "", description: "", budget: "", status: "planned" });
      await load();
    } catch (err) {
      setError(err.response?.data?.detail || `Unable to save ${noun}.`);
    } finally {
      setBusy(false);
    }
  }
  async function remove(id) {
    try {
      await api.delete(`/workspace/items/${id}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to delete record.");
    }
  }

  return <div>
    <div className="page-heading">
      <div><p className="eyebrow">{agency ? "AGENCY OPERATIONS" : "MARKETING OPERATIONS"}</p>
        <h1>{agency ? "Creator partnerships" : "Campaign workspace"}</h1>
        <p className="muted">{agency ? "Create and track creator partnership records." : "Plan, organize and monitor your marketing campaigns."}</p>
      </div>
      <span className="date-pill">{items.length} {agency ? "partnerships" : "campaigns"}</span>
    </div>

    <section className="panel">
      <div className="panel-heading"><div><h2>{agency ? "Add a creator partnership" : "Create a campaign"}</h2><p className="muted">Records are saved to your account in the connected PostgreSQL database.</p></div>{agency ? <BriefcaseBusiness/> : <Megaphone/>}</div>
      <form className="form-stack workspace-form" onSubmit={submit}>
        <label>{agency ? "Partnership / creator name" : "Campaign name"}
          <input required minLength="2" value={form.title} onChange={e => setForm({...form, title:e.target.value})} placeholder={agency ? "e.g. Creator collaboration" : "e.g. Summer launch campaign"}/>
        </label>
        <label>{agency ? "Creator / brand" : "Platform / channel"}
          <input value={form.partner_or_platform} onChange={e => setForm({...form, partner_or_platform:e.target.value})} placeholder={agency ? "Creator or brand name" : "Instagram, YouTube, Facebook..."}/>
        </label>
        <label>Budget (₹)
          <input type="number" min="0" step="0.01" value={form.budget} onChange={e => setForm({...form, budget:e.target.value})} placeholder="0"/>
        </label>
        <label>Status
          <select value={form.status} onChange={e => setForm({...form, status:e.target.value})}>
            <option value="planned">Planned</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="on_hold">On hold</option>
          </select>
        </label>
        <label className="workspace-description">Notes / objectives
          <textarea rows="3" value={form.description} onChange={e => setForm({...form, description:e.target.value})} placeholder="Add goals, deliverables or notes..."/>
        </label>
        <button className="primary-button" disabled={busy}><Plus size={16}/>{busy ? "Saving..." : `Save ${agency ? "partnership" : "campaign"}`}</button>
      </form>
      {error && <div className="error-message">{error}</div>}
    </section>

    <section className="panel workspace-records">
      <div className="panel-heading"><div><h2>{agency ? "Partnership records" : "Campaign records"}</h2><p className="muted">Your saved {noun} records.</p></div><button className="secondary-button" onClick={load}><RefreshCw size={15}/> Refresh</button></div>
      {items.length === 0 ? <div className="empty-state">No records yet. Add your first {noun} above.</div> :
        <div className="table-scroll"><table><thead><tr><th>Name</th><th>{agency ? "Creator / brand" : "Platform"}</th><th>Budget</th><th>Status</th><th>Notes</th><th>Action</th></tr></thead>
          <tbody>{items.map(item => <tr key={item.id}><td>{item.title}</td><td>{item.partner_or_platform || "—"}</td><td>₹{Number(item.budget || 0).toLocaleString("en-IN")}</td><td><span className="role-chip">{item.status.replace("_", " ")}</span></td><td>{item.description || "—"}</td><td><button className="secondary-button" onClick={() => remove(item.id)} aria-label="Delete record"><Trash2 size={15}/></button></td></tr>)}</tbody>
        </table></div>}
    </section>
  </div>;
}
