import { useEffect, useState } from 'react'
import api from '../api'

export const PLATFORMS = ['YouTube', 'Instagram', 'TikTok', 'Facebook', 'LinkedIn']
export const COLORS = ['#7967ed', '#31b99b', '#f59e0b', '#ef6b7b', '#3b82f6', '#8b5cf6']
export const PCOLOR = { YouTube: '#ef4444', Instagram: '#d946ef', TikTok: '#14b8a6', Facebook: '#3b82f6', LinkedIn: '#0ea5e9' }
export const fmt = v => (v === null || v === undefined) ? '—' : Number(v).toLocaleString()

export function useAnalytics(endpoint, platform, days) {
  const [data, setData] = useState(null), [error, setError] = useState('')
  useEffect(() => {
    setError('')
    api.get(`/analytics/${endpoint}`, { params: { platform: platform === 'all' ? undefined : platform, days } })
      .then(r => setData(r.data)).catch(e => setError(e.response?.data?.detail || 'Failed to load analytics'))
  }, [endpoint, platform, days])
  return { data, error }
}

export function Filters({ platform, setPlatform, days, setDays, daysOptions = [7, 30, 60, 90] }) {
  return <div className="filters">
    <select value={platform} onChange={e => setPlatform(e.target.value)}><option value="all">All platforms</option>{PLATFORMS.map(p => <option key={p}>{p}</option>)}</select>
    <select value={days} onChange={e => setDays(Number(e.target.value))}>{daysOptions.map(d => <option key={d} value={d}>Last {d} days</option>)}</select>
  </div>
}

export function PageHead({ title, subtitle, children, meta }) {
  const demo = meta?.modes?.includes('demo')
  return <><div className="topbar page-head"><div><h2>{title}</h2><p className="muted">{subtitle}</p></div><div className="head-right">{demo && <span className="sample-pill">DEMO DATA</span>}{children}</div></div></>
}

export function Kpis({ items }) {
  return <section className="kpi-grid">{items.map(k => <article className="kpi-card" key={k.label}><div className="kpi-top"><span>{k.label}</span></div><strong>{k.value}</strong><small>{k.note}</small></article>)}</section>
}

export function Empty({ children }) {
  return <div className="panel empty">{children || 'No data yet. Connect a social account in “Social accounts” to start tracking.'}</div>
}

export function State({ data, error }) {
  if (error) return <p className="error">{error}</p>
  if (!data) return <div className="loading">Loading…</div>
  return null
}

// ---- Milestone 3 helpers ----
export const money = v => (v === null || v === undefined) ? '—' : '$' + Number(v).toLocaleString(undefined, { maximumFractionDigits: 0 })
export const money2 = v => (v === null || v === undefined) ? '—' : '$' + Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const SOURCES = ['Sponsorship', 'Ad Revenue', 'Affiliate Marketing', 'Brand Collaboration', 'Subscription']
export const SCOLOR = { 'Sponsorship': '#7967ed', 'Ad Revenue': '#31b99b', 'Affiliate Marketing': '#f59e0b', 'Brand Collaboration': '#ef6b7b', 'Subscription': '#3b82f6' }

export async function downloadFile(path, params, filename) {
  const r = await api.get(path, { params, responseType: 'blob' })
  const url = URL.createObjectURL(r.data)
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove()
  URL.revokeObjectURL(url)
}

export function SampleBanner({ flags, onRemove }) {
  if (!flags?.has_sample) return null
  return <div className="notice sample-note">SAMPLE DATA: {flags.all_sample ? 'all' : `${flags.sample_entries} of ${flags.entries}`} revenue records are sample data for demonstration, not real earnings.
    {onRemove && <button className="link-btn" onClick={onRemove}>Remove sample data</button>}</div>
}

export function Change({ value }) {
  if (value === null || value === undefined) return <span className="muted">—</span>
  return <span className={'badge ' + (value >= 0 ? 'up' : 'down')}>{value >= 0 ? '▲' : '▼'} {Math.abs(value)}%</span>
}
