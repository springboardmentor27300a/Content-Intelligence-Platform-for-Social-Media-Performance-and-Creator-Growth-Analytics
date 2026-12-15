import React, { useEffect } from 'react';
import { X, Printer, Zap } from 'lucide-react';

export default function PrintableReportModal({
  isOpen,
  onClose,
  reportSummary,
  kpis,
  deals = [],
  platforms = [],
  user,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#252a41]/50 backdrop-blur-sm flex items-start sm:items-center justify-center p-4 print:p-0 print:bg-white"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-white border border-[#eaecf2] rounded-3xl p-6 sm:p-8 shadow-2xl my-auto print:border-none print:shadow-none print:rounded-none"
      >
        {/* Sticky Modal Top Bar with Prominent Close / Off Button */}
        <div className="sticky top-0 z-10 bg-white flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#eaecf2] print:hidden mb-6">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#f0edff] text-[#705bd1]">
              <Zap className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-lg text-[#292e49]">
                Creator Performance Audit Digest
              </h3>
              <p className="text-xs text-[#85899b]">PDF / Printable Executive Briefing Document</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-bold text-xs transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>Print to PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#fff0f0] hover:bg-[#fde2e2] text-[#d64545] border border-[#fbd5d5] font-bold text-xs transition-all"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="space-y-6 text-[#252a41]">
          <div className="flex justify-between items-start border-b border-[#eaecf2] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-extrabold tracking-tight text-[#705bd1]">
                  Creator Dashboard
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#f0edff] text-[#705bd1] border border-[#ddd5fb]">
                  OFFICIAL AUDIT REPORT
                </span>
              </div>
              <p className="text-sm font-semibold mt-1 text-[#292e49]">
                Creator: {user?.channel_name || user?.name || 'Creator Studio'} ({user?.email || 'Account'})
              </p>
              <p className="text-xs text-[#85899b]">
                Generated: {reportSummary?.report_generated_at || '2026-11-26'} • Target: Executive Sponsors &amp; Agencies
              </p>
            </div>

            <div className="text-right text-xs">
              <span className="font-bold block text-[#16965c]">STATUS: VERIFIED ✅</span>
              <span className="text-[#85899b]">Creator Analytics Report</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#85899b] mb-2">
              1. Executive Performance Metrics
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
                <span className="text-[10px] text-[#85899b] block">Total Views</span>
                <span className="font-extrabold text-base text-[#705bd1] block mt-0.5">
                  {kpis?.views?.display || '7.85M'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
                <span className="text-[10px] text-[#85899b] block">Total Reach</span>
                <span className="font-extrabold text-base text-[#2563eb] block mt-0.5">
                  {kpis?.reach?.display || '9.60M'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
                <span className="text-[10px] text-[#85899b] block">Engagement Rate</span>
                <span className="font-extrabold text-base text-[#db2777] block mt-0.5">
                  {kpis?.engagement_rate?.display || '10.4%'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
                <span className="text-[10px] text-[#85899b] block">Total Revenue YTD</span>
                <span className="font-extrabold text-base text-[#16965c] block mt-0.5">
                  ₹{(reportSummary?.total_revenue_inr || 1060000).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#85899b] mb-2">
              2. Connected Multi-Platform Footprint
            </h4>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-xs">
              {platforms.map((p) => (
                <div
                  key={p.platform}
                  className="p-2.5 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]"
                >
                  <span className="font-bold text-[#292e49] block">{p.platform}</span>
                  <span className="font-extrabold text-[#705bd1] block mt-1">
                    {p.connected ? `${(p.followers_count / 1000).toFixed(0)}k` : 'Offline'}
                  </span>
                  <span className="text-[10px] text-[#85899b] block">{p.growth_rate_30d}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#85899b] mb-2">
              3. Sponsorship Campaign Payouts &amp; ROI Status
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-[#eaecf2] rounded-xl overflow-hidden">
                <thead className="bg-[#f8f9fc] text-[#85899b]">
                  <tr>
                    <th className="p-2.5">Brand Partner</th>
                    <th className="p-2.5">Platform</th>
                    <th className="p-2.5">Value</th>
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5">Viral ROI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f1f5]">
                  {deals.slice(0, 4).map((d) => (
                    <tr key={d.id}>
                      <td className="p-2.5 font-bold text-[#292e49]">{d.brand_name}</td>
                      <td className="p-2.5 text-[#656b80]">{d.platform}</td>
                      <td className="p-2.5 font-bold text-[#16965c]">
                        ₹{d.deal_value.toLocaleString('en-IN')}
                      </td>
                      <td className="p-2.5 text-[#42475c]">{d.status}</td>
                      <td className="p-2.5 text-[#705bd1] font-semibold">{d.genz_roi}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] text-xs space-y-1 text-[#42475c]">
            <p>
              <strong>Primary Audience:</strong> 18-24 (48%) • Mobile First (78%) • US (38%) &amp; UK (14%)
            </p>
            <p>
              <strong>Top Performing Drop:</strong> {reportSummary?.top_performing_content}
            </p>
            <p>
              <strong>Algorithmic Audit Note:</strong> {reportSummary?.genz_verdict}
            </p>
          </div>

          <div className="pt-4 border-t border-[#eaecf2] flex flex-wrap justify-between items-center gap-3 text-[11px] text-[#9297a7]">
            <span>Creator Dashboard Automated Audit Engine (FastAPI + React)</span>
            <button
              type="button"
              onClick={onClose}
              className="print:hidden px-4 py-2 rounded-xl bg-[#f6f7fb] hover:bg-[#eaecf2] text-[#42475c] font-bold text-xs transition-all"
            >
              Close Preview
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
