import React from 'react';
import { Users, MapPin, Clock } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';

export default function AudienceTab({ demographics, overview, growthVelocity = [] }) {
  const ageData = demographics?.age_distribution || [];
  const genderData = demographics?.gender_distribution || [];
  const geoData = demographics?.geographic_locations || [];
  const activePeak = demographics?.active_hours_peak || {};

  const genderColors = ['#705bd1', '#4d91df', '#e9a04c'];

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#eff6ff] text-[#2563eb] border border-[#bfdbfe]">
              <Users className="w-5 h-5" />
            </span>
            <h2 className="font-bold text-2xl text-[#292e49]">
              Audience Demographics &amp; Insights{' '}
              <span className="text-sm font-normal text-[#85899b]">(Module 3)</span>
            </h2>
          </div>
          <p className="text-xs text-[#85899b] mt-1">
            Understand age segments, geographic clusters, active time zones, and follower growth trajectory.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-white border border-[#eaecf2] text-xs font-bold text-[#292e49]">
            Total Followers:{' '}
            <strong className="text-[#705bd1]">
              {overview?.total_followers?.toLocaleString() || '4.68M'}
            </strong>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#e8f8ef] border border-[#c7edd8] text-xs font-bold text-[#16965c]">
            {overview?.monthly_net_gain || '+142,800/mo'}
          </span>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <span className="text-xs font-bold text-[#85899b] uppercase tracking-wider block mb-1">
            Core Demographic
          </span>
          <span className="font-extrabold text-2xl text-[#705bd1] block">18-24 (48%)</span>
          <span className="text-xs text-[#70768a] block mt-1">
            College &amp; Early Career Digital Natives
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <span className="text-xs font-bold text-[#85899b] uppercase tracking-wider block mb-1">
            Audience Retention Rate
          </span>
          <span className="font-extrabold text-2xl text-[#17a36b] block">
            {overview?.retention_rate || '89.4%'}
          </span>
          <span className="text-xs text-[#70768a] block mt-1">
            Unfollow bounce rate below 1.2%
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <span className="text-xs font-bold text-[#85899b] uppercase tracking-wider block mb-1">
            Superfan Loyalty Index
          </span>
          <span className="font-extrabold text-2xl text-[#db2777] block">
            {overview?.superfan_index || '24.6%'}
          </span>
          <span className="text-xs text-[#70768a] block mt-1">
            Engages on at least 3+ platforms
          </span>
        </div>
      </div>

      {/* Age & Gender Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base text-[#292e49]">Age Bracket Distribution</h3>
              <p className="text-xs text-[#85899b]">
                High concentration in 18-24 and 25-34 demographic segments
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-[#f0edff] text-[#705bd1] text-xs font-bold">
              62% Under 25
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f5" vertical={false} />
                <XAxis dataKey="range" stroke="#85899b" fontSize={11} tickLine={false} />
                <YAxis stroke="#85899b" fontSize={11} tickLine={false} unit="%" />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-white border border-[#eaecf2] p-2.5 rounded-xl text-xs shadow-card-hover">
                          <p className="font-bold text-[#292e49]">{data.range} years</p>
                          <p className="text-[#705bd1] font-bold">
                            {data.percentage}% of audience
                          </p>
                          <p className="text-[#85899b] text-[10px]">{data.label}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="percentage" fill="#705bd1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-base text-[#292e49] mb-1">Gender Split Ratio</h3>
            <p className="text-xs text-[#85899b] mb-4">
              Balanced engagement across tech &amp; lifestyle
            </p>

            <div className="h-44 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={genderData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="percentage"
                  >
                    {genderData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={genderColors[index % genderColors.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2 mt-2">
              {genderData.map((g, idx) => (
                <div key={g.gender} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: genderColors[idx % genderColors.length] }}
                    />
                    <span className="text-[#565b70]">{g.gender}</span>
                  </div>
                  <span className="font-bold text-[#292e49]">{g.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Peak Active Hours Heatmap Matrix */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#705bd1]" />
              <h3 className="font-bold text-base text-[#292e49]">
                Peak Audience Activity Heatmap (24x7 Matrix)
              </h3>
            </div>
            <p className="text-xs text-[#85899b]">
              Discover when your followers are actively scrolling and engaging
            </p>
          </div>

          <span className="px-3 py-1 rounded-xl bg-[#fff4df] text-[#b17b20] font-bold text-xs border border-[#f5e5c1]">
            Golden Window: {activePeak?.golden_hour_utc || '18:00 - 22:00 UTC'}
          </span>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="min-w-[600px] space-y-2">
            <div className="grid grid-cols-9 text-[11px] text-[#85899b] font-semibold mb-1 text-center">
              <span className="text-left">Day</span>
              <span>12 AM</span>
              <span>3 AM</span>
              <span>6 AM</span>
              <span>9 AM</span>
              <span>12 PM</span>
              <span>3 PM</span>
              <span>6 PM</span>
              <span>9 PM</span>
            </div>

            {activePeak?.heat_matrix?.map((row) => (
              <div key={row.day} className="grid grid-cols-9 items-center text-xs gap-1.5">
                <span className="font-bold text-[#42475c]">{row.day}</span>
                {row.hours.map((val, idx) => {
                  let bg = 'bg-[#f6f7fb] text-[#85899b]';
                  if (val > 90) bg = 'bg-[#705bd1] text-white font-bold shadow-sm';
                  else if (val > 70) bg = 'bg-[#9b8ae6] text-white font-semibold';
                  else if (val > 45) bg = 'bg-[#ddd5fb] text-[#42475c] font-medium';
                  else if (val > 20) bg = 'bg-[#eeeaff] text-[#70768a]';

                  return (
                    <div
                      key={idx}
                      className={`h-8 rounded-lg flex items-center justify-center text-[10px] transition-all hover:scale-105 cursor-pointer ${bg}`}
                      title={`${row.day}: ${val}% activity`}
                    >
                      {val}%
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#85899b] pt-4 border-t border-[#f0f1f5] mt-4">
          <span>
            Best Posting Days:{' '}
            <strong className="text-[#705bd1]">
              {activePeak?.best_posting_day || 'Thursday & Sunday'}
            </strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#f6f7fb] border border-[#dfe2eb]" /> Low
            <span className="w-3 h-3 rounded bg-[#ddd5fb] ml-2" /> Moderate
            <span className="w-3 h-3 rounded bg-[#705bd1] ml-2" /> Peak Activity
          </span>
        </div>
      </div>

      {/* Top Geographic Clusters */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex items-center gap-2 mb-4">
          <MapPin className="w-5 h-5 text-[#db2777]" />
          <div>
            <h3 className="font-bold text-base text-[#292e49]">Top Geographic Clusters</h3>
            <p className="text-xs text-[#85899b]">Audience distribution across global markets</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {geoData.map((g) => (
            <div key={g.country} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-[#292e49] font-medium">
                  <span className="text-base">{g.flag}</span>
                  {g.country}
                </span>
                <span className="font-bold text-[#705bd1]">{g.percentage}%</span>
              </div>
              <div className="w-full bg-[#f0f1f5] h-2 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-[#705bd1] to-[#4d91df] h-full rounded-full"
                  style={{ width: `${g.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 12-Month Growth Velocity */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-base text-[#292e49]">
              12-Month Follower Growth Velocity
            </h3>
            <p className="text-xs text-[#85899b]">
              Cumulative followers trajectory across YouTube, TikTok, IG &amp; X
            </p>
          </div>
          <span className="text-xs font-bold text-[#17a36b]">+160% Annualized Velocity</span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={growthVelocity} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f5" vertical={false} />
              <XAxis dataKey="month" stroke="#85899b" fontSize={11} tickLine={false} />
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
                      <div className="bg-white border border-[#eaecf2] p-2.5 rounded-xl text-xs shadow-card-hover">
                        <p className="font-bold text-[#292e49]">{label}</p>
                        <p className="text-[#705bd1] font-bold">
                          Followers: {(payload[0]?.value / 1_000_000).toFixed(2)}M
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line
                type="monotone"
                dataKey="followers"
                stroke="#705bd1"
                strokeWidth={3}
                dot={{ r: 4, fill: '#705bd1', strokeWidth: 2, stroke: '#ffffff' }}
                activeDot={{ r: 6, fill: '#17a36b' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
