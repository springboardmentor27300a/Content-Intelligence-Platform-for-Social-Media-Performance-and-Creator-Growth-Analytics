import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { ShieldCheck, Database, RefreshCw } from 'lucide-react';

export default function AdminSystemPage() {
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchSystemData = async () => {
    try {
      setLoading(true);
      const [statsRes, healthRes] = await Promise.all([
        api.get('/admin/system-stats'),
        api.get('/health')
      ]);
      setStats(statsRes.data);
      setHealth(healthRes.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Administrator access required.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSystemData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchSystemData();
  };

  if (loading) {
    return (
      <div className="h-64 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 p-6 flex items-center justify-center text-slate-600 text-sm font-medium">
        <div className="w-5 h-5 border-2 border-sky-600 border-t-transparent rounded-full animate-spin mr-3" />
        Polling system governance nodes...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold max-w-xl mx-auto text-center">
        {error}
      </div>
    );
  }

  const m = stats?.metrics;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-sky-50/90 via-white/80 to-white/75 backdrop-blur-xl border border-sky-200/80 shadow-lg shadow-sky-100/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
            Administrator Governance Console
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-2">
            System Telemetry & RBAC Audit
          </h2>
          <p className="text-xs text-slate-600 mt-1 font-medium">
            Logged in as: {stats?.requested_by} • Last checked: {stats?.timestamp?.split('T')[1]?.slice(0, 8)} UTC
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-xs font-bold text-white transition-all shadow-md shadow-sky-600/20 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-white ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Polling...' : 'Poll Telemetry'}</span>
        </button>
      </div>

      {/* Aggregate Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50">
          <span className="text-xs text-slate-600 font-bold">Total System Users</span>
          <div className="text-2xl font-black text-slate-900 mt-1">{m?.total_users || 0}</div>
          <span className="text-[11px] text-emerald-700 font-bold">{m?.active_users || 0} Active</span>
        </div>
        <div className="p-5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50">
          <span className="text-xs text-slate-600 font-bold">Social Accounts Connected</span>
          <div className="text-2xl font-black text-sky-700 mt-1">{m?.total_connected_social_accounts || 0}</div>
          <span className="text-[11px] text-slate-600 font-medium">OAuth Linkages</span>
        </div>
        <div className="p-5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50">
          <span className="text-xs text-slate-600 font-bold">Metrics Records Stored</span>
          <div className="text-2xl font-black text-indigo-700 mt-1">{m?.total_metrics_records || 0}</div>
          <span className="text-[11px] text-slate-600 font-medium">Time-series daily rows</span>
        </div>
        <div className="p-5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50">
          <span className="text-xs text-slate-600 font-bold">Overall System Status</span>
          <div className="text-2xl font-black text-emerald-700 mt-1 capitalize">{health?.status || 'Active'}</div>
          <span className="text-[11px] text-emerald-700 font-bold">All Daemons Online</span>
        </div>
      </div>

      {/* Database Cluster Health & Role Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Polyglot Persistence Health Cards */}
        <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Database className="w-5 h-5 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900">Polyglot Persistence Layer Status</h3>
          </div>

          {/* PostgreSQL */}
          <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200/70 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm" />
              <div>
                <div className="text-xs font-bold text-slate-900">Primary Relational DB (PostgreSQL / SQLite)</div>
                <div className="text-[10px] text-slate-600 font-medium">Dialect: {health?.services?.database_relational?.dialect || 'postgresql'}</div>
              </div>
            </div>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {health?.services?.database_relational?.status?.toUpperCase()}
            </span>
          </div>

          {/* MongoDB */}
          <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200/70 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm" />
              <div>
                <div className="text-xs font-bold text-slate-900">Secondary Document DB (MongoDB)</div>
                <div className="text-[10px] text-slate-600 font-medium">
                  {health?.services?.database_document_mongo?.database || 'Local Cluster Node'}
                </div>
              </div>
            </div>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {health?.services?.database_document_mongo?.status?.toUpperCase()}
            </span>
          </div>

          {/* Redis */}
          <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200/70 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm" />
              <div>
                <div className="text-xs font-bold text-slate-900">Cache & Broker Engine (Redis)</div>
                <div className="text-[10px] text-slate-600 font-medium">Engine Type: {health?.services?.cache_redis?.type}</div>
              </div>
            </div>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {health?.services?.cache_redis?.status?.toUpperCase()}
            </span>
          </div>
        </div>

        {/* User Distribution by Role */}
        <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheck className="w-5 h-5 text-rose-600" />
              <h3 className="text-base font-bold text-slate-900">Role-Based Access Control (RBAC) Distribution</h3>
            </div>
            <p className="text-xs text-slate-600 mb-4 font-medium">
              Enforced by FastAPI dependency injection guards and route-level validation
            </p>

            <div className="space-y-3">
              {m?.role_distribution?.map((r, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-sky-50/70 border border-sky-200/70">
                  <span className="text-xs font-bold text-slate-800">{r.role}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{r.user_count} Users</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-bold">Active</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 p-3.5 rounded-xl bg-sky-50/90 border border-sky-200 text-[11px] text-slate-700 font-medium">
            🔒 RBAC Middleware checks active JWT Claims on every incoming request. Unauthorized calls return strict HTTP 403 Forbidden.
          </div>
        </div>
      </div>
    </div>
  );
}
