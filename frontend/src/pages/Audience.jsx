import { useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts'
import { useAnalytics, Filters, PageHead, Kpis, Empty, State, fmt, COLORS } from './common'

const Donut = ({ title, data }) => <article className="panel"><div className="panel-head"><h3>{title}</h3></div>
  <div className="chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2}>{data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip formatter={v => `${v}%`} /><Legend /></PieChart></ResponsiveContainer></div></article>

export default function Audience() {
  const [platform, setPlatform] = useState('all'), [days, setDays] = useState(30)
  const { data, error } = useAnalytics('audience', platform, days)
  const st = State({ data, error }); if (st) return st
  const e = data.engagement
  return <>
    <PageHead title="Audience insights" subtitle="Demographics, activity and reach" meta={data.meta}><Filters {...{ platform, setPlatform, days, setDays }} /></PageHead>
    {!data.meta.has_accounts ? <Empty /> : <>
      <Kpis items={[
        { label: 'Total followers', value: fmt(data.total_followers), note: 'Across selected platforms' },
        { label: 'Engagement rate', value: `${e.engagement_rate}%`, note: `${fmt(e.interactions)} interactions` },
        { label: 'Reach', value: fmt(e.reach), note: e.reach === null ? 'Not provided by connected APIs' : 'Sum of post reach' },
        { label: 'Impressions', value: fmt(e.impressions), note: e.impressions === null ? 'Not provided by connected APIs' : 'Sum of post impressions' },
      ]} />
      {data.insights.length > 0 && <section className="panel content-panel"><h3>Insights</h3><ul className="insights">{data.insights.map(i => <li key={i}>{i}</li>)}</ul></section>}
      {data.age.length === 0 ? <Empty>No audience demographics available for the selected platform(s). {data.accounts_without_demographics.length > 0 && `Not provided for: ${data.accounts_without_demographics.join(', ')}.`}</Empty> : <>
        <section className="chart-grid three">
          <article className="panel"><div className="panel-head"><h3>Age distribution</h3></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.age}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" /><XAxis dataKey="name" axisLine={false} tickLine={false} /><YAxis unit="%" axisLine={false} tickLine={false} /><Tooltip formatter={v => `${v}%`} /><Bar dataKey="value" fill="#7967ed" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></article>
          <Donut title="Gender distribution" data={data.gender} />
          <Donut title="Device usage" data={data.device} />
        </section>
        <section className="chart-grid">
          <article className="panel wide"><div className="panel-head"><div><h3>Active hours</h3><p className="muted">Audience activity index by hour of day</p></div></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data.active_hours}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" /><XAxis dataKey="label" interval={2} axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip /><Area type="monotone" dataKey="activity" stroke="#31b99b" strokeWidth={2.5} fill="#31b99b22" /></AreaChart></ResponsiveContainer></div></article>
          <article className="panel"><div className="panel-head"><h3>Top locations</h3></div><div className="table-wrap"><table><tbody>{data.geo.map(g => <tr key={g.name}><td>{g.name}</td><td style={{ width: '55%' }}><div className="bar"><span style={{ width: `${g.value}%` }} /></div></td><td>{g.value}%</td></tr>)}</tbody></table></div></article>
        </section></>}
      {data.impressions_daily.length > 0 && <section className="panel content-panel"><div className="panel-head"><h3>Impressions tracking</h3></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data.impressions_daily}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" /><XAxis dataKey="date" tickFormatter={d => d.slice(5)} axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip /><Area type="monotone" dataKey="impressions" stroke="#7967ed" fill="#7967ed22" strokeWidth={2.5} /></AreaChart></ResponsiveContainer></div></section>}
      <p className="footnote">Demographics are {data.demographics_source.includes('demo') ? 'DEMO sample data (not real audience data)' : 'from connected platform APIs'}. Multi-platform values are follower-weighted averages.</p>
    </>}
  </>
}
