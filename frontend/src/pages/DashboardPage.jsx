import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFilters } from '../components/layout/AppShell';
import api from '../api/client';
import StatCards from '../components/dashboard/StatCards';
import EngagementChart from '../components/dashboard/EngagementChart';
import PlatformComparisonChart from '../components/dashboard/PlatformComparisonChart';
import AudienceDonutChart from '../components/dashboard/AudienceDonutChart';
import TopContentTable from '../components/dashboard/TopContentTable';
import { RefreshCw, CheckCircle2 } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const { platform, range } = useFilters();

  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState([]);
  const [breakdown, setBreakdown] = useState([]);
  const [topContent, setTopContent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [overviewRes, trendsRes, breakdownRes, contentRes] = await Promise.all([
        api.get(`/dashboard/overview?platform=${platform}&range=${range}`),
        api.get(`/dashboard/engagement-trends?platform=${platform}&range=${range}`),
        api.get(`/dashboard/platform-breakdown?range=${range}`),
        api.get(`/dashboard/top-content?platform=${platform}&limit=6`)
      ]);

      setOverview(overviewRes.data);
      setTrends(trendsRes.data);
      setBreakdown(breakdownRes.data);
      setTopContent(contentRes.data);
    } catch (err) {
      console.error("Error fetching dashboard analytics:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [platform, range]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const creatorHandle = user?.creator_profile?.handle || '@creator';
  const niche = user?.creator_profile?.niche || 'Digital Creator';

  return (
    <div className="space-y-7 max-w-7xl mx-auto">
      {/* Dashboard Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-sky-50/90 via-white/80 to-white/75 backdrop-blur-xl border border-sky-200/80 shadow-lg shadow-sky-100/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
              {niche}
            </span>
            <span className="flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Live Sync Active
            </span>
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Welcome back, {user?.full_name?.split(' ')[0] || 'Creator'}{' '}
            <span className="text-sky-700 font-semibold text-lg">({creatorHandle})</span>
          </h2>
          <p className="text-xs text-slate-600 mt-1 font-medium">
            Real-time multi-platform telemetry across YouTube, Instagram, TikTok, X, and LinkedIn.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-xs font-bold text-white transition-all shadow-md shadow-sky-600/20 active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-white ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Syncing...' : 'Refresh KPIs'}</span>
          </button>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <StatCards overview={overview} loading={loading} />

      {/* Row 1: Engagement Velocity Area Chart & Channel Share Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 min-w-0">
          <EngagementChart
            data={trends}
            loading={loading}
            platform={platform}
            range={range}
          />
        </div>
        <div className="min-w-0">
          <AudienceDonutChart
            data={breakdown}
            loading={loading}
          />
        </div>
      </div>

      {/* Row 2: Cross-Platform Performance Comparison Bar Chart */}
      <div className="min-w-0">
        <PlatformComparisonChart
          data={breakdown}
          loading={loading}
        />
      </div>

      {/* Row 3: Top-Performing Content Matrix Table */}
      <div>
        <TopContentTable
          content={topContent}
          loading={loading}
        />
      </div>
    </div>
  );
}
