import React, { useState, useEffect } from 'react';
import api from '../api/client';
import {
  RefreshCw,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Clock,
  X
} from 'lucide-react';

const PLATFORM_CONFIG = {
  YouTube: {
    color: '#DC2626',
    bg: 'bg-rose-50 border-rose-200 text-rose-700',
    iconText: 'YouTube',
    defaultHandle: '@GoogleDevelopers',
    desc: 'Live YouTube Data API v3: Sync channel stats, recent videos, views, likes, comments, watch time & tags.'
  },
  Instagram: {
    color: '#DB2777',
    bg: 'bg-pink-50 border-pink-200 text-pink-700',
    iconText: 'Instagram',
    defaultHandle: '@alexrivera_dev',
    desc: 'Sync follower counts, reels, carousels, saves, reach & audience demographics.'
  },
  TikTok: {
    color: '#0891B2',
    bg: 'bg-cyan-50 border-cyan-200 text-cyan-700',
    iconText: 'TikTok',
    defaultHandle: '@alexrivera_codes',
    desc: 'Sync viral video telemetry, shares, completion rates & sound momentum.'
  },
  Facebook: {
    color: '#2563EB',
    bg: 'bg-blue-50 border-blue-200 text-blue-700',
    iconText: 'Facebook',
    defaultHandle: '@alexrivera_dev',
    desc: 'Sync Facebook creator page follower counts, video watch time & community shares.'
  },
  X: {
    color: '#0284C7',
    bg: 'bg-sky-50 border-sky-200 text-sky-700',
    iconText: 'X (Twitter)',
    defaultHandle: '@creatoriq_demo',
    desc: 'Sync impressions, threads, retweets, bookmarks & conversation engagement.'
  },
  LinkedIn: {
    color: '#4F46E5',
    bg: 'bg-indigo-50 border-indigo-200 text-indigo-700',
    iconText: 'LinkedIn',
    defaultHandle: 'alexrivera-tech',
    desc: 'Sync professional reach, enterprise thought leadership articles & newsletters.'
  }
};

export default function SocialIntegrationsPage() {
  const [accounts, setAccounts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncingId, setSyncingId] = useState(null);
  const [toast, setToast] = useState(null);

  // Modal State
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState('YouTube');
  const [handleInput, setHandleInput] = useState('');
  const [connecting, setConnecting] = useState(false);

  const fetchAccountsAndLogs = async () => {
    try {
      setLoading(true);
      const [accRes, logRes] = await Promise.all([
        api.get('/integrations/accounts'),
        api.get('/integrations/sync-logs?limit=10')
      ]);
      setAccounts(accRes.data);
      setLogs(logRes.data);
    } catch (err) {
      console.error('Failed to load integrations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccountsAndLogs();
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSyncNow = async (accountId, platformName) => {
    setSyncingId(accountId);
    try {
      await api.post(`/integrations/${accountId}/sync`);
      showToast(`Synchronized ${platformName} account successfully!`, 'success');
      fetchAccountsAndLogs();
    } catch (err) {
      console.error(err);
      showToast(`Failed to sync ${platformName}: ${err.response?.data?.detail || err.message}`, 'error');
    } finally {
      setSyncingId(null);
    }
  };

  const handleDisconnect = async (accountId, platformName) => {
    if (!confirm(`Are you sure you want to disconnect ${platformName}?`)) return;
    try {
      await api.delete(`/integrations/${accountId}`);
      showToast(`Disconnected ${platformName} account.`, 'info');
      fetchAccountsAndLogs();
    } catch (err) {
      console.error(err);
      showToast(`Failed to disconnect: ${err.response?.data?.detail || err.message}`, 'error');
    }
  };

  const handleOpenConnect = (platformName) => {
    setSelectedPlatform(platformName);
    setHandleInput(PLATFORM_CONFIG[platformName]?.defaultHandle || '');
    setConnectModalOpen(true);
  };

  const handleConnectSubmit = async (e) => {
    e.preventDefault();
    if (!handleInput.trim()) return;
    setConnecting(true);
    try {
      await api.post('/integrations/connect', {
        platform: selectedPlatform,
        handle: handleInput.trim()
      });
      showToast(`Connected ${selectedPlatform} (${handleInput})!`, 'success');
      setConnectModalOpen(false);
      fetchAccountsAndLogs();
    } catch (err) {
      console.error(err);
      showToast(`Connection failed: ${err.response?.data?.detail || err.message}`, 'error');
    } finally {
      setConnecting(false);
    }
  };

  const accountsByPlatform = accounts.reduce((acc, a) => {
    acc[a.platform] = a;
    return acc;
  }, {});

  return (
    <div className="space-y-7 max-w-7xl mx-auto">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 text-xs font-bold backdrop-blur-xl transition-all border ${
          toast.type === 'error'
            ? 'bg-rose-50/95 text-rose-700 border-rose-200'
            : toast.type === 'info'
            ? 'bg-sky-50/95 text-sky-700 border-sky-200'
            : 'bg-emerald-50/95 text-emerald-700 border-emerald-200'
        }`}>
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-sky-50/90 via-white/80 to-white/75 backdrop-blur-xl border border-sky-200/80 shadow-lg shadow-sky-100/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
              Module 6: Multi-Platform Synchronization
            </span>
            <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Automated Celery Ingestion Active
            </span>
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Social Media Integrations & API Hub</h2>
          <p className="text-xs text-slate-600 mt-1 font-medium">
            Manage live OAuth2 connections, API credentials, and sync data across YouTube, Instagram, TikTok, Facebook, X, and LinkedIn.
          </p>
        </div>

        <button
          onClick={fetchAccountsAndLogs}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/90 border border-sky-200 text-xs font-bold text-slate-700 hover:text-sky-700 hover:border-sky-300 transition-all shadow-sm self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-sky-600 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Status</span>
        </button>
      </div>

      {/* Platform Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {Object.entries(PLATFORM_CONFIG).map(([platformKey, cfg]) => {
          const connectedAccount = accountsByPlatform[platformKey];
          const isConnected = !!connectedAccount && connectedAccount.is_connected;
          const isSyncing = syncingId === connectedAccount?.id || connectedAccount?.sync_status === 'syncing';

          return (
            <div
              key={platformKey}
              className="p-5 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 flex flex-col justify-between transition-all hover:bg-white/90 hover:border-sky-300/80 hover:shadow-sky-200/60 group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${cfg.bg}`}>
                    {cfg.iconText}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {isConnected ? (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Connected
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                        Not Linked
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-600 mb-4 leading-relaxed">{cfg.desc}</p>

                {isConnected ? (
                  <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200/70 mb-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 font-medium">Account Handle:</span>
                      <span className="font-bold text-slate-900">{connectedAccount.platform_username}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 font-medium">Followers:</span>
                      <span className="font-bold text-sky-700">
                        {connectedAccount.followers_count?.toLocaleString() || 'Synced'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1.5 border-t border-sky-200/60">
                      <span>Last Synced:</span>
                      <span className="text-slate-800 font-semibold">
                        {connectedAccount.last_synced_at
                          ? new Date(connectedAccount.last_synced_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          : 'Recent'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-sky-50/40 border border-dashed border-sky-200 mb-4 text-center text-xs text-slate-600">
                    No active account linked. Click below to connect via API / Sandbox.
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-3 border-t border-sky-100">
                {isConnected ? (
                  <>
                    <button
                      onClick={() => handleSyncNow(connectedAccount.id, platformKey)}
                      disabled={isSyncing}
                      className="flex-1 py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-95 text-white text-xs font-bold transition-all shadow-md shadow-sky-600/20 flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                      <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
                    </button>
                    <button
                      onClick={() => handleDisconnect(connectedAccount.id, platformKey)}
                      title="Disconnect"
                      className="p-2 rounded-xl text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-sky-200 hover:border-rose-200 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => handleOpenConnect(platformKey)}
                    className="w-full py-2 px-3 rounded-xl bg-sky-50 hover:bg-sky-600 border border-sky-200 hover:border-sky-600 text-sky-700 hover:text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Connect {platformKey}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Sync Job Audit History Table */}
      <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900">Recent Synchronization Job Logs</h3>
          </div>
          <span className="text-xs font-medium text-slate-600">Audit trail of API & background ingestion</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-sky-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="pb-3 pl-2">Platform</th>
                <th className="pb-3 px-3">Execution Status</th>
                <th className="pb-3 px-3">Items Ingested</th>
                <th className="pb-3 px-3">Started At</th>
                <th className="pb-3 pr-2 text-right">Job Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-sky-50/70 transition-colors">
                  <td className="py-3 pl-2 font-bold text-slate-900">{log.platform}</td>
                  <td className="py-3 px-3">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      log.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : log.status === 'failed'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-sky-50 text-sky-700 border-sky-200'
                    }`}>
                      {log.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-700">{log.items_synced || 0} posts/metrics</td>
                  <td className="py-3 px-3 text-slate-600">
                    {log.started_at ? new Date(log.started_at).toLocaleString() : 'Recent'}
                  </td>
                  <td className="py-3 pr-2 text-right font-semibold">
                    {log.error_message ? (
                      <span className="text-rose-700">{log.error_message}</span>
                    ) : (
                      <span className="text-emerald-700">Success</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Connect Modal */}
      {connectModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white/95 backdrop-blur-xl border border-sky-200 p-6 shadow-2xl shadow-sky-200/60 relative">
            <button
              onClick={() => setConnectModalOpen(false)}
              className="absolute top-5 right-5 text-slate-500 hover:text-slate-900"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Connect {selectedPlatform} Account
            </h3>
            <p className="text-xs text-slate-600 mb-5">
              Enter the channel/account handle to connect. Supports live API authentication or sandbox mode.
            </p>

            <form onSubmit={handleConnectSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {selectedPlatform === 'YouTube' ? 'YouTube Channel ID or @Handle' : 'Platform Handle / Username'}
                </label>
                <input
                  type="text"
                  required
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value)}
                  placeholder={
                    selectedPlatform === 'YouTube'
                      ? 'UC_x5XG1OV2P6uZZ5FSM9Ttw or @GoogleDevelopers'
                      : (PLATFORM_CONFIG[selectedPlatform]?.defaultHandle || '@username')
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-sky-200 text-slate-900 placeholder-slate-400 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none"
                />
              </div>

              {selectedPlatform === 'YouTube' ? (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  <strong>Live YouTube Data API v3 Active:</strong> Connect using either a Channel ID (e.g. <code>UC_x5XG1OV2P6uZZ5FSM9Ttw</code>) or handle (e.g. <code>@GoogleDevelopers</code>). CreatorIQ pulls live channel telemetry, uploads, and video engagement.
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-800">
                  <strong>Sandbox Sync Mode:</strong> When live API keys are not specified in <code>.env</code>, CreatorIQ runs its built-in sandbox adapter so all analytics dashboards sync cleanly with zero API errors.
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConnectModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={connecting}
                  className="flex-1 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-all shadow-md shadow-sky-600/20 disabled:opacity-50"
                >
                  {connecting ? 'Linking...' : 'Connect & Sync'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
