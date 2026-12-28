import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useFilters } from '../components/layout/AppShell';
import {
  TrendingUp,
  Hash,
  ArrowUpRight,
  Flame,
  Copy,
  Check,
  BarChart2
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

export default function GrowthTrendsPage() {
  const { platform } = useFilters();

  const [forecastMetric, setForecastMetric] = useState('followers');
  const [horizonDays, setHorizonDays] = useState(14);
  const [forecastData, setForecastData] = useState(null);
  const [trends, setTrends] = useState([]);
  const [hashtags, setHashtags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedTag, setCopiedTag] = useState(null);

  useEffect(() => {
    const fetchGrowthAnalytics = async () => {
      try {
        setLoading(true);
        const [forecastRes, trendsRes, hashRes] = await Promise.all([
          api.get(`/analytics/growth/forecast?metric=${forecastMetric}&horizon_days=${horizonDays}`),
          api.get(`/analytics/growth/trends?platform=${platform}`),
          api.get(`/analytics/growth/hashtags?platform=${platform}`)
        ]);
        setForecastData(forecastRes.data);
        setTrends(trendsRes.data || []);
        setHashtags(hashRes.data || []);
      } catch (err) {
        console.error('Failed to load growth analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchGrowthAnalytics();
  }, [platform, forecastMetric, horizonDays]);

  const handleCopyTag = (tag) => {
    navigator.clipboard.writeText(tag);
    setCopiedTag(tag);
    setTimeout(() => setCopiedTag(null), 2000);
  };

  const formatNumber = (num) => {
    if (!num && num !== 0) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(2) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return Number(num).toLocaleString();
  };

  const rawPoints = Array.isArray(forecastData?.data) ? forecastData.data : [];
  let lastHistoricalIdx = -1;
  for (let i = 0; i < rawPoints.length; i++) {
    if (!rawPoints[i].is_projected) {
      lastHistoricalIdx = i;
    }
  }

  const chartPoints = rawPoints.map((p, idx) => {
    const isTransition = (idx === lastHistoricalIdx);
    return {
      date: p.date,
      isProjected: p.is_projected,
      historical: (!p.is_projected || isTransition) ? Number(p.value) : null,
      projected: (p.is_projected || isTransition) ? Number(p.value) : null,
      lowerBound: (p.is_projected || isTransition) ? Number(p.lower_bound || p.value) : null,
      upperBound: (p.is_projected || isTransition) ? Number(p.upper_bound || p.value) : null,
    };
  });

  const CustomForecastTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const point = payload[0].payload;
      const isProj = point.isProjected;
      const val = isProj ? point.projected : point.historical;

      return (
        <div className="bg-white/90 backdrop-blur-md border border-sky-200 rounded-xl p-3 shadow-lg shadow-sky-100/70 text-xs text-slate-900">
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="font-bold text-slate-600">{label}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
              isProj
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-sky-50 text-sky-700 border-sky-200'
            }`}>
              {isProj ? 'Projected' : 'Historical Observed'}
            </span>
          </div>

          <div className="space-y-1.5 text-slate-700">
            <div className="flex justify-between gap-4">
              <span className="text-slate-600 font-medium capitalize">{forecastMetric}:</span>
              <span className="font-bold text-slate-900">{typeof val === 'number' ? val.toLocaleString() : val}</span>
            </div>

            {isProj && point.upperBound && point.lowerBound && (
              <div className="pt-1.5 border-t border-sky-100 text-[11px] text-slate-600 space-y-1">
                <div className="flex justify-between gap-3">
                  <span className="text-emerald-700 font-semibold">+95% Upper CI:</span>
                  <span className="text-slate-900 font-bold">{point.upperBound.toLocaleString()}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-emerald-600 font-semibold">-95% Lower CI:</span>
                  <span className="text-slate-900 font-bold">{point.lowerBound.toLocaleString()}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="space-y-7 max-w-7xl mx-auto">
        <div className="h-28 rounded-3xl bg-white/60 animate-pulse border border-sky-200/70" />
        <div className="h-80 rounded-3xl bg-white/60 animate-pulse border border-sky-200/70" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 rounded-3xl bg-white/60 animate-pulse border border-sky-200/70" />
          <div className="h-72 rounded-3xl bg-white/60 animate-pulse border border-sky-200/70" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7 max-w-7xl mx-auto">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-sky-50/90 via-white/80 to-white/75 backdrop-blur-xl border border-sky-200/80 shadow-lg shadow-sky-100/60">
        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
          Module 4: Growth Forecasting & Topic Momentum
        </span>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-2">
          Predictive Growth Modeling & Algorithmic Trends
        </h2>
        <p className="text-xs text-slate-600 mt-1 font-medium">
          Time-series regression forecast models, high-engagement hashtag leaderboards, and niche topic momentum detection.
        </p>
      </div>

      {/* Audience Growth Forecasting Chart */}
      <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-sky-600" />
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Audience Growth & Reach Forecasting Model
              </h3>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Historical baseline (solid line) + {horizonDays}-day predictive projection (dashed line) with confidence bands
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Metric Toggle */}
            <div className="flex items-center gap-1 p-1 bg-sky-50/90 border border-sky-200/80 rounded-xl">
              <button
                onClick={() => setForecastMetric('followers')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  forecastMetric === 'followers' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-sky-700 hover:bg-white/80'
                }`}
              >
                Followers
              </button>
              <button
                onClick={() => setForecastMetric('reach')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  forecastMetric === 'reach' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-sky-700 hover:bg-white/80'
                }`}
              >
                Total Reach
              </button>
            </div>

            {/* Horizon Selector */}
            <div className="flex items-center gap-1 p-1 bg-sky-50/90 border border-sky-200/80 rounded-xl">
              {[14, 30, 45].map((d) => (
                <button
                  key={d}
                  onClick={() => setHorizonDays(d)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    horizonDays === d ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-sky-700 hover:bg-white/80'
                  }`}
                >
                  +{d}d
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Forecast Trajectory Line Chart */}
        <div className="w-full min-w-0 h-80">
          {chartPoints.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart data={chartPoints} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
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
                <YAxis stroke="#475569" tick={{ fill: '#475569', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={formatNumber} />
                <Tooltip content={<CustomForecastTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px', color: '#334155' }} />

                <Line
                  type="monotone"
                  dataKey="historical"
                  name="Historical Actual"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="projected"
                  name="Projected Forecast"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  strokeDasharray="5 5"
                  dot={{ r: 3, fill: '#10B981' }}
                />
                <Line
                  type="monotone"
                  dataKey="upperBound"
                  name="Upper Bound (+95% CI)"
                  stroke="#06B6D4"
                  strokeWidth={1.25}
                  strokeDasharray="3 3"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="lowerBound"
                  name="Lower Bound (-95% CI)"
                  stroke="#4F46E5"
                  strokeWidth={1.25}
                  strokeDasharray="3 3"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 text-xs border border-dashed border-sky-200 rounded-xl bg-sky-50/40">
              <BarChart2 className="w-8 h-8 text-sky-400 mb-2" />
              <span>Insufficient historical telemetry to render forecasting model.</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-sky-100">
          <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200/70">
            <span className="text-[11px] text-slate-600 font-semibold">Model Architecture</span>
            <div className="text-xs font-bold text-slate-900 mt-0.5">{forecastData?.model_type || 'Time-Series Linear Regression'}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200/70">
            <span className="text-[11px] text-slate-600 font-semibold">Projected Growth Velocity</span>
            {(() => {
              const growthPct = typeof forecastData?.growth_rate_pct === 'number' ? forecastData.growth_rate_pct : 4.80;
              const formatted = growthPct >= 0 ? `+${growthPct.toFixed(2)}` : growthPct.toFixed(2);
              return (
                <div className={`text-xs font-bold mt-0.5 ${growthPct >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {formatted}% over {horizonDays}d
                </div>
              );
            })()}
          </div>
          <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200/70">
            <span className="text-[11px] text-slate-600 font-semibold">Historical Sample Size</span>
            <div className="text-xs font-bold text-sky-700 mt-0.5">{forecastData?.historical_points || 30} Observation Days</div>
          </div>
        </div>
      </div>

      {/* Row 2: Trending Topics & Hashtag Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Niche Trending Topics Cards */}
        <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 space-y-4">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-500" />
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">Algorithmic Niche Topics</h3>
              <p className="text-xs text-slate-600">High-momentum content themes detected across social feeds</p>
            </div>
          </div>

          <div className="space-y-3">
            {trends.map((t, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-sky-50/60 border border-sky-200/70 hover:bg-white/90 hover:border-sky-300 transition-all">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-xs">{t.topic}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 border border-sky-200 font-bold">
                      {t.platform}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-emerald-700 font-bold text-xs">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    +{t.growth_rate_pct}%
                  </div>
                </div>

                <div className="flex items-center gap-3 mb-2">
                  <div className="flex-1 h-2 rounded-full bg-sky-100 overflow-hidden border border-sky-200/60">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-sky-600"
                      style={{ width: `${Math.min(100, Math.max(0, t.momentum_score))}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-amber-700">{t.momentum_score} Momentum</span>
                </div>

                <p className="text-[11px] text-slate-600 italic">
                  💡 {t.recommended_angle}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Top Hashtag Performance Leaderboard */}
        <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 space-y-4">
          <div className="flex items-center gap-2">
            <Hash className="w-5 h-5 text-sky-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">Top-Performing Hashtag Leaderboard</h3>
              <p className="text-xs text-slate-600">Hashtags with highest audience reach lift and conversion</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-sky-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="pb-3 pl-2">Hashtag</th>
                  <th className="pb-3 px-3">Usage</th>
                  <th className="pb-3 px-3">Avg. Reach</th>
                  <th className="pb-3 px-3">Avg. Views</th>
                  <th className="pb-3 px-3">ER Lift</th>
                  <th className="pb-3 pr-2 text-right">Copy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100">
                {hashtags.map((h, idx) => (
                  <tr key={idx} className="hover:bg-sky-50/70 transition-colors">
                    <td className="py-3 pl-2 font-bold text-sky-700">{h.hashtag}</td>
                    <td className="py-3 px-3 font-medium text-slate-700">{h.usage_count} posts</td>
                    <td className="py-3 px-3 font-bold text-slate-900">{(Number(h.avg_reach) || 0).toLocaleString()}</td>
                    <td className="py-3 px-3 font-medium text-slate-700">{(Number(h.avg_views) || 0).toLocaleString()}</td>
                    <td className="py-3 px-3">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        +{h.engagement_lift_pct}%
                      </span>
                    </td>
                    <td className="py-3 pr-2 text-right">
                      <button
                        onClick={() => handleCopyTag(h.hashtag)}
                        className="p-1.5 rounded-lg text-slate-600 hover:text-sky-700 hover:bg-sky-50 transition-colors"
                        title="Copy hashtag"
                      >
                        {copiedTag === h.hashtag ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
