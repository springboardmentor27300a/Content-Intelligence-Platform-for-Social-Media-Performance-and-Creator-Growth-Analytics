import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useFilters } from '../components/layout/AppShell';
import {
  ArrowUpDown,
  ExternalLink,
  CheckSquare,
  Square,
  BarChart2
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import EngagementChart from '../components/dashboard/EngagementChart';

export default function ContentAnalyticsPage() {
  const { platform, range } = useFilters();

  const [overview, setOverview] = useState(null);
  const [posts, setPosts] = useState([]);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter & Search states
  const [selectedType, setSelectedType] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState('views');
  const [sortAsc, setSortAsc] = useState(false);

  // Content Comparison selection (post IDs)
  const [selectedPostIds, setSelectedPostIds] = useState([]);
  const [comparisonData, setComparisonData] = useState(null);
  const [comparingLoading, setComparingLoading] = useState(false);

  const fetchContentData = async () => {
    try {
      setLoading(true);
      const [overviewRes, postsRes, trendsRes] = await Promise.all([
        api.get(`/analytics/content/overview?platform=${platform}&range=${range}`),
        api.get(`/analytics/content/posts?platform=${platform}&limit=50`),
        api.get(`/analytics/content/trends?platform=${platform}&range=${range}`)
      ]);
      setOverview(overviewRes.data);
      setPosts(postsRes.data.posts || []);
      setTrends(trendsRes.data);

      if (postsRes.data.posts?.length >= 2 && selectedPostIds.length === 0) {
        const uniqueIds = [...new Set(postsRes.data.posts.map(p => p.external_post_id))];
        setSelectedPostIds(uniqueIds.slice(0, 3));
      }
    } catch (err) {
      console.error('Failed to load content analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContentData();
  }, [platform, range]);

  useEffect(() => {
    const fetchComparison = async () => {
      if (selectedPostIds.length === 0) {
        setComparisonData(null);
        return;
      }
      try {
        setComparingLoading(true);
        const res = await api.get(`/analytics/content/compare?post_ids=${selectedPostIds.join(',')}`);
        setComparisonData(res.data);
      } catch (err) {
        console.error('Failed to load comparison:', err);
      } finally {
        setComparingLoading(false);
      }
    };
    fetchComparison();
  }, [selectedPostIds]);

  const toggleSelectPost = (postId) => {
    if (selectedPostIds.includes(postId)) {
      setSelectedPostIds(selectedPostIds.filter(id => id !== postId));
    } else {
      if (selectedPostIds.length >= 4) {
        alert('You can compare up to 4 content items simultaneously.');
        return;
      }
      setSelectedPostIds([...selectedPostIds, postId]);
    }
  };

  const filteredPosts = posts
    .filter(p => {
      const matchType = selectedType === 'All' || p.post_type.toLowerCase() === selectedType.toLowerCase();
      const matchSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.platform.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.tags?.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchType && matchSearch;
    })
    .sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === 'string') {
        return sortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortAsc ? aVal - bVal : bVal - aVal;
    });

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const platformBadgeStyles = {
    YouTube: 'bg-rose-50 text-rose-700 border-rose-200',
    Instagram: 'bg-pink-50 text-pink-700 border-pink-200',
    TikTok: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    Facebook: 'bg-blue-50 text-blue-700 border-blue-200',
    X: 'bg-sky-50 text-sky-700 border-sky-200',
    LinkedIn: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  };

  const formatNumber = (num) => {
    if (!num && num !== 0) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
  };

  const comparisonChartData = comparisonData?.items?.map(it => ({
    name: it.title?.length > 20 ? it.title.slice(0, 18) + '...' : (it.title || 'Asset'),
    fullTitle: it.title || 'Asset',
    platform: it.platform,
    views: Number(it.metrics?.views) || 0,
    likes: Number(it.metrics?.likes) || 0,
    saves: Number(it.metrics?.saves) || 0,
    watchTime: Number(it.metrics?.watch_time_hours) || 0,
    er: Number(it.metrics?.engagement_rate) || 0
  })) || [];

  const CustomCompareTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      return (
        <div className="bg-white/90 backdrop-blur-md border border-sky-200 rounded-xl p-3 shadow-lg shadow-sky-100/70 text-xs text-slate-900">
          <p className="font-bold text-slate-900 mb-2 max-w-xs">{item.fullTitle || label}</p>
          <div className="space-y-1">
            {payload.map((entry, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 text-slate-700">
                <span className="flex items-center gap-1.5 font-medium">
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

  return (
    <div className="space-y-7 max-w-7xl mx-auto">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-sky-50/90 via-white/80 to-white/75 backdrop-blur-xl border border-sky-200/80 shadow-lg shadow-sky-100/60">
        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
          Module 2: Content Analytics & Engagement Engine
        </span>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-2">
          Post-Level Analytics & Content Comparison
        </h2>
        <p className="text-xs text-slate-600 mt-1 font-medium">
          Evaluate views, watch time, shares, saves, and side-by-side performance indicators across all channels.
        </p>
      </div>

      {/* 8-Metric KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        <div className="p-3.5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-md shadow-sky-100/40">
          <span className="text-[11px] font-bold text-slate-600">Total Views</span>
          <div className="text-lg font-black text-slate-900 mt-1">{formatNumber(overview?.total_views ?? 0)}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-md shadow-sky-100/40">
          <span className="text-[11px] font-bold text-slate-600">Total Likes</span>
          <div className="text-lg font-black text-indigo-700 mt-1">{formatNumber(overview?.total_likes ?? 0)}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-md shadow-sky-100/40">
          <span className="text-[11px] font-bold text-slate-600">Comments</span>
          <div className="text-lg font-black text-sky-700 mt-1">{formatNumber(overview?.total_comments ?? 0)}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-md shadow-sky-100/40">
          <span className="text-[11px] font-bold text-slate-600">Shares</span>
          <div className="text-lg font-black text-cyan-700 mt-1">{formatNumber(overview?.total_shares ?? 0)}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-md shadow-sky-100/40">
          <span className="text-[11px] font-bold text-slate-600">Saves / Bmks</span>
          <div className="text-lg font-black text-amber-700 mt-1">{formatNumber(overview?.total_saves ?? 0)}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-md shadow-sky-100/40">
          <span className="text-[11px] font-bold text-slate-600">Watch Time</span>
          <div className="text-lg font-black text-emerald-700 mt-1">{(overview?.total_watch_time_hours ?? 0).toLocaleString()}h</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-md shadow-sky-100/40">
          <span className="text-[11px] font-bold text-slate-600">Total Reach</span>
          <div className="text-lg font-black text-sky-800 mt-1">{formatNumber(overview?.total_reach ?? 0)}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-md shadow-sky-100/40">
          <span className="text-[11px] font-bold text-slate-600">Avg. ER</span>
          <div className="text-lg font-black text-sky-600 mt-1">
            {typeof overview?.avg_engagement_rate === 'number' ? overview.avg_engagement_rate.toFixed(2) : '5.20'}%
          </div>
        </div>
      </div>

      {/* Side-by-Side Content Comparison View */}
      <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-sky-600" />
              <h3 className="text-base font-bold text-slate-900 tracking-tight">Side-by-Side Content Comparison</h3>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Select 2 to 4 posts in the table below to compare engagement metrics and view velocity.
            </p>
          </div>
          <span className="text-xs text-sky-700 font-bold bg-sky-50 px-3 py-1 rounded-xl border border-sky-200 self-start sm:self-auto">
            {selectedPostIds.length} Assets Selected for Benchmark
          </span>
        </div>

        {comparisonChartData.length > 0 ? (
          <div className="space-y-6">
            <div className="w-full min-w-0 h-72">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={comparisonChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" stroke="#475569" tick={{ fill: '#475569', fontSize: 11 }} tickLine={false} axisLine={{ stroke: '#CBD5E1' }} />
                  <YAxis stroke="#475569" tick={{ fill: '#475569', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={formatNumber} />
                  <Tooltip content={<CustomCompareTooltip />} cursor={{ fill: 'rgba(224, 242, 254, 0.45)' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px', color: '#334155' }} />
                  <Bar dataKey="views" name="Views" fill="#0284C7" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="likes" name="Likes" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="saves" name="Saves" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Comparison Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-sky-100">
              {comparisonData?.items?.map((it, idx) => (
                <div key={`${it.id}-${idx}`} className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200/70">
                  <div className="flex items-center justify-between mb-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${platformBadgeStyles[it.platform] || 'bg-sky-50 text-sky-700 border-sky-200'}`}>
                      {it.platform}
                    </span>
                    <span className="text-[10px] font-medium text-slate-600 capitalize">{it.post_type}</span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 truncate mb-2">{it.title}</h4>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Views:</span>
                      <span className="font-bold text-slate-900">{(Number(it.metrics?.views) || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Engagement Rate:</span>
                      <span className="font-bold text-sky-700">{Number(it.metrics?.engagement_rate || 0).toFixed(2)}%</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Watch Time:</span>
                      <span className="font-bold text-emerald-700">{Number(it.metrics?.watch_time_hours || 0).toFixed(1)}h</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Saves:</span>
                      <span className="font-bold text-amber-700">{(Number(it.metrics?.saves) || 0).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-slate-600 bg-sky-50/40 rounded-2xl border border-dashed border-sky-200">
            {comparingLoading ? 'Updating comparison...' : 'No assets selected for comparison. Click the checkboxes on content items below to compare.'}
          </div>
        )}
      </div>

      {/* Time-Series Engagement Velocity Chart */}
      <EngagementChart
        data={trends}
        loading={loading}
        platform={platform}
        range={range}
      />

      {/* Filterable Content Asset Table with Selection Checkboxes */}
      <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 tracking-tight">Full Content Performance Catalog</h3>
            <span className="text-xs font-medium text-slate-600">({filteredPosts.length} posts matching filters)</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Search Input */}
            <input
              type="text"
              placeholder="Search content or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3.5 py-1.5 rounded-xl bg-white/90 border border-sky-200 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            />

            {/* Post Format Selector */}
            <div className="flex items-center gap-1 p-1 bg-sky-50/90 border border-sky-200/80 rounded-xl flex-wrap">
              {['All', 'Video', 'Reel', 'Short', 'Thread', 'Article'].map((t) => (
                <button
                  key={t}
                  onClick={() => setSelectedType(t)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    selectedType === t ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-sky-700 hover:bg-white/80'
                  }`}
                >
                  {t === 'All' ? 'All' : `${t}s`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-sky-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="pb-3 pl-2 w-8">Compare</th>
                <th className="pb-3 px-3">Content Asset</th>
                <th className="pb-3 px-3">Platform</th>
                <th
                  className="pb-3 px-3 cursor-pointer hover:text-sky-700"
                  onClick={() => handleSort('views')}
                >
                  <div className="flex items-center gap-1">
                    <span>Views</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-500" />
                  </div>
                </th>
                <th
                  className="pb-3 px-3 cursor-pointer hover:text-sky-700"
                  onClick={() => handleSort('likes')}
                >
                  <div className="flex items-center gap-1">
                    <span>Likes</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-500" />
                  </div>
                </th>
                <th className="pb-3 px-3">Comments</th>
                <th className="pb-3 px-3">Shares</th>
                <th className="pb-3 px-3">Saves</th>
                <th
                  className="pb-3 px-3 cursor-pointer hover:text-sky-700"
                  onClick={() => handleSort('engagement_rate')}
                >
                  <div className="flex items-center gap-1">
                    <span>ER %</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-500" />
                  </div>
                </th>
                <th className="pb-3 pr-2 text-right">Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100">
              {filteredPosts.map((post, idx) => {
                const isSelected = selectedPostIds.includes(post.external_post_id);
                return (
                  <tr key={`${post.id}-${post.external_post_id}-${idx}`} className="hover:bg-sky-50/70 transition-colors group">
                    <td className="py-3.5 pl-2">
                      <button
                        onClick={() => toggleSelectPost(post.external_post_id)}
                        className="text-slate-500 hover:text-sky-600 transition-colors"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-sky-600" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </td>

                    <td className="py-3.5 px-3 max-w-xs">
                      <div className="flex items-center gap-3">
                        {post.thumbnail_url ? (
                          <img
                            src={post.thumbnail_url}
                            alt=""
                            className="w-12 h-8 rounded-lg object-cover border border-sky-200 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-8 rounded-lg bg-sky-50 border border-sky-200 shrink-0 flex items-center justify-center text-[10px] text-sky-700 font-bold">
                            {post.platform.slice(0, 2)}
                          </div>
                        )}
                        <div className="truncate">
                          <p className="font-semibold text-slate-900 truncate group-hover:text-sky-700 transition-colors">
                            {post.title}
                          </p>
                          <span className="text-[10px] font-medium text-slate-600 capitalize">
                            {post.post_type} • {post.published_at.split('T')[0]}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${platformBadgeStyles[post.platform] || 'bg-sky-50 text-sky-700 border-sky-200'}`}>
                        {post.platform}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                      {post.views.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 font-medium text-slate-700 whitespace-nowrap">
                      {post.likes.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 font-medium text-slate-600 whitespace-nowrap">
                      {post.comments.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 font-medium text-slate-600 whitespace-nowrap">
                      {post.shares.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 text-amber-700 font-bold whitespace-nowrap">
                      {post.saves.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200">
                        {post.engagement_rate}%
                      </span>
                    </td>
                    <td className="py-3.5 pr-2 text-right whitespace-nowrap">
                      <a
                        href={post.url || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 p-1.5 rounded-lg text-slate-600 hover:text-sky-700 hover:bg-sky-50 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
