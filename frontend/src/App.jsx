import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import NotificationsDrawer from './components/NotificationsDrawer';
import PrintableReportModal from './components/PrintableReportModal';
import { Login, Register } from './components/AuthPages';

// Role & Feature Pages
import OverviewTab from './pages/OverviewTab';
import AgencyHubTab from './pages/AgencyHubTab';
import MarketingHubTab from './pages/MarketingHubTab';
import AdminConsoleTab from './pages/AdminConsoleTab';
import AudienceTab from './pages/AudienceTab';
import GrowthTrendsTab from './pages/GrowthTrendsTab';
import RevenueTab from './pages/RevenueTab';
import SocialSyncTab from './pages/SocialSyncTab';
import BillingApiAccessTab from './pages/BillingApiAccessTab';
import ReportsTab from './pages/ReportsTab';
import AccountProfileTab from './pages/AccountProfileTab';

import {
  api,
  getAuthToken,
  getStoredUser,
  setAuthSession,
  clearAuthSession,
} from './services/api';
import {
  LayoutDashboard,
  Briefcase,
  Target,
  ShieldCheck,
  Users,
  TrendingUp,
  DollarSign,
  Share2,
  CreditCard,
  FileText,
  Settings,
  Zap,
  LogOut,
} from 'lucide-react';
import confetti from 'canvas-confetti';

function getDefaultTabForRole(role) {
  switch (role) {
    case 'Agency':
      return 'agency';
    case 'Marketing Team':
      return 'marketing';
    case 'Administrator':
      return 'admin';
    case 'Creator':
    default:
      return 'overview';
  }
}

function getNavItemsForRole(role) {
  switch (role) {
    case 'Agency':
      return [
        { id: 'agency', label: 'Agency Hub', icon: Briefcase },
        { id: 'social', label: 'Social Sync Hub', icon: Share2 },
        { id: 'billing', label: 'API Plans & Billing', icon: CreditCard },
        { id: 'reports', label: 'Reports & Export', icon: FileText },
        { id: 'profile', label: 'Agency Profile', icon: Settings },
      ];
    case 'Marketing Team':
      return [
        { id: 'marketing', label: 'Campaign Hub', icon: Target },
        { id: 'social', label: 'Social Sync Hub', icon: Share2 },
        { id: 'billing', label: 'API Plans & Billing', icon: CreditCard },
        { id: 'reports', label: 'Reports & Export', icon: FileText },
        { id: 'profile', label: 'Account Settings', icon: Settings },
      ];
    case 'Administrator':
      return [
        { id: 'admin', label: 'Admin Console', icon: ShieldCheck },
        { id: 'social', label: 'API Key Control', icon: Share2 },
        { id: 'profile', label: 'Account Settings', icon: Settings },
      ];
    case 'Creator':
    default:
      return [
        { id: 'overview', label: 'Command Center', icon: LayoutDashboard },
        { id: 'social', label: 'Social Sync Hub', icon: Share2 },
        { id: 'revenue', label: 'Earnings & Deals', icon: DollarSign },
        { id: 'billing', label: 'API Plans & Billing', icon: CreditCard },
        { id: 'reports', label: 'Reports & Export', icon: FileText },
        { id: 'profile', label: 'Account Settings', icon: Settings },
      ];
  }
}

export default function App() {
  const [authPage, setAuthPage] = useState(() =>
    getAuthToken() && getStoredUser() ? 'dashboard' : 'login'
  );
  const [user, setUser] = useState(() => getStoredUser());

  const [activeTab, setActiveTab] = useState(() =>
    getDefaultTabForRole(getStoredUser()?.role)
  );
  const [kpis, setKpis] = useState(null);
  const [timelineDays, setTimelineDays] = useState(30);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timeline, setTimeline] = useState([]);
  const [demographics, setDemographics] = useState(null);
  const [audienceOverview, setAudienceOverview] = useState(null);
  const [growthVelocity, setGrowthVelocity] = useState([]);
  const [hashtags, setHashtags] = useState([]);
  const [viralRadar, setViralRadar] = useState([]);
  const [forecastDays, setForecastDays] = useState(30);
  const [forecastData, setForecastData] = useState(null);
  const [revenueSummary, setRevenueSummary] = useState(null);
  const [deals, setDeals] = useState([]);
  const [monthlyRevenueHistory, setMonthlyRevenueHistory] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [reportSummary, setReportSummary] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);
  const [adminOverview, setAdminOverview] = useState(null);
  const [billingCatalog, setBillingCatalog] = useState(null);
  const [myRequests, setMyRequests] = useState([]);
  const [realtimePulse, setRealtimePulse] = useState(null);
  const [videoAnalysis, setVideoAnalysis] = useState(null);
  const [trackedHandles, setTrackedHandles] = useState({ items: [], count: 0, total_followers: 0, total_views: 0 });
  const [agencyDeliverables, setAgencyDeliverables] = useState([]);
  const [marketingCampaigns, setMarketingCampaigns] = useState([]);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    if (authPage === 'dashboard') {
      loadAllData();
    }
  }, [authPage]);

  const refreshScopedMetrics = async () => {
    const [kpiData, platformData, dealsData, revSummary, vidData, timelineData, trackedData] = await Promise.all([
      api.getKpis().catch(() => null),
      api.getPlatforms().catch(() => []),
      api.getDeals().catch(() => []),
      api.getRevenueSummary().catch(() => null),
      api.getSocialVideos().catch(() => null),
      api.getTimeline(timelineDays).catch(() => []),
      api.getTrackedHandles().catch(() => null),
    ]);
    if (kpiData) setKpis(kpiData);
    setPlatforms(platformData);
    setDeals(dealsData);
    if (revSummary) setRevenueSummary(revSummary);
    if (vidData) setVideoAnalysis(vidData);
    if (trackedData) setTrackedHandles(trackedData);
    setTimeline(timelineData);
  };

  const loadAllData = async () => {
    try {
      const [
        userData,
        kpiData,
        timelineData,
        demoData,
        audOverview,
        growthVel,
        hashData,
        radarData,
        forecast,
        revSummary,
        dealsData,
        revHistory,
        platformData,
        notifs,
        repSummary,
        catalog,
        requestsData,
        pulse,
        vidData,
        trackedData,
        agDeliv,
        mktCamp,
      ] = await Promise.all([
        api.getMe().catch(() => getStoredUser()),
        api.getKpis().catch(() => null),
        api.getTimeline(30).catch(() => []),
        api.getDemographics().catch(() => null),
        api.getAudienceOverview().catch(() => null),
        api.getGrowthVelocity().catch(() => []),
        api.getTrendingHashtags().catch(() => []),
        api.getViralRadar().catch(() => []),
        api.getReachForecast(30).catch(() => null),
        api.getRevenueSummary().catch(() => null),
        api.getDeals().catch(() => []),
        api.getMonthlyRevenueHistory().catch(() => []),
        api.getPlatforms().catch(() => []),
        api.getNotifications().catch(() => []),
        api.getReportSummary().catch(() => null),
        api.getBillingCatalog().catch(() => null),
        api.getMyPaymentRequests().catch(() => []),
        api.getRealtimePulse().catch(() => null),
        api.getSocialVideos().catch(() => null),
        api.getTrackedHandles().catch(() => null),
        api.getAgencyDeliverables().catch(() => []),
        api.getMarketingCampaigns().catch(() => []),
      ]);

      if (userData) {
        setUser(userData);
        setAuthSession(getAuthToken(), userData);
        if (userData.role === 'Administrator') {
          const [admData, teamData] = await Promise.all([
            api.adminGetOverview().catch(() => null),
            api.getTeam().catch(() => []),
          ]);
          setAdminOverview(admData);
          setTeamMembers(teamData);
        }
      }
      setKpis(kpiData);
      setTimeline(timelineData);
      setDemographics(demoData);
      setAudienceOverview(audOverview);
      setGrowthVelocity(growthVel);
      setHashtags(hashData);
      setViralRadar(radarData);
      setForecastData(forecast);
      setRevenueSummary(revSummary);
      setDeals(dealsData);
      setMonthlyRevenueHistory(revHistory);
      if (vidData) setVideoAnalysis(vidData);
      if (trackedData) setTrackedHandles(trackedData);
      setAgencyDeliverables(agDeliv || []);
      setMarketingCampaigns(mktCamp || []);
      setPlatforms(platformData);
      setNotifications(notifs);
      setReportSummary(repSummary);
      setBillingCatalog(catalog);
      setMyRequests(requestsData);
      setRealtimePulse(pulse);
    } catch (err) {
      console.warn('API initialization warning:', err);
    }
  };

  const handleChangeTimelineDays = async (days) => {
    setTimelineDays(days);
    setTimelineLoading(true);
    try {
      const data = await api.getTimeline(days);
      setTimeline(data);
    } catch (err) {
      console.warn('Failed to fetch timeline:', err);
    } finally {
      setTimelineLoading(false);
    }
  };

  const handleChangeForecastDays = async (days) => {
    setForecastDays(days);
    try {
      const data = await api.getReachForecast(days);
      setForecastData(data);
    } catch (err) {
      console.warn('Failed to fetch forecast:', err);
    }
  };

  const handleAuthSuccess = (data) => {
    const authedUser = data.user || {
      name: data.name,
      username: data.name,
      email: data.email,
      role: data.role || 'Creator',
      channel_name: data.channel_name,
      bio: data.bio,
      plan: data.plan,
      monthly_spend: data.monthly_spend,
      unlocked_platforms: data.unlocked_platforms || [],
      tier: data.tier || 'No Active Plan',
    };
    setAuthSession(data.access_token, authedUser);
    setUser(authedUser);
    setActiveTab(getDefaultTabForRole(authedUser.role));
    setAuthPage('dashboard');
  };

  const handleLogout = () => {
    clearAuthSession();
    setUser(null);
    setAdminOverview(null);
    setAuthPage('login');
  };

  if (authPage === 'register') {
    return (
      <Register
        onRegister={handleAuthSuccess}
        onBackToLogin={() => setAuthPage('login')}
      />
    );
  }

  if (authPage !== 'dashboard') {
    return (
      <Login
        onLogin={handleAuthSuccess}
        onCreateAccount={() => setAuthPage('register')}
      />
    );
  }

  const handleSaveProfile = async (payload) => {
    const res = await api.updateProfile(payload);
    if (res.user) {
      setUser(res.user);
      setAuthSession(getAuthToken(), res.user);
    }
    showToast('Profile settings saved');
  };

  const handleUnlockPlatform = async (platformName, paymentReference) => {
    const res = await api.unlockPlatform(platformName, paymentReference);
    if (res.user) {
      setUser(res.user);
      setAuthSession(getAuthToken(), res.user);
    }
    setMyRequests(await api.getMyPaymentRequests().catch(() => []));
    await refreshScopedMetrics();
    showToast(res.message);
  };

  const handleSelectPlan = async (payload) => {
    const res = await api.selectPlan(payload);
    if (res.user) {
      setUser(res.user);
      setAuthSession(getAuthToken(), res.user);
    }
    setMyRequests(await api.getMyPaymentRequests().catch(() => []));
    await refreshScopedMetrics();
    showToast(res.message);
  };

  const handleRefreshBillingStatus = async () => {
    const [me, reqs] = await Promise.all([
      api.getMe().catch(() => null),
      api.getMyPaymentRequests().catch(() => []),
    ]);
    if (me) {
      setUser(me);
      setAuthSession(getAuthToken(), me);
    }
    setMyRequests(reqs);
    await refreshScopedMetrics();
    showToast('Refreshed approval status');
  };

  const handleAdminApproveRequest = async (requestId) => {
    const res = await api.adminApproveRequest(requestId);
    const admData = await api.adminGetOverview().catch(() => null);
    if (admData) setAdminOverview(admData);
    showToast(res.message);
  };

  const handleAdminRejectRequest = async (requestId) => {
    const res = await api.adminRejectRequest(requestId);
    const admData = await api.adminGetOverview().catch(() => null);
    if (admData) setAdminOverview(admData);
    showToast(res.message);
  };

  const handleAdminUpdateRole = async (email, newRole) => {
    const res = await api.adminUpdateUserRole(email, newRole);
    const admData = await api.adminGetOverview().catch(() => null);
    if (admData) setAdminOverview(admData);
    setTeamMembers((prev) =>
      prev.map((m) => (m.email === email ? res.user : m))
    );
    showToast(res.message || `Updated ${email} role to ${newRole}`);
  };

  const handleAdminUpdateAccess = async (email, payload) => {
    const res = await api.adminUpdateUserAccess(email, payload);
    const admData = await api.adminGetOverview().catch(() => null);
    if (admData) setAdminOverview(admData);
    setTeamMembers((prev) =>
      prev.map((m) => (m.email === email ? res.user : m))
    );
    showToast(res.message);
  };

  const handleAdminClosePlan = async (email) => {
    const res = await api.adminCloseUserPlan(email);
    const admData = await api.adminGetOverview().catch(() => null);
    if (admData) setAdminOverview(admData);
    setTeamMembers((prev) =>
      prev.map((m) => (m.email === email ? res.user : m))
    );
    showToast(res.message);
  };

  const handleSyncAll = async () => {
    setIsSyncing(true);
    try {
      const res = await api.syncAllPlatforms();
      showToast(res.message || 'Global sync complete!');
      await refreshScopedMetrics();
      confetti({
        particleCount: 70,
        spread: 75,
        origin: { y: 0.2, x: 0.5 },
      });
    } catch {
      showToast('Sync executed across unlocked networks!');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSyncSingle = async (platformName) => {
    const res = await api.syncPlatform(platformName);
    showToast(res.message);
    await refreshScopedMetrics();
  };

  const handleConnectPlatform = async (platformName, payload) => {
    const res = await api.connectPlatform(platformName, payload);
    showToast(res.message);
    setPlatforms(await api.getPlatforms());
  };

  const handleSaveSocialHandle = async (platformName, handle, accessToken = '') => {
    const res = await api.saveSocialHandle(platformName, handle, accessToken);
    showToast(res.message);
    await refreshScopedMetrics();
  };

  const handleAddTrackedHandle = async (payload) => {
    const res = await api.addTrackedHandle(payload);
    showToast(res.message || 'Handle added!');
    await refreshScopedMetrics();
  };

  const handleRefreshTrackedHandle = async (id) => {
    const res = await api.refreshTrackedHandle(id);
    showToast(res.message || 'Refreshed!');
    await refreshScopedMetrics();
  };

  const handleDeleteTrackedHandle = async (id) => {
    await api.deleteTrackedHandle(id);
    showToast('Handle removed');
    await refreshScopedMetrics();
  };

  const handleCreateDeliverable = async (payload) => {
    const created = await api.createAgencyDeliverable(payload);
    setAgencyDeliverables((prev) => [created, ...prev]);
    showToast(`Deliverable added for ${created.creator_handle}`);
  };

  const handleUpdateDeliverable = async (id, status) => {
    const updated = await api.updateAgencyDeliverable(id, status);
    setAgencyDeliverables((prev) => prev.map((d) => (d.id === id ? updated : d)));
    showToast(`Status updated to ${status}`);
  };

  const handleDeleteDeliverable = async (id) => {
    await api.deleteAgencyDeliverable(id);
    setAgencyDeliverables((prev) => prev.filter((d) => d.id !== id));
    showToast('Deliverable removed');
  };

  const handleCreateCampaign = async (payload) => {
    const created = await api.createMarketingCampaign(payload);
    setMarketingCampaigns((prev) => [created, ...prev]);
    showToast(`Campaign "${created.campaign_name}" created!`);
  };

  const handleUpdateCampaign = async (id, status) => {
    const updated = await api.updateMarketingCampaign(id, status);
    setMarketingCampaigns((prev) => prev.map((c) => (c.id === id ? updated : c)));
    showToast(`Campaign marked ${status}`);
  };

  const handleDeleteCampaign = async (id) => {
    await api.deleteMarketingCampaign(id);
    setMarketingCampaigns((prev) => prev.filter((c) => c.id !== id));
    showToast('Campaign removed');
  };

  const handleDisconnectPlatform = async (platformName) => {
    const res = await api.disconnectPlatform(platformName);
    showToast(res.message);
    setPlatforms(await api.getPlatforms());
  };

  const handleCreateDeal = async (data) => {
    const res = await api.createDeal(data);
    setDeals((prev) => [res, ...prev]);
    const [revSummary, revHistory, repSummary, notifs] = await Promise.all([
      api.getRevenueSummary().catch(() => null),
      api.getMonthlyRevenueHistory().catch(() => []),
      api.getReportSummary().catch(() => null),
      api.getNotifications().catch(() => []),
    ]);
    if (revSummary) setRevenueSummary(revSummary);
    setMonthlyRevenueHistory(revHistory);
    if (repSummary) setReportSummary(repSummary);
    setNotifications(notifs);
    showToast(`New sponsorship deal added with ${res.brand_name}`);
  };

  const handleUpdateDealStatus = async (id, status) => {
    const updated = await api.updateDealStatus(id, status);
    setDeals((prev) => prev.map((d) => (d.id === id ? updated : d)));
    const revSummary = await api.getRevenueSummary().catch(() => null);
    if (revSummary) setRevenueSummary(revSummary);
    showToast(`Deal marked ${status}`);
  };

  const handleDeleteDeal = async (id) => {
    await api.deleteDeal(id);
    setDeals((prev) => prev.filter((d) => d.id !== id));
    const [revSummary, revHistory] = await Promise.all([
      api.getRevenueSummary().catch(() => null),
      api.getMonthlyRevenueHistory().catch(() => []),
    ]);
    if (revSummary) setRevenueSummary(revSummary);
    setMonthlyRevenueHistory(revHistory);
    showToast('Deal removed');
  };

  const handleMarkNotificationRead = async (id) => {
    await api.markNotificationRead(id).catch(() => {});
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const handleMarkAllNotificationsRead = async () => {
    await api.markAllNotificationsRead().catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('All notifications marked as read.');
  };

  const handleDownloadCsv = (dataset) => {
    window.open(api.getCsvExportUrl(dataset), '_blank');
    showToast(`Exporting ${dataset} CSV report...`);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const role = user?.role || 'Creator';
  const navItems = getNavItemsForRole(role);

  const displayName = user?.name || user?.username || 'User';
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-[#252a41] flex flex-col font-sans">
      <Navbar
        user={user}
        unreadCount={unreadCount}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onSyncAll={handleSyncAll}
        onOpenExportModal={() => setPrintModalOpen(true)}
        onLogout={handleLogout}
        isSyncing={isSyncing}
      />

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col lg:flex-row gap-7">
        {/* Role-Tailored Light Sidebar */}
        <aside className="w-full lg:w-64 shrink-0">
          <div className="bg-white border border-[#eaecf2] rounded-2xl p-4 shadow-card-soft lg:sticky lg:top-24 flex flex-col gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#a0a4b3] px-2 mb-2 hidden lg:block">
                {role.toUpperCase()} MENU
              </p>
              <nav className="space-y-1 flex lg:flex-col overflow-x-auto pb-1 lg:pb-0">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap lg:whitespace-normal ${
                        isActive
                          ? 'bg-[#f0edff] text-[#705bd1] font-bold'
                          : 'text-[#70768a] hover:text-[#252a41] hover:bg-[#f6f7fb]'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#705bd1]' : 'text-[#85899b]'
                        }`}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* User Profile, Plan & Logout Footer */}
            <div className="pt-3 border-t border-[#eeeef3] hidden lg:block space-y-3">
              <div className="flex items-center gap-2.5 px-1">
                <div className="w-9 h-9 rounded-full bg-[#eeeaff] text-[#705bd1] flex items-center justify-center text-xs font-bold shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <strong className="block text-xs text-[#30354b] truncate">
                    {displayName}
                  </strong>
                  <small className="block text-[10px] text-[#9297a7] truncate">
                    {user?.email || 'Account'}
                  </small>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#292e49]">
                  <span>Role:</span>
                  <span className="text-[#705bd1]">{role}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#70768a]">
                  <span>Plan:</span>
                  <strong className="text-[#16965c]">
                    {role === 'Administrator'
                      ? 'All APIs Open'
                      : `₹${(user?.monthly_spend ?? 0).toLocaleString('en-IN')}/mo`}
                  </strong>
                </div>
                <button
                  onClick={handleLogout}
                  className="mt-2 w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white hover:bg-[#fff0f0] text-[#70768a] hover:text-[#d64545] border border-[#eaecf2] hover:border-[#fbd5d5] text-xs font-semibold transition-all"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0">
          {activeTab === 'overview' && (
            <OverviewTab
              kpis={kpis}
              timeline={timeline}
              timelineDays={timelineDays}
              onChangeTimelineDays={handleChangeTimelineDays}
              timelineLoading={timelineLoading}
              platforms={platforms}
              realtimePulse={realtimePulse}
              videoAnalysis={videoAnalysis}
              onNavigateTab={setActiveTab}
              user={user}
            />
          )}

          {activeTab === 'agency' && (
            <AgencyHubTab
              user={user}
              trackedHandles={trackedHandles}
              deliverables={agencyDeliverables}
              onAddTrackedHandle={handleAddTrackedHandle}
              onRefreshTrackedHandle={handleRefreshTrackedHandle}
              onDeleteTrackedHandle={handleDeleteTrackedHandle}
              onCreateDeliverable={handleCreateDeliverable}
              onUpdateDeliverable={handleUpdateDeliverable}
              onDeleteDeliverable={handleDeleteDeliverable}
              timeline={timeline}
              timelineDays={timelineDays}
              onChangeTimelineDays={handleChangeTimelineDays}
              timelineLoading={timelineLoading}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'marketing' && (
            <MarketingHubTab
              user={user}
              trackedHandles={trackedHandles}
              campaigns={marketingCampaigns}
              onAddTrackedHandle={handleAddTrackedHandle}
              onRefreshTrackedHandle={handleRefreshTrackedHandle}
              onDeleteTrackedHandle={handleDeleteTrackedHandle}
              onCreateCampaign={handleCreateCampaign}
              onUpdateCampaign={handleUpdateCampaign}
              onDeleteCampaign={handleDeleteCampaign}
              timeline={timeline}
              timelineDays={timelineDays}
              onChangeTimelineDays={handleChangeTimelineDays}
              timelineLoading={timelineLoading}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'admin' && (
            <AdminConsoleTab
              user={user}
              adminOverview={adminOverview}
              teamMembers={teamMembers}
              platforms={platforms}
              timeline={timeline}
              timelineDays={timelineDays}
              onChangeTimelineDays={handleChangeTimelineDays}
              timelineLoading={timelineLoading}
              onUpdateUserRole={handleAdminUpdateRole}
              onUpdateUserAccess={handleAdminUpdateAccess}
              onCloseUserPlan={handleAdminClosePlan}
              onApproveRequest={handleAdminApproveRequest}
              onRejectRequest={handleAdminRejectRequest}
            />
          )}

          {activeTab === 'audience' && (
            <AudienceTab
              demographics={demographics}
              overview={audienceOverview}
              growthVelocity={growthVelocity}
            />
          )}

          {activeTab === 'trends' && (
            <GrowthTrendsTab
              hashtags={hashtags}
              viralRadar={viralRadar}
              forecastData={forecastData}
              forecastDays={forecastDays}
              onChangeForecastDays={handleChangeForecastDays}
            />
          )}

          {activeTab === 'revenue' && (
            <RevenueTab
              summary={revenueSummary}
              deals={deals}
              monthlyHistory={monthlyRevenueHistory}
              onCreateDeal={handleCreateDeal}
              onUpdateDealStatus={handleUpdateDealStatus}
              onDeleteDeal={handleDeleteDeal}
            />
          )}

          {activeTab === 'social' && (
            <SocialSyncTab
              platforms={platforms}
              videoAnalysis={videoAnalysis}
              onConnect={handleConnectPlatform}
              onDisconnect={handleDisconnectPlatform}
              onSaveHandle={handleSaveSocialHandle}
              onSyncPlatform={handleSyncSingle}
              onSyncAll={handleSyncAll}
              onOpenBilling={() => setActiveTab('billing')}
              isAdmin={role === 'Administrator'}
            />
          )}

          {activeTab === 'billing' && (
            <BillingApiAccessTab
              user={user}
              catalog={billingCatalog}
              myRequests={myRequests}
              onUnlockPlatform={handleUnlockPlatform}
              onSelectPlan={handleSelectPlan}
              onRefreshStatus={handleRefreshBillingStatus}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsTab
              reportSummary={reportSummary}
              onDownloadCsv={handleDownloadCsv}
              onOpenPrintModal={() => setPrintModalOpen(true)}
              user={user}
            />
          )}

          {activeTab === 'profile' && (
            <AccountProfileTab user={user} onSaveProfile={handleSaveProfile} />
          )}
        </main>
      </div>

      <NotificationsDrawer
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={notifications}
        onMarkRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllNotificationsRead}
      />

      <PrintableReportModal
        isOpen={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        reportSummary={reportSummary}
        kpis={kpis}
        deals={deals}
        platforms={platforms}
        user={user}
      />

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-white border border-[#ddd5fb] text-[#292e49] text-xs font-bold shadow-card-hover flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#705bd1]" />
          <span>{toastMessage}</span>
        </div>
      )}

      <footer className="w-full border-t border-[#eaecf2] bg-white py-5 mt-10 text-center text-xs text-[#85899b]">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#292e49]">Creator Dashboard</span>
            <span>• Role-Based Analytics &amp; Per-User API Plans</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span>FastAPI + SQLite</span>
            <span>Strict RBAC + Pay-Per-API</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
