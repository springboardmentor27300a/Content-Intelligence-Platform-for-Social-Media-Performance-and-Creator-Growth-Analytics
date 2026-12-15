import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function KpiCard({
  title,
  value,
  change,
  trend = 'up',
  badge,
  icon: Icon,
  accentColor = 'purple',
  subtitle,
}) {
  const colorMap = {
    lime: {
      border: 'hover:border-[#b7e4c7]',
      badgeBg: 'bg-[#e8f8ef] text-[#16965c] border-[#c7edd8]',
      iconBg: 'bg-[#e8f8ef] text-[#16965c] border-[#c7edd8]',
      changeText: 'text-[#17a36b]',
    },
    pink: {
      border: 'hover:border-[#fbcfe8]',
      badgeBg: 'bg-[#fdf2f8] text-[#db2777] border-[#fbcfe8]',
      iconBg: 'bg-[#fdf2f8] text-[#db2777] border-[#fbcfe8]',
      changeText: 'text-[#db2777]',
    },
    cyan: {
      border: 'hover:border-[#bfdbfe]',
      badgeBg: 'bg-[#eff6ff] text-[#2563eb] border-[#bfdbfe]',
      iconBg: 'bg-[#eff6ff] text-[#2563eb] border-[#bfdbfe]',
      changeText: 'text-[#2563eb]',
    },
    purple: {
      border: 'hover:border-[#d6cff7]',
      badgeBg: 'bg-[#f0edff] text-[#705bd1] border-[#ddd5fb]',
      iconBg: 'bg-[#f0edff] text-[#705bd1] border-[#ddd5fb]',
      changeText: 'text-[#705bd1]',
    },
    yellow: {
      border: 'hover:border-[#fde68a]',
      badgeBg: 'bg-[#fff4df] text-[#b17b20] border-[#f5e5c1]',
      iconBg: 'bg-[#fff4df] text-[#b17b20] border-[#f5e5c1]',
      changeText: 'text-[#b17b20]',
    },
  };

  const c = colorMap[accentColor] || colorMap.purple;

  return (
    <div
      className={`bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft transition-all duration-200 ${c.border} hover:shadow-card-hover hover:-translate-y-0.5`}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold text-[#85899b]">{title}</span>
        {Icon && (
          <div className={`p-2 rounded-xl border ${c.iconBg}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="flex items-baseline gap-2 mb-3">
        <span className="font-bold text-2xl text-[#292e49] tracking-tight">
          {value}
        </span>
        {change && (
          <span className={`flex items-center text-xs font-bold ${c.changeText}`}>
            {trend === 'up' ? (
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
            )}
            {change}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#f0f1f5]">
        {badge && (
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${c.badgeBg}`}>
            {badge}
          </span>
        )}
        <span className="text-[10px] text-[#9297a7] ml-auto">
          {subtitle || 'vs last 30d'}
        </span>
      </div>
    </div>
  );
}
