import React, { useState } from 'react';
import {
  ShieldCheck,
  Users,
  Activity,
  IndianRupee,
  Check,
  X,
  Clock,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import KpiCard from '../components/KpiCard';

const ROLES = ['Creator', 'Agency', 'Marketing Team', 'Administrator'];
const ALL_PLATFORMS = ['YouTube', 'Instagram', 'TikTok', 'Facebook', 'X (Twitter)', 'LinkedIn'];

function formatInr(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

export default function AdminConsoleTab({
  user,
  adminOverview,
  teamMembers = [],
  platforms = [],
  timeline = [],
  timelineDays = 30,
  onChangeTimelineDays,
  timelineLoading = false,
  onUpdateUserRole,
  onUpdateUserAccess,
  onCloseUserPlan,
  onApproveRequest,
  onRejectRequest,
}) {
  const [updatingEmail, setUpdatingEmail] = useState(null);
  const [reviewingId, setReviewingId] = useState(null);

  const displayName = user?.name || user?.username || 'Administrator';
  const usersList = adminOverview?.users || teamMembers;
  const paymentRequests = adminOverview?.payment_requests || [];
  const pendingRequests = paymentRequests.filter((r) => r.status === 'Pending');
  const totalRevenue =
    adminOverview?.total_monthly_revenue_inr ??
    usersList.reduce((sum, u) => sum + (u.monthly_spend || 0), 0);
  const connectedCount = platforms.filter((p) => p.connected).length;

  const permissions = [
    { feature: 'Personal Analytics & 7/30/90d Charts', creator: true, agency: true, marketing: true, admin: true },
    { feature: 'Pay-per-API Requests in INR (Needs Admin Approval)', creator: true, agency: true, marketing: true, admin: true },
    { feature: 'Manage Multi-Creator Talent Roster', creator: false, agency: true, marketing: false, admin: true },
    { feature: 'Brand Sponsorship ROI & Campaign Audit', creator: false, agency: true, marketing: true, admin: true },
    { feature: 'Export CSV & PDF Executive Reports', creator: true, agency: true, marketing: true, admin: true },
    { feature: 'Approve Payments, View All Users & Control APIs', creator: false, agency: false, marketing: false, admin: true },
  ];

  const handleRoleChange = async (email, newRole) => {
    setUpdatingEmail(email);
    try {
      await onUpdateUserRole(email, newRole);
    } finally {
      setUpdatingEmail(null);
    }
  };

  const handleTogglePlatform = async (member, platformName) => {
    setUpdatingEmail(member.email);
    try {
      const current = member.unlocked_platforms || [];
      const next = current.includes(platformName)
        ? current.filter((p) => p !== platformName)
        : [...current, platformName];
      await onUpdateUserAccess(member.email, { unlocked_platforms: next });
    } finally {
      setUpdatingEmail(null);
    }
  };

  const handleClosePlan = async (member) => {
    setUpdatingEmail(member.email);
    try {
      await onCloseUserPlan(member.email);
    } finally {
      setUpdatingEmail(null);
    }
  };

  const handleApprove = async (requestId) => {
    setReviewingId(requestId);
    try {
      await onApproveRequest(requestId);
    } finally {
      setReviewingId(null);
    }
  };

  const handleReject = async (requestId) => {
    setReviewingId(requestId);
    try {
      await onRejectRequest(requestId);
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="space-y-7">
      {/* Admin Welcome Banner */}
      <div className="rounded-2xl p-6 sm:p-7 bg-gradient-to-r from-[#eeeaff] via-[#f4f2ff] to-[#f8f7ff] border border-[#e2dcfb]">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="px-3 py-1 rounded-full bg-white text-[#705bd1] text-xs font-bold border border-[#ddd5fb]">
            SYSTEM ADMINISTRATOR CONSOLE
          </span>
          <span className="px-3 py-1 rounded-full bg-[#e8f8ef] text-[#16965c] text-xs font-bold border border-[#c7edd8]">
            Full Platform &amp; Payment Approval Control
          </span>
          {pendingRequests.length > 0 && (
            <span className="px-3 py-1 rounded-full bg-[#fff4df] text-[#b17b20] text-xs font-bold border border-[#f5e5c1]">
              {pendingRequests.length} Pending Approval(s)
            </span>
          )}
        </div>
        <h1 className="font-bold text-2xl sm:text-3xl text-[#292e49]">
          Welcome, <span className="text-[#705bd1]">{displayName}</span>
        </h1>
        <p className="text-[#656b80] text-sm mt-2 leading-relaxed">
          Review and approve INR payment requests from users, monitor all accounts in users.db, and
          manage individual platform API access.
        </p>
      </div>

      {/* Admin System KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Registered Users"
          value={String(usersList.length)}
          change="All Roles"
          badge="users.db Live"
          icon={Users}
          accentColor="purple"
        />
        <KpiCard
          title="Monthly API Revenue (INR)"
          value={`${formatInr(totalRevenue)}/mo`}
          change="Approved Plans"
          badge="INR Billing"
          icon={IndianRupee}
          accentColor="lime"
        />
        <KpiCard
          title="Pending Payment Approvals"
          value={String(pendingRequests.length)}
          change="Queue"
          badge="Admin Action"
          icon={Clock}
          accentColor="yellow"
        />
        <KpiCard
          title="Admin Platform Access"
          value={`${connectedCount}/${platforms.length || 6}`}
          change="All 6 Open"
          badge="Unrestricted"
          icon={Activity}
          accentColor="cyan"
        />
      </div>

      {/* Pending Payment Approval Queue */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-base text-[#292e49]">
              Payment Approval Requests ({pendingRequests.length} Pending)
            </h3>
            <p className="text-xs text-[#85899b]">
              Users who pay for individual APIs or bundles appear here until you approve them
            </p>
          </div>
          <ShieldCheck className="w-5 h-5 text-[#705bd1]" />
        </div>

        {paymentRequests.length === 0 ? (
          <p className="text-xs text-[#85899b] py-4">
            No payment requests submitted yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-[#f8f9fc] text-[#85899b] uppercase font-bold border-b border-[#eaecf2]">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">User &amp; Role</th>
                  <th className="py-3 px-4">Requested Plan / APIs</th>
                  <th className="py-3 px-4">Amount (INR)</th>
                  <th className="py-3 px-4">Ref</th>
                  <th className="py-3 px-4">Status / Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f1f5]">
                {paymentRequests.map((reqItem) => (
                  <tr key={reqItem.id} className="hover:bg-[#fafbfd]">
                    <td className="py-3.5 px-4 font-bold text-[#85899b]">#{reqItem.id}</td>
                    <td className="py-3.5 px-4">
                      <strong className="text-[#292e49] block">{reqItem.user_name}</strong>
                      <span className="text-[11px] text-[#85899b]">
                        {reqItem.user_email} • {reqItem.user_role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <strong className="text-[#705bd1] block">{reqItem.requested_plan}</strong>
                      <span className="text-[11px] text-[#70768a]">
                        {(reqItem.requested_platforms || []).join(', ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-[#16965c]">
                      {formatInr(reqItem.amount_inr)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-[#70768a]">
                      {reqItem.payment_reference}
                    </td>
                    <td className="py-3.5 px-4">
                      {reqItem.status === 'Pending' ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={reviewingId === reqItem.id}
                            onClick={() => handleApprove(reqItem.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#16965c] hover:bg-[#127c4c] text-white font-bold text-[11px] disabled:opacity-50"
                          >
                            Approve &amp; Unlock
                          </button>
                          <button
                            type="button"
                            disabled={reviewingId === reqItem.id}
                            onClick={() => handleReject(reqItem.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#fff0f0] hover:bg-[#fde2e2] text-[#d64545] border border-[#fbd5d5] font-bold text-[11px] disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            reqItem.status === 'Approved'
                              ? 'bg-[#e8f8ef] text-[#16965c]'
                              : 'bg-[#fff0f0] text-[#d64545]'
                          }`}
                        >
                          {reqItem.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* All Users + Individual Platform API Access Manager */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="mb-4">
          <h3 className="font-bold text-base text-[#292e49]">
            All Users, INR Plans &amp; Individual Platform APIs
          </h3>
          <p className="text-xs text-[#85899b]">
            Click any platform button below a user to grant or revoke that specific API directly
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-[#f8f9fc] text-[#85899b] uppercase font-bold border-b border-[#eaecf2]">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Plan &amp; Spend</th>
                <th className="py-3 px-4">Unlocked Platform APIs (Toggle per User)</th>
                <th className="py-3 px-4">Close Plan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f1f5]">
              {usersList.map((m) => {
                const isMemberAdmin = m.role === 'Administrator';
                const unlocked = m.unlocked_platforms || [];
                const hasActivePlan = !isMemberAdmin && (unlocked.length > 0 || (m.monthly_spend ?? 0) > 0);
                return (
                  <tr key={m.id || m.email} className="hover:bg-[#fafbfd]">
                    <td className="py-3.5 px-4">
                      <strong className="text-[#292e49] block">{m.name || m.username}</strong>
                      <span className="text-[11px] text-[#85899b]">{m.email}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={m.role}
                        disabled={updatingEmail === m.email || m.email === user?.email}
                        onChange={(e) => handleRoleChange(m.email, e.target.value)}
                        className="bg-white border border-[#dfe2eb] rounded-lg px-2.5 py-1.5 text-xs text-[#252a41] disabled:opacity-60"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-[#16965c] block">
                        {formatInr(m.monthly_spend ?? 0)}/mo
                      </span>
                      <span className="text-[11px] text-[#70768a]">{m.plan || 'No Active Plan'}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        {ALL_PLATFORMS.map((pName) => {
                          const hasAccess = isMemberAdmin || unlocked.includes(pName);
                          return (
                            <button
                              key={pName}
                              type="button"
                              disabled={isMemberAdmin || updatingEmail === m.email}
                              onClick={() => handleTogglePlatform(m, pName)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                                hasAccess
                                  ? 'bg-[#e8f8ef] text-[#16965c] border-[#c7edd8]'
                                  : 'bg-[#f6f7fb] text-[#85899b] border-[#dfe2eb] hover:border-[#705bd1]'
                              } ${isMemberAdmin ? 'cursor-default opacity-80' : ''}`}
                            >
                              {hasAccess ? '✓ ' : '+ '}
                              {pName}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {isMemberAdmin ? (
                        <span className="text-[11px] text-[#85899b]">Admin</span>
                      ) : hasActivePlan ? (
                        <button
                          type="button"
                          disabled={updatingEmail === m.email}
                          onClick={() => handleClosePlan(m)}
                          className="px-3 py-1.5 rounded-lg bg-[#fff0f0] hover:bg-[#fde2e2] text-[#d64545] border border-[#fbd5d5] font-bold text-[11px] whitespace-nowrap disabled:opacity-50"
                        >
                          Close Plan
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#9297a7]">Closed</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Global Platform API Keys Status (Real DB State Only) */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="mb-4">
          <h3 className="font-bold text-base text-[#292e49]">
            Global Platform API Keys Status
          </h3>
          <p className="text-xs text-[#85899b] mt-0.5">
            Live status of API keys configured in API &amp; Sync Control (no fake follower numbers)
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {platforms.map((p) => (
            <div
              key={p.platform}
              className="flex items-center justify-between p-3.5 rounded-xl border border-[#eaecf2] bg-[#fafbfd]"
            >
              <div>
                <strong className="text-xs text-[#292e49] block">{p.platform}</strong>
                <span className="text-[11px] text-[#85899b]">
                  {p.has_api_key ? `Key: ${p.token_masked}` : 'No API Key Set'}
                </span>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                  p.connected
                    ? 'bg-[#e8f8ef] text-[#16965c] border border-[#c7edd8]'
                    : 'bg-[#f0f1f5] text-[#85899b] border border-[#dfe2eb]'
                }`}
              >
                {p.connected ? (p.has_api_key ? 'Live Key' : 'Online') : 'Offline'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* RBAC Permissions Matrix */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <h3 className="font-bold text-base text-[#292e49] mb-4">
          Strict RBAC &amp; API Access Matrix
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#42475c] border-collapse">
            <thead>
              <tr className="border-b border-[#eaecf2] bg-[#f8f9fc] text-[#85899b] uppercase font-bold">
                <th className="py-3 px-4">Capability</th>
                <th className="py-3 px-4 text-center">Creator</th>
                <th className="py-3 px-4 text-center">Agency</th>
                <th className="py-3 px-4 text-center">Marketing Team</th>
                <th className="py-3 px-4 text-center">Administrator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f1f5]">
              {permissions.map((p, idx) => (
                <tr key={idx}>
                  <td className="py-3 px-4 font-semibold text-[#292e49]">{p.feature}</td>
                  <td className="py-3 px-4 text-center">
                    {p.creator ? <Check className="w-4 h-4 text-[#16965c] mx-auto" /> : <X className="w-4 h-4 text-[#cfd5e4] mx-auto" />}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {p.agency ? <Check className="w-4 h-4 text-[#16965c] mx-auto" /> : <X className="w-4 h-4 text-[#cfd5e4] mx-auto" />}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {p.marketing ? <Check className="w-4 h-4 text-[#16965c] mx-auto" /> : <X className="w-4 h-4 text-[#cfd5e4] mx-auto" />}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {p.admin ? <Check className="w-4 h-4 text-[#16965c] mx-auto" /> : <X className="w-4 h-4 text-[#cfd5e4] mx-auto" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
