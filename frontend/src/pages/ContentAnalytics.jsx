import { useState } from 'react'
import { ResponsiveContainer, ComposedChart, Line, Bar, BarChart, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts'
import { useAnalytics, Filters, PageHead, Kpis, Empty, State, fmt, PCOLOR } from './common'

export default function ContentAnalytics() {
  const [platform, setPlatform] = useState('all'), [days, setDays] = useState(30)
  const { data, error } = useAnalytics('engagement', platform, days)
  const st = State({ data, error }); if (st) return st
  const t = data.totals
  return <>
    <PageHead title="Content analytics" subtitle="Engagement tracking across your connected platforms" meta={data.meta}><Filters {...{ platform, setPlatform, days, setDays }} /></PageHead>
    {t.posts === 0 ? <Empty /> : <>
      <Kpis items={[
        { label: 'Posts tracked', value: fmt(t.posts), note: `Last ${days} days` },
        { label: 'Views', value: fmt(t.views), note: `Reach: ${fmt(t.reach)}` },
        { label: 'Interactions', value: fmt(t.interactions), note: 'Likes + comments + shares + saves' },
        { label: 'Engagement rate', value: `${t.engagement_rate}%`, note: `Avg per post ${t.avg_post_engagement_rate}%` },
      ]} />
      <section className="chart-grid">
        <article className="panel wide"><div className="panel-head"><div><h3>Engagement over time</h3><p className="muted">Views (bars) and engagement rate % (line) by publish date</p></div></div>
          <div className="chart"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={data.daily}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" /><XAxis dataKey="date" tickFormatter={d => d.slice(5)} axisLine={false} tickLine={false} /><YAxis yAxisId="l" axisLine={false} tickLine={false} /><YAxis yAxisId="r" orientation="right" axisLine={false} tickLine={false} unit="%" /><Tooltip /><Legend />
            <Bar yAxisId="l" dataKey="views" fill="#cfc8fa" radius={[4, 4, 0, 0]} /><Line yAxisId="r" type="monotone" dataKey="engagement_rate" name="engagement %" stroke="#7967ed" strokeWidth={2.5} dot={false} /></ComposedChart></ResponsiveContainer></div></article>
        <article className="panel"><div className="panel-head"><div><h3>Engagement by platform</h3><p className="muted">Avg engagement rate per post (%)</p></div></div>
          <div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.by_platform}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" /><XAxis dataKey="platform" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="engagement_rate" fill="#31b99b" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></article>
      </section>
      <section className="panel content-panel"><div className="panel-head"><div><h3>Engagement by content type</h3><p className="muted">Which formats earn the most engagement</p></div></div>
        <div className="table-wrap"><table><thead><tr><th>Type</th><th>Posts</th><th>Avg engagement</th></tr></thead><tbody>{data.by_content_type.map(x => <tr key={x.type}><td><b>{x.type}</b></td><td>{x.posts}</td><td>{x.engagement_rate}%</td></tr>)}</tbody></table></div></section>
      <PostTable title="Top-performing content" sub="Ranked by engagement rate" rows={data.top_content} />
      {data.lowest_content.length > 0 && <PostTable title="Lowest-performing content" sub="Candidates to learn from or retire" rows={data.lowest_content} />}
      <p className="footnote">Engagement rate = (likes + comments + shares + saves) ÷ views (falls back to reach, then followers, when views are unavailable). {!data.reach_available && 'Reach is not provided by the connected platform APIs.'}</p>
    </>}
  </>
}

function PostTable({ title, sub, rows }) {
  return <section className="panel content-panel"><div className="panel-head"><div><h3>{title}</h3><p className="muted">{sub}</p></div></div>
    <div className="table-wrap"><table><thead><tr><th>Content</th><th>Platform</th><th>Published</th><th>Views</th><th>Likes</th><th>Comments</th><th>Shares</th><th>Engagement</th><th>vs avg</th></tr></thead>
      <tbody>{rows.map(p => <tr key={p.id}><td><b>{p.title}</b><br /><small className="muted">{p.post_type}</small></td><td><span className="platform" style={{ borderLeft: `3px solid ${PCOLOR[p.platform]}` }}>{p.platform}</span></td><td>{p.published_at.slice(0, 10)}</td><td>{fmt(p.views)}</td><td>{fmt(p.likes)}</td><td>{fmt(p.comments)}</td><td>{fmt(p.shares)}</td><td>{p.engagement_rate}%</td>
        <td><span className={'badge ' + (p.performance === 'Above average' ? 'up' : p.performance === 'Below average' ? 'down' : '')}>{p.performance}</span></td></tr>)}</tbody></table></div></section>
}
