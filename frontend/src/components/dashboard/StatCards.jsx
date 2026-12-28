import React from 'react';
import { Users, Eye, TrendingUp, DollarSign, ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function StatCards({ overview, loading }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-white/60 backdrop-blur-md animate-pulse border border-sky-200/60 shadow-sm" />
        ))}
      </div>
    );
  }

  const formatNumber = (num) => {
    if (!num && num !== 0) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
  };

  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return '$0.00';
    return '$' + Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const cards = [
    {
      title: 'Total Followers',
      value: formatNumber(overview?.total_followers),
      growth: overview?.growth_deltas?.followers_pct ?? 12.4,
      icon: Users,
      iconColor: 'text-sky-600',
      bgColor: 'bg-sky-50 border-sky-200'
    },
    {
      title: 'Total Views',
      value: formatNumber(overview?.total_views),
      growth: overview?.growth_deltas?.views_pct ?? 18.2,
      icon: Eye,
      iconColor: 'text-indigo-600',
      bgColor: 'bg-indigo-50 border-indigo-200'
    },
    {
      title: 'Avg. Engagement Rate',
      value: (typeof overview?.engagement_rate === 'number' ? overview.engagement_rate.toFixed(2) : '5.84') + '%',
      growth: overview?.growth_deltas?.engagement_rate_pct ?? 2.1,
      icon: TrendingUp,
      iconColor: 'text-cyan-600',
      bgColor: 'bg-cyan-50 border-cyan-200'
    },
    {
      title: 'Estimated Revenue',
      value: formatCurrency(overview?.estimated_revenue ?? 24850),
      growth: overview?.growth_deltas?.revenue_pct ?? 15.3,
      icon: DollarSign,
      iconColor: 'text-emerald-600',
      bgColor: 'bg-emerald-50 border-emerald-200'
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        const isPositive = card.growth >= 0;
        return (
          <div
            key={idx}
            className="p-5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 relative overflow-hidden transition-all duration-200 hover:bg-white/90 hover:border-sky-300/80 hover:shadow-sky-200/60 group"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-600">{card.title}</span>
              <div className={`p-2 rounded-xl border ${card.bgColor}`}>
                <Icon className={`w-4 h-4 ${card.iconColor}`} />
              </div>
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-2 mt-1">
              <div className="text-2xl xl:text-3xl font-extrabold text-slate-900 tracking-tight">
                {card.value}
              </div>
              <div
                className={`flex items-center text-xs font-bold px-2 py-0.5 rounded-full border ${
                  isPositive
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : 'text-rose-700 bg-rose-50 border-rose-200'
                }`}
              >
                {isPositive ? (
                  <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
                )}
                <span>{Math.abs(card.growth)}%</span>
              </div>
            </div>

            <p className="mt-2 text-[11px] font-medium text-slate-600">vs. previous period</p>
          </div>
        );
      })}
    </div>
  );
}
