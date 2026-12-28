import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import { BarChart3 } from 'lucide-react';

const PLATFORM_SERIES_COLORS = {
  YouTube: '#0284C7',
  Instagram: '#4F46E5',
  TikTok: '#06B6D4',
  Facebook: '#0EA5E9',
  X: '#10B981',
  LinkedIn: '#F59E0B',
};

export default function PlatformComparisonChart({ data, loading }) {
  const [metric, setMetric] = useState('views');

  if (loading) {
    return (
      <div className="w-full min-w-0 h-80 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 p-6 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-600 text-sm font-medium">
          <div className="w-6 h-6 rounded-full border-2 border-sky-600 border-t-transparent animate-spin" />
          <span>Loading cross-platform metrics...</span>
        </div>
      </div>
    );
  }

  const validData = Array.isArray(data)
    ? data.map((item, index) => {
        const palette = ['#0284C7', '#06B6D4', '#4F46E5', '#10B981', '#F59E0B', '#0EA5E9'];
        return {
          ...item,
          color: PLATFORM_SERIES_COLORS[item.platform] || palette[index % palette.length],
          views: Number(item.views) || 0,
          followers: Number(item.followers) || 0,
          engagement_rate: Number(item.engagement_rate) || 0,
        };
      })
    : [];

  const hasData = validData.length > 0;

  const formatYAxis = (v) => {
    const num = Number(v) || 0;
    if (metric === 'engagement_rate') return `${num.toFixed(1)}%`;
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
    return String(num);
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      return (
        <div className="bg-white/90 backdrop-blur-md border border-sky-200 rounded-xl p-3 shadow-lg shadow-sky-100/70 text-xs text-slate-900">
          <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            {label}
          </div>
          <div className="space-y-1 text-slate-700">
            <div className="flex justify-between gap-4">
              <span>Total Views:</span>
              <span className="font-bold text-slate-900">{item.views.toLocaleString()}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span>Followers:</span>
              <span className="font-bold text-slate-900">{item.followers.toLocaleString()}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span>Engagement Rate:</span>
              <span className="font-bold text-sky-700">{item.engagement_rate.toFixed(2)}%</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full min-w-0 p-6 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 transition-all hover:bg-white/85 flex flex-col justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900 tracking-tight">Platform Performance Comparison</h3>
          </div>
          <p className="text-xs text-slate-600 mt-0.5">Comparative benchmarks across all connected creator channels</p>
        </div>

        {/* Metric Switcher */}
        <div className="flex items-center gap-1 p-1 bg-sky-50/90 border border-sky-200/80 rounded-xl shrink-0 self-start sm:self-auto">
          {[
            { id: 'views', label: 'Views' },
            { id: 'followers', label: 'Followers' },
            { id: 'engagement_rate', label: 'Eng. Rate' }
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setMetric(m.id)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                metric === m.id
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-sky-700 hover:bg-white/80'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full min-w-0 h-64">
        {hasData ? (
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={validData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }} barCategoryGap="24%">
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="platform"
                interval={0}
                stroke="#475569"
                tick={{ fill: '#475569', fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: '#CBD5E1' }}
              />
              <YAxis
                stroke="#475569"
                tick={{ fill: '#475569', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatYAxis}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(224, 242, 254, 0.45)' }} />
              <Bar dataKey={metric} radius={[6, 6, 0, 0]} maxBarSize={52} isAnimationActive={false}>
                {validData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 text-xs border border-dashed border-sky-200 rounded-xl bg-sky-50/40">
            <span>No platform performance data available</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-4 mt-3 pt-3 border-t border-sky-100 flex-wrap">
        {validData.map((item, idx) => (
          <div key={idx} className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            <span>{item.platform}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
