import { useState, useEffect } from 'react'
import { NavLink, Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, FileVideo, Users, Wallet, FileText, Settings,
  Bell, Search, ChevronDown, Eye, Heart, UserRound, TrendingUp,
  Plus, ArrowUpRight, Menu, X, LockKeyhole, Mail, PlayCircle, Link2, Hash,
  Youtube, Video, Instagram, Handshake
} from 'lucide-react'
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip,
  CartesianGrid, PieChart, Pie, Cell, BarChart, Bar, Legend
} from 'recharts'

const API_URL = ''

const growth = [
  { month: 'Jan', followers: 3200 }, { month: 'Feb', followers: 3800 },
  { month: 'Mar', followers: 3600 }, { month: 'Apr', followers: 4900 },
  { month: 'May', followers: 5300 }, { month: 'Jun', followers: 6500 },
  { month: 'Jul', followers: 7200 }
]
const audience = [
  { name: '18–24', value: 38, color: '#8b7cf6' },
  { name: '25–34', value: 32, color: '#55b8d8' },
  { name: '35–44', value: 20, color: '#f3a6c8' },
  { name: '45+', value: 10, color: '#f4c56a' }
]
const content = [
  { title: 'A day in my life ✨', platform: 'Instagram', date: '12 Jun 2026', views: '42.8K', likes: '3,240', rate: '8.4%' },
  { title: '5 tips for creators', platform: 'YouTube', date: '10 Jun 2026', views: '38.2K', likes: '2,810', rate: '7.9%' },
  { title: 'Summer photo dump', platform: 'Instagram', date: '08 Jun 2026', views: '26.5K', likes: '1,920', rate: '7.2%' },
  { title: 'Behind the scenes', platform: 'TikTok', date: '05 Jun 2026', views: '19.4K', likes: '1,450', rate: '6.8%' }
]


function Auth({ onLogin }) {
  const [register, setRegister] = useState(false)
  const [role, setRole] = useState('creator')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    setMessage('')

    if (!email.trim() || !password) {
      setMessage('Please enter your email and password.')
      return
    }

    if (register && !name.trim()) {
      setMessage('Please enter your full name.')
      return
    }

    if (register && password.length < 8) {
      setMessage('Password must contain at least 8 characters.')
      return
    }

    setLoading(true)

    try {
      if (register) {
        const registerResponse = await fetch(`${API_URL}/api/register`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            full_name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
            role
          })
        })

        const registerData = await registerResponse.json()

        if (!registerResponse.ok) {
          throw new Error(registerData.detail || 'Registration failed.')
        }

        setRegister(false)
        setPassword('')
        setMessage('Account created successfully! Please sign in.')
        return
      }

      const loginResponse = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password
        })
      })

      const loginData = await loginResponse.json()

      if (!loginResponse.ok) {
        throw new Error(loginData.detail || 'Login failed.')
      }

      const profileResponse = await fetch(`${API_URL}/api/me`, {
        headers: {
          Authorization: `Bearer ${loginData.access_token}`
        }
      })

      const profileData = await profileResponse.json()

      if (!profileResponse.ok) {
        throw new Error(profileData.detail || 'Unable to load your profile.')
      }

      onLogin(profileData, loginData.access_token)

    } catch (error) {
      setMessage(error.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return <div className="auth-page">
    <div className="auth-art">
      <div className="brand brand-light"><span className="brand-mark">C</span> CreatorIQ</div>
      <div className="art-copy">
        <span className="eyebrow">YOUR CREATOR JOURNEY, CLEARER</span>
        <h1>Make every<br/>insight count.</h1>
        <p>Understand your audience, celebrate your growth, and create with confidence.</p>
        <div className="art-stats">
          <div><b>All your platforms</b><small>One simple workspace</small></div>
          <div><b>Clear insights</b><small>Smarter content decisions</small></div>
        </div>
      </div>
      <div className="floating-card">
        <TrendingUp size={18}/>
        <span><b>Audience is growing</b><small>+12.8% this month</small></span>
        <ArrowUpRight size={18}/>
      </div>
    </div>

    <div className="auth-form-wrap">
      <div className="auth-form">
        <div className="mobile-brand brand"><span className="brand-mark">C</span> CreatorIQ</div>
        <span className="eyebrow purple">{register ? 'GET STARTED' : 'WELCOME BACK'}</span>
        <h2>{register ? 'Create your account' : 'Sign in to CreatorIQ'}</h2>
        <p className="muted">
          {register ? 'Set up your creator workspace in a few steps.' : 'Enter your details to access your analytics.'}
        </p>

        {register && (
          <label>Full name
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name"/>
          </label>
        )}

        <label>Email address
          <div className="input-icon">
            <Mail size={17}/>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/>
          </div>
        </label>

        <label>Password
          <div className="input-icon">
            <LockKeyhole size={17}/>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters"/>
          </div>
        </label>

        {register && (
          <label>Your role
            <select value={role} onChange={e => setRole(e.target.value)}>
              <option value="creator">Creator</option>
              <option value="agency">Agency</option>
              <option value="marketing_team">Marketing Team</option>
              <option value="administrator">Administrator</option>
            </select>
          </label>
        )}

        {!register && (
          <div className="form-extra">
            <label className="check"><input type="checkbox"/> Remember me</label>
            <span className="muted">Use your registered account</span>
          </div>
        )}

        {message && <div className="auth-message" role="alert">{message}</div>}

        <button className="primary-btn full" onClick={submit} disabled={loading}>
          {loading ? 'Please wait...' : register ? 'Create account' : 'Sign in'}
          {!loading && <ArrowUpRight size={17}/>}
        </button>

        <p className="switch-auth">
          {register ? 'Already have an account?' : "Don't have an account?"}
          <button onClick={() => {
            setRegister(!register)
            setMessage('')
          }}>
            {register ? 'Sign in' : 'Create account'}
          </button>
        </p>

        <p className="fine-print">
          Your account is securely managed by CreatorIQ's backend.
        </p>
      </div>
    </div>
  </div>
}

function Sidebar({ mobileOpen, setMobileOpen, currentUser }) {

  const creatorLinks = [
    ["/", "Overview", LayoutDashboard],
    ["/content", "Content", FileVideo],
    ["/trends", "Growth & Trends", TrendingUp],
    ["/hashtags", "Hashtag Analysis", Hash],
    ["/audience", "Audience", Users],
    ["/social-accounts", "Social Accounts", Link2],
    ["/revenue", "Revenue", Wallet],
    ["/sponsorships", "Sponsorships", Handshake],
    ["/kpi", "KPI Monitoring", TrendingUp],
    ["/reports", "Reports", FileText],
    ["/settings", "Settings", Settings]
  ]

  const adminLinks = [
    ["/", "Overview", LayoutDashboard],
    ["/users", "User Management", Users],
    ["/activity", "Login Activity", TrendingUp],
    ["/reports", "Reports", FileText],
    ["/settings", "Settings", Settings]
  ]

  const links = currentUser.role === "administrator"
    ? adminLinks
    : creatorLinks

  return (
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>

      <div className="brand">
        <span className="brand-mark">C</span> CreatorIQ
      </div>

      <div className="workspace">
        <div className="avatar">PK</div>
        <span>
          <b>{currentUser.name}'s workspace</b>
          <small>{currentUser.role} account</small>
        </span>
        <ChevronDown size={15}/>
      </div>

      <span className="nav-label">
        WORKSPACE
      </span>

      <nav>
        {links.map(([to, label, Icon]) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={() => setMobileOpen(false)}
          >
            <Icon size={18}/>
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="help-box">
          <div className="help-icon">✦</div>
          <b>Need a hand?</b>
          <p>Explore tips to get more from your insights.</p>
          <button>View help centre</button>
        </div>

        <div className="user-row">
          <div className="avatar">PK</div>
          <span>
            <b>{currentUser.name}</b>
            <small>{currentUser.role}</small>
          </span>
          <Settings size={17}/>
        </div>
      </div>

    </aside>
  )
}

function Header({ title, setMobileOpen, currentUser, onLogout }) {
  const navigate = useNavigate()
  const [unreadCount, setUnreadCount] = useState(0)

useEffect(() => {
  const fetchUnreadCount = async () => {
    try {
      const token = sessionStorage.getItem('creatoriq_token')

      const response = await fetch(`${API_URL}/api/notifications`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (!response.ok) return

      const data = await response.json()

      setUnreadCount(data.filter(item => !item.is_read).length)
    } catch (error) {
      console.error('Failed to fetch unread notifications:', error)
    }
  }

  fetchUnreadCount()

  const interval = setInterval(fetchUnreadCount, 30000)

  return () => clearInterval(interval)
  }, [])

  return <header className="topbar">
    <button className="mobile-menu" onClick={() => setMobileOpen(true)}>
      <Menu/>
    </button>

    <div>
      <span className="breadcrumb">Workspace</span>
      <h2>{title}</h2>
    </div>

    <div className="top-actions">
      <div className="search">
        <Search size={16}/>
        <input placeholder="Search anything..."/>
      </div>

      <button
  className="icon-btn notification-bell"
  onClick={() => navigate('/notifications')}
  title="Notifications"
  aria-label={`Open notifications. ${unreadCount} unread`}
  >
  <Bell size={19}/>

  {unreadCount > 0 && (
    <span className="notification-badge">
      {unreadCount > 9 ? '9+' : unreadCount}
    </span>
  )}
  </button>

      <button className="outline-btn" onClick={onLogout}>
        Logout
      </button>

      <div className="top-avatar">
        {currentUser.name.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase()}
      </div>
    </div>
  </header>
}

function Stat({ label, value, change, Icon, color }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><span className={`stat-icon ${color}`}><Icon size={19}/></span></div><div className="stat-value">{value}</div><div className="stat-foot"><span className="positive"><TrendingUp size={14}/> {change}</span><span>vs last month</span></div></div>
}

function Overview({ currentUser }) {
  const [audienceData, setAudienceData] = useState([])
  const [youtubeChannelData, setYoutubeChannelData] = useState(null)
  const [growthData, setGrowthData] = useState([])
  const [contentData, setContentData] = useState([])
  const [summary, setSummary] = useState({
    total_views: 0,
    total_likes: 0,
    total_comments: 0,
    total_shares: 0,
    engagement_rate: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchOverviewData = async () => {
      const token = sessionStorage.getItem('creatoriq_token')

      try {
        setLoading(true)
        setError('')

        const headers = {
          Authorization: `Bearer ${token}`
        }

        const [
  audienceResponse,
  growthResponse,
  contentResponse,
  summaryResponse
] = await Promise.all([
  fetch(`${API_URL}/api/analytics/audience`, { headers }),
  fetch(`${API_URL}/api/analytics/growth`, { headers }),
  fetch(`${API_URL}/api/analytics/content`, { headers }),
  fetch(`${API_URL}/api/analytics/summary`, { headers })
])

        if (!audienceResponse.ok) {
          throw new Error(`Audience API failed: ${audienceResponse.status}`)
        }

        if (!growthResponse.ok) {
          throw new Error(`Growth API failed: ${growthResponse.status}`)
        }

        if (!contentResponse.ok) {
          throw new Error(`Content API failed: ${contentResponse.status}`)
        }

        if (!summaryResponse.ok) {
          throw new Error(`Summary API failed: ${summaryResponse.status}`)
        }

        const [audienceResult, growthResult, contentResult, summaryResult] =
          await Promise.all([
            audienceResponse.json(),
            growthResponse.json(),
            contentResponse.json(),
            summaryResponse.json()
          ])

        setAudienceData(audienceResult)
        setGrowthData(growthResult)
        setContentData(contentResult)
        setSummary(summaryResult)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchOverviewData()
  }, [])

  const formatNumber = value =>
    (value || 0).toLocaleString('en-IN')

  // Get the latest follower count for each platform.
  const latestByPlatform = {}

  audienceData
    .slice()
    .sort((a, b) =>
      new Date(b.recorded_at) - new Date(a.recorded_at)
    )
    .forEach(item => {
      if (!latestByPlatform[item.platform]) {
        latestByPlatform[item.platform] = item.followers
      }
    })

  const totalFollowers = Object.values(latestByPlatform)
    .reduce((total, followers) => total + followers, 0)

  // Prepare historical growth chart data.
  // Prepare historical growth chart data.
const growthByDate = {}

growthData.forEach(platformItem => {
  (platformItem.history || []).forEach(item => {
    const recordedDate = new Date(item.recorded_at)

    if (Number.isNaN(recordedDate.getTime())) {
      return
    }

    const dateKey = recordedDate.toISOString().slice(0, 10)

    if (!growthByDate[dateKey]) {
      growthByDate[dateKey] = 0
    }

    growthByDate[dateKey] += Number(item.followers) || 0
  })
 })

  const overviewGrowth = Object.entries(growthByDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, followers]) => ({
      month: new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short'
      }),
      followers
    }))

  const platformNames = {
  instagram: 'Instagram',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  facebook: 'Facebook',
  x: 'X (Twitter)',
  linkedin: 'LinkedIn',
  snapchat: 'Snapchat'
 }

  // Prepare the five top-performing posts.
  const topContent = contentData
    .slice()
    .sort((a, b) => b.views - a.views)
    .slice(0, 5)
    .map(item => ({
      title: item.content_title,
      platform: platformNames[item.platform] || item.platform,
      date: item.published_at
        ? new Date(item.published_at).toLocaleDateString('en-IN')
        : 'Not available',
      views: formatNumber(item.views),
      likes: formatNumber(item.likes),
      rate: item.views > 0
        ? `${(((item.likes + item.comments + item.shares) / item.views) * 100).toFixed(1)}%`
        : '0%'
    }))

  return <>
    <div className="welcome-row">
      <div>
        <h1>Good morning, {currentUser.name.split(' ')[0]} <span>✦</span></h1>
        <p>Here's what's happening with your content today.</p>
      </div>
      <button className="outline-btn">
        <Plus size={16}/> Connect platform
      </button>
    </div>

    {loading && <p>Loading dashboard analytics...</p>}
    {error && <p className="auth-message">{error}</p>}

    {!loading && !error && <>
      <div className="stats-grid">
        <Stat
          label="Total followers"
          value={formatNumber(totalFollowers)}
          change="Database"
          Icon={Users}
          color="lavender"
        />
        <Stat
          label="Total views"
          value={formatNumber(summary.total_views)}
          change="Database"
          Icon={Eye}
          color="blue"
        />
        <Stat
          label="Engagement rate"
          value={`${(summary.engagement_rate || 0).toFixed(2)}%`}
          change="Database"
          Icon={Heart}
          color="pink"
        />
        <Stat
          label="Total revenue"
          value="₹32,450"
          change="Demo data"
          Icon={Wallet}
          color="yellow"
        />
      </div>

      <div className="charts-grid">
        <section className="panel growth-panel">
          <div className="panel-heading">
            <div>
              <h3>Audience growth</h3>
              <p>Track how your community is growing</p>
            </div>
            <span className="demo-label">DATABASE DATA</span>
          </div>

          <div className="chart-legend">
            <span><i className="legend-dot purple-dot"/> Followers</span>
            <b>{formatNumber(totalFollowers)}</b>
          </div>

          <div className="line-chart">
            {overviewGrowth.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={overviewGrowth}
                  margin={{top:10,right:12,left:-18,bottom:0}}
                >
                  <CartesianGrid stroke="#edf0f5" vertical={false}/>
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{fill:'#9299a8',fontSize:12}}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{fill:'#9299a8',fontSize:11}}
                  />
                  <Tooltip/>
                  <Line
                    type="monotone"
                    dataKey="followers"
                    stroke="#8878ed"
                    strokeWidth={3}
                    dot={{r:4,fill:'#8878ed',stroke:'#fff',strokeWidth:2}}
                    activeDot={{r:6}}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p>No audience growth records available yet.</p>
            )}
          </div>
        </section>

        <section className="panel audience-panel">
          <div className="panel-heading">
            <div>
              <h3>Audience overview</h3>
              <p>Audience by age group</p>
            </div>
            <button className="more-btn">•••</button>
          </div>

          <div className="donut-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={audience}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={65}
                  outerRadius={88}
                  paddingAngle={4}
                  stroke="none"
                >
                  {audience.map((x,i) => (
                    <Cell key={i} fill={x.color}/>
                  ))}
                </Pie>
                <Tooltip formatter={v => `${v}%`}/>
              </PieChart>
            </ResponsiveContainer>

            <div className="donut-center">
              <b>{(totalFollowers / 1000).toFixed(1)}K</b>
              <small>Followers</small>
            </div>
          </div>

          <div className="audience-legend">
            {audience.map(a => (
              <div key={a.name}>
                <span>
                  <i style={{background:a.color}}/>
                  {a.name}
                </span>
                <b>{a.value}%</b>
              </div>
            ))}
          </div>
          <p className="demo-label">DEMOGRAPHIC DEMO DATA</p>
        </section>
      </div>

      <section className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h3>Top-performing content</h3>
            <p>Your best content based on views and engagement</p>
          </div>
          <button className="text-btn">
            View all <ArrowUpRight size={15}/>
          </button>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>CONTENT</th>
                <th>PLATFORM</th>
                <th>PUBLISHED</th>
                <th>VIEWS</th>
                <th>LIKES</th>
                <th>ENGAGEMENT</th>
              </tr>
            </thead>
            <tbody>
              {topContent.length > 0 ? (
                topContent.map((c,i) => (
                  <tr key={`${c.title}-${i}`}>
                    <td>
                      <div className="content-title">
                        <span className={`content-thumb thumb-${i}`}>
                          <PlayCircle size={17}/>
                        </span>
                        <b>{c.title}</b>
                      </div>
                    </td>
                    <td>{c.platform}</td>
                    <td>{c.date}</td>
                    <td><b>{c.views}</b></td>
                    <td>{c.likes}</td>
                    <td><span className="rate-pill">{c.rate}</span></td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6">No content records available yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>}
  </>
}

const contentPerformance = [
  { name: 'Instagram', views: 42000, likes: 3240, comments: 420, shares: 310, rate: '8.4%' },
  { name: 'YouTube', views: 38200, likes: 2810, comments: 360, shares: 280, rate: '7.9%' },
  { name: 'TikTok', views: 19400, likes: 1450, comments: 210, shares: 190, rate: '6.8%' },
  { name: 'Snapchat', views: 12600, likes: 820, comments: 105, shares: 80, rate: '5.2%' }
]
const ageData = [
  { name: '18–24', value: 38, color: '#8878ed' },
  { name: '25–34', value: 32, color: '#55b8d8' },
  { name: '35–44', value: 20, color: '#f3a6c8' },
  { name: '45+', value: 10, color: '#f4c56a' }
]
const genderData = [
  { name: 'Women', value: 58, color: '#8878ed' },
  { name: 'Men', value: 38, color: '#55b8d8' },
  { name: 'Other / not specified', value: 4, color: '#f3a6c8' }
]
const activeHours = [
  { time: '6 AM', audience: 18 }, { time: '9 AM', audience: 32 },
  { time: '12 PM', audience: 48 }, { time: '3 PM', audience: 62 },
  { time: '6 PM', audience: 88 }, { time: '9 PM', audience: 74 }
]
const locations = [
  { city: 'Bengaluru', share: '24%' }, { city: 'Mumbai', share: '18%' },
  { city: 'Delhi', share: '14%' }, { city: 'Hyderabad', share: '11%' },
  { city: 'Other locations', share: '33%' }
]

function ContentAnalytics() {
  const [platform, setPlatform] = useState('All platforms')
  const [period, setPeriod] = useState('Last 30 days')
  const [contentData, setContentData] = useState([])
  const [summary, setSummary] = useState({
    total_views: 0,
    total_likes: 0,
    total_comments: 0,
    total_shares: 0,
    engagement_rate: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchContentData = async () => {
      const token = sessionStorage.getItem('creatoriq_token')

      try {
        setLoading(true)
        setError('')

        const [contentResponse, summaryResponse] = await Promise.all([
          fetch(`${API_URL}/api/analytics/content`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          fetch(`${API_URL}/api/analytics/summary`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        ])

        if (!contentResponse.ok) {
          throw new Error(`Content API failed: ${contentResponse.status}`)
        }

        if (!summaryResponse.ok) {
          throw new Error(`Summary API failed: ${summaryResponse.status}`)
        }

        const contentResult = await contentResponse.json()
        const summaryResult = await summaryResponse.json()

        setContentData(contentResult)
        setSummary(summaryResult)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchContentData()
  }, [])

  const youtubeVideos = contentData.filter(
  (item) => item.platform?.toLowerCase() === 'youtube'
)

  const platformNames = {
  instagram: 'Instagram',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  facebook: 'Facebook',
  x: 'X (Twitter)',
  linkedin: 'LinkedIn',
  snapchat: 'Snapchat'
  }

  // Group individual posts by platform.
  const platformRows = Object.values(
    contentData.reduce((groups, item) => {
      const name = platformNames[item.platform] || item.platform

      if (!groups[name]) {
        groups[name] = {
          name,
          views: 0,
          likes: 0,
          comments: 0,
          shares: 0,
          engagement: 0,
          rate: '0%'
        }
      }

      groups[name].views += item.views
      groups[name].likes += item.likes
      groups[name].comments += item.comments
      groups[name].shares += item.shares

      return groups
    }, {})
  ).map(item => ({
    ...item,
    engagement: item.views > 0
      ? ((item.likes + item.comments + item.shares) / item.views) * 100
      : 0,
    rate: item.views > 0
      ? `${(((item.likes + item.comments + item.shares) / item.views) * 100).toFixed(1)}%`
      : '0%'
  }))

  const rows = platform === 'All platforms'
    ? platformRows
    : platformRows.filter(item => item.name === platform)

    // Get top 5 performing individual posts.
  const topPosts = contentData
  .filter(item =>
    platform === 'All platforms' ||
    platformNames[item.platform] === platform
  )
  .sort((a, b) => b.views - a.views)
  .slice(0, 5)

  // Get top 5 posts by engagement rate.
  const topEngagementPosts = contentData
  .filter(item =>
    (platform === 'All platforms' ||
      platformNames[item.platform] === platform) &&
    item.views > 0
  )
  .map(item => ({
    ...item,
    engagementRate:
      ((item.likes + item.comments + item.shares) / item.views) * 100
  }))
  .sort((a, b) => b.engagementRate - a.engagementRate)
  .slice(0, 5)
  

  // Use the backend summary for all platforms.
  // Calculate totals from filtered rows when one platform is selected.
  const totals = platform === 'All platforms'
    ? summary
    : rows.reduce((result, item) => ({
        total_views: result.total_views + item.views,
        total_likes: result.total_likes + item.likes,
        total_comments: result.total_comments + item.comments,
        total_shares: result.total_shares + item.shares
      }), {
        total_views: 0,
        total_likes: 0,
        total_comments: 0,
        total_shares: 0
      })

  const formatNumber = value =>
    (value || 0).toLocaleString('en-IN')

  return <>
    <div className="welcome-row">
      <div>
        <h1>Content analytics</h1>
        <p>Understand which platforms and posts are performing best.</p>
      </div>
      <span className="demo-label">DATABASE DATA</span>
    </div>

    <section className="panel filter-panel">
      <div>
        <label>Platform</label>
        <select value={platform} onChange={e => setPlatform(e.target.value)}>
           <option>All platforms</option>
           <option>Instagram</option>
           <option>YouTube</option>
           <option>TikTok</option>
           <option>Facebook</option>
           <option>X (Twitter)</option>
           <option>LinkedIn</option>
           <option>Snapchat</option>
        </select>
      </div>

      <div>
        <label>Date range</label>
        <select value={period} onChange={e => setPeriod(e.target.value)}>
          <option>Last 7 days</option>
          <option>Last 30 days</option>
          <option>Last 90 days</option>
        </select>
      </div>

      <p>Showing performance for: <b>{period}</b></p>
    </section>

    {loading && <p>Loading content analytics...</p>}
    {error && <p className="auth-message">{error}</p>}

    {!loading && !error && <>
      <div className="stats-grid compact-stats">
        <Stat label="Total views" value={formatNumber(totals.total_views)} change="Database" Icon={Eye} color="blue"/>
        <Stat label="Total likes" value={formatNumber(totals.total_likes)} change="Database" Icon={Heart} color="pink"/>
        <Stat label="Comments" value={formatNumber(totals.total_comments)} change="Database" Icon={Users} color="lavender"/>
        <Stat label="Shares" value={formatNumber(totals.total_shares)} change="Database" Icon={TrendingUp} color="yellow"/>
      </div>

      <section className="panel chart-panel">
        <div className="panel-heading">
          <div>
            <h3>Platform performance comparison</h3>
            <p>Views, likes and comments across connected platforms</p>
          </div>
        </div>

        {rows.length > 0 ? (
          <div className="content-bar-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{top:12,right:18,left:0,bottom:4}}>
                <CartesianGrid stroke="#edf0f5" vertical={false}/>
                <XAxis dataKey="name" axisLine={false} tickLine={false}/>
                <YAxis axisLine={false} tickLine={false}/>
                <Tooltip/>
                <Legend/>
                <Bar dataKey="views" name="Views" fill="#8878ed" radius={[5,5,0,0]}/>
                <Bar dataKey="likes" name="Likes" fill="#55b8d8" radius={[5,5,0,0]}/>
                <Bar dataKey="comments" name="Comments" fill="#f3a6c8" radius={[5,5,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p>No content records found for this platform yet.</p>
        )}
      </section>

      <section className="panel table-panel">
  <div className="panel-heading">
    <div>
      <h3>Top Performing Content</h3>
      <p>Top 5 posts ranked by views</p>
    </div>
  </div>

  <div className="table-scroll">
    <table>
      <thead>
        <tr>
          <th>CONTENT</th>
          <th>PLATFORM</th>
          <th>VIEWS</th>
          <th>LIKES</th>
          <th>COMMENTS</th>
          <th>SHARES</th>
        </tr>
      </thead>

      <tbody>
        {topPosts.map((item, index) => (
          <tr key={item.content_id}>
            <td>
              <b>{index + 1}. {item.content_title}</b>
            </td>
            <td>
              {platformNames[item.platform] || item.platform}
            </td>
            <td>{formatNumber(item.views)}</td>
            <td>{formatNumber(item.likes)}</td>
            <td>{formatNumber(item.comments)}</td>
            <td>{formatNumber(item.shares)}</td>
          </tr>
        ))}

        {topPosts.length === 0 && (
          <tr>
            <td colSpan="6">No content available.</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
  </section>

  <section className="panel table-panel">
  <div className="panel-heading">
    <div>
      <h3>Highest Engagement Content</h3>
      <p>Top 5 posts ranked by engagement rate</p>
    </div>
  </div>

  <div className="table-scroll">
    <table>
      <thead>
        <tr>
          <th>CONTENT</th>
          <th>PLATFORM</th>
          <th>VIEWS</th>
          <th>INTERACTIONS</th>
          <th>ENGAGEMENT RATE</th>
        </tr>
      </thead>

      <tbody>
        {topEngagementPosts.map((item, index) => (
          <tr key={item.content_id}>
            <td>
              <b>{index + 1}. {item.content_title}</b>
            </td>
            <td>
              {platformNames[item.platform] || item.platform}
            </td>
            <td>{formatNumber(item.views)}</td>
            <td>
              {formatNumber(
                item.likes + item.comments + item.shares
              )}
            </td>
            <td>
              <span className="rate-pill">
                {item.engagementRate.toFixed(2)}%
              </span>
            </td>
          </tr>
        ))}

        {topEngagementPosts.length === 0 && (
          <tr>
            <td colSpan="5">No engagement data available.</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
  </section>

<section className="panel table-panel">
  <div className="panel-heading">
    <div>
      <h3>YouTube Videos</h3>
      <p>Real video performance from YouTube Data API v3</p>
    </div>
    <span className="demo-label">LIVE DATA</span>
  </div>

  {youtubeVideos.length > 0 ? (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>VIDEO TITLE</th>
            <th>VIEWS</th>
            <th>LIKES</th>
            <th>COMMENTS</th>
            <th>SHARES</th>
          </tr>
        </thead>

        <tbody>
          {youtubeVideos
            .sort((a, b) => b.views - a.views)
            .map((video) => (
              <tr key={video.content_id}>
                <td><b>{video.content_title}</b></td>
                <td>{formatNumber(video.views)}</td>
                <td>{formatNumber(video.likes)}</td>
                <td>{formatNumber(video.comments)}</td>
                <td>N/A</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p>No YouTube videos have been synchronized yet.</p>
  )}
</section>


      <section className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h3>Content metrics</h3>
            <p>Performance summary by platform</p>
          </div>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>PLATFORM</th>
                <th>VIEWS</th>
                <th>LIKES</th>
                <th>COMMENTS</th>
                <th>SHARES</th>
                <th>ENGAGEMENT</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.name}>
                  <td><b>{r.name}</b></td>
                  <td>{formatNumber(r.views)}</td>
                  <td>{formatNumber(r.likes)}</td>
                  <td>{formatNumber(r.comments)}</td>
                  <td>{formatNumber(r.shares)}</td>
                  <td><span className="rate-pill">{r.rate}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>}
  </>
}


function AudienceAnalytics() {
  const [audienceData, setAudienceData] = useState([])
  const [growthData, setGrowthData] = useState([])
  const [insightsData, setInsightsData] = useState([])
  const [selectedPlatform, setSelectedPlatform] = useState('instagram')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [youtubeChannelData, setYoutubeChannelData] = useState(null)

  useEffect(() => {
    const fetchAudienceData = async () => {
      const token = sessionStorage.getItem('creatoriq_token')

      try {
        setLoading(true)
        setError('')

        const headers = {
          Authorization: `Bearer ${token}`
        }

       const [
  audienceResponse,
  growthResponse,
  insightsResponse,
  youtubeResponse
] = await Promise.all([
  fetch(`${API_URL}/api/analytics/audience`, { headers }),
  fetch(`${API_URL}/api/analytics/growth`, { headers }),
  fetch(`${API_URL}/api/analytics/audience-insights`, { headers }),
  fetch(
    `${API_URL}/api/integrations/youtube/channel/UCUPIAWms4nrFBqrzgnhBaAA`,
    { headers }
  )
])

        if (!audienceResponse.ok) {
          throw new Error(`Audience API failed: ${audienceResponse.status}`)
        }


        if (!growthResponse.ok) {
          throw new Error(`Growth API failed: ${growthResponse.status}`)
        }

        if (!insightsResponse.ok) {
          throw new Error(`Audience Insights API failed: ${insightsResponse.status}`)
        }

        const audienceResult = await audienceResponse.json()
        const growthResult = await growthResponse.json()
        const insightsResult = await insightsResponse.json()
        const youtubeResult = await youtubeResponse.json()
            setYoutubeChannelData(youtubeResult)

        setAudienceData(audienceResult)
        setGrowthData(growthResult)
        setInsightsData(insightsResult)

      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchAudienceData()
  }, [])

  const platformData = audienceData
    .filter(item => item.platform === selectedPlatform)
    .sort((a, b) =>
      new Date(b.recorded_at) - new Date(a.recorded_at)
    )

  const latest = platformData[0]

  
const selectedGrowth = growthData.find(
  item => item.platform === selectedPlatform
)

const platformGrowth = (selectedGrowth?.history || [])
  .map(item => ({
    date: new Date(item.recorded_at).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short'
    }),
    followers: item.followers,
    new_followers: item.new_followers
  }))


  const followerChange = selectedGrowth?.follower_change
const growthPercentage = selectedGrowth?.growth_percentage
const growthTrend = selectedGrowth?.trend || 'No data'

  const platformComparison = growthData.map(item => ({
  platform: item.platform.toUpperCase(),
  growth: item.growth_percentage,
  follower_change: item.follower_change
 }))
  const platformInsights = insightsData.filter(
    item => item.platform === selectedPlatform
  )

  const getInsights = type =>
    platformInsights.filter(item => item.insight_type === type)

  const colors = ['#8878ed', '#55b8d8', '#f3a6c8', '#f3c76b', '#75c9a5']

  const ageData = getInsights('age').map((item, index) => ({
    name: item.category,
    value: Number(item.percentage),
    color: colors[index % colors.length]
  }))

  const genderData = getInsights('gender').map((item, index) => ({
    name: item.category,
    value: Number(item.percentage),
    color: colors[index % colors.length]
  }))

  const locations = getInsights('location').map(item => ({
    city: item.category,
    share: `${Number(item.percentage)}%`
  }))

  const activeHours = getInsights('active_hours').map(item => ({
    time: item.category,
    audience: Number(item.percentage)
  }))

  const deviceData = getInsights('device').map((item, index) => ({
    name: item.category,
    value: Number(item.percentage),
    color: colors[index % colors.length]
  }))

  const formatNumber = value =>
  value == null
    ? '—'
    : Number(value).toLocaleString('en-IN')
  return <>
    <div className="welcome-row">
      <div>
        <h1>Audience analytics</h1>
        <p>Learn who your audience is and when they are most active.</p>
      </div>
      <span className="demo-label">DATABASE DATA</span>
    </div>

    <section className="panel filter-panel">
      <div>
        <label>Select platform</label>
        <select
          value={selectedPlatform}
          onChange={e => setSelectedPlatform(e.target.value)}
        >
          <option value="instagram">Instagram</option>
          <option value="youtube">YouTube</option>
          <option value="tiktok">TikTok</option>
          <option value="facebook">Facebook</option>
          <option value="x">X (Twitter)</option>
          <option value="linkedin">LinkedIn</option>
          <option value="snapchat">Snapchat</option>
        </select>
      </div>
      <p>Audience data from your database</p>
    </section>

    {loading && <p>Loading audience analytics...</p>}
    {error && <p className="auth-message">{error}</p>}

    {!loading && !error && <>
      <div className="stats-grid compact-stats">
        <Stat
  label={selectedPlatform === 'youtube' ? 'Subscribers' : 'Total audience'}
  value={
    selectedPlatform === 'youtube'
      ? formatNumber(youtubeChannelData?.subscribers)
      : formatNumber(latest?.followers)
  }
  change={selectedPlatform === 'youtube' ? 'Live YouTube API data' : 'Database record'}
  Icon={Users}
  color="lavender"
/>

<Stat
  label={selectedPlatform === 'youtube' ? 'Total channel views' : 'Reach'}
  value={
    selectedPlatform === 'youtube'
      ? formatNumber(youtubeChannelData?.total_views)
      : formatNumber(latest?.reach)
  }
  change={selectedPlatform === 'youtube' ? 'Live YouTube API data' : 'Database record'}
  Icon={Eye}
  color="blue"
/>

<Stat
  label={selectedPlatform === 'youtube' ? 'Total videos' : 'Impressions'}
  value={
    selectedPlatform === 'youtube'
      ? formatNumber(youtubeChannelData?.total_videos)
      : formatNumber(latest?.impressions)
  }
  change={selectedPlatform === 'youtube' ? 'Live YouTube API data' : 'Database record'}
  Icon={TrendingUp}
  color="pink"
/>

<Stat
  label="New followers"
  value={
    selectedPlatform === 'youtube'
      ? '—'
      : formatNumber(latest?.new_followers)
  }
  change="Not available from public YouTube API"
  Icon={Plus}
  color="yellow"
/>
      </div>
      <div className="stats-grid compact-stats">
  <Stat
    label="Follower Change"
    value={`${followerChange > 0 ? '+' : ''}${formatNumber(followerChange)}`}
    change="Since first recorded entry"
    Icon={Users}
    color="lavender"
  />

  value={
  Number.isFinite(Number(growthPercentage)) &&
  growthPercentage != null
    ? `${growthPercentage}%`
    : '—'
}

  <Stat
    label="Growth Trend"
    value={growthTrend.charAt(0).toUpperCase() + growthTrend.slice(1)}
    change="Based on follower history"
    Icon={ArrowUpRight}
    color="blue"
  />

  <Stat
    label="Records Tracked"
    value={selectedGrowth?.record_count ?? '—'}
    change="Audience history entries"
    Icon={FileText}
    color="orange"
  />
  </div>

    <div className="growth-panel">
  <div className="chart-header">
    <div>
      <h3>Platform Growth Comparison</h3>
      <p>Follower growth percentage across platforms</p>
    </div>
  </div>

  {platformComparison.length > 0 ? (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={platformComparison}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
         dataKey="platform"
         interval={0}
         angle={-25}
         textAnchor="end"
         height={60}
        />
        <YAxis />
        <Tooltip
          formatter={(value) => [`${value}%`, 'Growth']}
        />
        <Bar dataKey="growth" name="Growth %" />
      </BarChart>
    </ResponsiveContainer>
  ) : (
    <p>No platform growth data available.</p>
  )}
  </div>

      <section className="panel growth-panel">
        <div className="panel-heading">
          <div>
            <h3>Audience growth</h3>
            <p>Follower growth over time</p>
          </div>
        </div>

        {platformGrowth.length > 0 ? (
          <div className="line-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={platformGrowth}>
                <CartesianGrid stroke="#edf0f5" vertical={false} />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="followers"
                  name="Followers"
                  stroke="#8878ed"
                  strokeWidth={3}
                  dot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p>No audience history available for this platform yet.</p>
        )}
      </section>

      <div className="charts-grid audience-details">
        <section className="panel audience-panel">
          <div className="panel-heading">
            <div>
              <h3>Age distribution</h3>
              <p>Audience by age group</p>
            </div>
          </div>

          {ageData.length > 0 ? <>
            <div className="detail-donut">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={ageData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={82}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {ageData.map((x, i) => (
                      <Cell key={i} fill={x.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={v => `${v}%`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="audience-legend">
              {ageData.map(a => (
                <div key={a.name}>
                  <span>
                    <i style={{ background: a.color }} />
                    {a.name}
                  </span>
                  <b>{a.value}%</b>
                </div>
              ))}
            </div>
          </> : <p>No age data available.</p>}
        </section>

        <section className="panel audience-panel">
          <div className="panel-heading">
            <div>
              <h3>Gender distribution</h3>
              <p>Audience by gender</p>
            </div>
          </div>

          {genderData.length > 0 ? <>
            <div className="detail-donut">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={genderData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={82}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {genderData.map((x, i) => (
                      <Cell key={i} fill={x.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={v => `${v}%`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="audience-legend">
              {genderData.map(a => (
                <div key={a.name}>
                  <span>
                    <i style={{ background: a.color }} />
                    {a.name}
                  </span>
                  <b>{a.value}%</b>
                </div>
              ))}
            </div>
          </> : <p>No gender data available.</p>}
        </section>
      </div>

      <div className="charts-grid">
        <section className="panel location-panel">
          <div className="panel-heading">
            <div>
              <h3>Top audience locations</h3>
              <p>Where your followers are based</p>
            </div>
          </div>

          {locations.length > 0 ? (
            <div className="location-list">
              {locations.map((x, i) => (
                <div className="location-row" key={x.city}>
                  <span><i>{i + 1}</i>{x.city}</span>
                  <b>{x.share}</b>
                </div>
              ))}
            </div>
          ) : <p>No location data available.</p>}
        </section>

        <section className="panel active-panel">
          <div className="panel-heading">
            <div>
              <h3>Audience active hours</h3>
              <p>Audience activity index by time</p>
            </div>
          </div>

          {activeHours.length > 0 ? (
            <div className="active-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={activeHours}
                  margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid stroke="#edf0f5" vertical={false} />
                  <XAxis
                    dataKey="time"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="audience"
                    name="Activity index (%)"
                    fill="#8878ed"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p>No active-hour data available.</p>}
        </section>
      </div>

      <section className="panel audience-panel">
        <div className="panel-heading">
          <div>
            <h3>Device usage</h3>
            <p>Devices used by your audience</p>
          </div>
        </div>

        {deviceData.length > 0 ? (
          <div className="audience-legend">
            {deviceData.map(item => (
              <div key={item.name}>
                <span>
                  <i style={{ background: item.color }} />
                  {item.name}
                </span>
                <b>{item.value}%</b>
              </div>
            ))}
          </div>
        ) : <p>No device data available.</p>}
      </section>
    </>}
  </>
}


function ProfileSettings({ currentUser }) {
  const initials = (currentUser?.full_name || 'User')
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()

  return (
    <div className="page-container">
      <div className="page-heading">
        <div>
          <h2>Profile & Settings</h2>
          <p>Manage your personal information and account preferences.</p>
        </div>
      </div>

      <div className="settings-profile-banner">
        <div className="settings-avatar">{initials}</div>
        <div className="settings-profile-info">
          <h2>{currentUser?.full_name || 'User'}</h2>
          <p>{currentUser?.email || 'No email available'}</p>
          <span className="settings-role-badge">
            {currentUser?.role || 'Creator'} Account
          </span>
        </div>
      </div>

      <div className="settings-content-grid">
        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-icon">👤</div>
            <div>
              <h3>Personal Information</h3>
              <p>Your registered account details</p>
            </div>
          </div>

          <div className="settings-detail-list">
            <div className="settings-detail">
              <label>Full Name</label>
              <strong>{currentUser?.full_name || 'Not available'}</strong>
            </div>

            <div className="settings-detail">
              <label>Email Address</label>
              <strong>{currentUser?.email || 'Not available'}</strong>
            </div>

            <div className="settings-detail">
              <label>Account Type</label>
              <strong>{currentUser?.role || 'Not available'}</strong>
            </div>

            <div className="settings-detail">
              <label>User ID</label>
              <strong>#{currentUser?.user_id || 'N/A'}</strong>
            </div>
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-icon">⚙️</div>
            <div>
              <h3>Account Overview</h3>
              <p>Your CreatorIQ workspace</p>
            </div>
          </div>

          <div className="settings-overview-item">
            <span>Workspace</span>
            <strong>CreatorIQ Workspace</strong>
          </div>

          <div className="settings-overview-item">
            <span>Account Status</span>
            <span className="settings-active-badge">● Active</span>
          </div>

          <div className="settings-overview-item">
            <span>Platform</span>
            <strong>CreatorIQ</strong>
          </div>
        </section>
      </div>

      <div className="settings-note">
        <span>💡</span>
        <div>
          <strong>Manage your creator account</strong>
          <p>
            Your profile information is currently displayed from your
            registered account. Profile editing and additional preferences
            will be available in the next update.
          </p>
        </div>
      </div>
    </div>
  )
}

function Placeholder({ title }) {
  return <section className="panel placeholder"><div className="placeholder-icon"><TrendingUp size={25}/></div><h2>{title}</h2><p>This section is planned for the next development milestone. The Week 1 dashboard and navigation are ready to explore.</p><button className="outline-btn">Coming in a later week</button></section>
}


function Reports() {
  const [loading, setLoading] = useState('')
  const [feedback, setFeedback] = useState('')

  const token = sessionStorage.getItem('creatoriq_token')

  const downloadReport = async (format) => {
    setLoading(format)
    setFeedback('')

    try {
      const response = await fetch(
        `${API_URL}/api/reports/export/${format}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      if (!response.ok) {
        throw new Error(`Failed to download ${format.toUpperCase()} report`)
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = url
      link.download = `CreatorIQ_Report.${format === 'pdf' ? 'pdf' : 'xlsx'}`

      document.body.appendChild(link)
      link.click()
      link.remove()

      window.URL.revokeObjectURL(url)

      setFeedback(`${format.toUpperCase()} report downloaded successfully!`)
    } catch (error) {
      setFeedback(error.message)
    } finally {
      setLoading('')
    }
  }

  return (
    <div className="page-container">

      <div className="page-heading">
        <div>
          <h2>Reports</h2>
          <p>Generate and download your CreatorIQ performance reports.</p>
        </div>
      </div>

      <div className="stats-grid">

        <div className="stat-card">
          <span>Available Formats</span>
          <h2>2</h2>
        </div>

        <div className="stat-card">
          <span>Export Options</span>
          <h2>PDF & Excel</h2>
        </div>

      </div>

      <div className="report-grid">

        <div className="panel report-card">
          <div className="report-icon pdf-icon">
            <FileText size={28}/>
          </div>

          <h3>PDF Report</h3>

          <p>
            Download a formatted report containing your CreatorIQ
            analytics, revenue, sponsorship and notification data.
          </p>

          <button
            className="primary-btn"
            onClick={() => downloadReport('pdf')}
            disabled={loading !== ''}
          >
            {loading === 'pdf' ? 'Generating...' : 'Download PDF'}
          </button>
        </div>

        <div className="panel report-card">
          <div className="report-icon excel-icon">
            <FileText size={28}/>
          </div>

          <h3>Excel Report</h3>

          <p>
            Download your workspace report in spreadsheet format
            for further analysis and record keeping.
          </p>

          <button
            className="primary-btn"
            onClick={() => downloadReport('excel')}
            disabled={loading !== ''}
          >
            {loading === 'excel' ? 'Generating...' : 'Download Excel'}
          </button>
        </div>

      </div>

      {feedback && (
        <p className="success-message">{feedback}</p>
      )}

    </div>
  )
 }


function KPIManagement() {
  const [kpis, setKpis] = useState([])
  const [progress, setProgress] = useState([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState('')
  const [form, setForm] = useState({
    kpi_name: '',
    target_value: '',
    actual_value: '0',
    period: 'monthly'
  })
  const [actualInputs, setActualInputs] = useState({})

  const token = sessionStorage.getItem('creatoriq_token')

  const fetchKPIs = async () => {
    try {
      const headers = {
        Authorization: `Bearer ${token}`
      }

      const [kpiResponse, progressResponse] = await Promise.all([
        fetch(`${API_URL}/api/kpis`, { headers }),
        fetch(`${API_URL}/api/kpis/progress`, { headers })
      ])

      if (!kpiResponse.ok || !progressResponse.ok) {
        throw new Error('Failed to load KPI data')
      }

      const kpiData = await kpiResponse.json()
      const progressData = await progressResponse.json()

      setKpis(kpiData)
      setProgress(progressData)
    } catch (error) {
      setFeedback(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchKPIs()
  }, [])

  const createKPI = async (e) => {
    e.preventDefault()
    setFeedback('')

    try {
      const response = await fetch(`${API_URL}/api/kpis`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...form,
          target_value: Number(form.target_value),
          actual_value: Number(form.actual_value)
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to create KPI')
      }

      setForm({
        kpi_name: '',
        target_value: '',
        actual_value: '0',
        period: 'monthly'
      })

      setFeedback('KPI created successfully!')
      await fetchKPIs()
    } catch (error) {
      setFeedback(error.message)
    }
  }

  const updateKPI = async (id) => {
    try {
      const response = await fetch(`${API_URL}/api/kpis/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          actual_value: Number(actualInputs[id])
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to update KPI')
      }

      setFeedback('KPI performance updated successfully!')
      await fetchKPIs()
    } catch (error) {
      setFeedback(error.message)
    }
  }

  const deleteKPI = async (id) => {
    if (!window.confirm('Are you sure you want to delete this KPI?')) return

    try {
      const response = await fetch(`${API_URL}/api/kpis/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to delete KPI')
      }

      setFeedback('KPI deleted successfully!')
      await fetchKPIs()
    } catch (error) {
      setFeedback(error.message)
    }
  }

  const getProgress = (id) => {
    return progress.find(item => item.kpi_id === id)
  }

  if (loading) {
    return <div className="page-container">Loading KPI data...</div>
  }

  return (
    <div className="page-container">
      <div className="page-heading">
        <div>
          <h2>KPI Monitoring</h2>
          <p>Track your performance targets and monitor your progress.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Total KPIs</span>
          <h2>{kpis.length}</h2>
        </div>
        <div className="stat-card">
          <span>Targets Achieved</span>
          <h2>{progress.filter(item => item.is_target_achieved).length}</h2>
        </div>
        <div className="stat-card">
          <span>Targets In Progress</span>
          <h2>{progress.filter(item => !item.is_target_achieved).length}</h2>
        </div>
      </div>

      <div className="panel">
        <h3>Create New KPI</h3>

        <form onSubmit={createKPI} className="kpi-form">
          <input
            type="text"
            placeholder="KPI Name (e.g. Monthly Views)"
            value={form.kpi_name}
            onChange={e => setForm({...form, kpi_name: e.target.value})}
            required
          />

          <input
            type="number"
            placeholder="Target Value"
            min="1"
            value={form.target_value}
            onChange={e => setForm({...form, target_value: e.target.value})}
            required
          />

          <input
            type="number"
            placeholder="Current Actual Value"
            min="0"
            value={form.actual_value}
            onChange={e => setForm({...form, actual_value: e.target.value})}
            required
          />

          <select
            value={form.period}
            onChange={e => setForm({...form, period: e.target.value})}
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>

          <button type="submit" className="primary-btn">
            Create KPI
          </button>
        </form>
      </div>

      <div className="panel kpi-list">
        <h3>Your KPI Targets</h3>

        {kpis.length === 0 ? (
          <p>No KPIs created yet. Add your first KPI above.</p>
        ) : (
          <div className="kpi-grid">
            {kpis.map(kpi => {
              const item = getProgress(kpi.kpi_id)
              const percentage = Math.min(
                Math.max(Number(item?.progress_percentage || 0), 0),
                100
              )

              return (
                <div className="kpi-card" key={kpi.kpi_id}>
                  <div className="kpi-card-header">
                    <div>
                      <h3>{kpi.kpi_name}</h3>
                      <span>{kpi.period}</span>
                    </div>
                    <button
                      className="delete-btn"
                      onClick={() => deleteKPI(kpi.kpi_id)}
                    >
                      Delete
                    </button>
                  </div>

                  <div className="kpi-values">
                    <span>Actual: {kpi.actual_value}</span>
                    <span>Target: {kpi.target_value}</span>
                  </div>

                  <div className="kpi-progress-track">
                    <div
                      className="kpi-progress-fill"
                      style={{width: `${percentage}%`}}
                    />
                  </div>

                  <p className="kpi-percentage">
                    {Number(item?.progress_percentage || 0).toFixed(1)}% completed
                  </p>

                  {item?.is_target_achieved && (
                    <p className="kpi-achieved">Target achieved!</p>
                  )}

                  <div className="kpi-update">
                    <input
                      type="number"
                      min="0"
                      placeholder="Enter new actual value"
                      value={actualInputs[kpi.kpi_id] ?? ''}
                      onChange={e => setActualInputs({
                        ...actualInputs,
                        [kpi.kpi_id]: e.target.value
                      })}
                    />

                    <button
                      className="primary-btn"
                      disabled={
                        actualInputs[kpi.kpi_id] === undefined ||
                        actualInputs[kpi.kpi_id] === ''
                      }
                      onClick={() => updateKPI(kpi.kpi_id)}
                    >
                      Update
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {feedback && <p className="success-message">{feedback}</p>}
    </div>
  )
}

function RevenueAnalytics() {
  const [revenue, setRevenue] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [platform, setPlatform] = useState('youtube')
  const [revenueType, setRevenueType] = useState('advertisement')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [description, setDescription] = useState('')

  const token = sessionStorage.getItem('creatoriq_token')

  const fetchRevenue = async () => {
    try {
      setLoading(true)
      setError('')

      const headers = {
        Authorization: `Bearer ${token}`
      }

      const [revenueResponse, summaryResponse] = await Promise.all([
        fetch(`${API_URL}/api/revenue`, { headers }),
        fetch(`${API_URL}/api/revenue/summary`, { headers })
      ])

      if (!revenueResponse.ok) {
        throw new Error(`Revenue API failed: ${revenueResponse.status}`)
      }

      if (!summaryResponse.ok) {
        throw new Error(`Revenue summary API failed: ${summaryResponse.status}`)
      }

      const revenueData = await revenueResponse.json()
      const summaryData = await summaryResponse.json()

      setRevenue(revenueData)
      setSummary(summaryData)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRevenue()
  }, [])

  const handleAddRevenue = async e => {
    e.preventDefault()
    setMessage('')
    setError('')

    if (!amount || Number(amount) <= 0) {
      setError('Please enter a valid revenue amount.')
      return
    }

    try {
      setSaving(true)

      const response = await fetch(`${API_URL}/api/revenue`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          platform,
          revenue_type: revenueType,
          amount: Number(amount),
          currency,
          description: description.trim() || null
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.detail || 'Unable to add revenue.')
      }

      setAmount('')
      setDescription('')
      setMessage('Revenue record added successfully.')
      await fetchRevenue()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const formatNumber = value =>
    Number(value || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 2
    })

  const totalRevenue = Number(
  summary?.total_revenue_in_inr || 0
)

const platformTotals = (
  summary?.platform_totals_in_inr || []
).reduce((groups, item) => {
  groups[item.platform] = Number(
    item.total_amount_in_inr || 0
  )
  return groups
}, {})

const revenueBySource = revenue.reduce((groups, item) => {
  const source = item.revenue_type || 'Other'

  groups[source] = (groups[source] || 0) +
    Number(item.amount_in_inr || 0)

  return groups
}, {})

  return (
    <div className="page-content">
      <div className="welcome-row">
        <div>
          <h1>Revenue & Earnings</h1>
          <p>Track your income from different content platforms.</p>
        </div>
        <span className="demo-label">LIVE DATABASE DATA</span>
      </div>

      {loading && <p>Loading revenue records...</p>}
      {error && <p className="auth-message">{error}</p>}
      {message && <p className="success-message">{message}</p>}

      {!loading && !error && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-top">
                <span>Total revenue (INR)</span>
                <span className="stat-icon yellow"><Wallet size={19}/></span>
              </div>
              <div className="stat-value">₹{formatNumber(totalRevenue)}</div>
              <div className="stat-foot">From your revenue records</div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Revenue records</span>
                <span className="stat-icon lavender"><FileText size={19}/></span>
              </div>
              <div className="stat-value">{revenue.length}</div>
              <div className="stat-foot">Total recorded entries</div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Platforms</span>
                <span className="stat-icon blue"><TrendingUp size={19}/></span>
              </div>
              <div className="stat-value">{Object.keys(platformTotals).length}</div>
              <div className="stat-foot">Platforms with earnings</div>
            </div>
          </div>

          <section className="panel revenue-form-panel">
            <div className="panel-heading">
              <div>
                <h3>Add revenue record</h3>
                <p>Enter income received from a platform or campaign.</p>
              </div>
            </div>

            <form className="revenue-form" onSubmit={handleAddRevenue}>
              <label>
                Platform
                <select value={platform} onChange={e => setPlatform(e.target.value)}>
                  <option value="youtube">YouTube</option>
                  <option value="instagram">Instagram</option>
                  <option value="facebook">Facebook</option>
                  <option value="tiktok">TikTok</option>
                  <option value="x">X</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="snapchat">Snapchat</option>
                </select>
              </label>

              <label>
                Revenue type
                <select value={revenueType} onChange={e => setRevenueType(e.target.value)}>
                  <option value="advertisement">Advertisement</option>
                  <option value="sponsorship">Sponsorship</option>
                  <option value="affiliate">Affiliate</option>
                  <option value="subscription">Subscription</option>
                  <option value="other">Other</option>
                </select>
              </label>

              <label>
                Amount
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  required
                />
              </label>

              <label>
                Currency
                <select value={currency} onChange={e => setCurrency(e.target.value)}>
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </label>

              <label className="revenue-description">
                Description
                <input
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Example: YouTube monthly ad earnings"
                />
              </label>

              <button className="primary-btn" type="submit" disabled={saving}>
                <Plus size={16}/>
                {saving ? 'Saving...' : 'Add revenue'}
              </button>
            </form>
          </section>

          <section className="panel table-panel">
            <div className="panel-heading">
              <div>
                <h3>Revenue records</h3>
                <p>Your recorded earnings and their details.</p>
              </div>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
  <tr>
    <th>PLATFORM</th>
    <th>REVENUE TYPE</th>
    <th>ORIGINAL AMOUNT</th>
    <th>CURRENCY</th>
    <th>INR EQUIVALENT</th>
    <th>EXCHANGE RATE</th>
    <th>DESCRIPTION</th>
    <th>DATE</th>
  </tr>
</thead>
                <tbody>
                  {revenue.length > 0 ? revenue.map(item => (
                    <tr key={item.revenue_id}>
  <td>{item.platform}</td>
  <td>{item.revenue_type}</td>
  <td><b>{formatNumber(item.amount)}</b></td>
  <td>{item.currency}</td>
  <td>
    {item.amount_in_inr != null
      ? `₹${formatNumber(item.amount_in_inr)}`
      : 'Pending conversion'}
  </td>
  <td>
    {item.exchange_rate != null
      ? Number(item.exchange_rate).toFixed(4)
      : '—'}
  </td>
  <td>{item.description || '—'}</td>
  <td>
    {item.earned_at
      ? new Date(item.earned_at).toLocaleDateString('en-IN')
      : '—'}
  </td>
</tr>
                  )) : (
                    <tr>
                      <td colSpan="8">No revenue records found. Add your first record above.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

         
<div className="table-panel revenue-source-panel">
  <div className="section-header">
    <h3>Revenue by Source</h3>
    <p>See how each revenue category contributes to your total earnings.</p>
  </div>

  <div className="revenue-source-list">
    {Object.entries(revenueBySource).length > 0 ? (
      Object.entries(revenueBySource).map(([source, total]) => {
        const percentage = totalRevenue > 0
          ? (total / totalRevenue) * 100
          : 0

        return (
          <div className="revenue-source-item" key={source}>
            <div className="revenue-source-info">
              <span className="revenue-source-name">
                {source.replace(/_/g, ' ')}
              </span>
              <strong>₹{formatNumber(total)}</strong>
            </div>

            <div className="revenue-source-track">
              <div
                className="revenue-source-fill"
                style={{ width: `${percentage}%` }}
              />
            </div>

            <span className="revenue-source-percentage">
              {percentage.toFixed(1)}% of total revenue
            </span>
          </div>
        )
      })
    ) : (
      <p className="empty-state">No revenue sources available.</p>
    )}
  </div>
</div>


          <section className="panel table-panel">
            <div className="panel-heading">
              <div>
                <h3>Platform-wise earnings</h3>
                <p>Revenue grouped by platform (recorded currencies may differ).</p>
              </div>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>PLATFORM</th>
                    <th>RECORDS</th>
                    <th>TOTAL AMOUNT (INR )</th>
                  </tr>
                </thead>
                <tbody>
  {Object.keys(platformTotals).length > 0 ? (
    Object.entries(platformTotals).map(([name, total]) => (
      <tr key={name}>
        <td>{name}</td>
        <td>
          {revenue.filter(
            item => item.platform === name
          ).length}
        </td>
        <td>
          ₹{formatNumber(total)}
        </td>
      </tr>
    ))
  ) : (
    <tr>
      <td colSpan="3">
        No platform earnings available.
      </td>
    </tr>
  )}
</tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}


function Sponsorships() {
  const [sponsorships, setSponsorships] = useState([])
  const [summary, setSummary] = useState({
  total_deals: 0,
  total_deal_value: 0,
  pending_deals: 0,
  active_deals: 0,
  completed_deals: 0,
  cancelled_deals: 0
  })

  const [brandName, setBrandName] = useState('')
  const [campaignName, setCampaignName] = useState('')
  const [platform, setPlatform] = useState('youtube')
  const [dealAmount, setDealAmount] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [status, setStatus] = useState('pending')
  const [startDate, setStartDate] = useState('')
  const [deadline, setDeadline] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)

  const token = sessionStorage.getItem('creatoriq_token')

  const fetchSponsorships = async () => {
    try {
      const headers = {
        Authorization: `Bearer ${token}`
      }

      const [recordsResponse, summaryResponse] = await Promise.all([
        fetch(`${API_URL}/api/sponsorships`, { headers }),
        fetch(`${API_URL}/api/sponsorships/summary`, { headers })
      ])

      if (!recordsResponse.ok || !summaryResponse.ok) {
        throw new Error('Unable to load sponsorship data')
      }

      const records = await recordsResponse.json()
      const summaryData = await summaryResponse.json()

      setSponsorships(records)
      setSummary(summaryData)
    } catch (error) {
      setMessage(error.message)
    }
  }

  useEffect(() => {
    fetchSponsorships()
  }, [])

  const handleAddSponsorship = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      const response = await fetch(`${API_URL}/api/sponsorships`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          brand_name: brandName,
          campaign_name: campaignName,
          platform,
          deal_amount: Number(dealAmount),
          currency,
          status,
          start_date: startDate || null,
          deadline: deadline || null,
          description
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to add sponsorship')
      }

      setBrandName('')
      setCampaignName('')
      setPlatform('youtube')
      setDealAmount('')
      setCurrency('INR')
      setStatus('pending')
      setStartDate('')
      setDeadline('')
      setDescription('')

      setMessage('Sponsorship added successfully!')
      await fetchSponsorships()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleEditSponsorship = (item) => {
  setEditingId(item.sponsorship_id)
  setBrandName(item.brand_name || '')
  setCampaignName(item.campaign_name || '')
  setPlatform(item.platform || 'youtube')
  setDealAmount(item.deal_amount || '')
  setCurrency(item.currency || 'INR')
  setStatus(item.status || 'pending')
  setStartDate(item.start_date || '')
  setDeadline(item.deadline || '')
  setDescription(item.description || '')

  setMessage('Editing sponsorship. Update the details below.')
  window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleUpdateSponsorship = async (e) => {
  e.preventDefault()
  setLoading(true)
  setMessage('')

  try {
    const response = await fetch(
      `${API_URL}/api/sponsorships/${editingId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          brand_name: brandName,
          campaign_name: campaignName,
          platform,
          deal_amount: Number(dealAmount),
          currency,
          status,
          start_date: startDate || null,
          deadline: deadline || null,
          description
        })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Failed to update sponsorship')
    }

    setEditingId(null)
    setBrandName('')
    setCampaignName('')
    setPlatform('youtube')
    setDealAmount('')
    setCurrency('INR')
    setStatus('pending')
    setStartDate('')
    setDeadline('')
    setDescription('')

    setMessage('Sponsorship updated successfully!')
    await fetchSponsorships()
  } catch (error) {
    setMessage(error.message)
  } finally {
    setLoading(false)
  }
  }

  const handleDeleteSponsorship = async (id) => {
  const confirmed = window.confirm(
    'Are you sure you want to delete this sponsorship?'
  )

  if (!confirmed) return

  try {
    const response = await fetch(
      `${API_URL}/api/sponsorships/${id}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Failed to delete sponsorship')
    }

    setMessage('Sponsorship deleted successfully!')
    await fetchSponsorships()
  } catch (error) {
    setMessage(error.message)
  }
  }

  const handleStatusChange = async (id, newStatus) => {
    try {
      const response = await fetch(
        `${API_URL}/api/sponsorships/${id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status: newStatus })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to update status')
      }

      setMessage('Sponsorship status updated successfully!')
      await fetchSponsorships()
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="page-container">
      <div className="page-heading">
        <div>
          <h2>Sponsorship Management</h2>
          <p>Manage brand collaborations and campaign deals.</p>
        </div>
      </div>

      
<div className="stats-grid">
  <div className="stat-card">
    <span>Total Sponsorships</span>
    <h2>{summary.total_deals ?? 0}</h2>
  </div>

  <div className="stat-card">
    <span>Active Deals</span>
    <h2>{summary.active_deals ?? 0}</h2>
  </div>

  <div className="stat-card">
    <span>Pending Deals</span>
    <h2>{summary.pending_deals ?? 0}</h2>
  </div>

  <div className="stat-card">
    <span>Total Deal Value</span>
    <h2>{Number(summary.total_deal_value || 0).toLocaleString()} INR</h2>
  </div>
</div>


      <div className="panel sponsorship-form-panel">
        <div className="panel-heading">
          <div>
            <h3>{editingId ? 'Edit Sponsorship' : 'Add New Sponsorship'}</h3>
            <p>Enter the details of your brand collaboration.</p>
          </div>
        </div>

        <form
  className="sponsorship-form"
  onSubmit={editingId ? handleUpdateSponsorship : handleAddSponsorship}
  >
          <label>
            Brand name
            <input
              value={brandName}
              onChange={e => setBrandName(e.target.value)}
              placeholder="Enter brand name"
              required
            />
          </label>

          <label>
            Campaign name
            <input
              value={campaignName}
              onChange={e => setCampaignName(e.target.value)}
              placeholder="Enter campaign name"
              required
            />
          </label>

          <label>
            Platform
            <select value={platform} onChange={e => setPlatform(e.target.value)}>
              <option value="youtube">YouTube</option>
              <option value="instagram">Instagram</option>
              <option value="facebook">Facebook</option>
              <option value="tiktok">TikTok</option>
              <option value="x">X</option>
              <option value="linkedin">LinkedIn</option>
              <option value="snapchat">Snapchat</option>
            </select>
          </label>

          <label>
            Deal amount
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={dealAmount}
              onChange={e => setDealAmount(e.target.value)}
              placeholder="Enter amount"
              required
            />
          </label>

          <label>
            Currency
            <select value={currency} onChange={e => setCurrency(e.target.value)}>
              <option value="INR">INR</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>
          </label>

          <label>
            Status
            <select value={status} onChange={e => setStatus(e.target.value)}>
              <option value="pending">Pending</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>

          <label>
            Start date
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
            />
          </label>

          <label>
            Deadline
            <input
              type="date"
              value={deadline}
              onChange={e => setDeadline(e.target.value)}
            />
          </label>

          <label className="sponsorship-description">
            Description
            <input
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Campaign details (optional)"
            />
          </label>

          <button type="submit" disabled={loading}>
  {loading ? 'Saving...' : editingId ? 'Update Sponsorship' : 'Add Sponsorship'}
          </button>
        </form>

        {message && <p className="success-message">{message}</p>}
      </div>

      <div className="table-panel">
        <div className="panel-heading">
          <div>
            <h3>Sponsorship Records</h3>
            <p>View and manage your brand collaborations.</p>
          </div>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>BRAND</th>
                <th>CAMPAIGN</th>
                <th>PLATFORM</th>
                <th>DEAL VALUE</th>
                <th>STATUS</th>
                <th>DEADLINE</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {sponsorships.length === 0 ? (
                <tr>
                  <td colSpan="7">No sponsorship records found.</td>
                </tr>
              ) : (
                sponsorships.map(item => (
                  <tr key={item.sponsorship_id}>
                    <td><b>{item.brand_name}</b></td>
                    <td>{item.campaign_name}</td>
                    <td>{item.platform}</td>
                    <td>{item.currency} {Number(item.deal_amount).toLocaleString()}</td>
                    <td>
                      <select
                        value={item.status}
                        onChange={e => handleStatusChange(item.sponsorship_id, e.target.value)}
                      >
                        <option value="pending">Pending</option>
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td>{item.deadline || '—'}</td>
                      <td>
                        <button
                        type="button"
                        onClick={() => handleEditSponsorship(item)}
                        >
                       Edit
                       </button>
                      </td>
                    <button
                     type="button"
                     className="delete-button"
                     onClick={() => handleDeleteSponsorship(item.sponsorship_id)}
                    >
                    Delete
                    </button>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}


function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState('')

  const token = sessionStorage.getItem('creatoriq_token')

  const unreadCount = notifications.filter(item => !item.is_read).length
  const readCount = notifications.length - unreadCount

  const fetchNotifications = async () => {
    try {
      setLoading(true)

      const response = await fetch(`${API_URL}/api/notifications`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to load notifications')
      }

      const data = await response.json()
      setNotifications(data)
      setFeedback('')
    } catch (error) {
      setFeedback(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
  fetchNotifications()

  const interval = setInterval(() => {
    fetchNotifications()
  }, 30000)

  return () => clearInterval(interval)
  }, [])

  const handleMarkRead = async (id) => {
    try {
      const response = await fetch(
        `${API_URL}/api/notifications/${id}/read`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      if (!response.ok) {
        throw new Error('Failed to mark notification as read')
      }

      await fetchNotifications()
      setFeedback('Notification marked as read.')
    } catch (error) {
      setFeedback(error.message)
    }
  }

  const handleMarkAllRead = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/notifications/read-all`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      if (!response.ok) {
        throw new Error('Failed to mark all notifications as read')
      }

      await fetchNotifications()
      setFeedback('All notifications marked as read.')
    } catch (error) {
      setFeedback(error.message)
    }
  }

  const handleDelete = async (id) => {
    try {
      const response = await fetch(
        `${API_URL}/api/notifications/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      if (!response.ok) {
        throw new Error('Failed to delete notification')
      }

      await fetchNotifications()
      setFeedback('Notification deleted successfully.')
    } catch (error) {
      setFeedback(error.message)
    }
  }

  return (
    <div className="page-container">

      <div className="page-heading">
        <div>
          <h2>Notifications</h2>
          <p>
            Stay updated with your CreatorIQ workspace activities.
          </p>
        </div>

        <button
          className="outline-btn"
          onClick={fetchNotifications}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="stats-grid">

        <div className="stat-card">
          <span>Total Notifications</span>
          <h2>{notifications.length}</h2>
        </div>

        <div className="stat-card">
          <span>Unread Notifications</span>
          <h2>{unreadCount}</h2>
        </div>

        <div className="stat-card">
          <span>Read Notifications</span>
          <h2>{readCount}</h2>
        </div>

      </div>

      <div className="panel notification-list-panel">

        <div className="panel-heading notification-list-heading">
          <div>
            <h3>All Notifications</h3>
            <p>You have {unreadCount} unread notifications.</p>
          </div>

          <button
            className="outline-btn"
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0 || loading}
          >
            Mark All as Read
          </button>
        </div>

        {feedback && (
          <p className="success-message">{feedback}</p>
        )}

        <div className="notification-list">

          {loading ? (
            <div className="notification-empty">
              Loading notifications...
            </div>
          ) : notifications.length === 0 ? (
            <div className="notification-empty">
              <h3>You're all caught up!</h3>
              <p>No notifications available right now.</p>
            </div>
          ) : (
            notifications.map(item => (
              <div
                className={`notification-item ${item.is_read ? 'read' : 'unread'}`}
                key={item.notification_id}
              >

                <div className="notification-indicator">
                  <span
                    className={item.is_read ? 'read-dot' : 'unread-dot'}
                  />
                </div>

                <div className="notification-content">

                  <div className="notification-title-row">
                    <h4>{item.title}</h4>

                    <span className="notification-type">
                      {item.notification_type}
                    </span>
                  </div>

                  <p>{item.message}</p>

                  <small>
                    {new Date(item.created_at).toLocaleString()}
                  </small>

                </div>

                <div className="notification-actions">

                  {!item.is_read && (
                    <button
                      className="outline-btn"
                      onClick={() => handleMarkRead(item.notification_id)}
                    >
                      Mark Read
                    </button>
                  )}

                  <button
                    className="notification-delete-btn"
                    onClick={() => handleDelete(item.notification_id)}
                  >
                    Delete
                  </button>

                </div>

              </div>
            ))
          )}

        </div>
      </div>
    </div>
  )
}

function SocialAccounts() {
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [platform, setPlatform] = useState('youtube')
  const [accountIdInput, setAccountIdInput] = useState('')
  const [accountNameInput, setAccountNameInput] = useState('')
  const [message, setMessage] = useState('')
  const [syncingId, setSyncingId] = useState(null)
  const [youtubeData, setYoutubeData] = useState(null)
  const [youtubeLoading, setYoutubeLoading] = useState(true)
  const [youtubeError, setYoutubeError] = useState('')
  const [facebookData, setFacebookData] = useState(null)
  const [facebookLoading, setFacebookLoading] = useState(true)
  const [facebookError, setFacebookError] = useState('')
  const [instagramData, setInstagramData] = useState(null)
  const [instagramLoading, setInstagramLoading] = useState(true)
  const [instagramError, setInstagramError] = useState('')
  const token = sessionStorage.getItem('creatoriq_token')

  const platforms = [
    'youtube',
    'instagram',
    'tiktok',
    'facebook',
    'x',
    'linkedin',
    'snapchat'
  ]

  const fetchAccounts = async () => {
    try {
      const response = await fetch(`${API_URL}/api/social-accounts`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (!response.ok) throw new Error('Unable to load accounts')

      const data = await response.json()
      setAccounts(data)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }
  const fetchYouTubeData = async () => {
  try {
    setYoutubeLoading(true)
    setYoutubeError('')

    const response = await fetch(
      `${API_URL}/api/integrations/youtube/channel/UCUPIAWms4nrFBqrzgnhBaAA`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Unable to fetch YouTube data')
    }

    setYoutubeData(data)

  } catch (error) {
    setYoutubeError(error.message)
  } finally {
    setYoutubeLoading(false)
  }
  }
  const fetchFacebookData = async () => {
  try {
    setFacebookLoading(true)
    setFacebookError('')

    const response = await fetch(
      `${API_URL}/api/integrations/facebook/page-insights`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data.detail || 'Unable to fetch Facebook insights.'
      )
    }

    setFacebookData(data)

  } catch (error) {
    setFacebookError(error.message)
  } finally {
    setFacebookLoading(false)
  }
  }


  const fetchInstagramData = async () => {
    try {
      setInstagramLoading(true)
      setInstagramError('')

      const response = await fetch(
        `${API_URL}/api/integrations/instagram/account-insights`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'Unable to fetch Instagram insights.'
        )
      }

      setInstagramData(data)

    } catch (error) {
      setInstagramError(error.message)
    } finally {
      setInstagramLoading(false)
    }
  }


  useEffect(() => {
  fetchAccounts()
  fetchYouTubeData()
  fetchFacebookData()
  fetchInstagramData()
  }, [])

  const handleAddAccount = async (e) => {
    e.preventDefault()
    setMessage('')

    try {
      const response = await fetch(`${API_URL}/api/social-accounts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
  platform,
  platform_account_id: accountIdInput.trim(),
  username: accountNameInput.trim(),
  display_name: accountNameInput.trim() || null
})
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to add account')
      }

      setMessage('Account added successfully!')
      setAccountIdInput('')
      setAccountNameInput('')
      fetchAccounts()
    } catch (error) {
      setMessage(error.message)
    }
  }

  const handleDisconnect = async (accountId) => {
    try {
      const response = await fetch(
        `${API_URL}/api/social-accounts/${accountId}/disconnect`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      if (!response.ok) throw new Error('Unable to disconnect account')

      setMessage('Account disconnected successfully.')
      fetchAccounts()
    } catch (error) {
      setMessage(error.message)
    }
  }

  
const handleSync = async (accountId) => {
  setSyncingId(accountId)
  setMessage('')

  try {
    // Find the selected social account
    const selectedAccount = accounts.find(
      (account) => account.account_id === accountId
    )

    if (!selectedAccount) {
      throw new Error('Social account not found')
    }

    // Use live synchronization for YouTube
    const syncEndpoint =
      selectedAccount.platform === 'youtube'
        ? 'sync-youtube'
        : 'sync-demo'

    const response = await fetch(
      `${API_URL}/api/social-accounts/${accountId}/${syncEndpoint}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Unable to synchronize data')
    }

    if (selectedAccount.platform === 'youtube') {
      setMessage(
        `Live YouTube sync successful! ${data.records_added} records added, ${data.records_updated} updated.`
      )
    } else {
      setMessage(
        `Demo sync successful! ${data.records_added} records added, ${data.records_skipped} skipped.`
      )
    }

    await fetchAccounts()

  } catch (error) {
    setMessage(error.message)
  } finally {
    setSyncingId(null)
  }
}


  return (
    <div className="social-page">
      
<section className="youtube-live-card">
  <div className="youtube-card-header">
    <div className="youtube-channel-info">
      <div className="youtube-icon">
        <Youtube size={22} />
      </div>
      <div>
        <h3>YouTube Analytics</h3>
        <p>Preethi · Channel performance</p>
      </div>
    </div>

    <span className="youtube-live-badge">
      <span></span> Live API
    </span>
  </div>

  {youtubeLoading ? (
    <p>Loading YouTube statistics...</p>
  ) : youtubeError ? (
    <p className="youtube-error">{youtubeError}</p>
  ) : youtubeData ? (
    <>
      <p className="youtube-channel-name">
        Channel: {youtubeData.channel_name}
      </p>

      <div className="youtube-stats-grid">
        <div className="youtube-stat-card">
          <div className="youtube-stat-icon subscribers-icon">
            <Users size={20} />
          </div>
          <h2>{youtubeData.subscribers.toLocaleString()}</h2>
          <p>Subscribers</p>
        </div>

        <div className="youtube-stat-card">
          <div className="youtube-stat-icon views-icon">
            <Eye size={20} />
          </div>
          <h2>{youtubeData.total_views.toLocaleString()}</h2>
          <p>Total Views</p>
        </div>

        <div className="youtube-stat-card">
          <div className="youtube-stat-icon videos-icon">
            <Video size={20} />
          </div>
          <h2>{youtubeData.total_videos.toLocaleString()}</h2>
          <p>Total Videos</p>
        </div>
      </div>

      <p className="youtube-source">
        Data source: YouTube Data API v3
      </p>
    </>
  ) : null}
</section>
<section className="youtube-live-card">
  <div className="youtube-card-header">
    <div className="youtube-channel-info">
      <div className="youtube-icon">
        <Users size={22} />
      </div>

      <div>
        <h3>Facebook Page Insights</h3>
        <p>Creatoriq · Page performance</p>
      </div>
    </div>

    <span className="youtube-live-badge">
      <span></span> Live API
    </span>
  </div>

  {facebookLoading ? (
    <p>Loading Facebook insights...</p>
  ) : facebookError ? (
    <p className="youtube-error">{facebookError}</p>
  ) : facebookData ? (
    <>
      {facebookData.insights.map((item) => {
        const latestValue = item.values?.length
          ? item.values[item.values.length - 1]
          : null

        return (
          <div className="youtube-stats-grid" key={item.metric}>
            <div className="youtube-stat-card">
              <div className="youtube-stat-icon views-icon">
                <TrendingUp size={20} />
              </div>

              <h2>
                {latestValue?.value != null
                  ? Number(latestValue.value).toLocaleString('en-IN')
                  : 'N/A'}
              </h2>

              <p>{item.title || item.metric}</p>

              {latestValue?.end_time && (
                <small>
                  Updated: {new Date(latestValue.end_time).toLocaleDateString('en-IN')}
                </small>
              )}
            </div>
          </div>
        )
      })}

      <p className="youtube-source">
        Data source: Facebook Graph API · Page ID: {facebookData.page_id}
      </p>
    </>
  ) : null}
</section>
{/* INSTAGRAM LIVE ANALYTICS */}

<section className="instagram-live-card">

  <div className="instagram-card-header">

    <div className="instagram-heading">

      <div className="instagram-icon">
        <Instagram size={24} />
      </div>

      <div>
        <h3>Instagram Analytics</h3>
        <p>@{instagramData?.username || 'Instagram Professional Account'}</p>
      </div>

    </div>

    <div className="instagram-header-actions">

      <span className="instagram-live-badge">
        <span></span> Live API
      </span>

      <button
        className="instagram-refresh-btn"
        onClick={fetchInstagramData}
        disabled={instagramLoading}
        type="button"
      >
        ↻ Refresh
      </button>

    </div>

  </div>

  {instagramLoading ? (
    <p className="instagram-status">
      Loading Instagram analytics...
    </p>
  ) : instagramError ? (
    <p className="instagram-error">{instagramError}</p>
  ) : instagramData ? (

    <>

      <div className="instagram-stats-grid">

        <div className="instagram-stat-card">
          <div className="instagram-stat-icon">
            <Users size={20} />
          </div>

          <h2>
            {(instagramData.followers || 0).toLocaleString('en-IN')}
          </h2>

          <p>Followers</p>
        </div>

        <div className="instagram-stat-card">
          <div className="instagram-stat-icon">
            <Video size={20} />
          </div>

          <h2>
            {(instagramData.total_posts || 0).toLocaleString('en-IN')}
          </h2>

          <p>Total Posts</p>
        </div>

        <div className="instagram-stat-card">
          <div className="instagram-stat-icon">
            <Eye size={20} />
          </div>

          <h2>
            {(() => {
              const metric = instagramData.reach?.find(
                item => item.name === 'reach'
              )
              const values = metric?.values || []

              return Number(
                values.length
                  ? values[values.length - 1].value
                  : 0
              ).toLocaleString('en-IN')
            })()}
          </h2>

          <p>Reach</p>
        </div>

        <div className="instagram-stat-card">
          <div className="instagram-stat-icon">
            <TrendingUp size={20} />
          </div>

          <h2>
            {(() => {
              const metric = instagramData.total_value_insights?.find(
                item => item.name === 'profile_views'
              )

              return Number(
                metric?.total_value?.value ?? 0
              ).toLocaleString('en-IN')
            })()}
          </h2>

          <p>Profile Views</p>
        </div>

        <div className="instagram-stat-card">
          <div className="instagram-stat-icon">
            <Heart size={20} />
          </div>

          <h2>
            {(() => {
              const metric = instagramData.total_value_insights?.find(
                item => item.name === 'total_interactions'
              )

              return Number(
                metric?.total_value?.value ?? 0
              ).toLocaleString('en-IN')
            })()}
          </h2>

          <p>Total Interactions</p>
        </div>

      </div>

      <p className="instagram-source">
        Data source: Instagram Graph API · Professional Account Insights
      </p>

    </>

  ) : null}

</section>
      <div>
        <h2 className="text-xl font-semibold">Social Media Accounts</h2>
        <p className="text-sm text-gray-500 mt-1">
          Add and manage your creator accounts across platforms.
        </p>
      </div>

      <form
        onSubmit={handleAddAccount}
        className="bg-white rounded-xl border border-gray-200 p-5 space-y-4"
      >
        
        <h3 className="font-semibold">Connect Social Account</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="border rounded-lg p-3"
          >
            {platforms.map((item) => (
              <option key={item} value={item}>
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </option>
            ))}
          </select>

          <input
  value={accountIdInput}
  onChange={(e) => setAccountIdInput(e.target.value)}
  placeholder="Platform Account ID"
  required
  className="border rounded-lg p-3"
/>

          <input
            value={accountNameInput}
            onChange={(e) => setAccountNameInput(e.target.value)}
            placeholder="Display name (optional)"
            className="border rounded-lg p-3"
          />
        </div>

        <button
  type="submit"
  className="bg-black text-white px-5 py-2.5 rounded-lg"
>
  Connect Account
</button>

        {message && (
          <p className="text-sm text-blue-600">{message}</p>
        )}
      </form>

      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold mb-4">Your Connected Accounts</h3>

        {loading ? (
          <p className="text-gray-500">Loading accounts...</p>
        ) : accounts.length === 0 ? (
          <p className="text-gray-500">No social accounts added yet.</p>
        ) : (
          <div className="space-y-3">
            {accounts.map((account) => (
              <div
                key={account.account_id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border rounded-lg p-4"
              >
                <div>
                  <p className="font-medium capitalize">
                    {account.platform}
                  </p>

                  <p className="text-sm text-gray-500">
                    @{account.username}
                  </p>

                  <p className="text-xs text-gray-400">
                    Status: {account.connection_status}
                  </p>

                  <p className="text-xs text-gray-400">
                    Last synced: {account.last_synced_at
                      ? new Date(account.last_synced_at).toLocaleString()
                      : 'Never'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSync(account.account_id)}
                    disabled={syncingId !== null}
                    className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm hover:bg-blue-700 disabled:opacity-50"
                  >
                    {syncingId === account.account_id
  ? 'Syncing...'
  : account.platform === 'youtube'
    ? 'Sync Live Data'
    : 'Sync Demo Data'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDisconnect(account.account_id)}
                    className="border rounded-lg px-4 py-2 text-sm hover:bg-gray-50"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-gray-500">
        Note: Synchronization currently uses simulated demo data, not live social media APIs.
      </p>
    </div>
    
  )
}

function App() {
  const [currentUser, setCurrentUser] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [authChecking, setAuthChecking] = useState(true)

  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const checkLogin = async () => {
      const token = sessionStorage.getItem('creatoriq_token')

      if (!token) {
        setAuthChecking(false)
        return
      }

      try {
        const response = await fetch(`${API_URL}/api/me`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        if (!response.ok) {
          throw new Error('Session expired')
        }

        const profile = await response.json()

        setCurrentUser({
          ...profile,
          name: profile.full_name
        })

      } catch (error) {
        sessionStorage.removeItem('creatoriq_token')
        setCurrentUser(null)
      } finally {
        setAuthChecking(false)
      }
    }

    checkLogin()
  }, [])

  const handleLogin = (profile, token) => {
    sessionStorage.setItem('creatoriq_token', token)

    setCurrentUser({
      ...profile,
      name: profile.full_name
    })

    navigate('/')
  }

  const handleLogout = () => {
    sessionStorage.removeItem('creatoriq_token')
    setCurrentUser(null)
    navigate('/')
  }

  const title = ({
    '/': 'Overview',
    '/content': 'Content analytics',
    '/audience': 'Audience analytics',
    '/social-accounts': 'Social Accounts',
    '/revenue': 'Revenue analytics',
    '/reports': 'Reports',
    '/settings': 'Profile & settings'
  })[location.pathname] || 'Overview'

  if (authChecking) {
    return <div className="auth-page">Loading CreatorIQ...</div>
  }

  if (!currentUser) {
    return <Auth onLogin={handleLogin}/>
  }

  return (
    <div className="app-shell">
      <Sidebar
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        currentUser={currentUser}
      />

      {mobileOpen && (
        <button className="scrim" onClick={() => setMobileOpen(false)}>
          <X/>
        </button>
      )}

      <main className="main-area">
        <Header
          title={title}
          setMobileOpen={setMobileOpen}
          currentUser={currentUser}
          onLogout={handleLogout}
        />

      <div className="page-content">
  <Routes>
    {currentUser.role === 'administrator' ? (
      <>
        <Route path="/" element={<AdminDashboard />} />
        <Route path="/users" element={<UserManagement />} />
        <Route path="/activity" element={<AdminDashboard />} />
        <Route path="/reports" element={<AdminReports />} />
        <Route path="/settings" element={<ProfileSettings currentUser={currentUser} />} />
      </>
    ) : (
      <>
        <Route path="/" element={<Overview currentUser={currentUser}/>}/>
        <Route path="/content" element={<ContentAnalytics/>}/>
        <Route path="/trends" element={<GrowthTrends/>}/>
        <Route path="/hashtags" element={<HashtagAnalytics/>}/>
        <Route path="/audience" element={<AudienceAnalytics/>}/>
        <Route path="/social-accounts" element={<SocialAccounts />} />
        <Route path="/revenue" element={<RevenueAnalytics/>}/>
        <Route path="/sponsorships" element={<Sponsorships/>}/>
        <Route path="/notifications" element={<Notifications/>}/>
        <Route path="/reports" element={<Reports/>}/>
        <Route path="/kpi" element={<KPIManagement />} />
        <Route path="/settings" element={<ProfileSettings currentUser={currentUser} />}/>
      </>
    )}
  </Routes>
</div>
      </main>
    </div>
  )
}
function UserManagement() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const token = sessionStorage.getItem('creatoriq_token')

        const response = await fetch(`${API_URL}/api/admin/users`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        if (!response.ok) {
          throw new Error("Unable to fetch users")
        }

        const data = await response.json()
        setUsers(data)

      } catch (error) {
        console.error(error)
      } finally {
        setLoading(false)
      }
    }

    fetchUsers()
  }, [])

  const filteredUsers = users.filter(user =>
    user.full_name.toLowerCase().includes(search.toLowerCase()) ||
    user.email.toLowerCase().includes(search.toLowerCase()) ||
    user.role.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <h2>User Management</h2>
      <p>View and monitor all registered CreatorIQ accounts.</p>

      <input
        type="text"
        placeholder="Search by name, email or role..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading ? (
        <p>Loading users...</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>User ID</th>
              <th>Full Name</th>
              <th>Email</th>
              <th>Role</th>
            </tr>
          </thead>

          <tbody>
            {filteredUsers.map(user => (
              <tr key={user.user_id}>
                <td>{user.user_id}</td>
                <td>{user.full_name}</td>
                <td>{user.email}</td>
                <td>{user.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
function AdminReports() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const token = sessionStorage.getItem('creatoriq_token')

        const response = await fetch(`${API_URL}/api/admin/users`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        if (!response.ok) {
          throw new Error("Failed to load report data")
        }

        const data = await response.json()
        setUsers(data)

      } catch (error) {
        console.error(error)
      } finally {
        setLoading(false)
      }
    }

    fetchUsers()
  }, [])

  const roleCount = (role) =>
    users.filter(user => user.role === role).length

  return (
    <div>
      <h2>Administrator Reports</h2>
      <p>Platform-wide user registration and role distribution report.</p>

      {loading ? (
        <p>Loading report...</p>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <h3>Total Registered Users</h3>
              <h2>{users.length}</h2>
            </div>

            <div className="stat-card">
              <h3>Creators</h3>
              <h2>{roleCount('creator')}</h2>
            </div>

            <div className="stat-card">
              <h3>Agencies</h3>
              <h2>{roleCount('agency')}</h2>
            </div>

            <div className="stat-card">
              <h3>Marketing Teams</h3>
              <h2>{roleCount('marketing_team')}</h2>
            </div>

            <div className="stat-card">
              <h3>Administrators</h3>
              <h2>{roleCount('administrator')}</h2>
            </div>
          </div>

          <h3>Platform User Registration Report</h3>

          <table>
            <thead>
              <tr>
                <th>User ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
              </tr>
            </thead>

            <tbody>
              {users.map(user => (
                <tr key={user.user_id}>
                  <td>{user.user_id}</td>
                  <td>{user.full_name}</td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
export default App

function AdminDashboard() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const token = sessionStorage.getItem('creatoriq_token')

        const response = await fetch(`${API_URL}/api/admin/users`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        if (!response.ok) {
          throw new Error('Failed to fetch users')
        }

        const data = await response.json()
        setUsers(data)

      } catch (error) {
        console.error('Error fetching users:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchUsers()
  }, [])

  const totalUsers = users.length
  const creators = users.filter(user => user.role === 'creator').length
  const agencies = users.filter(user => user.role === 'agency').length
  const marketingTeams = users.filter(user => user.role === 'marketing_team').length
  const administrators = users.filter(user => user.role === 'administrator').length

  return (
    <div>
      <h2>Administrator Dashboard</h2>
      <p>Monitor and manage registered CreatorIQ users.</p>

      {loading ? (
        <p>Loading users...</p>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <h3>Total Users</h3>
              <h2>{totalUsers}</h2>
            </div>

            <div className="stat-card">
              <h3>Creators</h3>
              <h2>{creators}</h2>
            </div>

            <div className="stat-card">
              <h3>Agencies</h3>
              <h2>{agencies}</h2>
            </div>

            <div className="stat-card">
              <h3>Marketing Teams</h3>
              <h2>{marketingTeams}</h2>
            </div>

            <div className="stat-card">
              <h3>Administrators</h3>
              <h2>{administrators}</h2>
            </div>
          </div>

          <h3>Registered Users</h3>

          <table>
            <thead>
              <tr>
                <th>User ID</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Role</th>
              </tr>
            </thead>

            <tbody>
              {users.map(user => (
                <tr key={user.user_id}>
                  <td>{user.user_id}</td>
                  <td>{user.full_name}</td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}

function HashtagAnalytics() {
  const [hashtagData, setHashtagData] = useState([])
  const [platform, setPlatform] = useState('All platforms')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const platformNames = {
    instagram: 'Instagram',
    youtube: 'YouTube',
    tiktok: 'TikTok',
    facebook: 'Facebook',
    x: 'X (Twitter)',
    linkedin: 'LinkedIn',
    snapchat: 'Snapchat'
  }

  useEffect(() => {
    const fetchHashtagData = async () => {
      const token = sessionStorage.getItem('creatoriq_token')

      try {
        setLoading(true)

        const response = await fetch(
          `${API_URL}/api/analytics/hashtags`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        )

        if (!response.ok) {
          throw new Error('Failed to load hashtag analytics.')
        }

        const result = await response.json()
        setHashtagData(result)

      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchHashtagData()
  }, [])

  const filteredData = hashtagData.filter(item =>
    platform === 'All platforms' ||
    platformNames[item.platform] === platform
  )

  const formatNumber = value =>
    (value || 0).toLocaleString('en-IN')

  const totalViews = filteredData.reduce(
    (sum, item) => sum + item.views, 0
  )

  const totalLikes = filteredData.reduce(
    (sum, item) => sum + item.likes, 0
  )

  const totalPosts = filteredData.reduce(
    (sum, item) => sum + item.posts_count, 0
  )

  const topHashtag = [...filteredData].sort(
    (a, b) => b.views - a.views
  )[0]

  if (loading) {
    return <p>Loading hashtag analytics...</p>
  }

  if (error) {
    return <p>{error}</p>
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1>Hashtag Analysis</h1>
          <p>
            Track hashtag performance across your social platforms.
          </p>
        </div>
      </div>

      <div className="filter-row">
        <select
          value={platform}
          onChange={e => setPlatform(e.target.value)}
        >
          <option>All platforms</option>
          {Object.values(platformNames).map(name => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Hashtag Views</h3>
          <h2>{formatNumber(totalViews)}</h2>
        </div>

        <div className="stat-card">
          <h3>Total Hashtag Likes</h3>
          <h2>{formatNumber(totalLikes)}</h2>
        </div>

        <div className="stat-card">
          <h3>Hashtag Posts</h3>
          <h2>{formatNumber(totalPosts)}</h2>
        </div>

        <div className="stat-card">
          <h3>Top Hashtag</h3>
          <h2>{topHashtag?.hashtag || 'N/A'}</h2>
        </div>
      </div>

      <section className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h3>Hashtag Performance</h3>
            <p>Performance comparison by hashtag</p>
          </div>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>HASHTAG</th>
                <th>PLATFORM</th>
                <th>POSTS</th>
                <th>VIEWS</th>
                <th>LIKES</th>
                <th>COMMENTS</th>
                <th>SHARES</th>
                <th>ENGAGEMENT RATE</th>
              </tr>
            </thead>

            <tbody>
              {filteredData.map(item => {
                const engagementRate = item.views > 0
                  ? (
                      (item.likes + item.comments + item.shares)
                      / item.views
                    ) * 100
                  : 0

                return (
                  <tr key={item.hashtag_id}>
                    <td><b>{item.hashtag}</b></td>
                    <td>
                      {platformNames[item.platform] || item.platform}
                    </td>
                    <td>{formatNumber(item.posts_count)}</td>
                    <td>{formatNumber(item.views)}</td>
                    <td>{formatNumber(item.likes)}</td>
                    <td>{formatNumber(item.comments)}</td>
                    <td>{formatNumber(item.shares)}</td>
                    <td>{engagementRate.toFixed(2)}%</td>
                  </tr>
                )
              })}

              {filteredData.length === 0 && (
                <tr>
                  <td colSpan="8">No hashtag data available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}


function GrowthTrends() {
  const [trendData, setTrendData] = useState([])
  const [platform, setPlatform] = useState('All platforms')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const platformNames = {
    instagram: 'Instagram',
    youtube: 'YouTube',
    tiktok: 'TikTok',
    facebook: 'Facebook',
    x: 'X (Twitter)',
    linkedin: 'LinkedIn',
    snapchat: 'Snapchat'
  }

  useEffect(() => {
    const fetchTrends = async () => {
      const token = sessionStorage.getItem('creatoriq_token')

      try {
        setLoading(true)
        setError('')

        const query = platform === 'All platforms'
          ? ''
          : `?platform=${platform}`

        const response = await fetch(
          `${API_URL}/api/analytics/trends${query}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        )

        if (!response.ok) {
          throw new Error(`Trends API failed: ${response.status}`)
        }

        const result = await response.json()
        setTrendData(result)

      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchTrends()
  }, [platform])

  // Combine platform records that belong to the same date.
  const dailyData = Object.values(
    trendData.reduce((groups, item) => {
      if (!groups[item.date]) {
        groups[item.date] = {
          date: item.date,
          views: 0,
          likes: 0,
          comments: 0,
          shares: 0,
          posts_count: 0
        }
      }

      groups[item.date].views += item.views
      groups[item.date].likes += item.likes
      groups[item.date].comments += item.comments
      groups[item.date].shares += item.shares
      groups[item.date].posts_count += item.posts_count

      return groups
    }, {})
  ).sort((a, b) => a.date.localeCompare(b.date))

  const totalViews = dailyData.reduce(
    (sum, item) => sum + item.views, 0
  )

  const totalPosts = dailyData.reduce(
    (sum, item) => sum + item.posts_count, 0
  )

  const totalEngagements = dailyData.reduce(
    (sum, item) =>
      sum + item.likes + item.comments + item.shares, 0
  )

  const engagementRate = totalViews > 0
    ? ((totalEngagements / totalViews) * 100).toFixed(2)
    : '0.00'

  const bestDay = dailyData.length > 0
    ? [...dailyData].sort((a, b) => b.views - a.views)[0]
    : null

  const formatNumber = value =>
    (value || 0).toLocaleString('en-IN')

  if (loading) {
    return <p>Loading growth and trend analytics...</p>
  }

  if (error) {
    return <p className="error-message">{error}</p>
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <h2>Growth & Trends</h2>
          <p>Monitor content performance and daily growth trends.</p>
        </div>
      </div>

      <div className="filter-row">
        <label>Platform:</label>
        <select
          value={platform}
          onChange={e => setPlatform(e.target.value)}
        >
          <option value="All platforms">All platforms</option>
          <option value="instagram">Instagram</option>
          <option value="youtube">YouTube</option>
          <option value="tiktok">TikTok</option>
          <option value="facebook">Facebook</option>
          <option value="x">X (Twitter)</option>
          <option value="linkedin">LinkedIn</option>
          <option value="snapchat">Snapchat</option>
        </select>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Total Views</span>
          <h2>{formatNumber(totalViews)}</h2>
        </div>

        <div className="stat-card">
          <span>Total Posts</span>
          <h2>{formatNumber(totalPosts)}</h2>
        </div>

        <div className="stat-card">
          <span>Engagement Rate</span>
          <h2>{engagementRate}%</h2>
        </div>

        <div className="stat-card">
          <span>Best Performing Day</span>
          <h2>{bestDay ? bestDay.date : 'N/A'}</h2>
        </div>
      </div>

      <section className="panel">
        <h3>Daily Views Trend</h3>

        {dailyData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="views"
                name="Views"
                stroke="#6366f1"
                strokeWidth={3}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p>No trend data available.</p>
        )}
      </section>

      <section className="panel">
        <h3>Daily Engagement Trend</h3>

        {dailyData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="likes" fill="#6366f1" />
              <Bar dataKey="comments" fill="#22c55e" />
              <Bar dataKey="shares" fill="#f59e0b" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p>No engagement data available.</p>
        )}
      </section>

      <section className="panel">
        <h3>Daily Growth Report</h3>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Posts</th>
                <th>Views</th>
                <th>Likes</th>
                <th>Comments</th>
                <th>Shares</th>
              </tr>
            </thead>

            <tbody>
              {dailyData.map(item => (
                <tr key={item.date}>
                  <td>{item.date}</td>
                  <td>{item.posts_count}</td>
                  <td>{formatNumber(item.views)}</td>
                  <td>{formatNumber(item.likes)}</td>
                  <td>{formatNumber(item.comments)}</td>
                  <td>{formatNumber(item.shares)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  )
}
