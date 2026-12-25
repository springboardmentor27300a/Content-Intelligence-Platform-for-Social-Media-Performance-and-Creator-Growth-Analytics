import { useCallback, useEffect, useState } from 'react'
import { Trash2, RefreshCw, CheckCheck } from 'lucide-react'
import api from '../api'

const CATS = ['all', 'performance', 'engagement', 'revenue', 'system']
export default function Notifications() {
  const [items, setItems] = useState(null), [rules, setRules] = useState([]), [cat, setCat] = useState('all'), [msg, setMsg] = useState(''), [err, setErr] = useState('')
  const load = useCallback(() => Promise.all([api.get('/notifications', { params: { category: cat === 'all' ? undefined : cat, limit: 100 } }), api.get('/notifications/rules')])
    .then(([n, r]) => { setItems(n.data); setRules(r.data) }).catch(() => setErr('Failed to load notifications')), [cat])
  useEffect(() => { load() }, [load])
  const run = async (fn, ok) => { setErr(''); try { const r = await fn(); setMsg(typeof ok === 'function' ? ok(r.data) : ok); await load(); window.dispatchEvent(new Event('notifications-changed')) } catch (e) { const d = e.response?.data?.detail; setErr(Array.isArray(d) ? d.map(x => x.msg).join('; ') : d || 'Request failed') } }
  if (!items) return err ? <p className="error">{err}</p> : <div className="loading">Loading…</div>
  return <>
    <div className="topbar page-head"><div><h2>Notifications & alerts</h2><p className="muted">Performance, engagement and revenue updates</p></div>
      <div className="head-right"><button className="logout" onClick={() => run(() => api.post('/notifications/evaluate'), d => `Alert check complete: ${d.created} new alert(s).`)}><RefreshCw size={16} /> Check now</button>
        <button className="logout" onClick={() => run(() => api.post('/notifications/read-all'), 'All marked as read.')}><CheckCheck size={16} /> Mark all read</button></div></div>
    {msg && <p className="notice">{msg}</p>}{err && <p className="error">{err}</p>}
    <div className="filters tabs">{CATS.map(c => <button key={c} className={'tab' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}</div>
    <section className="panel content-panel notif-list">{items.map(n => <div key={n.id} className={'notif ' + n.severity + (n.is_read ? ' read' : '')}>
      <div className="notif-body"><div><b>{n.title}</b> <span className="badge">{n.category}</span></div><p>{n.message}</p><small className="muted">{n.created_at.replace('T', ' ').slice(0, 16)} UTC</small></div>
      <div className="actions">{!n.is_read && <button className="icon-btn" title="Mark as read" onClick={() => run(() => api.post(`/notifications/${n.id}/read`), 'Marked as read.')}><CheckCheck size={15} /></button>}
        <button className="icon-btn danger" title="Delete" onClick={() => run(() => api.delete(`/notifications/${n.id}`), 'Notification deleted.')}><Trash2 size={15} /></button></div></div>)}
      {!items.length && <p className="muted empty">No notifications. Use "Check now" to evaluate your alert rules.</p>}</section>
    <section className="panel content-panel"><div className="panel-head"><div><h3>Alert rules</h3><p className="muted">Turn alerts on or off and set thresholds</p></div></div>
      <div className="table-wrap"><table><thead><tr><th>Rule</th><th>Category</th><th>Condition</th><th>Threshold</th><th>Enabled</th></tr></thead><tbody>{rules.map(r => <RuleRow key={r.rule_type} r={r} run={run} />)}</tbody></table></div></section>
  </>
}

function RuleRow({ r, run }) {
  const [v, setV] = useState(r.threshold)
  useEffect(() => setV(r.threshold), [r.threshold])
  return <tr><td><b>{r.label}</b><br /><small className="muted">{r.description}</small></td><td><span className="badge">{r.category}</span></td><td className="muted">{r.unit}</td>
    <td><input className="mini" type="number" min="0.01" step="any" value={v} onChange={e => setV(e.target.value)} onBlur={() => Number(v) > 0 && Number(v) !== r.threshold && run(() => api.put(`/notifications/rules/${r.rule_type}`, { threshold: Number(v) }), 'Threshold saved.')} /></td>
    <td><input type="checkbox" checked={r.enabled} onChange={e => run(() => api.put(`/notifications/rules/${r.rule_type}`, { enabled: e.target.checked }), 'Rule updated.')} /></td></tr>
}
