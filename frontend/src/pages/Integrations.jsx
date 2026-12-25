import { useEffect, useState, useCallback } from 'react'
import { RefreshCw, Trash2, Plug } from 'lucide-react'
import api from '../api'
import { PLATFORMS, fmt, PCOLOR } from './common'

export default function Integrations() {
  const [platforms, setPlatforms] = useState([]), [overview, setOverview] = useState(null), [logs, setLogs] = useState([])
  const [form, setForm] = useState({ platform: 'YouTube', handle: '', external_id: '', mode: 'demo' })
  const [msg, setMsg] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const load = useCallback(() => Promise.all([api.get('/integrations/platforms'), api.get('/integrations/overview'), api.get('/integrations/sync-logs')])
    .then(([p, o, l]) => { setPlatforms(p.data); setOverview(o.data); setLogs(l.data) }), [])
  useEffect(() => { load() }, [load])
  const info = platforms.find(p => p.platform === form.platform)
  const connected = new Set((overview?.accounts || []).map(a => a.platform))

  async function run(fn, ok) {
    setBusy(true); setErr(''); setMsg('')
    try { const r = await fn(); setMsg(typeof ok === 'function' ? ok(r.data) : ok); await load() }
    catch (e) { setErr(e.response?.data?.detail || 'Request failed') } finally { setBusy(false) }
  }
  const connect = e => { e.preventDefault(); run(() => api.post('/integrations/accounts', { ...form, external_id: form.external_id || null }),
    d => d.sync.status === 'success' ? `${form.platform} connected (${d.account.mode} mode).` : `Connected, but first sync failed: ${d.sync.message}`); setForm({ ...form, handle: '', external_id: '' }) }

  if (!overview) return <div className="loading">Loading…</div>
  return <>
    <div className="topbar page-head"><div><h2>Social accounts</h2><p className="muted">Connect platforms, sync data and manage multi-platform sources</p></div>
      <div className="head-right"><button className="logout" disabled={busy || !overview.accounts.length} onClick={() => run(() => api.post('/integrations/sync-all'), d => `Synced ${d.synced} account(s), ${d.failed} failed.`)}><RefreshCw size={16} /> Sync all</button></div></div>
    <section className="kpi-grid">
      {[['Connected accounts', overview.accounts.length, `${overview.demo_accounts} demo · ${overview.live_accounts} live`], ['Total followers', fmt(overview.total_followers), 'Across platforms'], ['Stored posts', fmt(overview.total_posts), 'Normalised, de-duplicated'], ['Live APIs configured', platforms.filter(p => p.live_configured).length, 'of 5 (set in server .env)']]
        .map(([l, v, n]) => <article className="kpi-card" key={l}><div className="kpi-top"><span>{l}</span></div><strong>{v}</strong><small>{n}</small></article>)}
    </section>
    {msg && <p className="notice">{msg}</p>}{err && <p className="error">{err}</p>}
    <section className="panel content-panel"><div className="panel-head"><h3>Connected accounts</h3></div>
      <div className="table-wrap"><table><thead><tr><th>Platform</th><th>Handle</th><th>Mode</th><th>Status</th><th>Followers</th><th>Posts</th><th>Last sync</th><th></th></tr></thead>
        <tbody>{overview.accounts.map(a => <tr key={a.id}><td><span className="platform" style={{ borderLeft: `3px solid ${PCOLOR[a.platform]}` }}>{a.platform}</span></td><td>{a.handle}</td>
          <td><span className={'badge ' + (a.mode === 'live' ? 'up' : '')}>{a.mode === 'live' ? 'LIVE API' : 'DEMO'}</span></td>
          <td>{a.status === 'error' ? <span className="badge down" title={a.last_error}>error</span> : 'connected'}{a.last_error && <small className="error block">{a.last_error}</small>}</td>
          <td>{fmt(a.followers)}</td><td>{a.stored_posts}</td><td>{a.last_synced_at ? a.last_synced_at.replace('T', ' ').slice(0, 16) + ' UTC' : '—'}</td>
          <td className="actions"><button className="icon-btn" title="Sync now" disabled={busy} onClick={() => run(() => api.post(`/integrations/accounts/${a.id}/sync`), d => d.sync.status === 'success' ? 'Sync complete.' : `Sync failed: ${d.sync.message}`)}><RefreshCw size={15} /></button>
            <button className="icon-btn danger" title="Disconnect and delete stored data" disabled={busy} onClick={() => window.confirm(`Disconnect ${a.platform} and delete its stored data?`) && run(() => api.delete(`/integrations/accounts/${a.id}`), 'Account disconnected.')}><Trash2 size={15} /></button></td></tr>)}
          {!overview.accounts.length && <tr><td colSpan="8" className="muted">No accounts connected yet.</td></tr>}</tbody></table></div></section>
    <section className="chart-grid">
      <article className="panel"><div className="panel-head"><h3>Connect an account</h3></div>
        <form className="inline-form" onSubmit={connect}>
          <label>Platform</label><select value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}>{PLATFORMS.map(p => <option key={p} value={p} disabled={connected.has(p)}>{p}{connected.has(p) ? ' (connected)' : ''}</option>)}</select>
          <label>Handle / display name</label><input value={form.handle} onChange={e => setForm({ ...form, handle: e.target.value })} required />
          <label>Mode</label><select value={form.mode} onChange={e => setForm({ ...form, mode: e.target.value })}><option value="demo">Demo (sample data)</option><option value="live" disabled={!info?.live_configured}>Live API{info?.live_configured ? '' : ' — no credentials on server'}</option></select>
          {form.mode === 'live' && <><label>{info?.id_label}</label><input value={form.external_id} onChange={e => setForm({ ...form, external_id: e.target.value })} required={info?.id_required} /></>}
          <button className="primary full" disabled={busy || connected.has(form.platform)}><Plug size={15} /> Connect</button>
        </form></article>
      <article className="panel"><div className="panel-head"><h3>API availability</h3></div>
        <div className="table-wrap"><table><tbody>{platforms.map(p => <tr key={p.platform}><td><b>{p.platform}</b></td><td><span className={'badge ' + (p.live_configured ? 'up' : '')}>{p.mode_available}</span>
          <small className="muted block">Live provides: {p.provides.join(', ')}.</small><small className="muted block">Not provided: {p.missing.join('; ')}.</small></td></tr>)}</tbody></table></div></article>
    </section>
    <section className="panel content-panel"><div className="panel-head"><h3>Sync history</h3></div>
      <div className="table-wrap"><table><thead><tr><th>Time (UTC)</th><th>Platform</th><th>Mode</th><th>Status</th><th>Records</th><th>Details</th></tr></thead>
        <tbody>{logs.map(l => <tr key={l.id}><td>{l.started_at.replace('T', ' ').slice(0, 16)}</td><td>{l.platform}</td><td>{l.mode}</td><td><span className={'badge ' + (l.status === 'success' ? 'up' : 'down')}>{l.status}</span></td><td>{l.records_processed}</td><td className="muted">{l.message}</td></tr>)}</tbody></table></div></section>
    <p className="footnote">Demo accounts use generated sample data. Live mode only works when API credentials are set in the backend environment.</p>
  </>
}
