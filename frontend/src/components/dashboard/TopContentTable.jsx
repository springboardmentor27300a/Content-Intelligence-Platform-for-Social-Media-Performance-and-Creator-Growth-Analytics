import React, { useState } from 'react';
import { ExternalLink, Flame, ArrowUpDown } from 'lucide-react';

export default function TopContentTable({ content, loading }) {
  const [sortField, setSortField] = useState('views');
  const [sortAsc, setSortAsc] = useState(false);

  if (loading) {
    return (
      <div className="h-64 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 p-6 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600 text-sm font-medium">
          <div className="w-5 h-5 rounded-full border-2 border-sky-600 border-t-transparent animate-spin" />
          Loading content performance matrix...
        </div>
      </div>
    );
  }

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const sortedContent = [...(content || [])].sort((a, b) => {
    let aVal = a[sortField];
    let bVal = b[sortField];
    if (typeof aVal === 'string') {
      return sortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return sortAsc ? aVal - bVal : bVal - aVal;
  });

  const platformBadgeStyles = {
    YouTube: 'bg-rose-50 text-rose-700 border-rose-200',
    Instagram: 'bg-pink-50 text-pink-700 border-pink-200',
    TikTok: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    Facebook: 'bg-blue-50 text-blue-700 border-blue-200',
    X: 'bg-sky-50 text-sky-700 border-sky-200',
    LinkedIn: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  };

  return (
    <div className="p-6 rounded-2xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-600">
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">Top-Performing Content</h3>
            <p className="text-xs text-slate-600">Posts ranked by reach velocity and engagement conversion</p>
          </div>
        </div>
        <span className="text-xs font-semibold text-sky-700 self-start sm:self-auto bg-sky-50 px-3 py-1 rounded-lg border border-sky-200">
          Showing top {sortedContent.length} posts
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-sky-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
              <th className="pb-3 pl-2">Content Asset</th>
              <th className="pb-3 px-3">Platform</th>
              <th
                className="pb-3 px-3 cursor-pointer hover:text-sky-700 transition-colors"
                onClick={() => handleSort('views')}
              >
                <div className="flex items-center gap-1">
                  <span>Views</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-500" />
                </div>
              </th>
              <th
                className="pb-3 px-3 cursor-pointer hover:text-sky-700 transition-colors"
                onClick={() => handleSort('likes')}
              >
                <div className="flex items-center gap-1">
                  <span>Likes</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-500" />
                </div>
              </th>
              <th className="pb-3 px-3">Comments</th>
              <th
                className="pb-3 px-3 cursor-pointer hover:text-sky-700 transition-colors"
                onClick={() => handleSort('engagement_rate')}
              >
                <div className="flex items-center gap-1">
                  <span>Eng. Rate</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-500" />
                </div>
              </th>
              <th className="pb-3 pr-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-100 text-xs">
            {sortedContent.map((item) => (
              <tr key={item.id} className="hover:bg-sky-50/70 transition-colors group">
                <td className="py-3.5 pl-2 pr-4 max-w-xs">
                  <div className="flex items-center gap-3">
                    {item.thumbnail_url ? (
                      <img
                        src={item.thumbnail_url}
                        alt=""
                        className="w-12 h-8 rounded-lg object-cover border border-sky-200 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-8 rounded-lg bg-sky-50 border border-sky-200 shrink-0 flex items-center justify-center text-[10px] text-sky-700 font-bold">
                        {item.platform.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="truncate">
                      <p className="font-semibold text-slate-900 truncate group-hover:text-sky-700 transition-colors">
                        {item.title}
                      </p>
                      <span className="text-[10px] font-medium text-slate-600 capitalize">
                        {item.post_type} • {item.published_at?.split('T')[0] || 'Recent'}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="py-3.5 px-3 whitespace-nowrap">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      platformBadgeStyles[item.platform] || 'bg-sky-50 text-sky-700 border-sky-200'
                    }`}
                  >
                    {item.platform}
                  </span>
                </td>

                <td className="py-3.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                  {item.views?.toLocaleString()}
                </td>

                <td className="py-3.5 px-3 font-medium text-slate-700 whitespace-nowrap">
                  {item.likes?.toLocaleString()}
                </td>

                <td className="py-3.5 px-3 font-medium text-slate-600 whitespace-nowrap">
                  {item.comments?.toLocaleString()}
                </td>

                <td className="py-3.5 px-3 whitespace-nowrap">
                  <span className="font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200">
                    {item.engagement_rate}%
                  </span>
                </td>

                <td className="py-3.5 pr-2 text-right whitespace-nowrap">
                  <a
                    href={item.url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 p-1.5 rounded-lg text-slate-600 hover:text-sky-700 hover:bg-sky-50 transition-colors"
                    title="View live post"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
