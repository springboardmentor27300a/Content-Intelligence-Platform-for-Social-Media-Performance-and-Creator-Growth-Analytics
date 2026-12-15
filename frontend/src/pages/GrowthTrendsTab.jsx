import React from 'react';
import { TrendingUp, Hash, Radar, Sparkles } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

export default function GrowthTrendsTab({
  hashtags = [],
  viralRadar = [],
  forecastData,
  forecastDays = 30,
  onChangeForecastDays,
}) {
  const series = forecastData?.series || [];

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#f0edff] text-[#705bd1] border border-[#ddd5fb]">
              <TrendingUp className="w-5 h-5" />
            </span>
            <h2 className="font-bold text-2xl text-[#292e49]">Growth &amp; Trend Radar</h2>
          </div>
          <p className="text-xs text-[#85899b] mt-1">
            Detect algorithm shifts, identify exploding hashtags, and project future audience reach.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-[#fdf2f8] text-[#db2777] border border-[#fbcfe8] text-xs font-bold">
            Algorithmic Push: Active
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#e8f8ef] text-[#16965c] border border-[#c7edd8] text-xs font-bold">
            Confidence: 94.2%
          </span>
        </div>
      </div>

      {/* Reach Forecast with 7 / 30 / 90 Days */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#705bd1]" />
              <h3 className="font-bold text-lg text-[#292e49]">
                Predictive Reach &amp; Audience Forecast ({forecastDays}-Day Horizon)
              </h3>
            </div>
            <p className="text-xs text-[#85899b]">
              Regression modeling with Conservative, Expected, and Viral Breakout scenarios
            </p>
          </div>

          <div className="flex items-center gap-1 bg-[#f6f7fb] p-1 rounded-xl border border-[#eaecf2]">
            {[7, 30, 90].map((days) => (
              <button
                key={days}
                onClick={() => onChangeForecastDays && onChangeForecastDays(days)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  forecastDays === days
                    ? 'bg-[#705bd1] text-white shadow-sm'
                    : 'text-[#70768a] hover:text-[#252a41]'
                }`}
              >
                {days} Days
              </button>
            ))}
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="viralGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#705bd1" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#705bd1" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4d91df" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#4d91df" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="conGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#94a3b8" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f5" vertical={false} />
              <XAxis dataKey="date" stroke="#85899b" fontSize={11} tickLine={false} />
              <YAxis
                stroke="#85899b"
                fontSize={11}
                tickLine={false}
                tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-white border border-[#eaecf2] p-3 rounded-xl text-xs shadow-card-hover space-y-1">
                        <p className="font-bold text-[#292e49]">{label}</p>
                        <p className="text-[#705bd1] font-bold">
                          Viral Breakout: {(payload[0]?.value / 1_000_000).toFixed(2)}M
                        </p>
                        <p className="text-[#2563eb] font-semibold">
                          Expected Model: {(payload[1]?.value / 1_000_000).toFixed(2)}M
                        </p>
                        <p className="text-[#85899b]">
                          Conservative: {(payload[2]?.value / 1_000_000).toFixed(2)}M
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                type="monotone"
                dataKey="viral_breakout"
                name="Viral Breakout"
                stroke="#705bd1"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#viralGrad)"
              />
              <Area
                type="monotone"
                dataKey="expected"
                name="Expected Pace"
                stroke="#4d91df"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#expGrad)"
              />
              <Area
                type="monotone"
                dataKey="conservative"
                name="Conservative"
                stroke="#94a3b8"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                fillOpacity={1}
                fill="url(#conGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#f0f1f5] mt-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#705bd1]" />
            <span className="text-[#42475c]">Viral Breakout (High algorithmic distribution)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#4d91df]" />
            <span className="text-[#42475c]">Expected Pace (Standard organic compound)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#94a3b8]" />
            <span className="text-[#85899b]">Conservative Baseline</span>
          </div>
        </div>
      </div>

      {/* Hashtags & Viral Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Hash className="w-5 h-5 text-[#db2777]" />
              <div>
                <h3 className="font-bold text-base text-[#292e49]">
                  Hashtag Viral Index &amp; Velocity
                </h3>
                <p className="text-xs text-[#85899b]">Highest algorithmic acceleration right now</p>
              </div>
            </div>
            <span className="text-xs text-[#db2777] font-bold">Top 6 Tags</span>
          </div>

          <div className="space-y-3">
            {hashtags.map((h) => (
              <div
                key={h.tag}
                className="p-3.5 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] hover:border-[#d6cff7] transition-all flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#fdf2f8] text-[#db2777] font-bold flex items-center justify-center text-sm border border-[#fbcfe8]">
                    #
                  </div>
                  <div>
                    <span className="font-bold text-sm text-[#292e49]">{h.tag}</span>
                    <div className="flex items-center gap-2 text-[10px] text-[#85899b] mt-0.5">
                      <span>{h.category}</span>
                      <span>•</span>
                      <span>{h.posts_count} posts</span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span className="px-2 py-0.5 rounded-md bg-[#e8f8ef] text-[#16965c] text-xs font-bold border border-[#c7edd8] block">
                    {h.velocity}
                  </span>
                  <span className="text-[10px] text-[#85899b] mt-0.5 block">
                    Score: {h.viral_score}/100
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Radar className="w-5 h-5 text-[#2563eb]" />
              <div>
                <h3 className="font-bold text-base text-[#292e49]">
                  Viral Sound &amp; Editing Radar
                </h3>
                <p className="text-xs text-[#85899b]">
                  Curated trending techniques with maximum organic lift
                </p>
              </div>
            </div>
            <span className="text-xs text-[#2563eb] font-bold">Emerging Meta</span>
          </div>

          <div className="space-y-3">
            {viralRadar.map((r, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] hover:border-[#bfdbfe] transition-all space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-md bg-[#eff6ff] text-[#2563eb] text-[10px] font-bold border border-[#bfdbfe]">
                    {r.type}
                  </span>
                  <span className="text-xs font-extrabold text-[#16965c]">
                    {r.potential_reach_multiplier} Reach Multiplier
                  </span>
                </div>

                <h4 className="font-bold text-sm text-[#292e49]">{r.trend_name}</h4>
                <p className="text-xs text-[#70768a] leading-relaxed">{r.vibe_check}</p>

                <div className="flex items-center justify-between pt-2 border-t border-[#eaecf2] text-[11px]">
                  <span className="text-[#85899b]">
                    Status: <strong className="text-[#292e49]">{r.lifecycle}</strong>
                  </span>
                  <div className="flex items-center gap-1">
                    {r.platforms?.map((p) => (
                      <span
                        key={p}
                        className="px-1.5 py-0.5 rounded bg-white border border-[#eaecf2] text-[10px] text-[#42475c]"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
