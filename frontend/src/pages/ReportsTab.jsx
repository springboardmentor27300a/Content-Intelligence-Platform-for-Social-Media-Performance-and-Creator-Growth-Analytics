import React from 'react';
import {
  FileText,
  Download,
  Printer,
  Sparkles,
  BarChart3,
  DollarSign,
  Share2,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function ReportsTab({
  reportSummary,
  onDownloadCsv,
  onOpenPrintModal,
  user,
}) {
  const handleExport = (dataset) => {
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 },
    });
    onDownloadCsv(dataset);
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#f0edff] text-[#705bd1] border border-[#ddd5fb]">
              <FileText className="w-5 h-5" />
            </span>
            <h2 className="font-bold text-2xl text-[#292e49]">
              Reports &amp; Data Export Center{' '}
              <span className="text-sm font-normal text-[#85899b]">(Module 8 &amp; 9)</span>
            </h2>
          </div>
          <p className="text-xs text-[#85899b] mt-1">
            Export structured CSV datasets for sponsor audits or generate printable PDF executive digests.
          </p>
        </div>

        <button
          onClick={onOpenPrintModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs shadow-brand-sm transition-all"
        >
          <Printer className="w-4 h-4" />
          <span>Generate Printable PDF Executive Digest</span>
        </button>
      </div>

      {/* Instant 1-Click CSV Download Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft hover:border-[#fbcfe8] transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="p-2.5 rounded-xl bg-[#fdf2f8] text-[#db2777] border border-[#fbcfe8]">
                <BarChart3 className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#f6f7fb] text-[#85899b]">
                CSV Export
              </span>
            </div>
            <h3 className="font-bold text-base text-[#292e49]">Content Performance Dataset</h3>
            <p className="text-xs text-[#70768a] mt-1 leading-relaxed">
              Complete log of views, likes, comments, shares, saves, retention hook scores, and tags.
            </p>
          </div>

          <div className="pt-5 border-t border-[#f0f1f5] mt-6">
            <button
              onClick={() => handleExport('content')}
              className="w-full py-2.5 rounded-xl bg-[#fdf2f8] hover:bg-[#fce7f3] text-[#db2777] border border-[#fbcfe8] font-semibold text-xs transition-all flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Download Content CSV</span>
            </button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft hover:border-[#c7edd8] transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="p-2.5 rounded-xl bg-[#e8f8ef] text-[#16965c] border border-[#c7edd8]">
                <DollarSign className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#f6f7fb] text-[#85899b]">
                CSV Export
              </span>
            </div>
            <h3 className="font-bold text-base text-[#292e49]">
              Revenue &amp; Sponsorship Pipeline
            </h3>
            <p className="text-xs text-[#70768a] mt-1 leading-relaxed">
              Brand deal contracts, deliverables schedule, cleared payouts, pending receivables, and ROI.
            </p>
          </div>

          <div className="pt-5 border-t border-[#f0f1f5] mt-6">
            <button
              onClick={() => handleExport('revenue')}
              className="w-full py-2.5 rounded-xl bg-[#e8f8ef] hover:bg-[#d5f3e2] text-[#16965c] border border-[#c7edd8] font-semibold text-xs transition-all flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Download Revenue CSV</span>
            </button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft hover:border-[#bfdbfe] transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="p-2.5 rounded-xl bg-[#eff6ff] text-[#2563eb] border border-[#bfdbfe]">
                <Share2 className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#f6f7fb] text-[#85899b]">
                CSV Export
              </span>
            </div>
            <h3 className="font-bold text-base text-[#292e49]">Social Accounts Telemetry</h3>
            <p className="text-xs text-[#70768a] mt-1 leading-relaxed">
              Multi-platform follower aggregates, 30d growth velocities, API health logs, and timestamps.
            </p>
          </div>

          <div className="pt-5 border-t border-[#f0f1f5] mt-6">
            <button
              onClick={() => handleExport('platforms')}
              className="w-full py-2.5 rounded-xl bg-[#eff6ff] hover:bg-[#dbeafe] text-[#2563eb] border border-[#bfdbfe] font-semibold text-xs transition-all flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Download Platforms CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Executive Analytics Digest */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-[#f0f1f5]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#f0edff] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-[#705bd1]" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[#292e49]">
                Executive Performance Digest
              </h3>
              <p className="text-xs text-[#85899b]">
                Generated: {reportSummary?.report_generated_at || 'Just now'} • Prepared for{' '}
                {user?.channel_name || user?.name || 'Creator Studio'}
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full bg-[#e8f8ef] text-[#16965c] border border-[#c7edd8] text-xs font-bold">
            Audited &amp; Certified
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
            <span className="text-[10px] text-[#85899b] uppercase font-bold block">
              Aggregated Audience
            </span>
            <span className="font-extrabold text-2xl text-[#705bd1] mt-1 block">
              {((reportSummary?.total_followers || 4686500) / 1_000_000).toFixed(2)}M
            </span>
          </div>

          <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
            <span className="text-[10px] text-[#85899b] uppercase font-bold block">
              Monthly Video Views
            </span>
            <span className="font-extrabold text-2xl text-[#292e49] mt-1 block">
              {((reportSummary?.total_views || 7850000) / 1_000_000).toFixed(2)}M
            </span>
          </div>

          <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
            <span className="text-[10px] text-[#85899b] uppercase font-bold block">
              Total Impressions Reach
            </span>
            <span className="font-extrabold text-2xl text-[#2563eb] mt-1 block">
              {((reportSummary?.total_reach || 9600000) / 1_000_000).toFixed(2)}M
            </span>
          </div>

          <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
            <span className="text-[10px] text-[#85899b] uppercase font-bold block">
              Gross Monetization YTD
            </span>
            <span className="font-extrabold text-2xl text-[#16965c] mt-1 block">
              ₹{(reportSummary?.total_revenue_inr || 1060000).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] space-y-2 text-xs text-[#42475c]">
          <div>
            <span className="font-bold text-[#292e49]">Viral Driver: </span>
            <span className="text-[#705bd1] font-semibold">
              {reportSummary?.top_performing_content}
            </span>
          </div>
          <div>
            <span className="font-bold text-[#292e49]">Audience Dominance: </span>
            <span>
              {reportSummary?.primary_demographic} • {reportSummary?.top_geography}
            </span>
          </div>
          <div>
            <span className="font-bold text-[#292e49]">Algorithmic Verdict: </span>
            <span>{reportSummary?.genz_verdict}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
