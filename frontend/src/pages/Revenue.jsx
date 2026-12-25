import { useCallback, useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts'
import api from '../api'
import { PLATFORMS, PCOLOR, SOURCES, SCOLOR, money, money2, Kpis, Change, SampleBanner } from './common'

export default function Revenue() {
  const [days, setDays] = useState(90), [gran, setGran] = useState('monthly')
  const [sum, setSum] = useState(null), [trend, setTrend] = useState(null), [entries, setEntries] = useState([]), [deals, setDeals] = useState([])
  const [err, setErr] = useState(''), [msg, setMsg] = useState('')
  const blank = { source: 'Ad Revenue', platform: '', title: '', amount: '', earned_on: new Date().toISOString().slice(0, 10), status: 'received', deal_id: '' }
  const [form, setForm] = useState(blank)
  const load = useCallback(() => Promise.all([api.get('/revenue/summary', { params: { days } }), api.get('/revenue/trends', { params: { granularity: gran, periods: 12 } }),
    api.get('/revenue/entries', { params: { days: 3650, limit: 25 } }), api.get('/sponsorships')])
    .then(([s, t, e, d]) => { setSum(s.data); setTrend(t.data); setEntries(e.data); setDeals(d.data.deals) })
    .catch(e => setErr(e.response?.data?.detail || 'Failed to load revenue data')), [days, gran])
  useEffect(() => { load() }, [load])
  const act = async (fn, ok) => { setErr(''); setMsg(''); try { await fn(); setMsg(ok); await load() } catch (e) { const d = e.response?.data?.detail; setErr(Array.isArray(d) ? d.map(x => x.msg).join('; ') : d || 'Request failed') } }
  const add = e => { e.preventDefault(); act(() => api.post('/revenue/entries', { ...form, amount: Number(form.amount), platform: form.platform || null, deal_id: form.deal_id ? Number(form.deal_id) : null }), 'Revenue entry added.').then(() => setForm(blank)) }
  if (!sum || !trend) return err ? <p className="error">{err}</p> : <div className="loading">Loading…</div>
  const pieData = sum.by_source.filter(x => x.amount > 0).map(x => ({ name: x.source, value: x.amount }))
  return <>
    <div className="topbar page-head"><div><h2>Revenue analytics</h2><p className="muted">Earnings by source, platform and period (USD)</p></div>
      <div className="head-right"><select value={days} onChange={e => setDays(Number(e.target.value))}>{[30, 90, 180, 365].map(d => <option key={d} value={d}>Last {d} days</option>)}</select></div></div>
    <SampleBanner flags={sum.flags} onRemove={() => window.confirm('Delete all sample revenue records and deals?') && act(() => api.delete('/revenue/sample'), 'Sample data removed.')} />
    {msg && <p className="notice">{msg}</p>}{err && <p className="error">{err}</p>}
    <Kpis items={[
      { label: 'Total revenue', value: money(sum.total), note: <>vs previous period <Change value={sum.change_pct} /></> },
      { label: 'Received', value: money(sum.received), note: 'Cleared payments' },
      { label: 'Pending', value: money(sum.pending), note: `${sum.pending_count} entr${sum.pending_count === 1 ? 'y' : 'ies'} awaiting payment` },
      { label: 'Revenue per 1,000 views', value: money2(sum.revenue_per_1k_views), note: sum.revenue_per_1k_views === null ? 'Needs views and revenue in period' : `${sum.views_in_period.toLocaleString()} views` },
    ]} />
    <section className="chart-grid">
      <article className="panel wide"><div className="panel-head"><div><h3>{gran === 'monthly' ? 'Monthly' : 'Yearly'} revenue trend</h3><p className="muted">Stacked by revenue source</p></div>
        <select value={gran} onChange={e => setGran(e.target.value)}><option value="monthly">Monthly (12 months)</option><option value="yearly">Yearly</option></select></div>
        <div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={trend.series}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" /><XAxis dataKey="period" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} tickFormatter={v => '$' + v / 1000 + 'k'} /><Tooltip formatter={v => money2(v)} /><Legend />
          {SOURCES.map(s => <Bar key={s} dataKey={s} stackId="a" fill={SCOLOR[s]} />)}</BarChart></ResponsiveContainer></div></article>
      <article className="panel"><div className="panel-head"><div><h3>Revenue by source</h3><p className="muted">Last {days} days</p></div></div>
        <div className="chart">{pieData.length ? <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>{pieData.map(d => <Cell key={d.name} fill={SCOLOR[d.name]} />)}</Pie><Tooltip formatter={v => money2(v)} /><Legend /></PieChart></ResponsiveContainer> : <p className="muted">No revenue in this period.</p>}</div></article>
    </section>
    <section className="chart-grid">
      <article className="panel wide"><div className="panel-head"><div><h3>{gran === 'monthly' ? 'Month-over-month total' : 'Year-over-year total'}</h3><p className="muted">{trend.best_month ? `Best month: ${trend.best_month} · Average ${money(trend.average_monthly)}/month` : 'Total revenue per period'}</p></div></div>
        <div className="chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={trend.series}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" /><XAxis dataKey="period" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} tickFormatter={v => '$' + v / 1000 + 'k'} /><Tooltip formatter={v => money2(v)} /><Line type="monotone" dataKey="total" stroke="#7967ed" strokeWidth={3} dot /></LineChart></ResponsiveContainer></div></article>
      <article className="panel"><div className="panel-head"><h3>Revenue by platform</h3></div><div className="table-wrap"><table><tbody>{sum.by_platform.map(p => <tr key={p.platform}><td><span className="platform" style={{ borderLeft: `3px solid ${PCOLOR[p.platform] || '#999'}` }}>{p.platform}</span></td><td>{money2(p.amount)}</td></tr>)}{!sum.by_platform.length && <tr><td className="muted">No data</td></tr>}</tbody></table></div></article>
    </section>
    <section className="chart-grid">
      <article className="panel"><div className="panel-head"><h3>Add revenue entry</h3></div>
        <form className="inline-form" onSubmit={add}>
          <label>Source</label><select value={form.source} onChange={e => setForm({ ...form, source: e.target.value })}>{SOURCES.map(s => <option key={s}>{s}</option>)}</select>
          <label>Platform (optional)</label><select value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}><option value="">Not platform-specific</option>{PLATFORMS.map(p => <option key={p}>{p}</option>)}</select>
          <label>Description</label><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required maxLength={200} />
          <label>Amount (USD)</label><input type="number" min="0.01" step="0.01" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required />
          <label>Date earned</label><input type="date" max={new Date().toISOString().slice(0, 10)} value={form.earned_on} onChange={e => setForm({ ...form, earned_on: e.target.value })} required />
          <label>Status</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}><option value="received">Received</option><option value="pending">Pending</option></select>
          <label>Sponsorship deal (optional)</label><select value={form.deal_id} onChange={e => setForm({ ...form, deal_id: e.target.value })}><option value="">None</option>{deals.map(d => <option key={d.id} value={d.id}>{d.brand} – {d.title}</option>)}</select>
          <button className="primary full">Add entry</button></form></article>
      <article className="panel wide"><div className="panel-head"><h3>Recent entries</h3></div>
        <div className="table-wrap"><table><thead><tr><th>Date</th><th>Source</th><th>Description</th><th>Amount</th><th>Status</th><th></th></tr></thead>
          <tbody>{entries.map(e => <tr key={e.id}><td>{e.earned_on}</td><td><span className="platform" style={{ borderLeft: `3px solid ${SCOLOR[e.source]}` }}>{e.source}</span></td><td>{e.title}{e.is_sample && <span className="badge sample"> SAMPLE</span>}</td><td>{money2(e.amount)}</td><td><span className={'badge ' + (e.status === 'received' ? 'up' : '')}>{e.status}</span></td>
            <td><button className="icon-btn danger" title="Delete entry" onClick={() => window.confirm('Delete this entry?') && act(() => api.delete(`/revenue/entries/${e.id}`), 'Entry deleted.')}><Trash2 size={15} /></button></td></tr>)}
            {!entries.length && <tr><td colSpan="6" className="muted">No revenue entries yet. Add your first entry.</td></tr>}</tbody></table></div></article>
    </section>
  </>
}
