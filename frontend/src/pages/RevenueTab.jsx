import React, { useState } from 'react';
import { IndianRupee, Briefcase, Plus, ArrowUpRight, Trash2 } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import confetti from 'canvas-confetti';

export default function RevenueTab({
  summary,
  deals = [],
  monthlyHistory = [],
  onCreateDeal,
  onUpdateDealStatus,
  onDeleteDeal,
}) {
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [showAddDealModal, setShowAddDealModal] = useState(false);

  const [brandName, setBrandName] = useState('');
  const [campaignTitle, setCampaignTitle] = useState('');
  const [platform, setPlatform] = useState('YouTube');
  const [dealValue, setDealValue] = useState(125000);
  const [source, setSource] = useState('Sponsorships');

  const filteredDeals = deals.filter(
    (d) => selectedStatus === 'All' || d.status.toLowerCase() === selectedStatus.toLowerCase()
  );

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!brandName || !campaignTitle) return;
    onCreateDeal({
      brand_name: brandName,
      campaign_title: campaignTitle,
      platform,
      deal_value: parseFloat(dealValue) || 10000,
      source,
      status: 'In Discussion',
      deliverables: '1x Dedicated Video + Link in Bio',
      due_date: '2026-12-25',
      genz_roi: '3.9x Viral Projected',
    });
    setBrandName('');
    setCampaignTitle('');
    setShowAddDealModal(false);
    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.5 },
    });
  };

  const sources = summary?.sources_breakdown || {};

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#e8f8ef] text-[#16965c] border border-[#c7edd8]">
              <IndianRupee className="w-5 h-5" />
            </span>
            <h2 className="font-bold text-2xl text-[#292e49]">
              Monetization &amp; Sponsorship Vault{' '}
              <span className="text-sm font-normal text-[#85899b]">(Module 5)</span>
            </h2>
          </div>
          <p className="text-xs text-[#85899b] mt-1">
            Track five revenue pillars, brand deal deliverables, and secured sponsorship payouts.
          </p>
        </div>

        <button
          onClick={() => setShowAddDealModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs shadow-brand-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Brand Deal / Campaign</span>
        </button>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#c7edd8] shadow-card-soft">
          <span className="text-xs font-bold text-[#85899b] uppercase tracking-wider block mb-1">
            Total Revenue YTD
          </span>
          <span className="font-extrabold text-3xl text-[#16965c] block">
            ₹{(summary?.total_revenue_ytd || 0).toLocaleString('en-IN')}
          </span>
          <div className="flex items-center gap-1 mt-2 text-xs text-[#17a36b] font-bold">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{summary?.growth_mom || '0 Deals'}</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <span className="text-xs font-bold text-[#85899b] uppercase tracking-wider block mb-1">
            Cleared Payouts
          </span>
          <span className="font-extrabold text-2xl text-[#292e49] block">
            ₹{Math.round(summary?.payouts_cleared || 0).toLocaleString('en-IN')}
          </span>
          <span className="text-xs text-[#85899b] block mt-2">Verified received</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <span className="text-xs font-bold text-[#85899b] uppercase tracking-wider block mb-1">
            Pending Deal Pipeline
          </span>
          <span className="font-extrabold text-2xl text-[#b17b20] block">
            ₹{(summary?.pending_payouts || 0).toLocaleString('en-IN')}
          </span>
          <span className="text-xs text-[#85899b] block mt-2">
            In discussion / signed
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <span className="text-xs font-bold text-[#85899b] uppercase tracking-wider block mb-1">
            Average Deal Size
          </span>
          <span className="font-extrabold text-2xl text-[#705bd1] block">
            ₹{Math.round(summary?.average_deal_size || 0).toLocaleString('en-IN')}
          </span>
          <span className="text-xs text-[#85899b] block mt-2">Across tracked deals</span>
        </div>
      </div>

      {/* 5 Revenue Sources Breakdown */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <h3 className="font-bold text-base text-[#292e49] mb-1">
          Revenue Diversification Breakdown (5 Sources)
        </h3>
        <p className="text-xs text-[#85899b] mb-4">
          Healthy multi-stream income model prevents platform dependency
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {Object.entries(sources).map(([sourceName, val]) => (
            <div
              key={sourceName}
              className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]"
            >
              <span className="text-[11px] font-bold text-[#85899b] uppercase tracking-wider block truncate">
                {sourceName}
              </span>
              <span className="font-extrabold text-xl text-[#292e49] mt-1 block">
                ₹{(val || 0).toLocaleString('en-IN')}
              </span>
              <div className="w-full bg-[#eaecf2] h-1.5 rounded-full overflow-hidden mt-2">
                <div
                  className="bg-gradient-to-r from-[#705bd1] to-[#17a36b] h-full rounded-full"
                  style={{ width: `${Math.min(100, (val / 400000) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Monthly Revenue History Chart */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-base text-[#292e49]">Monthly Revenue Stream Growth (INR)</h3>
            <p className="text-xs text-[#85899b]">
              Sponsorships vs YouTube AdSense vs Affiliate links
            </p>
          </div>
          <span className="text-xs font-bold text-[#16965c]">All Payouts Verified</span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyHistory} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f5" vertical={false} />
              <XAxis dataKey="month" stroke="#85899b" fontSize={11} tickLine={false} />
              <YAxis
                stroke="#85899b"
                fontSize={11}
                tickLine={false}
                tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-white border border-[#eaecf2] p-2.5 rounded-xl text-xs shadow-card-hover space-y-1">
                        <p className="font-bold text-[#292e49]">{label}</p>
                        <p className="text-[#705bd1] font-bold">
                          Sponsorships: ₹{payload[0]?.value?.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[#4d91df] font-semibold">
                          Ad Revenue: ₹{payload[1]?.value?.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[#17a36b] font-semibold">
                          Affiliate: ₹{payload[2]?.value?.toLocaleString('en-IN')}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="sponsorships" name="Sponsorships" fill="#705bd1" stackId="a" />
              <Bar dataKey="ad_revenue" name="Ad Revenue" fill="#4d91df" stackId="a" />
              <Bar
                dataKey="affiliate"
                name="Affiliate"
                fill="#17a36b"
                stackId="a"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Brand Sponsorship Deals Pipeline */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="font-bold text-lg text-[#292e49]">Brand Sponsorship Pipeline</h3>
            <p className="text-xs text-[#85899b]">
              Track active deliverables, contracts, and payout clearing
            </p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {['All', 'Payment Received', 'Content Live', 'Contract Signed', 'In Discussion'].map(
              (s) => (
                <button
                  key={s}
                  onClick={() => setSelectedStatus(s)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                    selectedStatus === s
                      ? 'bg-[#705bd1] text-white shadow-sm'
                      : 'bg-[#f8f9fc] text-[#70768a] hover:text-[#252a41] border border-[#eaecf2]'
                  }`}
                >
                  {s}
                </button>
              )
            )}
          </div>
        </div>

        <div className="space-y-3">
          {filteredDeals.map((deal) => (
            <div
              key={deal.id}
              className="p-5 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] hover:border-[#d6cff7] transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-white border border-[#eaecf2] flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5 text-[#705bd1]" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-bold text-base text-[#292e49]">{deal.brand_name}</h4>
                    <span className="px-2 py-0.5 rounded-md bg-white border border-[#eaecf2] text-[10px] font-bold text-[#42475c]">
                      {deal.platform}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#f0edff] text-[#705bd1] text-[10px] font-bold">
                      {deal.source}
                    </span>
                  </div>
                  <p className="text-xs text-[#42475c] mt-1 font-medium">{deal.campaign_title}</p>
                  <p className="text-[11px] text-[#85899b] mt-0.5">
                    Deliverables: {deal.deliverables} • Due: {deal.due_date}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto">
                <div className="text-left md:text-right">
                  <span className="font-extrabold text-xl text-[#16965c] block">
                    ₹{(deal.deal_value || 0).toLocaleString('en-IN')}
                  </span>
                </div>

                <select
                  value={deal.status}
                  onChange={(e) => onUpdateDealStatus && onUpdateDealStatus(deal.id, e.target.value)}
                  className="bg-white border border-[#dfe2eb] rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#292e49]"
                >
                  <option value="In Discussion">In Discussion</option>
                  <option value="Contract Signed">Contract Signed</option>
                  <option value="Payment Received">Payment Received</option>
                </select>

                {onDeleteDeal && (
                  <button
                    type="button"
                    onClick={() => onDeleteDeal(deal.id)}
                    className="p-2 rounded-xl bg-[#fff0f0] text-[#d64545] hover:bg-[#fde2e2]"
                    title="Delete Deal"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Deal Modal */}
      {showAddDealModal && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-[#252a41]/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-[#eaecf2] rounded-2xl p-6 shadow-2xl">
            <h3 className="font-bold text-lg text-[#292e49] mb-1">Add Sponsorship Deal</h3>
            <p className="text-xs text-[#85899b] mb-4">
              Track a new brand partner, contract, and deliverables
            </p>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#42475c] mb-1">
                  Brand Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Razer / RedBull / Spotify"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#42475c] mb-1">
                  Campaign Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Summer Gaming Desk Drop"
                  value={campaignTitle}
                  onChange={(e) => setCampaignTitle(e.target.value)}
                  className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#42475c] mb-1">
                    Platform
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
                  >
                    <option value="YouTube">YouTube</option>
                    <option value="TikTok">TikTok</option>
                    <option value="Instagram">Instagram</option>
                    <option value="X (Twitter)">X (Twitter)</option>
                    <option value="LinkedIn">LinkedIn</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#42475c] mb-1">
                    Deal Value (₹ INR)
                  </label>
                  <input
                    type="number"
                    value={dealValue}
                    onChange={(e) => setDealValue(e.target.value)}
                    className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#42475c] mb-1">
                  Income Stream Category
                </label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
                >
                  <option value="Sponsorships">Sponsorships</option>
                  <option value="Brand Collaborations">Brand Collaborations</option>
                  <option value="Affiliate Marketing">Affiliate Marketing</option>
                  <option value="Ad Revenue">Ad Revenue</option>
                  <option value="Subscription Revenue">Subscription Revenue</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#eaecf2]">
                <button
                  type="button"
                  onClick={() => setShowAddDealModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#f6f7fb] text-[#70768a] text-xs font-semibold hover:text-[#252a41]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs"
                >
                  Save Deal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
