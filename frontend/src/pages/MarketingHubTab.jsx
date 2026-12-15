import React, { useState } from 'react';
import {
  Target,
  TrendingUp,
  Eye,
  BarChart3,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import KpiCard from '../components/KpiCard';

const PLATFORMS = ['YouTube', 'Instagram', 'TikTok', 'Facebook', 'X (Twitter)', 'LinkedIn'];

function fmtNum(val) {
  const n = Number(val || 0);
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function MarketingHubTab({
  user,
  trackedHandles = { items: [], count: 0, total_followers: 0, total_views: 0 },
  campaigns = [],
  onAddTrackedHandle,
  onRefreshTrackedHandle,
  onDeleteTrackedHandle,
  onCreateCampaign,
  onUpdateCampaign,
  onDeleteCampaign,
  timeline = [],
  timelineDays = 30,
  onChangeTimelineDays,
  timelineLoading = false,
  onNavigateTab,
}) {
  const [platform, setPlatform] = useState('YouTube');
  const [handleInput, setHandleInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [refreshingId, setRefreshingId] = useState(null);

  // PR & Campaign form state
  const [campName, setCampName] = useState('');
  const [campType, setCampType] = useState('PR Launch');
  const [campHandle, setCampHandle] = useState('');
  const [campBudget, setCampBudget] = useState('');
  const [campNotes, setCampNotes] = useState('');
  const [creatingCamp, setCreatingCamp] = useState(false);

  const items = trackedHandles?.items || [];
  const displayName = user?.name || user?.username || 'Marketing Strategist';
  const totalBudget = campaigns.reduce((s, c) => s + (c.budget_inr || 0), 0);
  const activeCampCount = campaigns.filter((c) => c.status === 'Active').length;

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!handleInput.trim() || !onAddTrackedHandle) return;
    setAdding(true);
    try {
      await onAddTrackedHandle({
        platform,
        handle: handleInput.trim(),
        label: labelInput.trim() || handleInput.trim(),
      });
      setHandleInput('');
      setLabelInput('');
    } finally {
      setAdding(false);
    }
  };

  const handleRefresh = async (id) => {
    if (!onRefreshTrackedHandle) return;
    setRefreshingId(id);
    try {
      await onRefreshTrackedHandle(id);
    } finally {
      setRefreshingId(null);
    }
  };

  const handleAddCampaign = async (e) => {
    e.preventDefault();
    if (!campName.trim() || !onCreateCampaign) return;
    setCreatingCamp(true);
    try {
      await onCreateCampaign({
        campaign_name: campName.trim(),
        campaign_type: campType,
        target_handle: campHandle.trim(),
        budget_inr: Number(campBudget || 0),
        notes: campNotes.trim(),
        status: 'Active',
      });
      setCampName('');
      setCampHandle('');
      setCampBudget('');
      setCampNotes('');
    } finally {
      setCreatingCamp(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Marketing Welcome Banner */}
      <div className="rounded-2xl p-6 sm:p-7 bg-gradient-to-r from-[#eeeaff] via-[#f4f2ff] to-[#f8f7ff] border border-[#e2dcfb]">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-white text-[#705bd1] text-xs font-bold border border-[#ddd5fb]">
                MARKETING CAMPAIGN PORTAL
              </span>
              <span className="px-3 py-1 rounded-full bg-[#e8f8ef] text-[#16965c] text-xs font-bold border border-[#c7edd8]">
                {items.length} Tracked Channel(s)
              </span>
            </div>
            <h1 className="font-bold text-2xl sm:text-3xl text-[#292e49]">
              Welcome, <span className="text-[#705bd1]">{displayName}</span>
            </h1>
            <p className="text-[#656b80] text-sm mt-2 leading-relaxed">
              Add any creator or brand handles you want to evaluate for campaigns and monitor real-time
              reach, views, engagement, and peak upload times.
            </p>
          </div>

          <button
            onClick={() => onNavigateTab('social')}
            className="px-4 py-3 rounded-xl bg-white hover:bg-[#f8f9fc] text-[#42475c] border border-[#dfe2eb] font-semibold text-xs transition-all"
          >
            Social Sync Hub
          </button>
        </div>
      </div>

      {/* Real Marketing KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Tracked Channels"
          value={String(items.length)}
          change="Unlimited"
          badge="Live Handles"
          icon={Target}
          accentColor="purple"
        />
        <KpiCard
          title="Total Audience Reach"
          value={fmtNum(trackedHandles?.total_followers || 0)}
          change="Real API"
          badge="Subscribers"
          icon={TrendingUp}
          accentColor="cyan"
        />
        <KpiCard
          title="Total Channel Views"
          value={fmtNum(trackedHandles?.total_views || 0)}
          change="Live"
          badge="Cross-Channel"
          icon={Eye}
          accentColor="lime"
        />
        <KpiCard
          title="Active PR / Campaigns"
          value={String(activeCampCount)}
          change={`${campaigns.length} Total`}
          badge="Live Campaigns"
          icon={BarChart3}
          accentColor="pink"
        />
      </div>

      {/* PR & Marketing Campaign Launcher */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft space-y-5">
        <div>
          <h3 className="font-bold text-base text-[#292e49]">
            PR &amp; Campaign Manager
          </h3>
          <p className="text-xs text-[#85899b] mt-0.5">
            Launch PR campaigns, product drops, or influencer sponsorships, assign creator handles, and manage campaign status. Total Budget: <strong>₹{totalBudget.toLocaleString('en-IN')}</strong>
          </p>
        </div>

        <form onSubmit={handleAddCampaign} className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <input
            type="text"
            placeholder="Campaign Name (e.g. Winter PR)"
            value={campName}
            onChange={(e) => setCampName(e.target.value)}
            required
            className="bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
          />
          <select
            value={campType}
            onChange={(e) => setCampType(e.target.value)}
            className="bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
          >
            <option value="PR Launch">PR Launch</option>
            <option value="Product Drop">Product Drop</option>
            <option value="Influencer Sponsorship">Influencer Sponsorship</option>
            <option value="Brand Awareness">Brand Awareness</option>
          </select>
          <input
            type="text"
            placeholder="Creator Handle (e.g. @mrbeast)"
            value={campHandle}
            onChange={(e) => setCampHandle(e.target.value)}
            className="bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
          />
          <input
            type="number"
            placeholder="Budget (₹)"
            value={campBudget}
            onChange={(e) => setCampBudget(e.target.value)}
            className="bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
          />
          <input
            type="text"
            placeholder="PR Goal / Notes"
            value={campNotes}
            onChange={(e) => setCampNotes(e.target.value)}
            className="bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
          />
          <button
            type="submit"
            disabled={creatingCamp}
            className="px-4 py-2 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{creatingCamp ? 'Launching...' : 'Launch PR'}</span>
          </button>
        </form>

        {campaigns.length === 0 ? (
          <p className="text-xs text-[#85899b]">
            No PR or marketing campaigns created yet. Launch your first campaign above!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[740px]">
              <thead>
                <tr className="bg-[#f8f9fc] text-[#85899b] uppercase font-bold border-b border-[#eaecf2]">
                  <th className="py-3 px-4">Campaign</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Target Handle</th>
                  <th className="py-3 px-4">Budget (₹)</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f1f5]">
                {campaigns.map((c) => (
                  <tr key={c.id} className="hover:bg-[#fafbfd]">
                    <td className="py-3 px-4 font-bold text-[#292e49]">{c.campaign_name}</td>
                    <td className="py-3 px-4 text-[#705bd1] font-semibold">{c.campaign_type}</td>
                    <td className="py-3 px-4 text-[#42475c]">{c.target_handle || '—'}</td>
                    <td className="py-3 px-4 font-bold text-[#16965c]">
                      ₹{(c.budget_inr || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-[#656b80]">{c.notes || '—'}</td>
                    <td className="py-3 px-4">
                      <select
                        value={c.status}
                        onChange={(e) => onUpdateCampaign && onUpdateCampaign(c.id, e.target.value)}
                        className="bg-white border border-[#dfe2eb] rounded-lg px-2 py-1 text-[11px] font-semibold text-[#292e49]"
                      >
                        <option value="Planned">Planned</option>
                        <option value="Active">Active</option>
                        <option value="Paused">Paused</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onDeleteCampaign && onDeleteCampaign(c.id)}
                        className="p-1.5 rounded-lg bg-[#fff0f0] text-[#d64545] hover:bg-[#fde2e2]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Unlimited Campaign Handle Form */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <h3 className="font-bold text-base text-[#292e49] mb-1">
          Add Campaign Handle to Track
        </h3>
        <p className="text-xs text-[#85899b] mb-4">
          Add as many handles as you want (e.g. @mrbeast, @mkbhd) to compare real reach and engagement.
        </p>
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="bg-white border border-[#dfe2eb] rounded-xl px-3 py-2.5 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
          >
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Handle / ID (e.g. @mrbeast)"
            value={handleInput}
            onChange={(e) => setHandleInput(e.target.value)}
            required
            className="bg-white border border-[#dfe2eb] rounded-xl px-3 py-2.5 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
          />
          <input
            type="text"
            placeholder="Campaign / Label (optional)"
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            className="bg-white border border-[#dfe2eb] rounded-xl px-3 py-2.5 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
          />
          <button
            type="submit"
            disabled={adding || !handleInput.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{adding ? 'Fetching Live...' : 'Add Handle'}</span>
          </button>
        </form>
      </div>

      {/* Live Campaign Handles Table */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <h3 className="font-bold text-base text-[#292e49] mb-4">
          Tracked Campaign Handles ({items.length})
        </h3>
        {items.length === 0 ? (
          <p className="text-xs text-[#85899b] py-4">
            No handles tracked yet. Add any handle above to load real campaign reach and video analytics!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-[#f8f9fc] text-[#85899b] uppercase font-bold border-b border-[#eaecf2]">
                  <th className="py-3 px-4">Campaign / Handle</th>
                  <th className="py-3 px-4">Platform</th>
                  <th className="py-3 px-4">Subscribers / Followers</th>
                  <th className="py-3 px-4">Channel Views</th>
                  <th className="py-3 px-4">Avg Eng</th>
                  <th className="py-3 px-4">Peak Reach Time</th>
                  <th className="py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f1f5]">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#fafbfd]">
                    <td className="py-3.5 px-4">
                      <strong className="text-[#292e49] block">{item.label}</strong>
                      <span className="text-[11px] text-[#705bd1]">{item.handle}</span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#42475c]">{item.platform}</td>
                    <td className="py-3.5 px-4 font-extrabold text-[#16965c]">
                      {(item.followers_count || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#292e49]">
                      {fmtNum(item.views_count || 0)}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#db2777]">
                      {item.avg_engagement || 0}%
                    </td>
                    <td className="py-3.5 px-4 text-[#42475c]">{item.peak_time || '—'}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={refreshingId === item.id}
                          onClick={() => handleRefresh(item.id)}
                          className="p-1.5 rounded-lg bg-[#f0edff] text-[#705bd1] hover:bg-[#e5dffb] disabled:opacity-50"
                          title="Refresh Live"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${refreshingId === item.id ? 'animate-spin' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTrackedHandle && onDeleteTrackedHandle(item.id)}
                          className="p-1.5 rounded-lg bg-[#fff0f0] text-[#d64545] hover:bg-[#fde2e2]"
                          title="Remove Handle"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Cross-Channel Campaign Comparison Chart */}
      {items.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="mb-4">
            <h3 className="font-bold text-base text-[#292e49]">
              Campaign Handle Audience Comparison (Live Subscribers)
            </h3>
            <p className="text-xs text-[#85899b]">
              Compare real subscriber reach across your {items.length} tracked campaign handle(s)
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={items.map((it) => ({
                  name: it.handle,
                  subscribers: it.followers_count || 0,
                }))}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f5" vertical={false} />
                <XAxis dataKey="name" stroke="#85899b" fontSize={11} tickLine={false} />
                <YAxis stroke="#85899b" fontSize={11} tickLine={false} tickFormatter={(v) => fmtNum(v)} />
                <Tooltip formatter={(val) => [Number(val).toLocaleString('en-IN'), 'Subscribers']} />
                <Bar dataKey="subscribers" fill="#17a36b" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Real 7 / 30 / 90 Days Graph */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="font-bold text-base text-[#292e49]">
              Campaign Reach &amp; Engagement ({timelineDays} Days)
            </h3>
            <p className="text-xs text-[#85899b] mt-0.5">
              Real video views across tracked handles over {timelineDays} days
            </p>
          </div>

          <div className="flex items-center gap-1 bg-[#f6f7fb] p-1 rounded-xl border border-[#eaecf2]">
            {[7, 30, 90].map((days) => (
              <button
                key={days}
                onClick={() => onChangeTimelineDays && onChangeTimelineDays(days)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  timelineDays === days
                    ? 'bg-[#705bd1] text-white shadow-sm'
                    : 'text-[#70768a] hover:text-[#252a41]'
                }`}
              >
                {days} Days
              </button>
            ))}
          </div>
        </div>

        <div className={`h-64 w-full ${timelineLoading ? 'opacity-50' : ''}`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timeline} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="mktGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#17a36b" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#17a36b" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f5" vertical={false} />
              <XAxis dataKey="date" stroke="#85899b" fontSize={11} tickLine={false} />
              <YAxis
                stroke="#85899b"
                fontSize={11}
                tickLine={false}
                tickFormatter={(v) => fmtNum(v)}
              />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="views"
                stroke="#17a36b"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#mktGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
