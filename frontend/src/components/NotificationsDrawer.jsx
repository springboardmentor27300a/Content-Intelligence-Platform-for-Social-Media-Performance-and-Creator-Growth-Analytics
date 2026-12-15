import React from 'react';
import { X, CheckCheck, Flame, DollarSign, BarChart3, RefreshCw, Sparkles } from 'lucide-react';

export default function NotificationsDrawer({
  isOpen,
  onClose,
  notifications = [],
  onMarkRead,
  onMarkAllRead,
}) {
  if (!isOpen) return null;

  const getIcon = (cat) => {
    switch (cat) {
      case 'viral_alert':
        return <Flame className="w-5 h-5 text-[#db2777]" />;
      case 'revenue':
        return <DollarSign className="w-5 h-5 text-[#16965c]" />;
      case 'weekly_report':
        return <BarChart3 className="w-5 h-5 text-[#2563eb]" />;
      case 'social_sync':
      default:
        return <RefreshCw className="w-5 h-5 text-[#705bd1]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#252a41]/35 backdrop-blur-sm">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white border-l border-[#eaecf2] p-6 flex flex-col shadow-2xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#eaecf2]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#f0edff] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-[#705bd1]" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-[#292e49]">Live Creator Radar</h3>
                <p className="text-xs text-[#85899b]">
                  Viral alerts, payments & platform notifications
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#f6f7fb] hover:bg-[#eaecf2] text-[#70768a] hover:text-[#252a41] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center justify-between py-3">
            <span className="text-xs text-[#85899b]">{notifications.length} Total Alerts</span>
            <button
              onClick={onMarkAllRead}
              className="flex items-center gap-1.5 text-xs text-[#705bd1] hover:underline font-semibold"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all as read
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {notifications.length === 0 ? (
              <div className="text-center py-12 text-[#85899b]">
                <p>No active notifications</p>
                <p className="text-xs mt-1">You are all caught up!</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => onMarkRead(n.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    n.read
                      ? 'bg-[#f8f9fc] border-[#eaecf2] opacity-75'
                      : 'bg-white border-[#ddd5fb] hover:border-[#705bd1] shadow-card-soft'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-[#f6f7fb] border border-[#eaecf2] shrink-0">
                      {getIcon(n.category)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#f0edff] text-[#705bd1] border border-[#ddd5fb]">
                          {n.badge}
                        </span>
                        <span className="text-[10px] text-[#9297a7]">{n.timestamp}</span>
                      </div>
                      <h4 className="font-semibold text-sm text-[#292e49] mt-1">{n.title}</h4>
                      <p className="text-xs text-[#656b80] mt-1 leading-relaxed">{n.message}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pt-4 border-t border-[#eaecf2] text-center">
            <p className="text-[11px] text-[#9297a7]">
              Creator Dashboard Webhook & Real-time Alert Dispatcher
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
