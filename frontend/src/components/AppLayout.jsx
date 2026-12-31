import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, UserRound, LogOut, ShieldCheck, FileText, TrendingUp, Hash, Users, Share2, Activity, Wallet, BriefcaseBusiness, Megaphone } from "lucide-react";
import { useAuth } from "../auth/AuthContext";

const analyticsLinks = [
  ["/analytics/overview", "Overview", LayoutDashboard],
  ["/analytics/content", "Content analysis", FileText],
  ["/analytics/growth", "Growth & trends", TrendingUp],
  ["/analytics/hashtags", "Hashtag analytics", Hash],
  ["/analytics/audience", "Audience insights", Users],
  ["/analytics/engagement", "Engagement & reach", Activity],
  ["/analytics/accounts", "Social accounts", Share2],
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }
  const role = user?.role;
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">C</span><span>CreatorIQ</span></div>
      <div className="workspace-label">WORKSPACE</div>
      <NavLink to="/dashboard" className="nav-link"><LayoutDashboard size={18}/><span>Dashboard</span></NavLink>

      {role === "creator" && <>
        <div className="workspace-label analytics-label">CREATOR ANALYTICS</div>
        {analyticsLinks.map(([to, label, Icon]) => <NavLink key={to} to={to} className="nav-link"><Icon size={17}/><span>{label}</span></NavLink>)}
        <NavLink to="/monetization" className="nav-link"><Wallet size={17}/><span>Revenue & reports</span></NavLink>
        <NavLink to="/profile" className="nav-link"><UserRound size={18}/><span>My profile</span></NavLink>
      </>}

      {role === "agency" && <>
        <div className="workspace-label analytics-label">AGENCY TOOLS</div>
        <NavLink to="/workspace" className="nav-link"><BriefcaseBusiness size={17}/><span>Creator partnerships</span></NavLink>
      </>}

      {role === "marketing_team" && <>
        <div className="workspace-label analytics-label">MARKETING TOOLS</div>
        <NavLink to="/workspace" className="nav-link"><Megaphone size={17}/><span>Campaign workspace</span></NavLink>
      </>}

      {role === "administrator" && <>
        <div className="workspace-label analytics-label">ADMINISTRATION</div>
        <NavLink to="/admin/users" className="nav-link"><ShieldCheck size={18}/><span>User management</span></NavLink>
      </>}

      <div className="sidebar-bottom">
        <div className="user-mini"><div className="avatar">{user?.name?.charAt(0)?.toUpperCase() || "U"}</div>
          <div className="user-mini-text"><strong>{user?.name}</strong><span>{role?.replace("_", " ")}</span></div></div>
        <button className="logout-button" onClick={handleLogout}><LogOut size={17}/><span>Sign out</span></button>
      </div>
    </aside>
    <main className="main-area">
      <header className="topbar"><span>Creator intelligence workspace</span><span className="role-chip">{role?.replace("_", " ")}</span></header>
      <div className="page-content"><Outlet /></div>
    </main>
  </div>;
}
