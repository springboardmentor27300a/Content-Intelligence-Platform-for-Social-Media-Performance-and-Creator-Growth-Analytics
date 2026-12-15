import React, { useState } from 'react';
import {
  Briefcase,
  Users,
  Eye,
  TrendingUp,
  Plus,
  RefreshCw,
  Trash2,
  Sparkles,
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

export default function AgencyHubTab({
  user,
  trackedHandles = { items: [], count: 0, total_followers: 0, total_views: 0 },
  deliverables = [],
  onAddTrackedHandle,
  onRefreshTrackedHandle,
  onDeleteTrackedHandle,
  onCreateDeliverable,
  onUpdateDeliverable,
  onDeleteDeliverable,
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

  // Deliverable form state
  const [delCreator, setDelCreator] = useState('');
  const [delBrand, setDelBrand] = useState('');
  const [delTask, setDelTask] = useState('');
  const [delValue, setDelValue] = useState('');
  const [delComm, setDelComm] = useState('15');
  const [delDue, setDelDue] = useState('');
  const [creatingDel, setCreatingDel] = useState(false);

  const items = trackedHandles?.items || [];
  const displayName = user?.name || user?.username || 'Agency Partner';
  const totalCommission = deliverables.reduce(
    (s, d) => s + Math.round(((d.deal_value_inr || 0) * (d.commission_pct || 15)) / 100),
    0
  );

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

  const handleAddDeliverable = async (e) => {
    e.preventDefault();
    if (!delCreator.trim() || !delBrand.trim() || !delTask.trim() || !onCreateDeliverable) return;
    setCreatingDel(true);
    try {
      await onCreateDeliverable({
        creator_handle: delCreator.trim(),
        brand_name: delBrand.trim(),
        deliverable: delTask.trim(),
        deal_value_inr: Number(delValue || 0),
        commission_pct: Number(delComm || 15),
        due_date: delDue.trim(),
      });
      setDelCreator('');
      setDelBrand('');
      setDelTask('');
      setDelValue('');
      setDelDue('');
    } finally {
      setCreatingDel(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Agency Welcome Banner */}
      <div className="rounded-2xl p-6 sm:p-7 bg-gradient-to-r from-[#eeeaff] via-[#f4f2ff] to-[#f8f7ff] border border-[#e2dcfb]">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-white text-[#705bd1] text-xs font-bold border border-[#ddd5fb]">
                AGENCY COMMAND PORTAL
              </span>
              <span className="px-3 py-1 rounded-full bg-[#e8f8ef] text-[#16965c] text-xs font-bold border border-[#c7edd8]">
                {items.length} Live Creator Handle(s)
              </span>
            </div>
            <h1 className="font-bold text-2xl sm:text-3xl text-[#292e49]">
              Welcome, <span className="text-[#705bd1]">{displayName}</span>
            </h1>
            <p className="text-[#656b80] text-sm mt-2 leading-relaxed">
              Add as many creator handles as you manage. Every handle pulls real-time subscribers,
              channel views, engagement, and peak reach times via the Admin API pipeline.
            </p>
          </div>

          <button
            onClick={() => onNavigateTab('social')}
            className="px-4 py-3 rounded-xl bg-white hover:bg-[#f8f9fc] text-[#42475c] border border-[#dfe2eb] font-semibold text-xs transition-all"
          >
            Manage Own Handles
          </button>
        </div>
      </div>

      {/* Real Agency KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Managed Handles"
          value={String(items.length)}
          change="Unlimited"
          badge="Live Roster"
          icon={Users}
          accentColor="purple"
        />
        <KpiCard
          title="Combined Subscribers"
          value={fmtNum(trackedHandles?.total_followers || 0)}
          change="Real API"
          badge="Total Audience"
          icon={TrendingUp}
          accentColor="cyan"
        />
        <KpiCard
          title="Combined Channel Views"
          value={fmtNum(trackedHandles?.total_views || 0)}
          change="Live"
          badge="All Creators"
          icon={Eye}
          accentColor="lime"
        />
        <KpiCard
          title="Agency Commission"
          value={`₹${totalCommission.toLocaleString('en-IN')}`}
          change={`${deliverables.length} Deal(s)`}
          badge="Real Contracts"
          icon={Briefcase}
          accentColor="pink"
        />
      </div>

      {/* Creator Deliverables & Brand Deals Manager */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft space-y-5">
        <div>
          <h3 className="font-bold text-base text-[#292e49]">
            Creator Brand Deals &amp; Deliverables Manager
          </h3>
          <p className="text-xs text-[#85899b] mt-0.5">
            Assign brand deals, deliverables, and agency commission % to your creators and track completion.
          </p>
        </div>

        <form onSubmit={handleAddDeliverable} className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <input
            type="text"
            placeholder="Creator Handle (e.g. @mrbeast)"
            value={delCreator}
            onChange={(e) => setDelCreator(e.target.value)}
            required
            className="bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
          />
          <input
            type="text"
            placeholder="Brand Name (e.g. Nike)"
            value={delBrand}
            onChange={(e) => setDelBrand(e.target.value)}
            required
            className="bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
          />
          <input
            type="text"
            placeholder="Deliverable (e.g. 1 YT Video)"
            value={delTask}
            onChange={(e) => setDelTask(e.target.value)}
            required
            className="bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
          />
          <input
            type="number"
            placeholder="Deal Value (₹)"
            value={delValue}
            onChange={(e) => setDelValue(e.target.value)}
            className="bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
          />
          <input
            type="text"
            placeholder="Due Date (e.g. 15 Dec)"
            value={delDue}
            onChange={(e) => setDelDue(e.target.value)}
            className="bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
          />
          <button
            type="submit"
            disabled={creatingDel}
            className="px-4 py-2 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{creatingDel ? 'Saving...' : 'Add Deal'}</span>
          </button>
        </form>

        {deliverables.length === 0 ? (
          <p className="text-xs text-[#85899b]">
            No brand deliverables added yet. Create your first creator deal above!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-[#f8f9fc] text-[#85899b] uppercase font-bold border-b border-[#eaecf2]">
                  <th className="py-3 px-4">Creator</th>
                  <th className="py-3 px-4">Brand &amp; Deliverable</th>
                  <th className="py-3 px-4">Deal Value</th>
                  <th className="py-3 px-4">Commission</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f1f5]">
                {deliverables.map((d) => {
                  const commAmt = Math.round(((d.deal_value_inr || 0) * (d.commission_pct || 15)) / 100);
                  return (
                    <tr key={d.id} className="hover:bg-[#fafbfd]">
                      <td className="py-3 px-4 font-bold text-[#705bd1]">{d.creator_handle}</td>
                      <td className="py-3 px-4">
                        <strong className="text-[#292e49] block">{d.brand_name}</strong>
                        <span className="text-[11px] text-[#656b80]">{d.deliverable}</span>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#292e49]">
                        ₹{(d.deal_value_inr || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#16965c]">
                        ₹{commAmt.toLocaleString('en-IN')} ({d.commission_pct}%)
                      </td>
                      <td className="py-3 px-4 text-[#656b80]">{d.due_date || '—'}</td>
                      <td className="py-3 px-4">
                        <select
                          value={d.status}
                          onChange={(e) => onUpdateDeliverable && onUpdateDeliverable(d.id, e.target.value)}
                          className="bg-white border border-[#dfe2eb] rounded-lg px-2 py-1 text-[11px] font-semibold text-[#292e49]"
                        >
                          <option value="In Progress">In Progress</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Approved">Approved</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onDeleteDeliverable && onDeleteDeliverable(d.id)}
                          className="p-1.5 rounded-lg bg-[#fff0f0] text-[#d64545] hover:bg-[#fde2e2]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Unlimited Creator Handle Form */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <h3 className="font-bold text-base text-[#292e49] mb-1">
          Add Creator Handle to Agency Roster
        </h3>
        <p className="text-xs text-[#85899b] mb-4">
          Add as many handles as you want (e.g. @mrbeast, @mkbhd) — stats load live using Admin&apos;s API key.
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
            placeholder="Creator Name / Label (optional)"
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

      {/* Live Roster Table */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <h3 className="font-bold text-base text-[#292e49] mb-4">
          Tracked Creator Handles ({items.length})
        </h3>
        {items.length === 0 ? (
          <p className="text-xs text-[#85899b] py-4">
            No creator handles added yet. Use the form above to add your first creator handle!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-[#f8f9fc] text-[#85899b] uppercase font-bold border-b border-[#eaecf2]">
                  <th className="py-3 px-4">Creator / Handle</th>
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

      {/* Cross-Creator Comparison Chart (Real Tracked Handles) */}
      {items.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="mb-4">
            <h3 className="font-bold text-base text-[#292e49]">
              Creator Roster Comparison (Subscribers vs Channel Views)
            </h3>
            <p className="text-xs text-[#85899b]">
              Side-by-side live audience comparison across your {items.length} tracked handle(s)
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
                <Bar dataKey="subscribers" fill="#0ea5e9" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Real 7 / 30 / 90 Days Graph */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#705bd1]" />
              <h3 className="font-bold text-base text-[#292e49]">
                Live Video Reach Curve ({timelineDays} Days)
              </h3>
            </div>
            <p className="text-xs text-[#85899b] mt-0.5">
              Real video views across your tracked handles over {timelineDays} days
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
                <linearGradient id="agencyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#705bd1" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#705bd1" stopOpacity={0.02} />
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
                stroke="#705bd1"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#agencyGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
