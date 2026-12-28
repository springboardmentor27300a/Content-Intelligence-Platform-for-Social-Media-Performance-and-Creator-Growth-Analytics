import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Sparkles, Video, Briefcase, BarChart3, AlertCircle, ArrowRight } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('Creator');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [handle, setHandle] = useState('');
  const [niche, setNiche] = useState('Tech & Software');
  const [agencyName, setAgencyName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const rolesConfig = [
    {
      id: 'Creator',
      title: 'Creator',
      desc: 'Individual influencers & content creators',
      icon: Video,
      color: 'border-sky-500 bg-sky-50/90 text-sky-700 ring-2 ring-sky-500/30'
    },
    {
      id: 'Agency',
      title: 'Agency',
      desc: 'Multi-creator talent & roster managers',
      icon: Briefcase,
      color: 'border-indigo-500 bg-indigo-50/90 text-indigo-700 ring-2 ring-indigo-500/30'
    },
    {
      id: 'Marketing Team',
      title: 'Marketing',
      desc: 'Brand campaign managers & strategists',
      icon: BarChart3,
      color: 'border-emerald-500 bg-emerald-50/90 text-emerald-700 ring-2 ring-emerald-500/30'
    }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = {
        email,
        password,
        full_name: fullName,
        role,
        handle: role === 'Creator' ? handle || `@${fullName.toLowerCase().replace(/\s+/g, '')}` : undefined,
        niche: role === 'Creator' ? niche : undefined,
        agency_name: role === 'Agency' ? agencyName || `${fullName}'s Agency` : undefined,
      };

      await register(payload);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-[#F0F9FF] to-[#E0F2FE] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[420px] bg-[#BAE6FD]/60 rounded-full blur-[130px] pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-xl text-center z-10 px-4">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-sky-600 via-sky-500 to-cyan-400 shadow-xl shadow-sky-500/25 mb-4">
          <Sparkles className="w-7 h-7 text-white" />
        </div>
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Join Creator<span className="text-sky-600">IQ</span>
        </h2>
        <p className="mt-2 text-sm text-slate-600 font-medium">
          Select your operational role and experience unified cross-platform analytics
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl z-10 px-4 sm:px-0">
        <div className="p-8 rounded-3xl bg-white/80 border border-sky-200/80 shadow-xl shadow-sky-200/50 backdrop-blur-xl">
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Role Selection Grid */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2.5">
                Select Your Role
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {rolesConfig.map((r) => {
                  const Icon = r.icon;
                  const isSelected = role === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRole(r.id)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        isSelected
                          ? `${r.color} shadow-md`
                          : 'border-sky-200/70 bg-white/75 text-slate-700 hover:border-sky-300 hover:bg-white'
                      }`}
                    >
                      <Icon className="w-5 h-5 mb-1.5" />
                      <div className="font-bold text-xs text-slate-900">{r.title}</div>
                      <div className="text-[10px] text-slate-600 leading-tight mt-0.5">{r.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Common Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/90 border border-sky-200 text-slate-900 placeholder-slate-400 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/90 border border-sky-200 text-slate-900 placeholder-slate-400 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Password (Min 6 Characters)</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-4 py-2.5 rounded-xl bg-white/90 border border-sky-200 text-slate-900 placeholder-slate-400 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none transition-all"
              />
            </div>

            {/* Dynamic Role Fields */}
            {role === 'Creator' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-sky-50/80 border border-sky-200">
                <div>
                  <label className="block text-xs font-bold text-sky-800 mb-1.5">Creator Handle</label>
                  <input
                    type="text"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="@alexrivera_tech"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-slate-900 placeholder-slate-400 text-xs focus:border-sky-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-sky-800 mb-1.5">Content Niche</label>
                  <select
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-slate-900 text-xs focus:border-sky-500 outline-none"
                  >
                    <option value="Tech & Software">Tech & Software</option>
                    <option value="Gaming & Esports">Gaming & Esports</option>
                    <option value="Lifestyle & Fitness">Lifestyle & Fitness</option>
                    <option value="Finance & Investing">Finance & Investing</option>
                    <option value="Education & Science">Education & Science</option>
                  </select>
                </div>
              </div>
            )}

            {role === 'Agency' && (
              <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-200">
                <label className="block text-xs font-bold text-indigo-800 mb-1.5">Agency / Management Company Name</label>
                <input
                  type="text"
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  placeholder="Apex Talent Group"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-indigo-200 text-slate-900 placeholder-slate-400 text-xs focus:border-indigo-500 outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl font-bold text-sm text-white bg-sky-600 hover:bg-sky-700 active:scale-[0.99] transition-all shadow-lg shadow-sky-600/25 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Create Account & Start Analytics</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-sky-600 hover:text-sky-700 underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
