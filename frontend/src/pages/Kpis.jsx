import { useCallback, useEffect, useState } from 'react'
import api from '../api'
import { Change, SampleBanner, money, money2, fmt } from './common'

const show = (k, v) => v === null || v === undefined ? '—' : k.unit === 'usd' ? (k.key === 'rpm_30d' ? money2(v) : money(v)) : k.unit === 'percent' ? `${v}%` : fmt(v)
export default function Kpis() {
  const [data, setData] = useState(null), [err, setErr] = useState(''), [msg, setMsg] = useState(''), [edit, setEdit] = useState({})
  const load = useCallback(() => api.get('/kpis').then(r => setData(r.data)).catch(() => setErr('Failed to load KPIs')), [])
  useEffect(() => { load() }, [load])
  const save = async (k) => { setErr(''); try { await api.put(`/kpis/targets/${k.key}`, { target_value: Number(edit[k.key]) }); setMsg(`${k.label} target saved.`); setEdit({ ...edit, [k.key]: undefined }); load() } catch (e) { setErr('Enter a target greater than zero.') } }
  const clear = async k => { await api.delete(`/kpis/targets/${k.key}`); setMsg(`${k.label} target cleared.`); load() }
  if (!data) return err ? <p className="error">{err}</p> : <div className="loading">Loading…</div>
  return <>
    <div className="topbar page-head"><div><h2>KPI monitoring</h2><p className="muted">{data.period}</p></div><div className="head-right">{data.social_modes.includes('demo') && <span className="sample-pill">DEMO SOCIAL DATA</span>}</div></div>
    <SampleBanner flags={data.revenue_flags} />
    {msg && <p className="notice">{msg}</p>}{err && <p className="error">{err}</p>}
    <section className="kpi-grid kpi-wide">{data.kpis.map(k => <article className="kpi-card" key={k.key}><div className="kpi-top"><span>{k.label}</span></div><strong>{show(k, k.value)}</strong>
      <small>{k.change_pct !== null ? <>vs previous <Change value={k.change_pct} /></> : k.status}</small>
      {k.target && <div className="progress"><div className="bar"><span style={{ width: `${Math.min(k.progress_pct || 0, 100)}%` }} /></div><small>{k.progress_pct}% of {show(k, k.target)} · <b>{k.status}</b></small></div>}</article>)}</section>
    <section className="panel content-panel"><div className="panel-head"><div><h3>Targets</h3><p className="muted">Set a target to track progress on the dashboard</p></div></div>
      <div className="table-wrap"><table><thead><tr><th>KPI</th><th>Current</th><th>Target</th><th>Progress</th><th>Status</th><th></th></tr></thead><tbody>
        {data.kpis.filter(k => k.targetable).map(k => <tr key={k.key}><td><b>{k.label}</b></td><td>{show(k, k.value)}</td>
          <td><input className="mini" type="number" min="0.01" step="any" placeholder={k.target ? String(k.target) : 'Set target'} value={edit[k.key] ?? ''} onChange={e => setEdit({ ...edit, [k.key]: e.target.value })} /></td>
          <td>{k.progress_pct !== null ? `${k.progress_pct}%` : '—'}</td><td><span className={'badge ' + (k.status === 'Target met' || k.status === 'On track' ? 'up' : k.status === 'Behind' ? 'down' : '')}>{k.status}</span></td>
          <td className="actions"><button className="icon-btn" disabled={!edit[k.key]} onClick={() => save(k)}>Save</button>{k.target && <button className="icon-btn danger" onClick={() => clear(k)}>Clear</button>}</td></tr>)}</tbody></table></div></section>
  </>
}
