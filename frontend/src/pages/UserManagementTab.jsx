import React, { useState, useEffect } from 'react';
import { UserCheck, Check, X } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function UserManagementTab({
  user,
  teamMembers = [],
  onSwitchRole,
  onSaveProfile,
}) {
  const [activeSubTab, setActiveSubTab] = useState('profile');
  const [channelName, setChannelName] = useState(
    user?.channel_name || `${user?.name || 'Creator'} Studio`
  );
  const [bio, setBio] = useState(
    user?.bio || 'Digital creator tracking multi-platform growth and engagement.'
  );
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (user?.channel_name) setChannelName(user.channel_name);
    if (user?.bio) setBio(user.bio);
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (onSaveProfile) {
      await onSaveProfile({ channel_name: channelName, bio });
    }
    setSavedSuccess(true);
    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.6 },
    });
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const permissions = [
    { feature: 'View Personal Dashboard & Metrics', creator: true, agency: true, marketing: true, admin: true },
    { feature: 'Connect & Disconnect Social APIs', creator: true, agency: true, marketing: false, admin: true },
    { feature: 'Manage Sponsorship Deals & Payouts', creator: true, agency: true, marketing: true, admin: true },
    { feature: 'Multi-Creator Agency Roster Access', creator: false, agency: true, marketing: false, admin: true },
    { feature: 'Brand Campaign Creation & ROI Audit', creator: false, agency: true, marketing: true, admin: true },
    { feature: 'Export Raw CSV Data & Financials', creator: true, agency: true, marketing: true, admin: true },
    { feature: 'System Infrastructure & Security Logs', creator: false, agency: false, marketing: false, admin: true },
    { feature: 'Modify User Roles & Permissions', creator: false, agency: false, marketing: false, admin: true },
  ];

  const displayName = user?.name || user?.username || 'Creator';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#f0edff] text-[#705bd1] border border-[#ddd5fb]">
              <UserCheck className="w-5 h-5" />
            </span>
            <h2 className="font-bold text-2xl text-[#292e49]">
              User Management &amp; RBAC Center{' '}
              <span className="text-sm font-normal text-[#85899b]">(Module 1)</span>
            </h2>
          </div>
          <p className="text-xs text-[#85899b] mt-1">
            Manage creator profiles, registered accounts, and role-based access control rules.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-xl border border-[#eaecf2]">
          <button
            onClick={() => setActiveSubTab('profile')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeSubTab === 'profile'
                ? 'bg-[#705bd1] text-white shadow-sm'
                : 'text-[#70768a] hover:text-[#252a41]'
            }`}
          >
            My Profile
          </button>
          <button
            onClick={() => setActiveSubTab('rbac')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeSubTab === 'rbac'
                ? 'bg-[#705bd1] text-white shadow-sm'
                : 'text-[#70768a] hover:text-[#252a41]'
            }`}
          >
            RBAC Matrix
          </button>
          <button
            onClick={() => setActiveSubTab('team')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeSubTab === 'team'
                ? 'bg-[#705bd1] text-white shadow-sm'
                : 'text-[#70768a] hover:text-[#252a41]'
            }`}
          >
            Users &amp; Roster ({teamMembers.length})
          </button>
        </div>
      </div>

      {/* Subtab 1: Profile */}
      {activeSubTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft flex flex-col items-center text-center">
            <div className="relative mb-4">
              <div className="w-20 h-20 rounded-2xl bg-[#eeeaff] text-[#705bd1] border border-[#ddd5fb] flex items-center justify-center text-2xl font-extrabold">
                {initials}
              </div>
              <span className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full bg-[#705bd1] text-white text-[10px] font-bold uppercase">
                PRO
              </span>
            </div>

            <h3 className="font-bold text-lg text-[#292e49]">{displayName}</h3>
            <span className="text-xs text-[#705bd1] font-bold mt-0.5">
              {user?.tier || 'Pro Creator'}
            </span>
            <p className="text-xs text-[#70768a] mt-3 px-4 leading-relaxed">{bio}</p>

            <div className="w-full pt-4 mt-6 border-t border-[#f0f1f5] space-y-2 text-xs text-[#70768a] text-left">
              <div className="flex items-center justify-between">
                <span>Active Role:</span>
                <strong className="text-[#292e49]">{user?.role || 'Creator'}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Account Email:</span>
                <strong className="text-[#292e49] break-all">{user?.email || 'Account'}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Auth Storage:</span>
                <strong className="text-[#16965c]">SQLite (users.db)</strong>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-2xl border border-[#eaecf2] shadow-card-soft">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-bold text-lg text-[#292e49]">
                  Creator Profile &amp; Brand Settings
                </h3>
                <p className="text-xs text-[#85899b]">
                  Update your channel handle, studio details, and bio
                </p>
              </div>
              {savedSuccess && (
                <span className="px-3 py-1 rounded-xl bg-[#e8f8ef] text-[#16965c] text-xs font-bold border border-[#c7edd8] flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Saved!
                </span>
              )}
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#42475c] mb-1">
                    Channel / Studio Name
                  </label>
                  <input
                    type="text"
                    value={channelName}
                    onChange={(e) => setChannelName(e.target.value)}
                    className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#42475c] mb-1">
                    Primary Niche / Category
                  </label>
                  <input
                    type="text"
                    defaultValue="Tech Experiments, Shortform Content, Digital Media"
                    className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#42475c] mb-1">
                  Creator Bio &amp; Mission Statement
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-[#42475c] mb-1">
                    Business Inquiries Email
                  </label>
                  <input
                    type="email"
                    defaultValue={user?.email || 'business@creatorstudio.io'}
                    className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#42475c] mb-1">
                    Timezone / Location
                  </label>
                  <input
                    type="text"
                    defaultValue="IST (UTC+5:30) / Global"
                    className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#f0f1f5] flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs transition-all"
                >
                  Save Profile Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subtab 2: RBAC Matrix */}
      {activeSubTab === 'rbac' && (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-lg text-[#292e49]">
                Role-Based Access Control (RBAC) Permissions Matrix
              </h3>
              <p className="text-xs text-[#85899b]">
                Granular authority separation across Creator, Agency, Marketing Team, and Administrator roles
              </p>
            </div>
            <span className="text-xs font-bold text-[#705bd1]">JWT Secured</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#42475c] border-collapse">
              <thead>
                <tr className="border-b border-[#eaecf2] bg-[#f8f9fc] text-[#85899b] uppercase font-bold">
                  <th className="py-3 px-4">Platform Feature / Capability</th>
                  <th className="py-3 px-4 text-center">Creator</th>
                  <th className="py-3 px-4 text-center">Agency</th>
                  <th className="py-3 px-4 text-center">Marketing Team</th>
                  <th className="py-3 px-4 text-center">Administrator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f1f5]">
                {permissions.map((p, idx) => (
                  <tr key={idx} className="hover:bg-[#fafbfd] transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-[#292e49]">{p.feature}</td>
                    <td className="py-3.5 px-4 text-center">
                      {p.creator ? (
                        <Check className="w-4 h-4 text-[#16965c] mx-auto" />
                      ) : (
                        <X className="w-4 h-4 text-[#cfd5e4] mx-auto" />
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {p.agency ? (
                        <Check className="w-4 h-4 text-[#16965c] mx-auto" />
                      ) : (
                        <X className="w-4 h-4 text-[#cfd5e4] mx-auto" />
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {p.marketing ? (
                        <Check className="w-4 h-4 text-[#16965c] mx-auto" />
                      ) : (
                        <X className="w-4 h-4 text-[#cfd5e4] mx-auto" />
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {p.admin ? (
                        <Check className="w-4 h-4 text-[#16965c] mx-auto" />
                      ) : (
                        <X className="w-4 h-4 text-[#cfd5e4] mx-auto" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Subtab 3: Team & Registered Users Roster */}
      {activeSubTab === 'team' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {teamMembers.map((member) => {
            const memberName = member.name || member.username || 'Member';
            const memberInitials = memberName
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();
            return (
              <div
                key={member.id || member.email}
                className="bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft hover:border-[#d6cff7] transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#eeeaff] text-[#705bd1] font-bold flex items-center justify-center text-sm shrink-0">
                      {memberInitials}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-[#292e49] truncate">{memberName}</h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#f0edff] text-[#705bd1] border border-[#ddd5fb] inline-block mt-0.5">
                        {member.role || 'Creator'}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-[#42475c] font-medium mb-1 truncate">
                    {member.channel_name || member.email}
                  </p>
                  <p className="text-[11px] text-[#85899b] line-clamp-2 leading-relaxed">
                    {member.bio || member.email}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#f0f1f5] mt-4 flex items-center justify-between text-[11px]">
                  <span className="text-[#85899b]">{member.tier || 'Member'}</span>
                  <button
                    onClick={() => onSwitchRole(member.role || 'Creator')}
                    className="text-[#705bd1] font-bold hover:underline"
                  >
                    Switch To Role →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
