import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Save, CheckCircle, Link2 } from 'lucide-react';

export default function SettingsPage() {
  const { user, role, updateProfile } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [handle, setHandle] = useState(user?.creator_profile?.handle || '@creator');
  const [bio, setBio] = useState(user?.creator_profile?.bio || '');
  const [niche, setNiche] = useState(user?.creator_profile?.niche || 'Tech & Software');
  const [targetRevenue, setTargetRevenue] = useState(user?.creator_profile?.target_monthly_revenue || 15000);
  const [websiteUrl, setWebsiteUrl] = useState(user?.creator_profile?.website_url || 'https://creator.dev');
  const [agencyName, setAgencyName] = useState(user?.agency_profile?.agency_name || '');
  const [contactPhone, setContactPhone] = useState(user?.agency_profile?.contact_phone || '');

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess(false);

    try {
      const payload = {
        full_name: fullName,
        handle,
        bio,
        niche,
        target_monthly_revenue: parseFloat(targetRevenue) || 0,
        website_url: websiteUrl,
        agency_name: agencyName,
        contact_phone: contactPhone,
      };
      await updateProfile(payload);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Failed to update profile settings.');
    } finally {
      setSaving(false);
    }
  };

  const platforms = [
    { name: 'YouTube', username: 'AlexRiveraTech', color: 'text-rose-700 bg-rose-50 border-rose-200' },
    { name: 'Instagram', username: 'alexrivera_dev', color: 'text-pink-700 bg-pink-50 border-pink-200' },
    { name: 'TikTok', username: 'alexrivera_codes', color: 'text-cyan-700 bg-cyan-50 border-cyan-200' },
    { name: 'X (Twitter)', username: 'creatoriq_demo', color: 'text-sky-700 bg-sky-50 border-sky-200' },
    { name: 'LinkedIn', username: 'alexrivera-tech', color: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="p-6 rounded-3xl bg-gradient-to-r from-sky-50/90 via-white/80 to-white/75 backdrop-blur-xl border border-sky-200/80 shadow-lg shadow-sky-100/60">
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Account & Creator Profile Settings</h2>
        <p className="text-xs text-slate-600 mt-1 font-medium">
          Manage your personal identity, niche categorization, platform linkages, and revenue benchmarks
        </p>
      </div>

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2 shadow-sm">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>Profile and analytics targets updated successfully!</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Core Identity Details */}
        <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 space-y-4">
          <h3 className="text-base font-bold text-slate-900 mb-2">Personal & Channel Information</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white/90 border border-sky-200 text-slate-900 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Email (Read Only)</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-100/80 border border-slate-200 text-slate-600 text-sm cursor-not-allowed"
              />
            </div>
          </div>

          {(role === 'Creator' || user?.creator_profile) && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Creator Handle</label>
                  <input
                    type="text"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/90 border border-sky-200 text-slate-900 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Niche Category</label>
                  <input
                    type="text"
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/90 border border-sky-200 text-slate-900 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Target Monthly Revenue ($)</label>
                  <input
                    type="number"
                    value={targetRevenue}
                    onChange={(e) => setTargetRevenue(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/90 border border-sky-200 text-slate-900 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Website / Portfolio URL</label>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/90 border border-sky-200 text-slate-900 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Creator Biography</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share a short summary about your audience and content..."
                  className="w-full px-4 py-2.5 rounded-xl bg-white/90 border border-sky-200 text-slate-900 placeholder-slate-400 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none"
                />
              </div>
            </>
          )}

          {(role === 'Agency' || user?.agency_profile) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Agency Name</label>
                <input
                  type="text"
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/90 border border-sky-200 text-slate-900 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Contact Phone</label>
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/90 border border-sky-200 text-slate-900 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none"
                />
              </div>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-all shadow-lg shadow-sky-600/25 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Connected Social Accounts Panel */}
      <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50">
        <div className="flex items-center gap-2 mb-4">
          <Link2 className="w-5 h-5 text-sky-600" />
          <div>
            <h3 className="text-base font-bold text-slate-900">Connected Social Accounts</h3>
            <p className="text-xs text-slate-600">OAuth platform linkages synchronized with CreatorIQ</p>
          </div>
        </div>

        <div className="space-y-3">
          {platforms.map((p, idx) => (
            <div key={idx} className="flex items-center justify-between p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200/70">
              <div className="flex items-center gap-3">
                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${p.color}`}>
                  {p.name}
                </span>
                <div>
                  <div className="text-xs font-bold text-slate-900">@{p.username}</div>
                  <div className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Connected & Syncing
                  </div>
                </div>
              </div>

              <span className="text-xs font-bold text-sky-700 px-3 py-1 rounded-full bg-white border border-sky-200 shadow-sm">
                Connected
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
