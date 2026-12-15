import React, { useState, useEffect } from 'react';
import { Settings, Check } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function AccountProfileTab({ user, onSaveProfile }) {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSaveProfile({ channel_name: channelName, bio });
    setSavedSuccess(true);
    confetti({ particleCount: 40, spread: 60, origin: { y: 0.6 } });
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const displayName = user?.name || user?.username || 'User';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isAgency = user?.role === 'Agency';

  return (
    <div className="space-y-7">
      <div>
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-xl bg-[#f0edff] text-[#705bd1] border border-[#ddd5fb]">
            <Settings className="w-5 h-5" />
          </span>
          <h2 className="font-bold text-2xl text-[#292e49]">
            {isAgency ? 'Agency Profile & Settings' : 'Account Profile & Settings'}
          </h2>
        </div>
        <p className="text-xs text-[#85899b] mt-1">
          Manage your profile details saved in SQLite (users.db).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-2xl bg-[#eeeaff] text-[#705bd1] border border-[#ddd5fb] flex items-center justify-center text-2xl font-extrabold mb-4">
            {initials}
          </div>
          <h3 className="font-bold text-lg text-[#292e49]">{displayName}</h3>
          <span className="px-2.5 py-0.5 rounded-full bg-[#f0edff] text-[#705bd1] text-xs font-bold mt-1">
            {user?.role || 'Creator'}
          </span>
          <p className="text-xs text-[#70768a] mt-3 px-4 leading-relaxed">{bio}</p>

          <div className="w-full pt-4 mt-6 border-t border-[#f0f1f5] space-y-2 text-xs text-[#70768a] text-left">
            <div className="flex items-center justify-between">
              <span>Role (Strict RBAC):</span>
              <strong className="text-[#292e49]">{user?.role || 'Creator'}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span>Email:</span>
              <strong className="text-[#292e49] break-all">{user?.email}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span>Database:</span>
              <strong className="text-[#16965c]">SQLite (users.db)</strong>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-lg text-[#292e49]">
                {isAgency ? 'Agency Workspace Details' : 'Creator Studio Details'}
              </h3>
              <p className="text-xs text-[#85899b]">
                Updates persist directly to your SQLite account record
              </p>
            </div>
            {savedSuccess && (
              <span className="px-3 py-1 rounded-xl bg-[#e8f8ef] text-[#16965c] text-xs font-bold border border-[#c7edd8] flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Saved!
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#42475c] mb-1">
                {isAgency ? 'Agency Name' : 'Channel / Studio Name'}
              </label>
              <input
                type="text"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2.5 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#42475c] mb-1">
                Bio / Description
              </label>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2.5 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1] resize-none"
              />
            </div>

            <div className="pt-3 border-t border-[#f0f1f5] flex justify-end">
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
    </div>
  );
}
