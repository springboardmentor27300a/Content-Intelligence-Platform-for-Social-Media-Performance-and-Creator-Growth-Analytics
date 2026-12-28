import React, { useState, useEffect } from 'react';
import api from '../api/client';

export default function AgencyRosterPage() {
  const [agencyData, setAgencyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAgencyRoster = async () => {
      setLoading(true);
      try {
        const res = await api.get('/agency/creators');
        setAgencyData(res.data);
      } catch (err) {
        console.error(err);
        setError(err.response?.data?.detail || 'Failed to load agency roster.');
      } finally {
        setLoading(false);
      }
    };
    fetchAgencyRoster();
  }, []);

  if (loading) {
    return (
      <div className="h-64 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 p-6 flex items-center justify-center text-slate-600 text-sm font-medium">
        <div className="w-5 h-5 border-2 border-sky-600 border-t-transparent rounded-full animate-spin mr-3" />
        Loading agency roster intelligence...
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

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-sky-50/90 via-white/80 to-white/75 backdrop-blur-xl border border-sky-200/80 shadow-lg shadow-sky-100/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
            Agency Portfolio Mode
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-2">
            {agencyData?.agency_name || 'Agency Management Portfolio'}
          </h2>
          <p className="text-xs text-slate-600 mt-1 font-medium">
            Manager: {agencyData?.manager_email} • Managing {agencyData?.total_managed} Talent Profiles
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white/85 border border-sky-200/80 text-right shadow-sm">
          <span className="text-xs text-slate-600 font-semibold">Managed Creators</span>
          <div className="text-2xl font-black text-sky-700">{agencyData?.total_managed}</div>
        </div>
      </div>

      {/* Creators Table */}
      <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50">
        <h3 className="text-base font-bold text-slate-900 mb-4">Talent Roster & Contracted Creators</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-sky-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="pb-3 pl-2">Creator Name</th>
                <th className="pb-3 px-3">Handle</th>
                <th className="pb-3 px-3">Niche Category</th>
                <th className="pb-3 px-3">Status</th>
                <th className="pb-3 px-3">Contract Tier</th>
                <th className="pb-3 pr-2 text-right">Total Reach</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100 text-xs">
              {agencyData?.creators?.map((c) => (
                <tr key={c.id} className="hover:bg-sky-50/70 transition-colors">
                  <td className="py-3.5 pl-2 font-bold text-slate-900">
                    {c.full_name}
                    <div className="text-[10px] text-slate-600 font-medium">{c.email}</div>
                  </td>
                  <td className="py-3.5 px-3 text-sky-700 font-semibold">
                    {c.handle}
                  </td>
                  <td className="py-3.5 px-3 text-slate-700 font-medium">
                    {c.niche}
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {c.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-indigo-700 font-semibold">
                    {c.portfolio_tier}
                  </td>
                  <td className="py-3.5 pr-2 text-right font-bold text-slate-900">
                    {c.total_reach?.toLocaleString()}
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
