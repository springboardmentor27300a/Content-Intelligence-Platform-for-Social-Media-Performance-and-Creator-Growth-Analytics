import { useState } from 'react'
import { ResponsiveContainer, LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts'
import { useAnalytics, Filters, PageHead, Kpis, Empty, State, fmt, PCOLOR } from './common'

export default function Growth() {
  const [platform, setPlatform] = useState('all'), [days, setDays] = useState(60)
  const g = useAnalytics('growth', platform, days), t = useAnalytics('trends', platform, days)
  const st = State(g) || State(t); if (st) return st
  const s = g.data.summary
  return <>
    <PageHead title="Growth & trends" subtitle="Follower growth, view trends and platform comparison" meta={g.data.meta}><Filters {...{ platform, setPlatform, days, setDays }} daysOptions={[30, 60, 90]} /></PageHead>
    {!s ? <Empty /> : <>
      <Kpis items={[
        { label: 'Followers now', value: fmt(s.end_followers), note: `${s.period_days} day window` },
        { label: 'Net gain', value: `${s.net_gain >= 0 ? '+' : ''}${fmt(s.net_gain)}`, note: `${s.growth_pct}% growth` },
        { label: 'Avg daily gain', value: fmt(s.avg_daily_gain), note: 'Followers per day' },
        { label: 'View trend', value: t.data.trend.direction, note: t.data.trend.views_change_pct === null ? 'Needs 4+ weeks of posts' : `${t.data.trend.views_change_pct > 0 ? '+' : ''}${t.data.trend.views_change_pct}% first vs second half` },
      ]} />
      {t.data.insights.length > 0 && <section className="panel content-panel"><h3>Trend insights</h3><ul className="insights">{t.data.insights.map(i => <li key={i}>{i}</li>)}</ul></section>}
      <section className="chart-grid">
        <article className="panel wide"><div className="panel-head"><div><h3>Follower growth</h3><p className="muted">{platform === 'all' ? 'Total followers across platforms' : platform}</p></div></div>
          <div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={g.data.series}><defs><linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7967ed" stopOpacity={0.28} /><stop offset="100%" stopColor="#7967ed" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" /><XAxis dataKey="date" tickFormatter={d => d.slice(5)} axisLine={false} tickLine={false} /><YAxis domain={['auto', 'auto']} axisLine={false} tickLine={false} /><Tooltip /><Area type="monotone" dataKey="followers" stroke="#7967ed" strokeWidth={3} fill="url(#gf)" /></AreaChart></ResponsiveContainer></div></article>
        <article className="panel"><div className="panel-head"><div><h3>Weekly growth</h3><p className="muted">Net new followers</p></div></div>
          <div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={g.data.weekly}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" /><XAxis dataKey="week_start" tickFormatter={d => d.slice(5)} axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="net_new" fill="#31b99b" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></article>
      </section>
      {platform === 'all' && <section className="panel content-panel"><div className="panel-head"><h3>Followers by platform</h3></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={g.data.series}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" /><XAxis dataKey="date" tickFormatter={d => d.slice(5)} axisLine={false} tickLine={false} /><YAxis domain={['auto', 'auto']} axisLine={false} tickLine={false} /><Tooltip /><Legend />{g.data.by_platform.map(p => <Line key={p.platform} type="monotone" dataKey={p.platform} stroke={PCOLOR[p.platform]} strokeWidth={2} dot={false} />)}</LineChart></ResponsiveContainer></div></section>}
      <section className="chart-grid">
        <article className="panel wide"><div className="panel-head"><div><h3>Weekly views trend</h3><p className="muted">Views of content published each week</p></div></div>
          <div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={t.data.weekly}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" /><XAxis dataKey="week_start" tickFormatter={d => d.slice(5)} axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip /><Area type="monotone" dataKey="views" stroke="#f59e0b" fill="#f59e0b22" strokeWidth={2.5} /></AreaChart></ResponsiveContainer></div></article>
        <article className="panel"><div className="panel-head"><div><h3>Best weekday</h3><p className="muted">Avg engagement rate (%)</p></div></div>
          <div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={t.data.weekday}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" /><XAxis dataKey="day" tickFormatter={d => d.slice(0, 3)} axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="avg_engagement_rate" fill="#7967ed" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></article>
      </section>
      <section className="panel content-panel"><div className="panel-head"><div><h3>Platform comparison</h3><p className="muted">Side-by-side performance</p></div></div>
        <div className="table-wrap"><table><thead><tr><th>Platform</th><th>Data</th><th>Followers</th><th>Growth</th><th>Posts</th><th>Views</th><th>Avg views/post</th><th>Engagement</th></tr></thead>
          <tbody>{t.data.platform_comparison.map(p => <tr key={p.platform}><td><b>{p.platform}</b></td><td><span className="platform">{p.mode}</span></td><td>{fmt(p.followers)}</td><td>{p.follower_growth_pct === null ? '—' : `${p.follower_growth_pct}%`}</td><td>{p.posts}</td><td>{fmt(p.views)}</td><td>{fmt(p.avg_views_per_post)}</td><td>{p.engagement_rate}%</td></tr>)}</tbody></table></div></section>
      <p className="footnote">Trend direction is a least-squares slope over weekly views; it describes past data and is not a forecast.</p>
    </>}
  </>
}
