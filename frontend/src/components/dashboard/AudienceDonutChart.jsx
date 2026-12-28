import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieIcon } from 'lucide-react';

const PLATFORM_SERIES_COLORS = {
  YouTube: '#0284C7',
  Instagram: '#4F46E5',
  TikTok: '#06B6D4',
  Facebook: '#0EA5E9',
  X: '#10B981',
  LinkedIn: '#F59E0B',
};

export default function AudienceDonutChart({ data, loading }) {
  if (loading) {
    return (
      <div className="w-full min-w-0 h-80 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 p-6 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-600 text-sm font-medium">
          <div className="w-6 h-6 rounded-full border-2 border-sky-600 border-t-transparent animate-spin" />
          <span>Loading audience share...</span>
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
          share_pct: Number(item.share_pct) || 0,
          views: Number(item.views) || 0,
        };
      })
    : [];

  const hasData = validData.length > 0;

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      return (
        <div className="bg-white/90 backdrop-blur-md border border-sky-200 rounded-xl p-3 shadow-lg shadow-sky-100/70 text-xs text-slate-900">
          <div className="font-bold text-slate-900 flex items-center gap-1.5 mb-1.5">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
            {item.platform}
          </div>
          <div className="text-slate-700">
            Share: <span className="font-bold text-slate-900">{item.share_pct.toFixed(1)}%</span>
          </div>
          <div className="text-slate-700">
            Views: <span className="font-bold text-slate-900">{item.views.toLocaleString()}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full min-w-0 p-6 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 transition-all hover:bg-white/85 flex flex-col justify-between">
      <div className="mb-2">
        <div className="flex items-center gap-2">
          <PieIcon className="w-4 h-4 text-sky-600" />
          <h3 className="text-base font-bold text-slate-900 tracking-tight">Channel Audience Share</h3>
        </div>
        <p className="text-xs text-slate-600 mt-0.5">Audience & engagement proportion by platform</p>
      </div>

      <div className="w-full min-w-0 h-56 relative my-1">
        {hasData ? (
          <>
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Tooltip content={<CustomTooltip />} />
                <Pie
                  data={validData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={validData.length > 1 ? 3 : 0}
                  dataKey="share_pct"
                  nameKey="platform"
                >
                  {validData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            {/* Centered Total Indicator */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[11px] text-slate-600 font-semibold">Channels</span>
              <span className="text-lg font-extrabold text-slate-900">{validData.length}</span>
            </div>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 text-xs border border-dashed border-sky-200 rounded-xl bg-sky-50/40">
            <span>No platform breakdown data</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 mt-2 pt-3 border-t border-sky-100">
        {validData.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-sky-50/70 border border-sky-200/60">
            <div className="flex items-center gap-1.5 truncate">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
              <span className="text-slate-700 truncate font-semibold">{item.platform}</span>
            </div>
            <span className="font-bold text-slate-900 shrink-0 ml-1">{item.share_pct.toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
