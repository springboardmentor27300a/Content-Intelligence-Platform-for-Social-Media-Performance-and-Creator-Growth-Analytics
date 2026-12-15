import React, { useState, useMemo } from 'react';
import {
  Eye,
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  Clock,
  Radio,
  Flame,
  TrendingUp,
  Sparkles,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import KpiCard from '../components/KpiCard';

export default function OverviewTab({
  kpis,
  timeline = [],
  timelineDays = 30,
  onChangeTimelineDays,
  timelineLoading = false,
  platforms = [],
  realtimePulse,
  videoAnalysis = null,
  onNavigateTab,
  user,
}) {
  const [chartMetric, setChartMetric] = useState('views');
  const [compareIdxA, setCompareIdxA] = useState(0);
  const [compareIdxB, setCompareIdxB] = useState(1);

  const allVideos = videoAnalysis?.all_videos || videoAnalysis?.videos || [];
  const videoA = allVideos[compareIdxA] || allVideos[0] || null;
  const videoB = allVideos[compareIdxB] || allVideos[1] || allVideos[0] || null;
  const dayBreakdown = videoAnalysis?.day_breakdown || [];

  const displayName = user?.name || user?.username || 'Creator';

  const summaryStats = useMemo(() => {
    if (!timeline.length) {
      return { totalViews: 0, avgEngagement: '0.0', peakDate: '—', peakViews: 0 };
    }
    let totalViews = 0;
    let totalEng = 0;
    let peak = timeline[0];
    for (const item of timeline) {
      totalViews += item.views || 0;
      totalEng += item.engagement_rate || 0;
      if ((item.views || 0) > (peak.views || 0)) {
        peak = item;
      }
    }
    return {
      totalViews,
      avgEngagement: (totalEng / timeline.length).toFixed(1),
      peakDate: peak.date,
      peakViews: peak.views || 0,
    };
  }, [timeline]);

  const customTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const point = payload[0]?.payload;
      return (
        <div className="bg-white border border-[#eaecf2] p-3 rounded-xl shadow-card-hover text-xs space-y-1">
          <p className="font-bold text-[#292e49]">{point?.full_date || label}</p>
          <p className="text-[#705bd1] font-semibold">
            Views: {(point?.views || 0).toLocaleString()}
          </p>
          <p className="text-[#db2777] font-semibold">
            Engagement: {point?.engagement_rate}%
          </p>
          <p className="text-[#16965c] font-semibold">
            New Followers: +{(point?.new_followers || 0).toLocaleString()}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-7">
      {/* Signature Dark Command Banner */}
      <div className="relative rounded-2xl p-6 sm:p-8 bg-gradient-to-br from-[#09152b] via-[#11254a] to-[#1e3a8a] text-white shadow-xl overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-white/10 text-[#38bdf8] text-xs font-bold border border-white/15 flex items-center gap-1.5 backdrop-blur-sm">
                <Flame className="w-3.5 h-3.5 text-[#38bdf8]" />
                {videoAnalysis?.has_videos ? `LIVE CHANNEL: ${videoAnalysis.handle}` : 'CREATORIQ TELEMETRY'}
              </span>
              <span className="px-3 py-1 rounded-full bg-[#10b981]/20 text-[#6ee7b7] text-xs font-bold border border-[#10b981]/30">
                {kpis?.total_followers?.display || '0'} Subscribers
              </span>
              <span className="px-3 py-1 rounded-full bg-[#ec4899]/20 text-[#f9a8d4] text-xs font-bold border border-[#ec4899]/30">
                {kpis?.engagement_rate?.display || '0%'} Avg Engagement
              </span>
              {videoAnalysis?.totals?.like_comment_ratio > 0 && (
                <span className="px-3 py-1 rounded-full bg-white/10 text-white text-xs font-bold border border-white/15">
                  {videoAnalysis.totals.like_comment_ratio}x Like/Comment Ratio
                </span>
              )}
            </div>

            <h1 className="font-extrabold text-2xl sm:text-3xl text-white tracking-tight leading-tight">
              Welcome, <span className="text-[#38bdf8]">{displayName}</span>
            </h1>
            <p className="text-slate-300 text-sm mt-2 leading-relaxed">
              100% real-time YouTube video performance, upload-day reach intelligence, head-to-head
              video comparison, and sponsorship tracking.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full lg:w-auto">
            <button
              onClick={() => onNavigateTab('reports')}
              className="flex-1 sm:flex-initial px-5 py-3 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <span>Reports &amp; Export</span>
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigateTab('social')}
              className="flex-1 sm:flex-initial px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-xs transition-all flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4 text-[#38bdf8]" />
              <span>Manage Handles</span>
            </button>
          </div>
        </div>
      </div>

      {/* 8 Core KPI Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#705bd1]" />
            <h2 className="font-bold text-lg text-[#292e49]">Core Performance Metrics</h2>
          </div>
          <span className="text-xs text-[#85899b]">Live multi-platform telemetry</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="Channel Total Views"
            value={kpis?.views?.display || '0'}
            change={kpis?.views?.change || 'Not Linked'}
            badge={kpis?.views?.badge || 'Link Handle'}
            icon={Eye}
            accentColor="purple"
          />
          <KpiCard
            title="Last 5 Videos Reach"
            value={kpis?.reach?.display || '0'}
            change={kpis?.reach?.change || '—'}
            badge={kpis?.reach?.badge || 'Recent 5 Videos'}
            icon={Radio}
            accentColor="cyan"
          />
          <KpiCard
            title="Avg Engagement Rate"
            value={kpis?.engagement_rate?.display || '0%'}
            change={kpis?.engagement_rate?.change || '—'}
            badge={kpis?.engagement_rate?.badge || 'Real Likes+Comments'}
            icon={TrendingUp}
            accentColor="lime"
          />
          <KpiCard
            title="Subscribers / Followers"
            value={kpis?.total_followers?.display || '0'}
            change={kpis?.total_followers?.change || '—'}
            badge={kpis?.total_followers?.badge || 'Linked Accounts'}
            icon={Clock}
            accentColor="yellow"
          />
          <KpiCard
            title="Total Likes (5 Videos)"
            value={kpis?.likes?.display || '0'}
            change={kpis?.likes?.change || '—'}
            badge={kpis?.likes?.badge || 'Real Video Likes'}
            icon={Heart}
            accentColor="pink"
          />
          <KpiCard
            title="Total Comments (5 Videos)"
            value={kpis?.comments?.display || '0'}
            change={kpis?.comments?.change || '—'}
            badge={kpis?.comments?.badge || 'Audience Buzz'}
            icon={MessageCircle}
            accentColor="purple"
          />
          <KpiCard
            title="Analyzed Videos"
            value={kpis?.shares?.display || '0 Videos'}
            change={kpis?.shares?.change || '—'}
            badge={kpis?.shares?.badge || 'YouTube Uploads'}
            icon={Share2}
            accentColor="lime"
          />
          <KpiCard
            title="5-Video Views Total"
            value={kpis?.saves?.display || '0'}
            change={kpis?.saves?.change || '—'}
            badge={kpis?.saves?.badge || 'Recent 5 Reach'}
            icon={Bookmark}
            accentColor="cyan"
          />
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#705bd1]" />
                <h3 className="font-bold text-base text-[#292e49]">
                  {timelineDays}-Day Growth &amp; Performance Curve
                </h3>
              </div>
              <p className="text-xs text-[#85899b] mt-0.5">
                Switch between 7 Days, 30 Days, and 90 Days across all connected platforms
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* 7D / 30D / 90D Range Filter */}
              <div className="flex items-center gap-1 bg-[#f6f7fb] p-1 rounded-xl border border-[#eaecf2]">
                {[7, 30, 90].map((days) => (
                  <button
                    key={days}
                    onClick={() => onChangeTimelineDays && onChangeTimelineDays(days)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      timelineDays === days
                        ? 'bg-white text-[#705bd1] shadow-sm border border-[#ddd5fb]'
                        : 'text-[#70768a] hover:text-[#252a41]'
                    }`}
                  >
                    {days} Days
                  </button>
                ))}
              </div>

              {/* Metric Toggle */}
              <div className="flex items-center gap-1 bg-[#f6f7fb] p-1 rounded-xl border border-[#eaecf2]">
                <button
                  onClick={() => setChartMetric('views')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    chartMetric === 'views'
                      ? 'bg-[#705bd1] text-white shadow-sm'
                      : 'text-[#70768a] hover:text-[#252a41]'
                  }`}
                >
                  Views
                </button>
                <button
                  onClick={() => setChartMetric('engagement')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    chartMetric === 'engagement'
                      ? 'bg-[#db2777] text-white shadow-sm'
                      : 'text-[#70768a] hover:text-[#252a41]'
                  }`}
                >
                  Engagement %
                </button>
              </div>
            </div>
          </div>

          <div className={`h-72 w-full transition-opacity ${timelineLoading ? 'opacity-50' : 'opacity-100'}`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="viewsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#705bd1" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#705bd1" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="engGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#db2777" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#db2777" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f5" vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke="#85899b"
                  fontSize={11}
                  tickLine={false}
                  interval={timelineDays === 90 ? 9 : timelineDays === 30 ? 4 : 0}
                />
                <YAxis
                  stroke="#85899b"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(v) =>
                    chartMetric === 'views'
                      ? v >= 1000
                        ? `${(v / 1000).toFixed(0)}k`
                        : v
                      : `${v}%`
                  }
                />
                <Tooltip content={customTooltip} />
                {chartMetric === 'views' ? (
                  <Area
                    type="monotone"
                    dataKey="views"
                    stroke="#705bd1"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#viewsGradient)"
                  />
                ) : (
                  <Area
                    type="monotone"
                    dataKey="engagement_rate"
                    stroke="#db2777"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#engGradient)"
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#85899b] pt-4 border-t border-[#f0f1f5] mt-2">
            <span>
              Peak Day ({timelineDays}d):{' '}
              <strong className="text-[#17a36b]">
                {summaryStats.peakDate} (+{summaryStats.peakViews.toLocaleString()} views)
              </strong>
            </span>
            <span>
              Period Total:{' '}
              <strong className="text-[#705bd1]">
                {summaryStats.totalViews.toLocaleString()} views • {summaryStats.avgEngagement}% avg eng
              </strong>
            </span>
          </div>
        </div>

        {/* Real-Time Top Video & Peak Reach Time */}
        <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Radio className="w-5 h-5 text-[#705bd1]" />
                <h3 className="font-bold text-base text-[#292e49]">Peak Reach &amp; Top Video</h3>
              </div>
              <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-[#e8f8ef] text-[#16965c] border border-[#c7edd8]">
                {videoAnalysis?.has_videos ? 'LIVE' : 'WAITING'}
              </span>
            </div>

            <div className="bg-[#f8f9fc] rounded-2xl p-4 border border-[#eaecf2] mb-4">
              <span className="text-xs text-[#85899b] font-medium">Top Performing Video Views</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-extrabold text-3xl text-[#17a36b]">
                  {realtimePulse?.views_last_hour ? realtimePulse.views_last_hour.toLocaleString('en-IN') : '0'}
                </span>
                <span className="text-xs text-[#705bd1] font-bold">
                  {realtimePulse?.spike_multiplier || '—'}
                </span>
              </div>
              <p className="text-[11px] text-[#70768a] mt-2 line-clamp-1">
                Video: {realtimePulse?.current_viral_content || 'Link your handle in Social Sync Hub'}
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#70768a]">Top Video Likes</span>
                <span className="font-bold text-[#292e49]">
                  {(realtimePulse?.active_viewers_now || 0).toLocaleString('en-IN')} likes
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-[#70768a]">Best Upload / Reach Time</span>
                <span className="font-bold text-[#db2777]">
                  {realtimePulse?.peak_hour || 'Link handle to detect'}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#f0f1f5] mt-6">
            <button
              onClick={() => onNavigateTab('social')}
              className="w-full py-2.5 rounded-xl bg-[#f0edff] hover:bg-[#e5dffb] text-[#705bd1] font-semibold text-xs border border-[#ddd5fb] transition-all flex items-center justify-center gap-1.5"
            >
              <span>Manage / Link Handle</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Live 5-Video Analysis Section */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-bold text-base text-[#292e49]">
              Recent 5 Videos — Live Performance &amp; Reach Time
            </h3>
            <p className="text-xs text-[#85899b]">
              {videoAnalysis?.has_videos
                ? `Showing real-time analytics for ${videoAnalysis.handle}'s latest 5 uploads`
                : 'Link your YouTube handle in Social Sync Hub to load your 5-video live analysis.'}
            </p>
          </div>
          {videoAnalysis?.peak_reach && (
            <span className="px-3 py-1.5 rounded-xl bg-[#e8f8ef] text-[#16965c] border border-[#c7edd8] text-xs font-bold">
              Peak Reach: {videoAnalysis.peak_reach.best_time} ({videoAnalysis.peak_reach.best_day})
            </span>
          )}
        </div>

        {!videoAnalysis?.has_videos ? (
          <div className="p-6 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] text-center space-y-2">
            <p className="text-xs text-[#70768a]">
              No videos loaded yet. Go to <strong>Social Sync Hub</strong> and click <strong>Set Handle</strong> on YouTube!
            </p>
            <button
              onClick={() => onNavigateTab('social')}
              className="px-4 py-2 rounded-xl bg-[#705bd1] text-white text-xs font-semibold"
            >
              Open Social Sync Hub
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {videoAnalysis.videos.map((v) => (
              <a
                key={v.id}
                href={v.url}
                target="_blank"
                rel="noreferrer"
                className="group rounded-xl border border-[#eaecf2] hover:border-[#705bd1] overflow-hidden bg-[#fafbfd] transition-all flex flex-col justify-between"
              >
                <div>
                  {v.thumbnail && (
                    <img src={v.thumbnail} alt={v.title} className="w-full h-28 object-cover" />
                  )}
                  <div className="p-3">
                    <h4 className="font-bold text-xs text-[#292e49] line-clamp-2 group-hover:text-[#705bd1]">
                      {v.title}
                    </h4>
                    <span className="text-[10px] text-[#85899b] block mt-1">
                      {v.published_date} • {v.published_time}
                    </span>
                  </div>
                </div>
                <div className="px-3 pb-3 pt-2 border-t border-[#f0f1f5] text-[11px] space-y-1 text-[#42475c]">
                  <div className="flex justify-between">
                    <span>Views:</span>
                    <strong>{(v.views || 0).toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Likes:</span>
                    <strong className="text-[#db2777]">{(v.likes || 0).toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Comments:</span>
                    <strong className="text-[#705bd1]">{(v.comments || 0).toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Engagement:</span>
                    <strong className="text-[#16965c]">{v.engagement_rate}%</strong>
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>

      {/* 3 Extra Real-Data Analytics Panels (Day-of-Week + Engagement + Video Comparator) */}
      {videoAnalysis?.has_videos && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Upload Day-of-Week Performance */}
            <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
              <div className="mb-4">
                <h3 className="font-bold text-base text-[#292e49]">
                  Best Upload Day Analysis (Real Avg Views)
                </h3>
                <p className="text-xs text-[#85899b]">
                  Calculated from {allVideos.length} real uploaded videos on {videoAnalysis.handle}
                </p>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dayBreakdown} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f5" vertical={false} />
                    <XAxis dataKey="day" stroke="#85899b" fontSize={11} tickLine={false} />
                    <YAxis
                      stroke="#85899b"
                      fontSize={11}
                      tickLine={false}
                      tickFormatter={(v) =>
                        v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : `${(v / 1000).toFixed(0)}k`
                      }
                    />
                    <Tooltip
                      formatter={(val) => [Number(val).toLocaleString('en-IN'), 'Avg Views']}
                    />
                    <Bar dataKey="avg_views" fill="#0ea5e9" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Likes vs Comments Audience Interaction */}
            <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-base text-[#292e49]">
                    Audience Interaction (Likes vs Comments)
                  </h3>
                  <p className="text-xs text-[#85899b]">
                    Real community engagement across your latest 5 videos
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#fdf2f8] text-[#db2777] text-[11px] font-bold">
                  {videoAnalysis.totals?.like_comment_ratio || 0}x Ratio
                </span>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={videoAnalysis.videos.map((v, idx) => ({
                      name: `Vid ${idx + 1}`,
                      likes: v.likes,
                      comments: v.comments,
                    }))}
                    margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f5" vertical={false} />
                    <XAxis dataKey="name" stroke="#85899b" fontSize={11} tickLine={false} />
                    <YAxis
                      stroke="#85899b"
                      fontSize={11}
                      tickLine={false}
                      tickFormatter={(v) =>
                        v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : `${(v / 1000).toFixed(0)}k`
                      }
                    />
                    <Tooltip formatter={(val) => Number(val).toLocaleString('en-IN')} />
                    <Bar dataKey="likes" name="Likes" fill="#db2777" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="comments" name="Comments" fill="#705bd1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Interactive Head-to-Head Real Video Comparator */}
          {allVideos.length >= 2 && videoA && videoB && (
            <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-base text-[#292e49]">
                    Head-to-Head Real Video Comparator
                  </h3>
                  <p className="text-xs text-[#85899b]">
                    Compare any two real videos from your channel side-by-side
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#e8f8ef] text-[#16965c] text-xs font-bold">
                  Winner: {(videoA.views >= videoB.views ? videoA.title : videoB.title).slice(0, 32)}...
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] space-y-3">
                  <label className="text-[11px] font-bold uppercase text-[#0284c7] block">
                    Video A
                  </label>
                  <select
                    value={compareIdxA}
                    onChange={(e) => setCompareIdxA(Number(e.target.value))}
                    className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs font-semibold text-[#292e49]"
                  >
                    {allVideos.map((v, idx) => (
                      <option key={v.id} value={idx}>
                        #{idx + 1}: {v.title}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                    <div>
                      <span className="text-[#85899b] block">Views</span>
                      <strong className="text-[#292e49]">{(videoA.views || 0).toLocaleString('en-IN')}</strong>
                    </div>
                    <div>
                      <span className="text-[#85899b] block">Likes</span>
                      <strong className="text-[#db2777]">{(videoA.likes || 0).toLocaleString('en-IN')}</strong>
                    </div>
                    <div>
                      <span className="text-[#85899b] block">Eng %</span>
                      <strong className="text-[#16965c]">{videoA.engagement_rate}%</strong>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] space-y-3">
                  <label className="text-[11px] font-bold uppercase text-[#705bd1] block">
                    Video B
                  </label>
                  <select
                    value={compareIdxB}
                    onChange={(e) => setCompareIdxB(Number(e.target.value))}
                    className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs font-semibold text-[#292e49]"
                  >
                    {allVideos.map((v, idx) => (
                      <option key={v.id} value={idx}>
                        #{idx + 1}: {v.title}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                    <div>
                      <span className="text-[#85899b] block">Views</span>
                      <strong className="text-[#292e49]">{(videoB.views || 0).toLocaleString('en-IN')}</strong>
                    </div>
                    <div>
                      <span className="text-[#85899b] block">Likes</span>
                      <strong className="text-[#db2777]">{(videoB.likes || 0).toLocaleString('en-IN')}</strong>
                    </div>
                    <div>
                      <span className="text-[#85899b] block">Eng %</span>
                      <strong className="text-[#16965c]">{videoB.engagement_rate}%</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Live Platforms Quick Strip */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-bold text-base text-[#292e49]">
              Live Platform Reach Distribution
            </h3>
            <p className="text-xs text-[#85899b]">
              Approved &amp; live APIs:{' '}
              {platforms
                .filter((p) => p.is_live || (p.unlocked !== false && p.connected))
                .map((p) => p.platform)
                .join(', ') || 'None'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigateTab('billing')}
              className="text-xs text-[#16965c] font-semibold hover:underline"
            >
              + Pay to Unlock APIs
            </button>
            <button
              onClick={() => onNavigateTab('social')}
              className="text-xs text-[#705bd1] font-semibold hover:underline flex items-center gap-1"
            >
              Live API Status <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {platforms.filter((p) => p.is_live || (p.unlocked !== false && p.connected)).length === 0 ? (
          <div className="p-5 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] text-center">
            <p className="text-xs text-[#70768a]">
              No live platform APIs approved yet. Request an API plan in{' '}
              <button
                onClick={() => onNavigateTab('billing')}
                className="text-[#705bd1] font-bold hover:underline"
              >
                API Plans &amp; Billing
              </button>{' '}
              and wait for Administrator approval.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {platforms
              .filter((p) => p.is_live || (p.unlocked !== false && p.connected))
              .map((p) => (
                <div
                  key={p.platform}
                  className="p-3.5 rounded-2xl border bg-[#f8f9fc] border-[#eaecf2] hover:border-[#d6cff7] text-center transition-all"
                >
                  <span className="text-xs font-bold text-[#292e49] block truncate">
                    {p.platform}
                  </span>
                  <span className="font-extrabold text-sm text-[#705bd1] mt-1 block">
                    {(p.followers_count / 1000).toFixed(0)}K
                  </span>
                  <span className="text-[10px] text-[#17a36b] font-semibold block mt-0.5">
                    Live • {p.growth_rate_30d}
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
