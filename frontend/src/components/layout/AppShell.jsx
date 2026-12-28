import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import {
  LayoutDashboard,
  Video,
  Users,
  Briefcase,
  ShieldCheck,
  Settings as SettingsIcon,
  LogOut,
  Activity,
  Layers,
  Sparkles,
  Menu,
  X as CloseIcon,
  Share2,
  TrendingUp,
  DollarSign,
  Bell,
  FileText,
  CheckCheck
} from 'lucide-react';

export const FilterContext = React.createContext({
  platform: 'All',
  setPlatform: () => {},
  range: '30d',
  setRange: () => {}
});

export const useFilters = () => React.useContext(FilterContext);

export default function AppShell() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [platform, setPlatform] = useState('All');
  const [range, setRange] = useState('30d');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifs, setRecentNotifs] = useState([]);
  const mainRef = useRef(null);
  const bellRef = useRef(null);

  const fetchNavbarNotifications = async () => {
    try {
      const res = await api.get('/notifications/?limit=5');
      setUnreadCount(res.data?.unread_count || 0);
      setRecentNotifs(res.data?.notifications || []);
    } catch {
      // silent fail if unauthenticated
    }
  };

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
    setNotifOpen(false);
    fetchNavbarNotifications();
  }, [location.pathname]);

  useEffect(() => {
    const handler = () => fetchNavbarNotifications();
    window.addEventListener('creatoriq-notifications-updated', handler);
    const handleClickOutside = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('creatoriq-notifications-updated', handler);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleMarkAllQuick = async () => {
    try {
      await api.put('/notifications/read-all');
      fetchNavbarNotifications();
      window.dispatchEvent(new Event('creatoriq-notifications-updated'));
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Creator Overview', path: '/dashboard', icon: LayoutDashboard, roles: ['Creator', 'Agency', 'Marketing Team', 'Administrator'] },
    { name: 'Social Integrations', path: '/integrations', icon: Share2, roles: ['Creator', 'Agency', 'Marketing Team', 'Administrator'] },
    { name: 'Content Analytics', path: '/content-analytics', icon: Video, roles: ['Creator', 'Agency', 'Marketing Team', 'Administrator'] },
    { name: 'Audience Analytics', path: '/audience', icon: Users, roles: ['Creator', 'Agency', 'Marketing Team', 'Administrator'] },
    { name: 'Growth & Trends', path: '/growth-trends', icon: TrendingUp, roles: ['Creator', 'Agency', 'Marketing Team', 'Administrator'] },
    { name: 'Revenue & Deals', path: '/revenue', icon: DollarSign, roles: ['Creator', 'Agency', 'Marketing Team', 'Administrator'] },
    { name: 'Alerts & Rules', path: '/notifications', icon: Bell, roles: ['Creator', 'Agency', 'Marketing Team', 'Administrator'] },
    { name: 'Reports & Export', path: '/reports', icon: FileText, roles: ['Creator', 'Agency', 'Marketing Team', 'Administrator'] },
    { name: 'Agency Roster', path: '/agency', icon: Briefcase, roles: ['Agency', 'Administrator'] },
    { name: 'System Governance', path: '/admin', icon: ShieldCheck, roles: ['Administrator'] },
    { name: 'Account Settings', path: '/settings', icon: SettingsIcon, roles: ['Creator', 'Agency', 'Marketing Team', 'Administrator'] },
  ];

  const allowedNavItems = navItems.filter(item => item.roles.includes(role || 'Creator'));

  const roleBadgeColors = {
    'Creator': 'bg-sky-50 text-sky-700 border-sky-200',
    'Agency': 'bg-indigo-50 text-indigo-700 border-indigo-200',
    'Marketing Team': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Administrator': 'bg-rose-50 text-rose-700 border-rose-200',
  };

  return (
    <FilterContext.Provider value={{ platform, setPlatform, range, setRange }}>
      <div className="flex h-screen overflow-hidden bg-gradient-to-br from-white via-[#F0F9FF] to-[#E0F2FE] text-slate-900 relative">
        {/* Ambient Sky-Blue Radial Accents behind Frosted Glass */}
        <div className="absolute -top-24 -left-24 w-[460px] h-[460px] rounded-full bg-[#BAE6FD]/45 blur-[110px] pointer-events-none" />
        <div className="absolute top-1/3 right-0 w-[520px] h-[520px] rounded-full bg-[#E0F2FE]/80 blur-[120px] pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 w-[440px] h-[440px] rounded-full bg-sky-200/40 blur-[110px] pointer-events-none" />

        {/* SIDEBAR for Desktop */}
        <aside className="hidden lg:flex flex-col w-64 border-r border-sky-200/70 bg-white/75 backdrop-blur-xl shadow-lg shadow-sky-100/50 z-20">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 px-6 h-16 border-b border-sky-200/60">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 via-sky-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-sky-500/25">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1 font-extrabold tracking-tight text-slate-900 text-lg">
                <span>Creator</span>
                <span className="text-sky-600">IQ</span>
              </div>
              <p className="text-[11px] text-slate-600 font-medium">Analytics & Performance</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-4 py-5 space-y-1.5 overflow-y-auto">
            <div className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Core Modules
            </div>
            {allowedNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-sky-600 text-white shadow-md shadow-sky-500/25'
                      : 'text-slate-700 hover:text-sky-700 hover:bg-sky-50/80'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-600'}`} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Connected Services Health Status Pill */}
          <div className="px-4 py-3 mx-4 mb-4 rounded-2xl bg-white/80 border border-sky-200/70 shadow-sm">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-700">Backend Nodes</span>
              <span className="flex items-center gap-1 text-[11px] text-emerald-700 font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Operational
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-semibold">
              <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200/70">PostgreSQL</span>
              <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200/70">MongoDB</span>
              <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200/70">Redis</span>
            </div>
          </div>

          {/* User Profile Mini Bar & Logout */}
          <div className="p-4 border-t border-sky-200/60 bg-white/60 flex items-center justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-sky-600 to-cyan-500 flex items-center justify-center font-bold text-white text-xs shrink-0 shadow-sm">
                {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-slate-900 truncate">{user?.full_name || 'User'}</p>
                <span className={`inline-block text-[10px] px-1.5 py-0.5 rounded-md border font-semibold ${roleBadgeColors[role] || 'bg-sky-50 text-sky-700 border-sky-200'}`}>
                  {role || 'Creator'}
                </span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT AREA */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden z-10">

          {/* TOP NAVBAR */}
          <header className="h-16 border-b border-sky-200/70 bg-white/75 backdrop-blur-xl px-3 sm:px-4 lg:px-8 flex items-center justify-between gap-2 shadow-sm shadow-sky-100/40 z-20">
            {/* Mobile Menu Toggle & Title */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle Menu"
                className="lg:hidden p-2 rounded-lg text-slate-700 hover:text-sky-700 hover:bg-sky-50 shrink-0"
              >
                {mobileMenuOpen ? <CloseIcon className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <div className="hidden sm:block truncate">
                <h1 className="text-base font-bold text-slate-900 truncate">
                  {allowedNavItems.find(i => i.path === location.pathname)?.name || 'Dashboard'}
                </h1>
                <p className="text-xs text-slate-600 truncate">Multi-Platform Intelligence Engine</p>
              </div>
            </div>

            {/* Global Filters: Platform & Date Range */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              {/* Platform Selector */}
              <div className="flex items-center gap-1 sm:gap-1.5 bg-white/85 backdrop-blur-md border border-sky-200/80 rounded-xl px-2 sm:px-3 py-1.5 shadow-sm hover:border-sky-300 transition-colors">
                <Layers className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span className="text-xs font-medium text-slate-600 hidden md:inline">Platform:</span>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="bg-transparent text-[11px] sm:text-xs font-bold text-slate-900 outline-none cursor-pointer pr-0.5 sm:pr-1 max-w-[92px] sm:max-w-none"
                >
                  <option value="All" className="bg-white text-slate-900">All Platforms</option>
                  <option value="YouTube" className="bg-white text-slate-900">YouTube</option>
                  <option value="Instagram" className="bg-white text-slate-900">Instagram</option>
                  <option value="TikTok" className="bg-white text-slate-900">TikTok</option>
                  <option value="Facebook" className="bg-white text-slate-900">Facebook</option>
                  <option value="X" className="bg-white text-slate-900">X (Twitter)</option>
                  <option value="LinkedIn" className="bg-white text-slate-900">LinkedIn</option>
                </select>
              </div>

              {/* Date Range Selector */}
              <div className="flex items-center gap-1 sm:gap-1.5 bg-white/85 backdrop-blur-md border border-sky-200/80 rounded-xl px-2 sm:px-3 py-1.5 shadow-sm hover:border-sky-300 transition-colors">
                <Activity className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span className="text-xs font-medium text-slate-600 hidden md:inline">Range:</span>
                <select
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  className="bg-transparent text-[11px] sm:text-xs font-bold text-slate-900 outline-none cursor-pointer pr-0.5 sm:pr-1 max-w-[92px] sm:max-w-none"
                >
                  <option value="7d" className="bg-white text-slate-900">Last 7 Days</option>
                  <option value="30d" className="bg-white text-slate-900">Last 30 Days</option>
                  <option value="90d" className="bg-white text-slate-900">Last 90 Days</option>
                </select>
              </div>

              {/* Notification Bell Dropdown */}
              <div className="relative" ref={bellRef}>
                <button
                  onClick={() => {
                    setNotifOpen(!notifOpen);
                    if (!notifOpen) fetchNavbarNotifications();
                  }}
                  aria-label="Notifications"
                  className="relative p-2 rounded-xl bg-white/85 backdrop-blur-md border border-sky-200/80 text-slate-700 hover:text-sky-700 hover:border-sky-300 transition-colors shadow-sm"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-sky-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl bg-white/95 backdrop-blur-xl border border-sky-200 shadow-2xl shadow-sky-200/60 p-3 z-50">
                    <div className="flex items-center justify-between px-2 pb-2 border-b border-sky-100">
                      <span className="text-xs font-bold text-slate-900">
                        Notifications ({unreadCount} unread)
                      </span>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllQuick}
                          className="text-[11px] font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Mark all read</span>
                        </button>
                      )}
                    </div>

                    <div className="max-h-64 overflow-y-auto divide-y divide-sky-50 my-1">
                      {recentNotifs.length === 0 ? (
                        <p className="py-6 text-center text-xs text-slate-600">No alerts yet.</p>
                      ) : (
                        recentNotifs.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              setNotifOpen(false);
                              navigate('/notifications');
                            }}
                            className={`p-2.5 rounded-xl cursor-pointer transition-colors ${
                              n.is_read ? 'hover:bg-sky-50/50' : 'bg-sky-50/80 hover:bg-sky-100/70'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900 truncate">{n.title}</span>
                              {!n.is_read && <span className="w-2 h-2 rounded-full bg-sky-600 shrink-0" />}
                            </div>
                            <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>

                    <button
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/notifications');
                      }}
                      className="w-full mt-1 py-2 rounded-xl bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white border border-sky-200 text-xs font-bold transition-colors"
                    >
                      View All Alerts & Rules →
                    </button>
                  </div>
                )}
              </div>

              {/* User Avatar Pill */}
              <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-sky-200/70">
                <div className="text-right">
                  <div className="text-xs font-bold text-slate-900">{user?.full_name?.split(' ')[0]}</div>
                  <div className="text-[10px] font-medium text-slate-600">{role}</div>
                </div>
                <div className="w-8 h-8 rounded-full bg-sky-100 border border-sky-300 text-sky-700 flex items-center justify-center font-bold text-xs shadow-sm">
                  {user?.full_name?.charAt(0) || 'U'}
                </div>
              </div>
            </div>
          </header>

          {/* MOBILE NAVIGATION DRAWER */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-b border-sky-200 bg-white/90 backdrop-blur-xl px-4 py-3 space-y-1 z-30 shadow-lg shadow-sky-100/50">
              {allowedNavItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold ${
                      isActive
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-sky-50 hover:text-sky-700'
                    }`}
                  >
                    <item.icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-sky-600'}`} />
                    <span>{item.name}</span>
                  </NavLink>
                );
              })}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-rose-700 hover:bg-rose-50 mt-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}

          {/* PAGE SCROLL CONTAINER */}
          <main ref={mainRef} className="flex-1 overflow-y-auto p-4 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </FilterContext.Provider>
  );
}
