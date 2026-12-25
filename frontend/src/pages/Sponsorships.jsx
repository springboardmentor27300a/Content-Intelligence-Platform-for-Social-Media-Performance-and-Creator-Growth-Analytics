import { useCallback, useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import api from '../api'
import { Kpis, money, money2 } from './common'

const STATUSES = ['Proposed', 'Negotiating', 'Active', 'Completed', 'Cancelled']
export default function Sponsorships() {
  const [data, setData] = useState(null), [err, setErr] = useState(''), [msg, setMsg] = useState('')
  const blank = { brand: '', title: '', value: '', status: 'Proposed', start_date: '', end_date: '', deliverables: '' }
  const [form, setForm] = useState(blank)
  const load = useCallback(() => api.get('/sponsorships').then(r => setData(r.data)).catch(e => setErr(e.response?.data?.detail || 'Failed to load')), [])
  useEffect(() => { load() }, [load])
  const act = async (fn, ok) => { setErr(''); setMsg(''); try { await fn(); setMsg(ok); await load(); return true } catch (e) { const d = e.response?.data?.detail; setErr(Array.isArray(d) ? d.map(x => x.msg).join('; ') : d || 'Request failed'); return false } }
  const add = async e => { e.preventDefault(); const ok = await act(() => api.post('/sponsorships', { ...form, value: Number(form.value), start_date: form.start_date || null, end_date: form.end_date || null, deliverables: form.deliverables || null }), 'Deal added.'); if (ok) setForm(blank) }
  if (!data) return err ? <p className="error">{err}</p> : <div className="loading">Loading…</div>
  const s = data.summary
  return <>
    <div className="topbar page-head"><div><h2>Sponsorship tracking</h2><p className="muted">Brand deals, payments received and outstanding balances (USD)</p></div><div className="head-right">{data.has_sample && <span className="sample-pill">SAMPLE DATA</span>}</div></div>
    {msg && <p className="notice">{msg}</p>}{err && <p className="error">{err}</p>}
    <Kpis items={[{ label: 'Active deals', value: s.active_count, note: `${money(s.active_value)} contract value` }, { label: 'Pipeline', value: money(s.pipeline_value), note: 'Proposed + negotiating' },
      { label: 'Received', value: money(s.received_total), note: 'Linked sponsorship payments' }, { label: 'Pending payments', value: money(s.pending_total), note: 'Awaiting payment' }]} />
    <section className="panel content-panel"><div className="panel-head"><h3>Deals</h3></div>
      <div className="table-wrap"><table><thead><tr><th>Brand</th><th>Deal</th><th>Status</th><th>Period</th><th>Value</th><th>Received</th><th>Pending</th><th>Outstanding</th><th></th></tr></thead>
        <tbody>{data.deals.map(d => <tr key={d.id}><td><b>{d.brand}</b>{d.is_sample && <span className="badge sample"> SAMPLE</span>}</td><td>{d.title}</td>
          <td><select value={d.status} onChange={e => act(() => api.put(`/sponsorships/${d.id}`, { brand: d.brand, title: d.title, value: d.value, status: e.target.value, start_date: d.start_date, end_date: d.end_date, deliverables: d.deliverables }), 'Deal updated.')}>{STATUSES.map(x => <option key={x}>{x}</option>)}</select></td>
          <td>{d.start_date || '—'} → {d.end_date || '—'}</td><td>{money2(d.value)}</td><td>{money2(d.received)}</td><td>{money2(d.pending)}</td><td>{money2(d.outstanding)}</td>
          <td><button className="icon-btn danger" title="Delete deal (earnings are kept)" onClick={() => window.confirm('Delete this deal? Linked revenue entries are kept.') && act(() => api.delete(`/sponsorships/${d.id}`), 'Deal deleted.')}><Trash2 size={15} /></button></td></tr>)}
          {!data.deals.length && <tr><td colSpan="9" className="muted">No deals yet.</td></tr>}</tbody></table></div></section>
    <section className="panel content-panel"><div className="panel-head"><h3>Add sponsorship deal</h3></div>
      <form className="deal-form" onSubmit={add}>
        <div><label>Brand</label><input value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} required /></div>
        <div><label>Deal title</label><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></div>
        <div><label>Value (USD)</label><input type="number" min="0" step="0.01" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} required /></div>
        <div><label>Status</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{STATUSES.map(x => <option key={x}>{x}</option>)}</select></div>
        <div><label>Start date</label><input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
        <div><label>End date</label><input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
        <div className="span2"><label>Deliverables</label><input value={form.deliverables} onChange={e => setForm({ ...form, deliverables: e.target.value })} /></div>
        <button className="primary">Add deal</button></form>
      <p className="footnote">Record payments for a deal on the Revenue page by choosing the deal when adding an entry.</p></section>
  </>
}
