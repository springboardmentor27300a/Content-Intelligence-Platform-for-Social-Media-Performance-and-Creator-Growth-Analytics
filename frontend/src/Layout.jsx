import { Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { BarChart3, Users, TrendingUp, LogOut, LayoutDashboard, ShieldCheck, Link2, DollarSign, Handshake, Gauge, FileText, Bell } from 'lucide-react'
import api from './api'

const links = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/content', label: 'Content analytics', icon: BarChart3 },
  { to: '/audience', label: 'Audience insights', icon: Users },
  { to: '/growth', label: 'Growth & trends', icon: TrendingUp },
  { to: '/integrations', label: 'Social accounts', icon: Link2 },
  { to: '/revenue', label: 'Revenue', icon: DollarSign },
  { to: '/sponsorships', label: 'Sponsorships', icon: Handshake },
  { to: '/kpis', label: 'KPI monitoring', icon: Gauge },
  { to: '/reports', label: 'Reports & export', icon: FileText },
  { to: '/notifications', label: 'Notifications', icon: Bell, badge: true },
]
export default function Layout() {
  const [user, setUser] = useState(null)
  const [unread, setUnread] = useState(0)
  const nav = useNavigate()
  const refreshUnread = () => api.get('/notifications/unread-count').then(r => setUnread(r.data.unread)).catch(() => {})
  useEffect(() => {
    api.get('/auth/me').then(r => setUser(r.data))
      .catch(() => { localStorage.removeItem('creatoriq_token'); nav('/login') })
  }, [nav])
  useEffect(() => {
    // run alert rules once per session load, then keep the unread badge fresh
    api.post('/notifications/evaluate').catch(() => {}).finally(refreshUnread)
    const t = setInterval(refreshUnread, 60000)
    window.addEventListener('notifications-changed', refreshUnread)
    return () => { clearInterval(t); window.removeEventListener('notifications-changed', refreshUnread) }
  }, [])
  function logout() { localStorage.removeItem('creatoriq_token'); nav('/login') }
  if (!user) return <div className="loading">Loading CreatorIQ workspace…</div>
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark small">C</span><b>CreatorIQ</b></div>
      <div className="side-label">WORKSPACE</div>
      {links.map(({ to, label, icon: Icon, end, badge }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => 'side-link' + (isActive ? ' active' : '')}><Icon size={18}/> {label}{badge && unread > 0 && <span className="count-badge">{unread}</span>}</NavLink>)}
      <div className="side-bottom"><ShieldCheck size={16}/> Role: {user.role}</div>
    </aside>
    <main className="main-area"><header className="topbar"><div><span className="eyebrow">CREATOR WORKSPACE</span></div>
      <div className="user-area"><NavLink to="/notifications" className="bell" title="Notifications"><Bell size={19}/>{unread > 0 && <span className="count-badge">{unread}</span>}</NavLink><div className="avatar">{user.full_name[0]}</div><div><b>{user.full_name}</b><small>{user.email}</small></div>
      <button className="logout" onClick={logout}><LogOut size={17}/> Sign out</button></div></header>
      <Suspense fallback={<div className="loading">Loading…</div>}><Outlet context={{ user }} /></Suspense>
    </main>
  </div>
}
