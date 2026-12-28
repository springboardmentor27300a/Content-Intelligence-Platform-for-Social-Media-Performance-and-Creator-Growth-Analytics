import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, BarChart2 } from 'lucide-react';

export default function EngagementChart({ data, loading, platform, range }) {
  const [activeMetric, setActiveMetric] = useState('views');

  const metricConfig = {
    views: { label: 'Views', color: '#0284C7', fillStart: 'rgba(2, 132, 199, 0.32)', fillEnd: 'rgba(2, 132, 199, 0.02)' },
    reach: { label: 'Reach', color: '#06B6D4', fillStart: 'rgba(6, 182, 212, 0.30)', fillEnd: 'rgba(6, 182, 212, 0.02)' },
    likes: { label: 'Likes', color: '#4F46E5', fillStart: 'rgba(79, 70, 229, 0.28)', fillEnd: 'rgba(79, 70, 229, 0.02)' },
    shares: { label: 'Shares', color: '#10B981', fillStart: 'rgba(16, 185, 129, 0.28)', fillEnd: 'rgba(16, 185, 129, 0.02)' },
  };

  if (loading) {
    return (
      <div className="w-full min-w-0 h-80 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 p-6 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-600 text-sm font-medium">
          <div className="w-6 h-6 rounded-full border-2 border-sky-600 border-t-transparent animate-spin" />
          <span>Loading engagement trajectory...</span>
        </div>
      </div>
    );
  }

  const formatYAxis = (val) => {
    const num = Number(val) || 0;
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
    return String(num);
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/90 backdrop-blur-md border border-sky-200 rounded-xl p-3 shadow-lg shadow-sky-100/70 text-slate-900">
          <p className="text-xs font-bold text-slate-600 mb-2">{label}</p>
          <div className="space-y-1">
            {payload.map((entry, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 text-xs">
                <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                  {entry.name}:
                </span>
                <span className="font-bold text-slate-900">
                  {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  const hasData = Array.isArray(data) && data.length > 0;

  return (
    <div className="w-full min-w-0 p-6 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 transition-all hover:bg-white/85">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900 tracking-tight">Engagement & Reach Velocity</h3>
          </div>
          <p className="text-xs text-slate-600 mt-0.5">
            Cross-platform trajectory ({platform || 'All'}) over the past {range || '30d'}
          </p>
        </div>

        {/* Metric Toggles */}
        <div className="flex items-center gap-1 p-1 bg-sky-50/90 border border-sky-200/80 rounded-xl shrink-0 self-start sm:self-auto">
          {Object.entries(metricConfig).map(([key, config]) => (
            <button
              key={key}
              onClick={() => setActiveMetric(key)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                activeMetric === key
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-sky-700 hover:bg-white/80'
              }`}
            >
              {config.label}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full min-w-0 h-72">
        {hasData ? (
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="colorMetric" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={metricConfig[activeMetric].fillStart} />
                  <stop offset="95%" stopColor={metricConfig[activeMetric].fillEnd} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="date"
                stroke="#475569"
                tick={{ fill: '#475569', fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: '#CBD5E1' }}
                tickFormatter={(str) => {
                  if (!str) return '';
                  const parts = String(str).split('-');
                  return parts.length >= 3 ? `${parts[1]}/${parts[2]}` : String(str);
                }}
              />
              <YAxis
                stroke="#475569"
                tick={{ fill: '#475569', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatYAxis}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey={activeMetric}
                name={metricConfig[activeMetric].label}
                stroke={metricConfig[activeMetric].color}
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#colorMetric)"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 text-xs border border-dashed border-sky-200 rounded-xl bg-sky-50/40">
            <BarChart2 className="w-8 h-8 text-sky-400 mb-2" />
            <span>No engagement data available for {platform} in this timeframe.</span>
          </div>
        )}
      </div>
    </div>
  );
}
