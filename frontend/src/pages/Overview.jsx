import { useEffect, useState } from 'react'
import { useOutletContext, Link } from 'react-router-dom'
import { BarChart3, Users, Video, TrendingUp } from 'lucide-react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from 'recharts'
import api from '../api'
import { Change, money, money2, fmt } from './common'

const demoTrend = [
  { day: 'Mon', views: 4200, engagement: 7.2 }, { day: 'Tue', views: 5100, engagement: 8.1 },
  { day: 'Wed', views: 4800, engagement: 7.8 }, { day: 'Thu', views: 6800, engagement: 9.3 },
  { day: 'Fri', views: 7200, engagement: 10.1 }, { day: 'Sat', views: 8900, engagement: 11.2 },
  { day: 'Sun', views: 9600, engagement: 12.4 }
]
export default function Overview() {
  const { user } = useOutletContext()
  const [summary, setSummary] = useState(null), [content, setContent] = useState([])
  const [kpis, setKpis] = useState(null), [alerts, setAlerts] = useState([])
  useEffect(() => {
    api.get('/kpis').then(r => setKpis(r.data)).catch(() => {})
    api.get('/notifications', { params: { unread_only: true, limit: 3 } }).then(r => setAlerts(r.data)).catch(() => {})
  }, [])
  useEffect(() => {
    Promise.all([api.get('/dashboard/summary'), api.get('/dashboard/content-performance')])
      .then(([s, c]) => { setSummary(s.data); setContent(c.data) })
  }, [])
  if (!summary) return <div className="loading">Loading…</div>
  const cards = [
    { label: 'Total views', value: summary.total_views.toLocaleString(), change: 'Across tracked content', icon: Video },
    { label: 'Total likes', value: summary.total_likes.toLocaleString(), change: 'Audience appreciation', icon: TrendingUp },
    { label: 'Comments', value: summary.total_comments.toLocaleString(), change: 'Community activity', icon: Users },
    { label: 'Avg. engagement', value: `${summary.avg_engagement_rate}%`, change: 'Average per content item', icon: BarChart3 }
  ]
  const kv = (k, v) => v === null || v === undefined ? '—' : k.unit === 'usd' ? (k.key === 'rpm_30d' ? money2(v) : money(v)) : k.unit === 'percent' ? `${v}%` : fmt(v)
  const kpiStrip = kpis && <section className="panel content-panel kpi-strip"><div className="panel-head"><div><h3>Live KPIs</h3><p className="muted">{kpis.period}{kpis.social_modes.includes('demo') ? ' · social data is DEMO' : ''}{kpis.revenue_flags.has_sample ? ' · revenue includes SAMPLE records' : ''}</p></div><Link className="link-btn" to="/kpis">Manage targets</Link></div>
    <div className="kpi-grid kpi-wide">{kpis.kpis.filter(k => ['followers', 'views_30d', 'engagement_rate_30d', 'revenue_30d'].includes(k.key)).map(k => <article className="kpi-card" key={k.key}><div className="kpi-top"><span>{k.label}</span></div><strong>{kv(k, k.value)}</strong><small>{k.change_pct !== null ? <>vs previous <Change value={k.change_pct} /></> : k.status}{k.target ? ` · ${k.status}` : ''}</small></article>)}</div></section>
  const alertPanel = alerts.length > 0 && <section className="panel content-panel"><div className="panel-head"><h3>Recent alerts</h3><Link className="link-btn" to="/notifications">View all</Link></div>{alerts.map(n => <div key={n.id} className={'notif ' + n.severity}><div className="notif-body"><b>{n.title}</b><p>{n.message}</p></div></div>)}</section>
  return <>
<section className="welcome"><div><p className="eyebrow">YOUR PERFORMANCE AT A GLANCE</p><h1>Good to see you, {user.full_name.split(' ')[0]}.</h1><p>Track your content, understand your audience and make informed growth decisions.</p></div><div className="welcome-art">✦</div></section>
    {kpiStrip}{alertPanel}
      <div className="section-heading"><div><h3>Performance snapshot</h3><p className="muted">Key metrics from your connected content workspace</p></div><span className="sample-pill">DEMO DATA</span></div>
      <section className="kpi-grid">{cards.map(({label,value,change,icon:Icon}) => <article className="kpi-card" key={label}><div className="kpi-top"><span>{label}</span><span className="kpi-icon"><Icon size={18}/></span></div><strong>{value}</strong><small>{change}</small></article>)}</section>
      <section className="chart-grid"><article className="panel wide"><div className="panel-head"><div><h3>Views overview</h3><p className="muted">Illustrative weekly trend</p></div><span className="chart-tag">Last 7 days</span></div>
        <div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={demoTrend}><defs><linearGradient id="viewsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7967ed" stopOpacity={0.28}/><stop offset="100%" stopColor="#7967ed" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5"/><XAxis dataKey="day" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false}/><Tooltip/><Area type="monotone" dataKey="views" stroke="#7967ed" strokeWidth={3} fill="url(#viewsFill)"/></AreaChart></ResponsiveContainer></div></article>
        <article className="panel"><div className="panel-head"><div><h3>Engagement trend</h3><p className="muted">Illustrative rate (%)</p></div></div>
          <div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={demoTrend}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5"/><XAxis dataKey="day" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false}/><Tooltip/><Bar dataKey="engagement" fill="#31b99b" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></article></section>
      <section className="panel content-panel"><div className="panel-head"><div><h3>Top content</h3><p className="muted">Sample records from the demo creator account</p></div></div>
        <div className="table-wrap"><table><thead><tr><th>Content</th><th>Platform</th><th>Views</th><th>Likes</th><th>Engagement</th></tr></thead><tbody>{content.map((c,i)=><tr key={i}><td><b>{c.name}</b></td><td><span className="platform">{c.platform}</span></td><td>{c.views.toLocaleString()}</td><td>{c.likes.toLocaleString()}</td><td>{c.engagement_rate}%</td></tr>)}</tbody></table></div>
      </section>
      <p className="footnote">Milestone 1 prototype · Metrics shown are sample data and are not live social-platform measurements.</p>
  </>
}
