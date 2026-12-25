import { useCallback, useEffect, useState } from 'react'
import { FileText, FileSpreadsheet, Eye } from 'lucide-react'
import api from '../api'
import { downloadFile } from './common'

const TYPES = [['revenue', 'Revenue report'], ['audience', 'Audience report'], ['engagement', 'Engagement report'], ['content', 'Content performance report']]
const f = v => typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString() : v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })) : (v ?? '')
export default function Reports() {
  const [type, setType] = useState('revenue'), [days, setDays] = useState(30), [doc, setDoc] = useState(null), [hist, setHist] = useState([]), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const loadHist = useCallback(() => api.get('/reports/history').then(r => setHist(r.data)), [])
  useEffect(() => { loadHist() }, [loadHist])
  const preview = async () => { setBusy(true); setErr(''); try { setDoc((await api.post('/reports/generate', { report_type: type, days })).data); loadHist() } catch (e) { setErr('Could not generate the report.') } finally { setBusy(false) } }
  const dl = async fmt => { setBusy(true); setErr(''); try { await downloadFile('/reports/export', { report_type: type, format: fmt, days }, `creatoriq_${type}_report_${days}d.${fmt}`); loadHist() } catch (e) { setErr('Export failed.') } finally { setBusy(false) } }
  return <>
    <div className="topbar page-head"><div><h2>Reports & export</h2><p className="muted">Generate reports from your analytics and revenue data, then export to PDF or Excel</p></div></div>
    <section className="panel content-panel"><div className="report-controls">
      <div><label>Report</label><select value={type} onChange={e => { setType(e.target.value); setDoc(null) }}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
      <div><label>Period</label><select value={days} onChange={e => { setDays(Number(e.target.value)); setDoc(null) }}>{[7, 30, 60, 90, 180, 365].map(d => <option key={d} value={d}>Last {d} days</option>)}</select></div>
      <button className="logout" disabled={busy} onClick={preview}><Eye size={16} /> Generate preview</button>
      <button className="primary" disabled={busy} onClick={() => dl('pdf')}><FileText size={16} /> Download PDF</button>
      <button className="primary alt" disabled={busy} onClick={() => dl('xlsx')}><FileSpreadsheet size={16} /> Download Excel</button></div>
      {err && <p className="error">{err}</p>}</section>
    {doc && <section className="panel content-panel"><div className="panel-head"><div><h3>{doc.title}</h3><p className="muted">Last {doc.days} days · generated {doc.generated_at}</p></div></div>
      {doc.notes.map(n => <p className="notice sample-note" key={n}>{n}</p>)}
      {doc.sections.map(s => <div key={s.title} className="report-sec"><h4>{s.title}</h4>
        {s.rows.length ? <div className="table-wrap"><table><thead><tr>{s.columns.map(c => <th key={c}>{c}</th>)}</tr></thead><tbody>{s.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{f(v)}</td>)}</tr>)}</tbody></table></div> : <p className="muted">No data available.</p>}</div>)}</section>}
    <section className="panel content-panel"><div className="panel-head"><h3>Report history</h3></div>
      <div className="table-wrap"><table><thead><tr><th>Time (UTC)</th><th>Report</th><th>Period</th><th>Action</th></tr></thead><tbody>{hist.map(h => <tr key={h.id}><td>{h.created_at.replace('T', ' ').slice(0, 16)}</td><td>{h.title}</td><td>{h.period_days} days</td><td><span className="badge">{h.format === 'preview' ? 'preview' : h.format.toUpperCase() + ' export'}</span></td></tr>)}
        {!hist.length && <tr><td colSpan="4" className="muted">No reports generated yet.</td></tr>}</tbody></table></div></section>
  </>
}
