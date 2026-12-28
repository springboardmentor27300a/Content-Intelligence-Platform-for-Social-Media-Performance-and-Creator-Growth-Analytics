import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useFilters } from '../components/layout/AppShell';
import {
  DollarSign,
  Briefcase,
  TrendingUp,
  Award,
  Plus,
  Edit3,
  Trash2,
  X,
  CheckCircle2,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

const SOURCES = [
  'Sponsorships',
  'Ad Revenue',
  'Affiliate Marketing',
  'Brand Collaborations',
  'Subscription Revenue',
];

const PLATFORMS = ['YouTube', 'Instagram', 'TikTok', 'Facebook', 'X', 'LinkedIn'];
const DEAL_STATUSES = ['Proposed', 'Active', 'Completed', 'Paid'];

const STATUS_BADGE = {
  Proposed: 'bg-sky-50 text-sky-700 border-sky-200',
  Active: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Completed: 'bg-amber-50 text-amber-700 border-amber-200',
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function RevenuePage() {
  const { platform, range } = useFilters();

  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState([]);
  const [entries, setEntries] = useState([]);
  const [deals, setDeals] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Add Earning Modal
  const [earningModalOpen, setEarningModalOpen] = useState(false);
  const [earningForm, setEarningForm] = useState({
    platform: 'YouTube',
    source_type: 'Sponsorships',
    amount: '',
    transaction_date: new Date().toISOString().split('T')[0],
    status: 'Paid',
    notes: '',
  });
  const [savingEarning, setSavingEarning] = useState(false);

  // Sponsorship Deal Modal
  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [editingDealId, setEditingDealId] = useState(null);
  const [dealForm, setDealForm] = useState({
    brand_name: '',
    campaign_title: '',
    platform: 'YouTube',
    deal_value: '',
    status: 'Proposed',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    deliverables: '',
  });
  const [savingDeal, setSavingDeal] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchRevenueData = async () => {
    try {
      setLoading(true);
      const [ovRes, trRes, entRes, dealRes, insRes] = await Promise.all([
        api.get(`/revenue/overview?platform=${platform}&range=${range}`),
        api.get(`/revenue/trends?platform=${platform}&range=${range}`),
        api.get(`/revenue/entries?platform=${platform}&limit=15`),
        api.get(`/revenue/sponsorships?platform=${platform}`),
        api.get(`/revenue/insights?platform=${platform}&range=${range}`),
      ]);
      setOverview(ovRes.data);
      setTrends(trRes.data || []);
      setEntries(entRes.data || []);
      setDeals(dealRes.data || []);
      setInsights(insRes.data);
    } catch (err) {
      console.error('Failed to load revenue analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRevenueData();
  }, [platform, range]);

  const formatCurrency = (val) => {
    const n = Number(val) || 0;
    return '$' + n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const handleSaveEarning = async (e) => {
    e.preventDefault();
    setSavingEarning(true);
    try {
      await api.post('/revenue/entries', {
        ...earningForm,
        amount: parseFloat(earningForm.amount) || 0,
      });
      setEarningModalOpen(false);
      setEarningForm({
        platform: 'YouTube',
        source_type: 'Sponsorships',
        amount: '',
        transaction_date: new Date().toISOString().split('T')[0],
        status: 'Paid',
        notes: '',
      });
      showToast('Earning entry logged successfully!');
      fetchRevenueData();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to add earning entry', 'error');
    } finally {
      setSavingEarning(false);
    }
  };

  const openNewDealModal = () => {
    setEditingDealId(null);
    setDealForm({
      brand_name: '',
      campaign_title: '',
      platform: 'YouTube',
      deal_value: '',
      status: 'Proposed',
      start_date: new Date().toISOString().split('T')[0],
      end_date: '',
      deliverables: '',
    });
    setDealModalOpen(true);
  };

  const openEditDealModal = (deal) => {
    setEditingDealId(deal.id);
    setDealForm({
      brand_name: deal.brand_name,
      campaign_title: deal.campaign_title,
      platform: deal.platform,
      deal_value: String(deal.deal_value),
      status: deal.status,
      start_date: deal.start_date || '',
      end_date: deal.end_date || '',
      deliverables: deal.deliverables || '',
    });
    setDealModalOpen(true);
  };

  const handleSaveDeal = async (e) => {
    e.preventDefault();
    setSavingDeal(true);
    try {
      const payload = {
        ...dealForm,
        deal_value: parseFloat(dealForm.deal_value) || 0,
        start_date: dealForm.start_date || null,
        end_date: dealForm.end_date || null,
      };
      if (editingDealId) {
        await api.put(`/revenue/sponsorships/${editingDealId}`, payload);
        showToast('Sponsorship deal updated!');
      } else {
        await api.post('/revenue/sponsorships', payload);
        showToast('Sponsorship deal created!');
      }
      setDealModalOpen(false);
      fetchRevenueData();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to save sponsorship deal', 'error');
    } finally {
      setSavingDeal(false);
    }
  };

  const handleQuickStatusChange = async (deal, newStatus) => {
    try {
      await api.put(`/revenue/sponsorships/${deal.id}`, { status: newStatus });
      showToast(`Deal moved to ${newStatus}`);
      fetchRevenueData();
    } catch (err) {
      showToast('Failed to update status', 'error');
    }
  };

  const handleDeleteDeal = async (dealId) => {
    if (!confirm('Delete this sponsorship deal?')) return;
    try {
      await api.delete(`/revenue/sponsorships/${dealId}`);
      showToast('Sponsorship deal deleted');
      fetchRevenueData();
    } catch (err) {
      showToast('Failed to delete deal', 'error');
    }
  };

  const CustomRevenueTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/95 backdrop-blur-md border border-sky-200 rounded-xl p-3 shadow-lg shadow-sky-100/70 text-xs text-slate-900">
          <p className="font-bold text-slate-600 mb-1.5">{label}</p>
          <div className="space-y-1">
            {payload.map((entry, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                  {entry.name}:
                </span>
                <span className="font-bold text-slate-900">{formatCurrency(entry.value)}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  const kpiCards = [
    {
      title: 'Total Revenue',
      value: formatCurrency(overview?.total_earnings),
      delta: overview?.growth_delta_pct ?? 0,
      icon: DollarSign,
      badgeBg: 'bg-sky-50 border-sky-200 text-sky-600',
    },
    {
      title: 'Sponsorship Pipeline',
      value: formatCurrency(overview?.sponsorship_pipeline_value),
      sub: `${deals.filter(d => d.status !== 'Paid').length} active/pending deals`,
      icon: Briefcase,
      badgeBg: 'bg-indigo-50 border-indigo-200 text-indigo-600',
    },
    {
      title: 'Ad & Subscription Rev',
      value: formatCurrency(overview?.monthly_recurring_ad_revenue),
      sub: 'Recurring & platform payouts',
      icon: TrendingUp,
      badgeBg: 'bg-cyan-50 border-cyan-200 text-cyan-600',
    },
    {
      title: 'Avg. Deal Size',
      value: formatCurrency(overview?.avg_deal_size),
      sub: `${insights?.sponsorship_conversion_rate_pct ?? 0}% deal conversion`,
      icon: Award,
      badgeBg: 'bg-emerald-50 border-emerald-200 text-emerald-600',
    },
  ];

  const sourceBreakdown = overview?.by_source || [];

  return (
    <div className="space-y-7 max-w-7xl mx-auto">
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold backdrop-blur-xl border ${
          toast.type === 'error'
            ? 'bg-rose-50/95 text-rose-700 border-rose-200'
            : 'bg-emerald-50/95 text-emerald-700 border-emerald-200'
        }`}>
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-sky-50/90 via-white/80 to-white/75 backdrop-blur-xl border border-sky-200/80 shadow-lg shadow-sky-100/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
            Module 5: Revenue & Sponsorship Analytics
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-2">
            Monetization Telemetry & Deal Pipeline
          </h2>
          <p className="text-xs text-slate-600 mt-1 font-medium">
            Track Sponsorships, Ad Revenue, Affiliate Marketing, Brand Collaborations, and Subscriptions ({platform}, {range}).
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setEarningModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/90 hover:bg-sky-50 border border-sky-200 text-xs font-bold text-sky-700 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Earning</span>
          </button>
          <button
            onClick={openNewDealModal}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-xs font-bold text-white transition-all shadow-md shadow-sky-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>New Sponsorship Deal</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-white/60 animate-pulse border border-sky-200/60" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {kpiCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 hover:bg-white/90 hover:border-sky-300/80 transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-600">{card.title}</span>
                  <div className={`p-2 rounded-xl border ${card.badgeBg}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <div className="text-2xl font-extrabold text-slate-900 tracking-tight">{card.value}</div>
                  {typeof card.delta === 'number' && (
                    <span className={`inline-flex items-center text-xs font-bold px-2 py-0.5 rounded-full border ${
                      card.delta >= 0
                        ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        : 'text-rose-700 bg-rose-50 border-rose-200'
                    }`}>
                      {card.delta >= 0 ? <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" /> : <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />}
                      {Math.abs(card.delta)}%
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[11px] font-medium text-slate-600">
                  {card.sub || 'vs. previous period'}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Charts Row: Revenue Trends & Revenue Source Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Trends Area Chart */}
        <div className="lg:col-span-2 min-w-0 p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50">
          <div className="mb-5">
            <h3 className="text-base font-bold text-slate-900 tracking-tight">Revenue Velocity & Multi-Source Trends</h3>
            <p className="text-xs text-slate-600 mt-0.5">Daily earnings breakdown across Sponsorships, Ad Revenue, Affiliates & Subscriptions</p>
          </div>
          <div className="w-full min-w-0 h-72">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revTotalGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke="#475569"
                  tick={{ fill: '#475569', fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickFormatter={(s) => (s && s.includes('-') ? `${s.split('-')[1]}/${s.split('-')[2]}` : s)}
                />
                <YAxis
                  stroke="#475569"
                  tick={{ fill: '#475569', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}K` : v}`}
                />
                <Tooltip content={<CustomRevenueTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#334155' }} />
                <Area type="monotone" dataKey="total" name="Total Earnings" stroke="#0284C7" strokeWidth={2.5} fill="url(#revTotalGrad)" />
                <Area type="monotone" dataKey="sponsorships" name="Sponsorships" stroke="#4F46E5" strokeWidth={1.8} fill="none" />
                <Area type="monotone" dataKey="ad_revenue" name="Ad Revenue" stroke="#06B6D4" strokeWidth={1.8} fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Source Breakdown Donut + Legend */}
        <div className="min-w-0 p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">Revenue by Source</h3>
            <p className="text-xs text-slate-600 mt-0.5">Distribution across 5 monetization pillars</p>
          </div>

          <div className="w-full min-w-0 h-52 my-2">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Tooltip content={<CustomRevenueTooltip />} />
                <Pie
                  data={sourceBreakdown.filter(s => s.amount > 0).length ? sourceBreakdown.filter(s => s.amount > 0) : [{ source_type: 'No Revenue', amount: 1, color: '#BAE6FD' }]}
                  dataKey="amount"
                  nameKey="source_type"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {sourceBreakdown.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} stroke="#FFFFFF" strokeWidth={2} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 pt-3 border-t border-sky-100">
            {sourceBreakdown.map((s, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-xl bg-sky-50/70 border border-sky-200/60">
                <div className="flex items-center gap-2 truncate">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                  <span className="text-slate-700 font-semibold truncate">{s.source_type}</span>
                </div>
                <span className="font-bold text-slate-900 shrink-0 ml-2">
                  {formatCurrency(s.amount)} ({s.share_pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Financial Insights Strip */}
      {insights && (
        <div className="p-5 rounded-3xl bg-sky-50/80 backdrop-blur-xl border border-sky-200 shadow-md shadow-sky-100/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-white border border-sky-200 text-sky-600 shadow-sm shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">Creator Monetization Intelligence</h4>
              <ul className="mt-1 space-y-0.5 text-xs text-slate-700 font-medium">
                {insights.insights.map((line, i) => (
                  <li key={i}>• {line}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="px-4 py-2.5 rounded-2xl bg-white/90 border border-sky-200 text-center">
              <div className="text-[10px] font-bold uppercase text-slate-500">Est. RPM</div>
              <div className="text-base font-black text-sky-700">${insights.estimated_rpm.toFixed(2)}</div>
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-white/90 border border-sky-200 text-center">
              <div className="text-[10px] font-bold uppercase text-slate-500">Est. CPM</div>
              <div className="text-base font-black text-indigo-700">${insights.estimated_cpm.toFixed(2)}</div>
            </div>
          </div>
        </div>
      )}

      {/* Sponsorship Deals Pipeline Table */}
      <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">Sponsorship & Brand Collaboration Pipeline</h3>
            <p className="text-xs text-slate-600">Manage deal lifecycle from Proposed → Active → Completed → Paid</p>
          </div>
          <span className="text-xs font-bold text-sky-700 bg-sky-50 px-3 py-1 rounded-full border border-sky-200">
            {deals.length} Deals
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-sky-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="pb-3 pl-2">Brand & Campaign</th>
                <th className="pb-3 px-3">Platform</th>
                <th className="pb-3 px-3">Deal Value</th>
                <th className="pb-3 px-3">Deliverables</th>
                <th className="pb-3 px-3">Pipeline Status</th>
                <th className="pb-3 pr-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100">
              {deals.map((deal) => (
                <tr key={deal.id} className="hover:bg-sky-50/70 transition-colors">
                  <td className="py-3.5 pl-2 pr-2 max-w-[200px]">
                    <div className="font-bold text-slate-900 truncate">{deal.brand_name}</div>
                    <div className="text-[11px] text-slate-600 font-medium truncate">{deal.campaign_title}</div>
                  </td>
                  <td className="py-3.5 px-2 whitespace-nowrap">
                    <span className="inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                      {deal.platform}
                    </span>
                  </td>
                  <td className="py-3.5 px-2 font-extrabold text-slate-900 whitespace-nowrap">
                    {formatCurrency(deal.deal_value)}
                  </td>
                  <td className="py-3.5 px-2 text-slate-700 max-w-[180px] truncate">
                    {deal.deliverables || '—'}
                  </td>
                  <td className="py-3.5 px-2 whitespace-nowrap">
                    <select
                      value={deal.status}
                      onChange={(e) => handleQuickStatusChange(deal, e.target.value)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border outline-none cursor-pointer ${STATUS_BADGE[deal.status] || 'bg-sky-50 text-sky-700 border-sky-200'}`}
                    >
                      {DEAL_STATUSES.map((st) => (
                        <option key={st} value={st} className="bg-white text-slate-900">{st}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 pr-2 text-right whitespace-nowrap space-x-1">
                    <button
                      onClick={() => openEditDealModal(deal)}
                      title="Edit Deal"
                      className="p-1.5 rounded-lg text-slate-600 hover:text-sky-700 hover:bg-sky-50 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteDeal(deal.id)}
                      title="Delete Deal"
                      className="p-1.5 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {deals.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-600">
                    No sponsorship deals tracked yet. Click &ldquo;New Sponsorship Deal&rdquo; to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Revenue Ledger */}
      <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">Recent Revenue Entries</h3>
            <p className="text-xs text-slate-600">Verified earnings log across platforms and revenue streams</p>
          </div>
          <span className="text-xs font-bold text-slate-700 bg-sky-50 px-3 py-1 rounded-full border border-sky-200">
            {entries.length} Entries
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-sky-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="pb-3 pl-2">Date</th>
                <th className="pb-3 px-3">Platform</th>
                <th className="pb-3 px-3">Source</th>
                <th className="pb-3 px-3">Amount</th>
                <th className="pb-3 px-3">Status</th>
                <th className="pb-3 pr-2">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100">
              {entries.map((e) => (
                <tr key={e.id} className="hover:bg-sky-50/70 transition-colors">
                  <td className="py-3 pl-2 font-semibold text-slate-700 whitespace-nowrap">{e.transaction_date}</td>
                  <td className="py-3 px-2 font-bold text-slate-900 whitespace-nowrap">{e.platform}</td>
                  <td className="py-3 px-2 whitespace-nowrap">
                    <span className="inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                      {e.source_type}
                    </span>
                  </td>
                  <td className="py-3 px-2 font-extrabold text-emerald-700 whitespace-nowrap">{formatCurrency(e.amount)}</td>
                  <td className="py-3 px-2 whitespace-nowrap">
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {e.status}
                    </span>
                  </td>
                  <td className="py-3 pr-2 text-slate-600 max-w-[180px] truncate">{e.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Earning Modal */}
      {earningModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white/95 backdrop-blur-xl border border-sky-200 p-6 shadow-2xl relative">
            <button onClick={() => setEarningModalOpen(false)} className="absolute top-5 right-5 text-slate-500 hover:text-slate-900">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Log New Earning</h3>
            <p className="text-xs text-slate-600 mb-4">Record payout from Sponsorships, Ad Revenue, Affiliates, Collabs, or Subscriptions.</p>

            <form onSubmit={handleSaveEarning} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Platform</label>
                  <select
                    value={earningForm.platform}
                    onChange={(e) => setEarningForm({ ...earningForm, platform: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
                  >
                    {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Revenue Source</label>
                  <select
                    value={earningForm.source_type}
                    onChange={(e) => setEarningForm({ ...earningForm, source_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
                  >
                    {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Amount (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={earningForm.amount}
                    onChange={(e) => setEarningForm({ ...earningForm, amount: e.target.value })}
                    placeholder="1500.00"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-sm text-slate-900 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Transaction Date</label>
                  <input
                    type="date"
                    required
                    value={earningForm.transaction_date}
                    onChange={(e) => setEarningForm({ ...earningForm, transaction_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs text-slate-900 outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={earningForm.notes}
                  onChange={(e) => setEarningForm({ ...earningForm, notes: e.target.value })}
                  placeholder="Optional campaign or payout reference"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs text-slate-900 outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setEarningModalOpen(false)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={savingEarning} className="flex-1 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-md shadow-sky-600/20">
                  {savingEarning ? 'Saving...' : 'Save Earning'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sponsorship Deal Modal */}
      {dealModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white/95 backdrop-blur-xl border border-sky-200 p-6 shadow-2xl relative">
            <button onClick={() => setDealModalOpen(false)} className="absolute top-5 right-5 text-slate-500 hover:text-slate-900">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              {editingDealId ? 'Edit Sponsorship Deal' : 'Create Sponsorship Deal'}
            </h3>
            <p className="text-xs text-slate-600 mb-4">Track partner brand, deliverables, value, and lifecycle status.</p>

            <form onSubmit={handleSaveDeal} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Brand Name</label>
                  <input
                    type="text"
                    required
                    value={dealForm.brand_name}
                    onChange={(e) => setDealForm({ ...dealForm, brand_name: e.target.value })}
                    placeholder="Cloudflare"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs text-slate-900 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Platform</label>
                  <select
                    value={dealForm.platform}
                    onChange={(e) => setDealForm({ ...dealForm, platform: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
                  >
                    {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Campaign Title</label>
                <input
                  type="text"
                  required
                  value={dealForm.campaign_title}
                  onChange={(e) => setDealForm({ ...dealForm, campaign_title: e.target.value })}
                  placeholder="Edge AI Deployment Tutorial"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs text-slate-900 outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Deal Value (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={dealForm.deal_value}
                    onChange={(e) => setDealForm({ ...dealForm, deal_value: e.target.value })}
                    placeholder="5000.00"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs text-slate-900 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={dealForm.status}
                    onChange={(e) => setDealForm({ ...dealForm, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
                  >
                    {DEAL_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Deliverables</label>
                <input
                  type="text"
                  value={dealForm.deliverables}
                  onChange={(e) => setDealForm({ ...dealForm, deliverables: e.target.value })}
                  placeholder="1x Dedicated Video + 2x Social Posts"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs text-slate-900 outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setDealModalOpen(false)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={savingDeal} className="flex-1 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-md shadow-sky-600/20">
                  {savingDeal ? 'Saving...' : (editingDealId ? 'Update Deal' : 'Create Deal')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
