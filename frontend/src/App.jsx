import { useState, lazy } from 'react'
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import api from './api'
import Layout from './Layout'
const Overview = lazy(() => import('./pages/Overview'))
const ContentAnalytics = lazy(() => import('./pages/ContentAnalytics'))
const Audience = lazy(() => import('./pages/Audience'))
const Growth = lazy(() => import('./pages/Growth'))
const Integrations = lazy(() => import('./pages/Integrations'))
const Revenue = lazy(() => import('./pages/Revenue'))
const Sponsorships = lazy(() => import('./pages/Sponsorships'))
const Kpis = lazy(() => import('./pages/Kpis'))
const Reports = lazy(() => import('./pages/Reports'))
const Notifications = lazy(() => import('./pages/Notifications'))

function Auth({ mode }) {
  const [form, setForm] = useState({ full_name: '', email: 'creator@creatoriq.local', password: 'Creator123!', role: 'Creator' })
  const [error, setError] = useState('')
  const nav = useNavigate()
  const update = e => setForm({ ...form, [e.target.name]: e.target.value })
  async function submit(e) {
    e.preventDefault(); setError('')
    try {
      if (mode === 'register') {
        await api.post('/auth/register', form)
      }
      const body = new URLSearchParams()
      body.append('username', form.email); body.append('password', form.password)
      const result = await api.post('/auth/login', body, { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
      localStorage.setItem('creatoriq_token', result.data.access_token)
      nav('/')
    } catch (err) { setError(err.response?.data?.detail || 'Unable to sign in. Check that the API is running.') }
  }
  return <main className="auth-wrap"><section className="auth-card">
    <div className="brand-mark">C</div><p className="eyebrow">CREATORIQ ANALYTICS</p>
    <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
    <p className="muted">One workspace for creator performance and growth.</p>
    <form onSubmit={submit}>
      {mode === 'register' && <><label>Full name</label><input name="full_name" value={form.full_name} onChange={update} required />
        <label>Account role</label><select name="role" value={form.role} onChange={update}>
          {['Creator','Agency','Marketing Team'].map(r => <option key={r}>{r}</option>)}</select></>}
      <label>Email address</label><input name="email" type="email" value={form.email} onChange={update} required />
      <label>Password</label><input name="password" type="password" value={form.password} onChange={update} required minLength="8" />
      {error && <p className="error">{error}</p>}
      <button className="primary full">{mode === 'login' ? 'Sign in' : 'Register & sign in'}</button>
    </form>
    <button className="text-button" onClick={() => nav(mode === 'login' ? '/register' : '/login')}>
      {mode === 'login' ? 'New to CreatorIQ? Create an account' : 'Already registered? Sign in'}
    </button>
  </section></main>
}

export default function App() {
  useLocation() // re-render on navigation so the token check below is fresh right after login/logout
  const token = localStorage.getItem('creatoriq_token')
  return <Routes><Route path="/login" element={<Auth mode="login"/>}/><Route path="/register" element={<Auth mode="register"/>}/>
    <Route element={token ? <Layout/> : <Navigate to="/login" replace/>}>
      <Route path="/" element={<Overview/>}/><Route path="/content" element={<ContentAnalytics/>}/>
      <Route path="/audience" element={<Audience/>}/><Route path="/growth" element={<Growth/>}/>
      <Route path="/integrations" element={<Integrations/>}/>
      <Route path="/revenue" element={<Revenue/>}/><Route path="/sponsorships" element={<Sponsorships/>}/>
      <Route path="/kpis" element={<Kpis/>}/><Route path="/reports" element={<Reports/>}/><Route path="/notifications" element={<Notifications/>}/>
    </Route>
    <Route path="*" element={<Navigate to="/" replace/>}/></Routes>
}
