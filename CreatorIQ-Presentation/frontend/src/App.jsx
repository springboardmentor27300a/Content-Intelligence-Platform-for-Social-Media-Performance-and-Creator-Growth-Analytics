import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  Building2,
  Camera,
  Check,
  Eye,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Play,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
  Video,
  X,
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const ROLE_OPTIONS = ["creator", "agency", "marketing", "admin"];

function token() {
  return localStorage.getItem("creatoriq-token");
}

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || "The request could not be completed.");
  return body;
}

function initials(name = "Creator") {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function Brand({ light = false }) {
  return (
    <div className={`brand ${light ? "brand-light" : ""}`}>
      <span className="brand-mark">C</span>
      <span>Creator<span className="brand-iq">IQ</span></span>
    </div>
  );
}

function ThemeToggle({ theme, onToggle }) {
  const Icon = theme === "light" ? Moon : Sun;
  const nextTheme = theme === "light" ? "dark" : "light";
  return (
    <button className="theme-toggle" onClick={onToggle} aria-label={`Switch to ${nextTheme} mode`} title={`Switch to ${nextTheme} mode`}>
      <Icon size={15} />
      <span>{nextTheme === "dark" ? "Dark mode" : "Light mode"}</span>
    </button>
  );
}

function AuthScreen({ onAuthenticated, theme, onToggleTheme }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "", full_name: "", role: "creator", organization_name: "" });
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setWorking(true);
    try {
      const endpoint = mode === "login" ? "login" : "register";
      const result = await request(`/api/auth/${endpoint}`, {
        method: "POST",
        body: JSON.stringify(mode === "login" ? { email: form.email, password: form.password } : form),
      });
      onAuthenticated(result);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setWorking(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-brand-panel">
        <Brand light />
        <div className="auth-brand-copy">
          <span className="overline">CREATOR ANALYTICS</span>
          <h1>Know what’s working.</h1>
          <p>Performance insights for your creator business.</p>
          <div className="auth-chart" aria-hidden="true">
            <div className="auth-chart-label"><span>Audience growth</span><BarChart3 size={16} /></div>
            <svg viewBox="0 0 420 116" preserveAspectRatio="none">
              <path d="M0 96 H420 M0 58 H420 M0 20 H420" className="auth-gridline" />
              <polyline points="4,91 72,79 140,84 208,54 276,62 344,33 416,16" className="auth-chart-line" />
            </svg>
            <div className="auth-chart-days"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span></div>
          </div>
        </div>
        <div className="auth-brand-footer">CreatorIQ <span>·</span> Creator workspace</div>
      </section>

      <section className="auth-form-panel">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><Brand /></div>
          <span className="overline auth-overline">{mode === "login" ? "ACCOUNT ACCESS" : "NEW WORKSPACE"}</span>
          <h2>{mode === "login" ? "Sign in" : "Create your account"}</h2>
          <p className="auth-description">
            {mode === "login" ? "Enter your account details to continue." : "Set up your CreatorIQ workspace."}
          </p>
          <form onSubmit={submit} className="auth-form">
            {mode === "register" && (
              <label>
                Full name
                <input
                  required
                  minLength="2"
                  autoComplete="name"
                  value={form.full_name}
                  onChange={(event) => setForm({ ...form, full_name: event.target.value })}
                />
              </label>
            )}
            {mode === "register" && (
              <label>
                Workspace role
                <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
                  <option value="creator">Creator</option>
                  <option value="agency">Agency</option>
                  <option value="marketing">Marketing</option>
                </select>
              </label>
            )}
            {mode === "register" && form.role !== "creator" && (
              <label>
                {form.role === "agency" ? "Agency name" : "Company or brand name"}
                <input
                  required
                  minLength="2"
                  value={form.organization_name}
                  onChange={(event) => setForm({ ...form, organization_name: event.target.value })}
                />
              </label>
            )}
            <label>
              Email address
              <input
                required
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </label>
            <label>
              Password
              <input
                required
                minLength="8"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
              />
            </label>
            {error && <div className="form-error">{error}</div>}
            <button className="primary-button auth-submit" disabled={working}>
              {working ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
            </button>
          </form>
          <div className="auth-switch">
            <span>{mode === "login" ? "New to CreatorIQ?" : "Already registered?"}</span>
            <button
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

function App() {
  const [accessToken, setAccessToken] = useState(token());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token()));
  const [page, setPage] = useState("overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("creatoriq-theme") || "light");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("creatoriq-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!accessToken) {
      setLoading(false);
      setUser(null);
      return;
    }
    request("/api/auth/me")
      .then(setUser)
      .catch(() => {
        localStorage.removeItem("creatoriq-token");
        setAccessToken(null);
      })
      .finally(() => setLoading(false));
  }, [accessToken]);

  function signIn(result) {
    localStorage.setItem("creatoriq-token", result.access_token);
    setUser(result.user);
    setAccessToken(result.access_token);
    setPage("overview");
  }

  function signOut() {
    localStorage.removeItem("creatoriq-token");
    setAccessToken(null);
    setUser(null);
  }

  function toggleTheme() {
    setTheme((current) => current === "light" ? "dark" : "light");
  }

  if (loading) return <div className="loading-screen"><Brand /><span className="loading-indicator" /></div>;
  if (!accessToken || !user) return <AuthScreen onAuthenticated={signIn} theme={theme} onToggleTheme={toggleTheme} />;

  const isAdmin = user.role === "admin";
  const navigation = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "profile", label: "Profile", icon: Settings },
    ...(isAdmin ? [{ id: "access", label: "User access", icon: ShieldCheck }] : []),
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="sidebar-head">
          <Brand light />
          <button className="nav-close" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="side-navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-link ${page === id ? "nav-active" : ""}`}
              onClick={() => {
                setPage(id);
                setMobileNav(false);
              }}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="avatar sidebar-avatar">{initials(user.full_name)}</div>
            <div className="sidebar-user-info">
              <b>{user.full_name}</b>
              <small>{user.role}</small>
            </div>
            <button onClick={signOut} title="Sign out" aria-label="Sign out"><LogOut size={16} /></button>
          </div>
        </div>
      </aside>
      {mobileNav && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={20} /></button>
            <span className="breadcrumb">CreatorIQ <b>/</b> {page === "overview" ? "Overview" : page === "profile" ? "Profile" : "User access"}</span>
          </div>
          <div className="topbar-account">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <div className="avatar topbar-avatar">{initials(user.full_name)}</div>
            <span>{user.full_name}</span>
          </div>
        </header>
        {page === "overview" && <Dashboard user={user} onManageUsers={() => setPage("access")} />}
        {page === "profile" && <ProfilePage user={user} onSaved={setUser} />}
        {page === "access" && isAdmin && <AccessPage user={user} />}
      </main>
    </div>
  );
}

function PageHeader({ title, description, aside }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {aside && <div className="page-header-aside">{aside}</div>}
    </div>
  );
}

function MetricCards({ metrics }) {
  const fallbackIcons = [Users, Heart, Play, Eye];
  const icons = { users: Users, heart: Heart, play: Play, eye: Eye, check: Check, campaigns: BarChart3, chart: BarChart3 };
  return (
    <section className="metric-grid">
      {metrics.map((metric, index) => {
        const Icon = icons[metric.icon] || fallbackIcons[index % fallbackIcons.length];
        return (
          <article className="metric-card" key={metric.label} style={{ "--delay": `${index * 55}ms` }}>
            <div className="metric-heading"><span>{metric.label}</span><Icon size={17} /></div>
            <div className="metric-value">{metric.value}</div>
            <div className={`metric-change ${metric.attention ? "metric-attention" : ""}`}>
              {metric.attention ? <ShieldCheck size={14} /> : <ArrowUpRight size={14} />}
              {metric.change}<span>{metric.attention ? "needs attention" : metric.change_label || "vs previous period"}</span>
            </div>
          </article>
        );
      })}
    </section>
  );
}

function Dashboard({ user, onManageUsers }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    request("/api/dashboard/overview").then(setData).catch((problem) => setError(problem.message));
  }, []);

  if (error) return <div className="content-wrap"><div className="form-error">{error}</div></div>;
  if (!data) return <div className="content-wrap"><div className="loading-content"><span className="loading-indicator" /> Loading dashboard</div></div>;
  if (user.role === "admin") return <AdminDashboard data={data} onManageUsers={onManageUsers} />;
  if (user.role === "agency") return <AgencyDashboard data={data} />;
  if (user.role === "marketing") return <MarketingDashboard data={data} />;

  const chartPoints = data.weekly
    .map((item, index) => `${42 + index * 96},${166 - item.value * 1.35}`)
    .join(" ");
  let shareCursor = 0;
  const donutStops = data.platforms.map((platform) => {
    const start = shareCursor;
    shareCursor += platform.share;
    return `${platform.color} ${start}% ${shareCursor}%`;
  }).join(", ");

  return (
    <div className="content-wrap page-enter">
      <PageHeader
        title={`Creator overview, ${user.full_name.split(" ")[0]}`}
        description="Audience and content performance"
        aside={<><span className="data-tag"><i /> Sample data</span><span className="date-range">Last 30 days</span></>}
      />

      <MetricCards metrics={data.metrics} />

      <section className="analytics-grid">
        <article className="panel growth-panel">
          <div className="panel-heading">
            <div><h2>Audience growth</h2><p>Daily change over the last week</p></div>
            <span className="chart-total">+2,840 <small>this week</small></span>
          </div>
          <div className="chart-wrap">
            <svg className="growth-chart" viewBox="0 0 660 210" preserveAspectRatio="none" role="img" aria-label="Audience growth over the last week">
              <path d="M32 28 H648 M32 72 H648 M32 116 H648 M32 160 H648" className="chart-grid" />
              <polygon points={`42,182 ${chartPoints} 618,182`} className="chart-area" />
              <polyline points={chartPoints} className="chart-line" />
              {data.weekly.map((item, index) => (
                <circle key={item.day} cx={42 + index * 96} cy={166 - item.value * 1.35} r="3.5" className="chart-point" />
              ))}
            </svg>
            <div className="chart-days">{data.weekly.map((item) => <span key={item.day}>{item.day}</span>)}</div>
          </div>
        </article>

        <article className="panel platform-panel">
          <div className="panel-heading"><div><h2>Audience by platform</h2><p>Share of total followers</p></div></div>
          <div className="platform-summary">
            <div className="donut-chart" style={{ background: `conic-gradient(${donutStops})` }}>
              <div className="donut-hole"><b>128.4K</b><small>followers</small></div>
            </div>
          </div>
          <div className="platform-list">
            {data.platforms.map((platform) => (
              <div className="platform-row" key={platform.name}>
                <span className="platform-dot" style={{ background: platform.color }} />
                <span>{platform.name}</span>
                <b>{platform.followers}</b>
                <small>{platform.share}%</small>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="panel content-panel">
        <div className="panel-heading content-heading"><div><h2>Top content</h2><p>Best performing posts this month</p></div></div>
        <div className="content-table">
          <div className="content-table-head"><span>CONTENT</span><span>PLATFORM</span><span>PUBLISHED</span><span>VIEWS</span><span>ENGAGEMENT</span></div>
          {data.content.map((item, index) => (
            <div className="content-row" key={item.title}>
              <div className="content-title-cell">
                <div className={`content-thumb thumb-${item.tone}`}><span>0{index + 1}</span></div>
                <div><b>{item.title}</b></div>
              </div>
              <span className="platform-name"><span className={`platform-mark platform-${item.platform.toLowerCase()}`}>{item.platform === "Instagram" ? <Camera size={13} /> : item.platform === "TikTok" ? "♪" : <Video size={13} />}</span>{item.platform}</span>
              <span className="date-cell">{item.date}, 2026</span>
              <b className="views-cell">{item.views}</b>
              <span className="engagement-cell">{item.engagement}</span>
            </div>
          ))}
        </div>
        <div className="content-mobile">
          {data.content.map((item, index) => (
            <div key={item.title} className="mobile-content-row">
              <div className={`content-thumb thumb-${item.tone}`}><span>0{index + 1}</span></div>
              <div><b>{item.title}</b><small>{item.platform} · {item.views} views · {item.engagement}</small></div>
            </div>
          ))}
        </div>
      </section>
      <section className="creator-lower-grid">
        <article className="panel role-dashboard-panel">
          <div className="panel-heading"><div><h2>Publishing schedule</h2><p>Upcoming content across channels</p></div><span className="table-count">3 planned</span></div>
          <div className="schedule-list">{data.schedule.map((item) => (
            <div className="schedule-row" key={item.title}>
              <div className="schedule-date">{item.date.split(" · ")[0]}<b>{item.date.split(" · ")[1]}</b></div>
              <div className="schedule-info"><b>{item.title}</b><small>{item.channel}</small></div>
              <span className={`table-status ${item.status === "Draft" ? "table-status-review" : ""}`}>{item.status}</span>
            </div>
          ))}</div>
        </article>
        <article className="panel role-dashboard-panel audience-panel">
          <div className="panel-heading"><div><h2>Audience mix</h2><p>Viewer relationship this month</p></div></div>
          <div className="audience-stack">{data.audience_segments.map((segment) => <span key={segment.label} style={{ width: `${segment.share}%`, background: segment.color }} />)}</div>
          <div className="audience-legend">{data.audience_segments.map((segment) => (
            <div className="audience-legend-row" key={segment.label}>
              <span><i style={{ background: segment.color }} />{segment.label}</span><b>{segment.share}%</b>
            </div>
          ))}</div>
          <div className="audience-summary">Returning viewers are building a consistent relationship with your content.</div>
        </article>
      </section>
    </div>
  );
}

function AdminMetricCards({ metrics }) {
  const icons = [Users, ShieldCheck, Camera, Building2];
  return (
    <section className="metric-grid" aria-label="Workspace account summary">
      {metrics.map((metric, index) => {
        const Icon = icons[index % icons.length];
        return (
          <article className="metric-card" key={metric.label} style={{ "--delay": `${index * 55}ms` }}>
            <div className="metric-heading"><span>{metric.label}</span><Icon size={17} /></div>
            <div className="metric-value">{metric.value}</div>
            <div className="admin-metric-detail">{metric.detail}</div>
          </article>
        );
      })}
    </section>
  );
}

function formatJoinDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function AdminDashboard({ data, onManageUsers }) {
  const totalMembers = Number(data.metrics?.[0]?.value || 0);

  return (
    <div className="content-wrap page-enter">
      <PageHeader
        title="Workspace overview"
        description="Member access, account status, and role coverage"
        aside={<button className="primary-button admin-manage-button" onClick={onManageUsers}><ShieldCheck size={15} />Manage members</button>}
      />
      <AdminMetricCards metrics={data.metrics || []} />

      <section className="admin-dashboard-grid">
        <article className="panel admin-role-panel">
          <div className="panel-heading">
            <div><h2>Role distribution</h2><p>Accounts grouped by workspace role</p></div>
            <span className="table-count">{totalMembers} members</span>
          </div>
          <div className="admin-role-list">
            {(data.role_breakdown || []).map((item) => {
              const share = totalMembers ? Math.round((item.count / totalMembers) * 100) : 0;
              return (
                <div className="admin-role-item" key={item.role}>
                  <div className="admin-role-label"><span>{item.label}</span><b>{item.count}</b></div>
                  <div className="admin-role-track" role="img" aria-label={`${item.count} ${item.label.toLowerCase()}, ${share}% of members`}>
                    <span style={{ width: `${share}%` }} />
                  </div>
                  <small>{share}% of workspace</small>
                </div>
              );
            })}
          </div>
        </article>

        <article className="panel admin-recent-panel">
          <div className="panel-heading">
            <div><h2>Recently joined</h2><p>Latest accounts in this workspace</p></div>
            <button className="admin-text-button" onClick={onManageUsers}>Manage all <ArrowUpRight size={14} /></button>
          </div>
          <div className="admin-recent-list">
            {(data.recent_members || []).map((member, index) => (
              <div className="admin-recent-row" key={member.id}>
                <div className={`avatar member-avatar admin-recent-avatar member-tone-${index % 3}`}>{initials(member.full_name)}</div>
                <div className="admin-recent-identity"><b>{member.full_name}</b><small>{member.email}</small></div>
                <span className={`role-badge role-badge-${member.role}`}>{member.role}</span>
                <span className="admin-recent-date">{formatJoinDate(member.created_at)}</span>
              </div>
            ))}
            {!data.recent_members?.length && <div className="admin-empty-state">New members will appear here when they join.</div>}
          </div>
        </article>
      </section>
    </div>
  );
}

function TrendChart({ title, description, total, totalLabel, weekly }) {
  const chartPoints = weekly.map((item, index) => `${42 + index * 96},${166 - item.value * 1.35}`).join(" ");
  return (
    <article className="panel growth-panel">
      <div className="panel-heading">
        <div><h2>{title}</h2><p>{description}</p></div>
        <span className="chart-total">{total}<small>{totalLabel}</small></span>
      </div>
      <div className="chart-wrap">
        <svg className="growth-chart" viewBox="0 0 660 210" preserveAspectRatio="none" role="img" aria-label={title}>
          <path d="M32 28 H648 M32 72 H648 M32 116 H648 M32 160 H648" className="chart-grid" />
          <polygon points={`42,182 ${chartPoints} 618,182`} className="chart-area" />
          <polyline points={chartPoints} className="chart-line" />
          {weekly.map((item, index) => <circle key={item.day} cx={42 + index * 96} cy={166 - item.value * 1.35} r="3.5" className="chart-point" />)}
        </svg>
        <div className="chart-days">{weekly.map((item) => <span key={item.day}>{item.day}</span>)}</div>
      </div>
    </article>
  );
}

function PlatformMix({ title, description, total, caption, platforms }) {
  let cursor = 0;
  const stops = platforms.map((platform) => {
    const start = cursor;
    cursor += platform.share;
    return `${platform.color} ${start}% ${cursor}%`;
  }).join(", ");
  return (
    <article className="panel platform-panel">
      <div className="panel-heading"><div><h2>{title}</h2><p>{description}</p></div></div>
      <div className="platform-summary">
        <div className="donut-chart" style={{ background: `conic-gradient(${stops})` }}>
          <div className="donut-hole"><b>{total}</b><small>{caption}</small></div>
        </div>
      </div>
      <div className="platform-list">
        {platforms.map((platform) => (
          <div className="platform-row" key={platform.name}>
            <span className="platform-dot" style={{ background: platform.color }} />
            <span>{platform.name}</span>
            <b>{platform.followers}</b>
            <small>{platform.share}%</small>
          </div>
        ))}
      </div>
    </article>
  );
}

function AgencyDashboard({ data }) {
  return (
    <div className="content-wrap page-enter">
      <PageHeader
        title="Agency overview"
        description="Portfolio performance across managed creators"
        aside={<><span className="data-tag"><i /> Sample data</span><span className="date-range">Last 30 days</span></>}
      />
      <MetricCards metrics={data.metrics} />
      <section className="analytics-grid">
        <TrendChart title="Portfolio audience" description="Combined audience growth this week" total="1.28M" totalLabel="managed audience" weekly={data.weekly} />
        <PlatformMix title="Platform distribution" description="Audience across managed channels" total="1.28M" caption="audience" platforms={data.platforms} />
      </section>
      <section className="role-bottom-grid">
        <article className="panel role-dashboard-panel">
          <div className="panel-heading"><div><h2>Creator portfolio</h2><p>Audience and engagement by profile</p></div><span className="table-count">3 shown</span></div>
          <div className="role-table-wrap">
            <table className="role-table">
              <thead><tr><th>CREATOR</th><th>NICHE</th><th>FOLLOWERS</th><th>ENGAGEMENT</th><th>STATUS</th></tr></thead>
              <tbody>{data.portfolio.map((creator) => (
                <tr key={creator.name}>
                  <td className="role-table-primary">{creator.name}</td><td>{creator.niche}</td><td>{creator.followers}</td><td>{creator.engagement}</td>
                  <td><span className={`table-status ${creator.status === "Review" ? "table-status-review" : ""}`}>{creator.status}</span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </article>
        <article className="panel role-dashboard-panel">
          <div className="panel-heading"><div><h2>Deliverables</h2><p>Items requiring coordination</p></div></div>
          <div className="deliverable-list">{data.deliverables.map((item) => (
            <div className="deliverable-row" key={item.campaign}>
              <span className="deliverable-icon"><Check size={15} /></span>
              <div className="deliverable-info"><b>{item.campaign}</b><small>{item.creator} · {item.item}</small></div>
              <div className="deliverable-due"><span>{item.due}</span><small>{item.status}</small></div>
            </div>
          ))}</div>
        </article>
      </section>
    </div>
  );
}

function MarketingDashboard({ data }) {
  return (
    <div className="content-wrap page-enter">
      <PageHeader
        title="Marketing overview"
        description="Campaign reach and creator partnership performance"
        aside={<><span className="data-tag"><i /> Sample data</span><span className="date-range">Last 30 days</span></>}
      />
      <MetricCards metrics={data.metrics} />
      <section className="analytics-grid">
        <TrendChart title="Campaign reach" description="Combined creator reach this week" total="2.4M" totalLabel="campaign reach" weekly={data.weekly} />
        <PlatformMix title="Channel contribution" description="Share of campaign reach" total="2.4M" caption="total reach" platforms={data.platforms} />
      </section>
      <section className="role-bottom-grid marketing-bottom-grid">
        <article className="panel role-dashboard-panel budget-panel">
          <div className="panel-heading"><div><h2>Campaign budget</h2><p>Spend against planned budget</p></div></div>
          <div className="budget-values"><div><small>SPENT</small><b>{data.budget.spent}</b></div><div><small>PLANNED</small><b>{data.budget.planned}</b></div></div>
          <div className="budget-track"><span style={{ width: `${data.budget.progress}%` }} /></div>
          <div className="budget-caption"><span>{data.budget.progress}% used</span><span>Budget pacing</span></div>
          <div className="budget-insight"><BarChart3 size={16} /><span>{data.budget.remaining} remains available against the planned budget.</span></div>
        </article>
        <article className="panel role-dashboard-panel campaign-panel">
          <div className="panel-heading"><div><h2>Campaigns</h2><p>Reach, engagement, and delivery status</p></div><span className="table-count">3 shown</span></div>
          <div className="role-table-wrap">
            <table className="role-table">
              <thead><tr><th>CAMPAIGN</th><th>CHANNEL</th><th>PARTNERS</th><th>REACH</th><th>ENGAGEMENT</th><th>DELIVERY</th><th>STATUS</th></tr></thead>
              <tbody>{data.campaigns.map((campaign) => (
                <tr key={campaign.name}>
                  <td className="role-table-primary">{campaign.name}</td><td>{campaign.channel}</td><td>{campaign.partners}</td><td>{campaign.reach}</td><td>{campaign.engagement}</td>
                  <td><div className="campaign-progress-cell"><div className="campaign-progress-track" role="img" aria-label={`${campaign.progress}% delivered`}><span style={{ width: `${campaign.progress}%` }} /></div><small>{campaign.progress}%</small></div></td>
                  <td><span className={`table-status ${campaign.status === "Planning" ? "table-status-review" : ""}`}>{campaign.status}</span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </article>
      </section>
    </div>
  );
}

function ProfilePage({ user, onSaved }) {
  const isAgency = user.role === "agency";
  const isMarketing = user.role === "marketing";
  const isAdmin = user.role === "admin";
  const isOrganization = isAgency || isMarketing;
  const profile = user.profile || {};
  const [form, setForm] = useState({
    full_name: user.full_name,
    handle: profile.handle || "",
    niche: profile.niche || "",
    bio: profile.bio || "",
    time_zone: profile.time_zone || "Asia/Kolkata",
    organization_name: profile.organization_name || "",
    website: profile.website || "",
    industry: profile.industry || "",
    team_size: profile.team_size || 1,
    focus: profile.focus || "",
  });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    setError("");
    try {
      const payload = isAdmin
        ? { full_name: form.full_name }
        : isOrganization
          ? {
              full_name: form.full_name,
              organization_name: form.organization_name,
              website: form.website,
              industry: form.industry,
              team_size: form.team_size,
              focus: form.focus,
            }
          : {
              full_name: form.full_name,
              handle: form.handle,
              niche: form.niche,
              bio: form.bio,
              time_zone: form.time_zone,
            };
      const updated = await request("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      onSaved(updated);
      setNotice("Changes saved.");
    } catch (problem) {
      setError(problem.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="content-wrap page-enter">
      <PageHeader
        title={isAgency ? "Agency profile" : isMarketing ? "Marketing profile" : isAdmin ? "Administrator profile" : "Creator profile"}
        description={isAgency ? "Agency identity and service focus" : isMarketing ? "Organization and campaign focus" : isAdmin ? "Administrator account details" : "Account and creator details"}
      />
      <div className="profile-layout">
        <aside className="panel profile-card">
          <div className="avatar profile-avatar">{initials(form.full_name)}</div>
          <h2>{isOrganization ? form.organization_name || (isAgency ? "Your agency" : "Your company") : form.full_name}</h2>
          <span className="profile-handle">{isAdmin ? user.email : isOrganization ? form.website || form.industry || (isAgency ? "Agency" : "Marketing team") : form.handle || "@yourhandle"}</span>
          <span className="profile-niche">{isAdmin ? "Administrator" : isOrganization ? `${form.team_size} team members` : form.niche || "Creator"}</span>
          <p>{isAdmin ? "Workspace member and role management" : isOrganization ? form.focus : form.bio}</p>
        </aside>
        <form className="panel profile-form" onSubmit={save}>
          <div className="panel-heading"><div><h2>{isAgency ? "Agency details" : isMarketing ? "Organization details" : isAdmin ? "Account details" : "Creator details"}</h2><p>{isAdmin ? "Update your administrator account information" : "Update the information shown in your workspace"}</p></div></div>
          <div className="profile-fields">
            <label>{isOrganization ? "Contact name" : "Full name"}<input required value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} /></label>
            {isAdmin ? (
              <label>Email address<input value={user.email} readOnly disabled /></label>
            ) : isOrganization ? (
              <>
                <label>{isAgency ? "Agency name" : "Company or brand name"}<input required value={form.organization_name} onChange={(event) => setForm({ ...form, organization_name: event.target.value })} /></label>
                <label>Website<input type="url" placeholder="https://example.com" value={form.website} onChange={(event) => setForm({ ...form, website: event.target.value })} /></label>
                <label>{isAgency ? "Specialty" : "Industry"}<input value={form.industry} onChange={(event) => setForm({ ...form, industry: event.target.value })} /></label>
                <label>Team size<input type="number" min="1" value={form.team_size} onChange={(event) => setForm({ ...form, team_size: Number(event.target.value) })} /></label>
                <label className="field-full">{isAgency ? "Services and creator focus" : "Campaign focus"}<textarea rows="4" maxLength="500" value={form.focus} onChange={(event) => setForm({ ...form, focus: event.target.value })} /></label>
              </>
            ) : (
              <>
                <label>Creator handle<input value={form.handle} placeholder="@yourhandle" onChange={(event) => setForm({ ...form, handle: event.target.value })} /></label>
                <label>Niche<input value={form.niche} placeholder="e.g. Food, fashion, wellness" onChange={(event) => setForm({ ...form, niche: event.target.value })} /></label>
                <label>Time zone<select value={form.time_zone} onChange={(event) => setForm({ ...form, time_zone: event.target.value })}><option>Asia/Kolkata</option><option>America/New_York</option><option>Europe/London</option><option>Asia/Singapore</option><option>Australia/Sydney</option></select></label>
                <label className="field-full">Bio<textarea rows="4" maxLength="500" value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} /></label>
              </>
            )}
          </div>
          {notice && <div className="success-note"><Check size={16} />{notice}</div>}
          {error && <div className="form-error">{error}</div>}
          <div className="form-actions"><button className="primary-button" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></div>
        </form>
      </div>
    </div>
  );
}

function AccessPage({ user }) {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    request("/api/admin/users").then(setUsers).catch((problem) => setError(problem.message));
  }, []);

  async function changeRole(id, role) {
    setError("");
    setNotice("");
    try {
      const updated = await request(`/api/admin/users/${id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      setUsers((current) => current.map((member) => member.id === id ? updated : member));
      setNotice("Access updated.");
    } catch (problem) {
      setError(problem.message);
    }
  }

  async function removeMember(member) {
    if (member.id === user.id) return;
    const confirmed = window.confirm(`Remove ${member.full_name} from this workspace?`);
    if (!confirmed) return;
    setError("");
    setNotice("");
    try {
      await request(`/api/admin/users/${member.id}`, { method: "DELETE" });
      setUsers((current) => current.filter((item) => item.id !== member.id));
      setNotice(`${member.full_name} was removed.`);
    } catch (problem) {
      setError(problem.message);
    }
  }

  return (
    <div className="content-wrap page-enter">
      <PageHeader title="User access" description="Workspace members and roles" />
      <section className="panel access-panel">
        <div className="panel-heading"><div><h2>Members</h2><p>{users.length} accounts</p></div></div>
        {error && <div className="form-error">{error}</div>}
        {notice && <div className="success-note"><Check size={15} />{notice}</div>}
        <div className="access-table-head"><span>MEMBER</span><span>EMAIL</span><span>ROLE</span><span>STATUS</span><span /></div>
        {users.map((member, index) => (
          <div className="access-row" key={member.id}>
            <div className="member-cell"><div className={`avatar member-avatar member-tone-${index % 3}`}>{initials(member.full_name)}</div><b>{member.full_name}</b></div>
            <span className="member-email">{member.email}</span>
            <select className="role-select" aria-label={`Role for ${member.full_name}`} value={member.role} onChange={(event) => changeRole(member.id, event.target.value)}>
              {ROLE_OPTIONS.map((role) => <option key={role} value={role}>{role[0].toUpperCase() + role.slice(1)}</option>)}
            </select>
            <span className={`status-pill ${member.active ? "status-active" : "status-inactive"}`}><i /> {member.active ? "Active" : "Inactive"}</span>
            <button
              className="remove-user-button"
              onClick={() => removeMember(member)}
              disabled={member.id === user.id}
              title={member.id === user.id ? "You cannot remove your own account" : `Remove ${member.full_name}`}
              aria-label={`Remove ${member.full_name}`}
            >
              <Trash2 size={14} /><span>Remove</span>
            </button>
          </div>
        ))}
        {!users.length && !error && <div className="loading-content"><span className="loading-indicator" /> Loading members</div>}
      </section>
    </div>
  );
}

export default App;
