import React, { useState, useEffect } from 'react';
import api from '../api/client';
import {
  Bell,
  CheckCheck,
  Plus,
  Trash2,
  Sliders,
  AlertTriangle,
  CheckCircle2,
  Info,
  Zap
} from 'lucide-react';

const CATEGORIES = [
  { id: 'All', label: 'All Alerts' },
  { id: 'performance', label: 'Performance' },
  { id: 'engagement', label: 'Engagement' },
  { id: 'revenue', label: 'Revenue' },
  { id: 'weekly_report', label: 'Weekly Report' },
];

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [rules, setRules] = useState([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);

  const [newRule, setNewRule] = useState({
    metric: 'engagement_rate',
    condition: 'above',
    threshold_value: '7.5',
  });
  const [savingRule, setSavingRule] = useState(false);

  const notifyNavbar = () => {
    window.dispatchEvent(new Event('creatoriq-notifications-updated'));
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [nRes, rRes] = await Promise.all([
        api.get(`/notifications/?category=${category}&limit=50`),
        api.get('/notifications/rules'),
      ]);
      setNotifications(nRes.data.notifications || []);
      setUnreadCount(nRes.data.unread_count || 0);
      setRules(rRes.data || []);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [category]);

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      fetchData();
      notifyNavbar();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      fetchData();
      notifyNavbar();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEvaluateRules = async () => {
    setEvaluating(true);
    try {
      await api.post('/notifications/evaluate');
      await fetchData();
      notifyNavbar();
    } catch (err) {
      console.error(err);
    } finally {
      setEvaluating(false);
    }
  };

  const handleCreateRule = async (e) => {
    e.preventDefault();
    setSavingRule(true);
    try {
      await api.post('/notifications/rules', {
        metric: newRule.metric,
        condition: newRule.condition,
        threshold_value: parseFloat(newRule.threshold_value) || 0,
        is_active: true,
      });
      await fetchData();
      notifyNavbar();
    } catch (err) {
      console.error(err);
    } finally {
      setSavingRule(false);
    }
  };

  const handleDeleteRule = async (ruleId) => {
    try {
      await api.delete(`/notifications/rules/${ruleId}`);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const severityBadge = (sev) => {
    if (sev === 'success') return { icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    if (sev === 'warning') return { icon: AlertTriangle, cls: 'bg-amber-50 text-amber-700 border-amber-200' };
    return { icon: Info, cls: 'bg-sky-50 text-sky-700 border-sky-200' };
  };

  return (
    <div className="space-y-7 max-w-7xl mx-auto">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-sky-50/90 via-white/80 to-white/75 backdrop-blur-xl border border-sky-200/80 shadow-lg shadow-sky-100/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
            Module 8: KPI Monitoring & Automated Alerts
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-2">
            Notifications & Threshold Alert Rules
          </h2>
          <p className="text-xs text-slate-600 mt-1 font-medium">
            Monitor Performance Alerts, Engagement spikes, Revenue milestones, and Weekly Analytics Reports ({unreadCount} unread).
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleEvaluateRules}
            disabled={evaluating}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/90 hover:bg-sky-50 border border-sky-200 text-xs font-bold text-sky-700 transition-all shadow-sm"
          >
            <Zap className={`w-3.5 h-3.5 ${evaluating ? 'animate-pulse' : ''}`} />
            <span>{evaluating ? 'Evaluating...' : 'Evaluate Rules Now'}</span>
          </button>
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-xs font-bold text-white transition-all shadow-md shadow-sky-600/20"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All Read</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Notifications Feed */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-sky-600" />
              <h3 className="text-base font-bold text-slate-900">Alert Feed</h3>
            </div>

            <div className="flex items-center gap-1 p-1 bg-sky-50/90 border border-sky-200/80 rounded-xl flex-wrap">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCategory(c.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    category === c.id ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-sky-700'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="h-40 rounded-2xl bg-sky-50/50 animate-pulse" />
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-600 bg-sky-50/40 rounded-2xl border border-dashed border-sky-200">
                No notifications in this category yet.
              </div>
            ) : (
              notifications.map((n) => {
                const { icon: SevIcon, cls } = severityBadge(n.severity);
                return (
                  <div
                    key={n.id}
                    className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
                      n.is_read
                        ? 'bg-white/60 border-sky-100'
                        : 'bg-sky-50/90 border-sky-300 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-xl border shrink-0 ${cls}`}>
                        <SevIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900">{n.title}</span>
                          {!n.is_read && (
                            <span className="w-2 h-2 rounded-full bg-sky-600" title="Unread" />
                          )}
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white text-sky-700 border border-sky-200">
                            {n.category.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 mt-1">{n.message}</p>
                        <p className="text-[10px] text-slate-500 mt-1.5 font-medium">
                          {new Date(n.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {!n.is_read && (
                      <button
                        onClick={() => handleMarkRead(n.id)}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-sky-600 text-sky-700 hover:text-white border border-sky-200 text-[11px] font-bold transition-colors shrink-0"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* KPI Alert Threshold Rules */}
        <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 space-y-5 h-fit">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-sky-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">KPI Alert Rules</h3>
              <p className="text-xs text-slate-600">Trigger alerts when metrics cross thresholds</p>
            </div>
          </div>

          <form onSubmit={handleCreateRule} className="space-y-3 p-4 rounded-2xl bg-sky-50/70 border border-sky-200/70">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Metric</label>
              <select
                value={newRule.metric}
                onChange={(e) => setNewRule({ ...newRule, metric: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
              >
                <option value="engagement_rate">Engagement Rate (%)</option>
                <option value="views">30-Day Views</option>
                <option value="followers">Total Followers</option>
                <option value="revenue">Revenue (USD)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Condition</label>
                <select
                  value={newRule.condition}
                  onChange={(e) => setNewRule({ ...newRule, condition: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
                >
                  <option value="above">Above (≥)</option>
                  <option value="below">Below (≤)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Threshold</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={newRule.threshold_value}
                  onChange={(e) => setNewRule({ ...newRule, threshold_value: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs text-slate-900 outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingRule}
              className="w-full py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{savingRule ? 'Adding...' : 'Add Alert Rule'}</span>
            </button>
          </form>

          <div className="space-y-2">
            {rules.map((r) => (
              <div key={r.id} className="flex items-center justify-between p-3 rounded-2xl bg-white/85 border border-sky-200/70 text-xs">
                <div>
                  <div className="font-bold text-slate-900 capitalize">
                    {r.metric.replace('_', ' ')} {r.condition} {Number(r.threshold_value).toLocaleString()}
                  </div>
                  <div className="text-[10px] text-emerald-700 font-semibold">Active Monitor</div>
                </div>
                <button
                  onClick={() => handleDeleteRule(r.id)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                  title="Delete rule"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
