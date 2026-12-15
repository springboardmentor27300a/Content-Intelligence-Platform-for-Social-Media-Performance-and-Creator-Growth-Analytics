import React, { useState } from 'react';
import {
  Flame,
  Clock,
  Sparkles,
  ArrowLeftRight,
  Plus,
  Search,
  Trophy,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function ContentStudioTab({
  contents = [],
  onCompare,
  topPerforming,
  onCreateContent,
}) {
  const [selectedPlatform, setSelectedPlatform] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [compareId1, setCompareId1] = useState(contents[0]?.id || '');
  const [compareId2, setCompareId2] = useState(contents[1]?.id || '');
  const [comparisonResult, setComparisonResult] = useState(null);
  const [isComparing, setIsComparing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newPlatform, setNewPlatform] = useState('TikTok');
  const [newType, setNewType] = useState('Short');
  const [newViews, setNewViews] = useState(150000);

  const platforms = ['All', 'YouTube', 'TikTok', 'Instagram', 'X (Twitter)', 'LinkedIn'];

  const filteredContents = contents.filter((c) => {
    const matchPlatform =
      selectedPlatform === 'All' ||
      c.platform.toLowerCase() === selectedPlatform.toLowerCase();
    const matchSearch =
      !searchQuery ||
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.hashtags?.some((h) => h.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchPlatform && matchSearch;
  });

  const handleRunComparison = async () => {
    const id1 = compareId1 || contents[0]?.id;
    const id2 = compareId2 || contents[1]?.id;
    if (!id1 || !id2) return;
    setIsComparing(true);
    try {
      const res = await onCompare(id1, id2);
      setComparisonResult(res);
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
      });
    } catch (e) {
      console.error(e);
    } finally {
      setIsComparing(false);
    }
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newTitle) return;
    const parsedViews = parseInt(newViews, 10) || 150000;
    onCreateContent({
      title: newTitle,
      platform: newPlatform,
      content_type: newType,
      status: 'Trending',
      hook_score: 92,
      metrics: {
        views: parsedViews,
        likes: Math.round(parsedViews * 0.1),
        comments: Math.round(parsedViews * 0.012),
        shares: Math.round(parsedViews * 0.025),
        saves: Math.round(parsedViews * 0.035),
        watch_time_hours: Math.round(parsedViews * 0.01),
        reach: Math.round(parsedViews * 1.25),
        engagement_rate: 11.2,
      },
      hashtags: ['#NewDrop', '#CreatorDashboard', '#Trending'],
    });
    setNewTitle('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#fdf2f8] text-[#db2777] border border-[#fbcfe8]">
              <Flame className="w-5 h-5" />
            </span>
            <h2 className="font-bold text-2xl text-[#292e49]">
              Content Performance Studio{' '}
              <span className="text-sm font-normal text-[#85899b]">(Module 2)</span>
            </h2>
          </div>
          <p className="text-xs text-[#85899b] mt-1">
            Track views, retention hooks, engagement rates, and run side-by-side post comparisons.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs shadow-brand-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Log New Content Drop</span>
        </button>
      </div>

      {/* Top-Performing Leaderboard Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="flex items-center gap-2 text-xs font-bold text-[#db2777] mb-2">
            <Trophy className="w-4 h-4" />
            <span>#1 VIRAL LEADER (ALL TIME)</span>
          </div>
          <h4 className="font-bold text-sm text-[#292e49] line-clamp-2">
            {topPerforming?.viral_leader?.title || 'POV: Tokyo Aesthetic Cafe'}
          </h4>
          <div className="flex items-center justify-between mt-3 text-xs">
            <span className="font-extrabold text-[#705bd1] text-lg">
              {((topPerforming?.viral_leader?.metrics?.views || 2400000) / 1_000_000).toFixed(2)}M Views
            </span>
            <span className="px-2 py-0.5 rounded-md bg-[#fdf2f8] text-[#db2777] font-bold border border-[#fbcfe8]">
              {topPerforming?.viral_leader?.metrics?.engagement_rate || 12.4}% Eng.
            </span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="flex items-center gap-2 text-xs font-bold text-[#16965c] mb-2">
            <Sparkles className="w-4 h-4" />
            <span>HIGHEST ENGAGEMENT RATE</span>
          </div>
          <h4 className="font-bold text-sm text-[#292e49] line-clamp-2">
            {topPerforming?.highest_engagement?.title || 'I Lived on $1 AI Gadgets'}
          </h4>
          <div className="flex items-center justify-between mt-3 text-xs">
            <span className="font-extrabold text-[#16965c] text-lg">
              {topPerforming?.highest_engagement?.metrics?.engagement_rate || 14.1}% Rate
            </span>
            <span className="px-2 py-0.5 rounded-md bg-[#e8f8ef] text-[#16965c] font-bold border border-[#c7edd8]">
              {topPerforming?.highest_engagement?.platform || 'YouTube'}
            </span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="flex items-center gap-2 text-xs font-bold text-[#2563eb] mb-2">
            <Clock className="w-4 h-4" />
            <span>RETENTION &amp; WATCH TIME KING</span>
          </div>
          <h4 className="font-bold text-sm text-[#292e49] line-clamp-2">
            {topPerforming?.highest_retention?.title || 'Desk Setup 2026 Studio'}
          </h4>
          <div className="flex items-center justify-between mt-3 text-xs">
            <span className="font-extrabold text-[#2563eb] text-lg">
              {(topPerforming?.highest_retention?.metrics?.watch_time_hours || 28400).toLocaleString()}h
            </span>
            <span className="px-2 py-0.5 rounded-md bg-[#eff6ff] text-[#2563eb] font-bold border border-[#bfdbfe]">
              Hook Score: {topPerforming?.highest_retention?.hook_score || 94}/100
            </span>
          </div>
        </div>
      </div>

      {/* Side-by-Side Content Comparison Engine */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <ArrowLeftRight className="w-5 h-5 text-[#705bd1]" />
            <div>
              <h3 className="font-bold text-lg text-[#292e49]">
                Content A/B Battle &amp; Comparison Studio
              </h3>
              <p className="text-xs text-[#85899b]">
                Directly benchmark two posts to diagnose algorithm hook differentials
              </p>
            </div>
          </div>
          <button
            onClick={handleRunComparison}
            disabled={isComparing}
            className="px-4 py-2 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs transition-all"
          >
            {isComparing ? 'Analyzing...' : 'Compare Posts'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#42475c] mb-1">
              Select Content A
            </label>
            <select
              value={compareId1 || contents[0]?.id || ''}
              onChange={(e) => setCompareId1(e.target.value)}
              className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
            >
              {contents.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.platform}] {c.title.substring(0, 48)}...
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#42475c] mb-1">
              Select Content B
            </label>
            <select
              value={compareId2 || contents[1]?.id || ''}
              onChange={(e) => setCompareId2(e.target.value)}
              className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
            >
              {contents.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.platform}] {c.title.substring(0, 48)}...
                </option>
              ))}
            </select>
          </div>
        </div>

        {comparisonResult && (
          <div className="mt-6 p-5 rounded-2xl bg-[#f8f9fc] border border-[#ddd5fb]">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-2.5 py-0.5 rounded-md bg-[#f0edff] text-[#705bd1] font-bold text-xs border border-[#ddd5fb]">
                AI VIRAL VERDICT
              </span>
              <span className="text-xs text-[#292e49] font-semibold">
                {comparisonResult.comparison.genz_verdict}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center pt-3 border-t border-[#eaecf2]">
              <div className="p-2.5 rounded-xl bg-white border border-[#eaecf2]">
                <span className="text-[10px] text-[#85899b] block">Views Differential</span>
                <span className="font-extrabold text-xs text-[#16965c] mt-0.5 block">
                  {comparisonResult.comparison.views_diff > 0 ? '+' : ''}
                  {comparisonResult.comparison.views_diff.toLocaleString()}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-[#eaecf2]">
                <span className="text-[10px] text-[#85899b] block">Engagement Gap</span>
                <span className="font-extrabold text-xs text-[#db2777] mt-0.5 block">
                  {comparisonResult.comparison.engagement_rate_diff > 0 ? '+' : ''}
                  {comparisonResult.comparison.engagement_rate_diff}%
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-[#eaecf2]">
                <span className="text-[10px] text-[#85899b] block">Shares Multiplier</span>
                <span className="font-extrabold text-xs text-[#2563eb] mt-0.5 block">
                  {comparisonResult.comparison.shares_ratio}x
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-[#eaecf2]">
                <span className="text-[10px] text-[#85899b] block">Saves Multiplier</span>
                <span className="font-extrabold text-xs text-[#705bd1] mt-0.5 block">
                  {comparisonResult.comparison.saves_ratio}x
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {platforms.map((p) => (
            <button
              key={p}
              onClick={() => setSelectedPlatform(p)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                selectedPlatform === p
                  ? 'bg-[#705bd1] text-white shadow-sm'
                  : 'bg-white text-[#70768a] hover:text-[#252a41] border border-[#eaecf2]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-[#85899b] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search titles or #hashtags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-[#dfe2eb] rounded-xl pl-9 pr-3 py-2 text-xs text-[#252a41] placeholder-[#9297a7] focus:outline-none focus:border-[#705bd1]"
          />
        </div>
      </div>

      {/* Content Feed Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredContents.map((c) => (
          <div
            key={c.id}
            className="bg-white rounded-2xl border border-[#eaecf2] shadow-card-soft overflow-hidden group hover:border-[#d6cff7] hover:shadow-card-hover transition-all hover:-translate-y-0.5"
          >
            <div className="relative h-44 w-full overflow-hidden bg-[#f0f1f5]">
              <img
                src={c.thumbnail}
                alt={c.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#252a41]/80 via-[#252a41]/15 to-transparent" />

              <div className="absolute top-3 left-3 flex items-center gap-1.5">
                <span className="px-2.5 py-1 rounded-lg bg-white/95 text-[10px] font-bold text-[#292e49]">
                  {c.platform}
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-[#f0edff] text-[#705bd1] text-[10px] font-bold">
                  {c.content_type}
                </span>
              </div>

              <div className="absolute top-3 right-3">
                <span
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                    c.status === 'Viral'
                      ? 'bg-[#db2777] text-white'
                      : c.status === 'Trending'
                      ? 'bg-[#17a36b] text-white'
                      : 'bg-white/90 text-[#42475c]'
                  }`}
                >
                  {c.status}
                </span>
              </div>

              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs">
                <span className="text-white font-extrabold text-base">
                  {c.metrics.views.toLocaleString()} Views
                </span>
                <span className="text-[#292e49] font-bold bg-white/95 px-2 py-0.5 rounded-md">
                  {c.metrics.engagement_rate}% Eng
                </span>
              </div>
            </div>

            <div className="p-5">
              <h4 className="font-bold text-sm text-[#292e49] line-clamp-2 leading-snug">
                {c.title}
              </h4>

              <div className="grid grid-cols-4 gap-2 text-center py-3 my-3 border-y border-[#f0f1f5] text-[11px]">
                <div>
                  <span className="text-[#85899b] block">Likes</span>
                  <span className="font-bold text-[#292e49]">
                    {(c.metrics.likes / 1000).toFixed(1)}k
                  </span>
                </div>
                <div>
                  <span className="text-[#85899b] block">Shares</span>
                  <span className="font-bold text-[#16965c]">
                    {(c.metrics.shares / 1000).toFixed(1)}k
                  </span>
                </div>
                <div>
                  <span className="text-[#85899b] block">Saves</span>
                  <span className="font-bold text-[#2563eb]">
                    {(c.metrics.saves / 1000).toFixed(1)}k
                  </span>
                </div>
                <div>
                  <span className="text-[#85899b] block">Watch</span>
                  <span className="font-bold text-[#705bd1]">
                    {Math.round(c.metrics.watch_time_hours)}h
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {c.hashtags?.map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-[#f6f7fb] text-[#70768a]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#85899b]">3-Sec Hook Retention Score</span>
                  <span className="font-bold text-[#705bd1]">{c.hook_score || 85}/100</span>
                </div>
                <div className="w-full bg-[#f0f1f5] h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-[#705bd1] to-[#4d91df] h-full rounded-full"
                    style={{ width: `${c.hook_score || 85}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add New Content Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-[#252a41]/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-[#eaecf2] rounded-2xl p-6 shadow-2xl">
            <h3 className="font-bold text-lg text-[#292e49] mb-1">Log New Content Drop</h3>
            <p className="text-xs text-[#85899b] mb-4">
              Simulate tracking a new short, reel, or video
            </p>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#42475c] mb-1">
                  Content Title / Hook
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. My Secret 3-Step Editing Formula..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#42475c] mb-1">
                    Platform
                  </label>
                  <select
                    value={newPlatform}
                    onChange={(e) => setNewPlatform(e.target.value)}
                    className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
                  >
                    <option value="TikTok">TikTok</option>
                    <option value="YouTube">YouTube</option>
                    <option value="Instagram">Instagram</option>
                    <option value="X (Twitter)">X (Twitter)</option>
                    <option value="LinkedIn">LinkedIn</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#42475c] mb-1">
                    Format Type
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
                  >
                    <option value="Short">Short</option>
                    <option value="Reel">Reel</option>
                    <option value="Video">Video</option>
                    <option value="Thread">Thread</option>
                    <option value="Post">Post</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#42475c] mb-1">
                  Estimated / Initial Views
                </label>
                <input
                  type="number"
                  value={newViews}
                  onChange={(e) => setNewViews(e.target.value)}
                  className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#eaecf2]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#f6f7fb] text-[#70768a] text-xs font-semibold hover:text-[#252a41]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs"
                >
                  Add Drop
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
