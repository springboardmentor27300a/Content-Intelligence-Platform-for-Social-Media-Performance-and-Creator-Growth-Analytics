import React from 'react';
import {
  Zap,
  Bell,
  RefreshCw,
  Download,
  LogOut,
} from 'lucide-react';
import confetti from 'canvas-confetti';

const ROLE_TITLES = {
  Creator: 'Creator Workspace',
  Agency: 'Agency Portal',
  'Marketing Team': 'Marketing Team Portal',
  Administrator: 'Administrator Console',
};

export default function Navbar({
  user,
  unreadCount,
  onOpenNotifications,
  onSyncAll,
  onOpenExportModal,
  onLogout,
  isSyncing,
}) {
  const handleSyncClick = () => {
    confetti({
      particleCount: 70,
      spread: 70,
      origin: { y: 0.1, x: 0.8 },
      colors: ['#705bd1', '#17a36b', '#4d91df', '#e9a04c'],
    });
    onSyncAll();
  };

  const displayName = user?.name || user?.username || 'User';
  const role = user?.role || 'Creator';
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#eaecf2] bg-white/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Left: Signature CreatorIQ Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0f172a] to-[#1e3a8a] border border-[#3b82f6]/30 flex items-center justify-center shadow-sm">
            <Zap className="w-5 h-5 text-[#38bdf8]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl tracking-tight text-[#0f172a]">
                CreatorIQ
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-pulse" />
                Live
              </span>
            </div>
            <p className="text-xs text-[#64748b]">
              {ROLE_TITLES[role] || 'Real-time creator intelligence'}
            </p>
          </div>
        </div>

        {/* Right: Actions, Notifications, Role Pill & Logout */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleSyncClick}
            disabled={isSyncing}
            className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#f0edff] hover:bg-[#e5dffb] text-[#705bd1] border border-[#ddd5fb] text-xs font-semibold transition-all disabled:opacity-50"
            title="Trigger multi-platform API sync"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Sync Platforms'}</span>
          </button>

          <button
            onClick={onOpenExportModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#f6f7fb] text-[#42475c] border border-[#dfe2eb] text-xs font-semibold transition-all"
            title="Download CSV & PDF reports"
          >
            <Download className="w-3.5 h-3.5 text-[#705bd1]" />
            <span className="hidden md:inline">Export</span>
          </button>

          <button
            onClick={onOpenNotifications}
            className="relative p-2.5 rounded-xl bg-white hover:bg-[#f6f7fb] border border-[#dfe2eb] text-[#42475c] transition-all"
            title="Notifications & Viral Alerts"
          >
            <Bell className="w-4 h-4 text-[#42475c]" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#705bd1] text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] text-xs">
            <div className="w-6 h-6 rounded-full bg-[#eeeaff] text-[#705bd1] flex items-center justify-center text-[10px] font-bold">
              {initials}
            </div>
            <div className="leading-tight">
              <span className="font-bold text-[#292e49] block">{displayName}</span>
              <span className="text-[10px] font-semibold text-[#705bd1]">{role}</span>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#fff0f0] text-[#70768a] hover:text-[#d64545] border border-[#dfe2eb] hover:border-[#fbd5d5] text-xs font-semibold transition-all"
            title="Logout"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
