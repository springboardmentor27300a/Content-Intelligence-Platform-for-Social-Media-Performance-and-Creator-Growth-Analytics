import React, { useState } from 'react';
import { CheckCircle2, Sparkles, Award, Workflow } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function MilestonesTab({ milestonesData }) {
  const [viewMode, setViewMode] = useState('separate');

  const m1 = milestonesData?.milestone_1 || {};
  const m2 = milestonesData?.milestone_2 || {};

  const handleCelebrate = () => {
    confetti({
      particleCount: 90,
      spread: 85,
      origin: { y: 0.4 },
      colors: ['#705bd1', '#17a36b', '#4d91df', '#e9a04c'],
    });
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#f0edff] text-[#705bd1] border border-[#ddd5fb]">
              <Award className="w-5 h-5" />
            </span>
            <h2 className="font-bold text-2xl text-[#292e49]">
              Milestone 1 &amp; Milestone 2 Architecture Blueprint
            </h2>
          </div>
          <p className="text-xs text-[#85899b] mt-1">
            Explicit tracking of Week 1 &amp; 2 (Foundation &amp; Auth) and Week 3 &amp; 4 (Analytics &amp; Social Integration).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-white p-1 rounded-xl border border-[#eaecf2] flex items-center">
            <button
              onClick={() => setViewMode('separate')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'separate'
                  ? 'bg-[#705bd1] text-white shadow-sm'
                  : 'text-[#70768a] hover:text-[#252a41]'
              }`}
            >
              Separated Milestones
            </button>
            <button
              onClick={() => setViewMode('merged')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'merged'
                  ? 'bg-[#705bd1] text-white shadow-sm'
                  : 'text-[#70768a] hover:text-[#252a41]'
              }`}
            >
              Merged Production View
            </button>
          </div>

          <button
            onClick={handleCelebrate}
            className="p-2.5 rounded-xl bg-white hover:bg-[#f6f7fb] border border-[#eaecf2]"
            title="Celebrate Milestones Complete"
          >
            🎉
          </button>
        </div>
      </div>

      {/* Architectural Decision */}
      <div className="bg-gradient-to-r from-[#eeeaff] to-[#f8f7ff] p-6 rounded-2xl border border-[#ddd5fb]">
        <div className="flex items-center gap-2 mb-3">
          <Workflow className="w-5 h-5 text-[#705bd1]" />
          <h3 className="font-bold text-lg text-[#292e49]">
            Architectural Decision: SQLite Auth + Unified Analytics Suite
          </h3>
        </div>
        <div className="space-y-2.5 text-xs sm:text-sm text-[#42475c] leading-relaxed">
          <p>
            <strong className="text-[#705bd1]">1. Persistent SQLite Auth &amp; Security:</strong>{' '}
            <em>Milestone 1</em> provides PBKDF2-HMAC-SHA256 password hashing with per-user salts stored in{' '}
            <code>users.db</code>, JWT session handling, and a clean light-theme authentication flow.
          </p>
          <p>
            <strong className="text-[#16965c]">2. Unified Analytics Dashboard:</strong>{' '}
            <em>Milestone 2</em> delivers multi-platform social telemetry, A/B content comparison, audience heatmaps, 60-day reach forecasting, sponsorship CRM, and CSV/PDF reporting in one clean light interface.
          </p>
        </div>
      </div>

      {/* Milestone Cards View */}
      {viewMode === 'separate' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 sm:p-7 rounded-2xl border border-[#eaecf2] shadow-card-soft flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="px-3 py-1 rounded-full bg-[#f0edff] text-[#705bd1] font-bold text-xs border border-[#ddd5fb]">
                  MILESTONE 1: WEEK 1 &amp; 2
                </span>
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#16965c]">
                  <CheckCircle2 className="w-4 h-4" />
                  100% Verified
                </span>
              </div>

              <h3 className="font-bold text-xl text-[#292e49] mb-2">
                Project Initialization, Design Process &amp; Core Setup
              </h3>
              <p className="text-xs text-[#85899b] mb-5">
                Architecture blueprint, SQLite user store, FastAPI + React initialization, authentication, and light UI design.
              </p>

              <div className="space-y-3 mb-6">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#70768a]">
                  Implemented Tasks
                </h4>
                {m1.tasks?.map((t) => (
                  <div
                    key={t.task_id}
                    className="p-3 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#292e49]">
                        {t.task_id}: {t.title}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#e8f8ef] text-[#16965c]">
                        Done
                      </span>
                    </div>
                    <p className="text-[11px] text-[#70768a]">{t.details}</p>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
                <h4 className="text-xs font-bold text-[#705bd1] mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Milestone 1 Key Outcomes
                </h4>
                <ul className="space-y-1.5 text-xs text-[#42475c]">
                  {m1.outcomes?.map((o, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#705bd1] font-bold">✓</span>
                      <span>{o}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-5 border-t border-[#f0f1f5] mt-6">
              <span className="text-[11px] text-[#85899b] block">
                Deliverables:{' '}
                <strong className="text-[#292e49]">
                  FastAPI backend, React SPA, SQLite Auth, RBAC, Light Theme
                </strong>
              </span>
            </div>
          </div>

          <div className="bg-white p-6 sm:p-7 rounded-2xl border border-[#eaecf2] shadow-card-soft flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="px-3 py-1 rounded-full bg-[#eff6ff] text-[#2563eb] font-bold text-xs border border-[#bfdbfe]">
                  MILESTONE 2: WEEK 3 &amp; 4
                </span>
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#16965c]">
                  <CheckCircle2 className="w-4 h-4" />
                  100% Verified
                </span>
              </div>

              <h3 className="font-bold text-xl text-[#292e49] mb-2">
                Content Analytics &amp; Social Media Integration
              </h3>
              <p className="text-xs text-[#85899b] mb-5">
                Engagement tracking algorithms, demographic audience reports, multi-platform OAuth API pipelines, and real-time syncing.
              </p>

              <div className="space-y-3 mb-6">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#70768a]">
                  Implemented Tasks
                </h4>
                {m2.tasks?.map((t) => (
                  <div
                    key={t.task_id}
                    className="p-3 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#292e49]">
                        {t.task_id}: {t.title}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#e8f8ef] text-[#16965c]">
                        Done
                      </span>
                    </div>
                    <p className="text-[11px] text-[#70768a]">{t.details}</p>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
                <h4 className="text-xs font-bold text-[#2563eb] mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Milestone 2 Key Outcomes
                </h4>
                <ul className="space-y-1.5 text-xs text-[#42475c]">
                  {m2.outcomes?.map((o, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#2563eb] font-bold">✓</span>
                      <span>{o}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-5 border-t border-[#f0f1f5] mt-6">
              <span className="text-[11px] text-[#85899b] block">
                Deliverables:{' '}
                <strong className="text-[#292e49]">
                  YouTube, IG, TikTok, X, LinkedIn sync, Demographics, Forecasting
                </strong>
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#eaecf2] shadow-card-soft space-y-6">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-full bg-[#f0edff] text-[#705bd1] font-bold text-xs border border-[#ddd5fb]">
              MERGED PRODUCTION ARCHITECTURE (WEEKS 1–4 UNIFIED)
            </span>
            <span className="text-xs text-[#16965c] font-bold flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> Production Ready
            </span>
          </div>

          <h3 className="font-bold text-2xl text-[#292e49]">
            Creator Dashboard: Complete 10-Module Integrated Engine
          </h3>
          <p className="text-xs sm:text-sm text-[#42475c] leading-relaxed">
            All capabilities from Milestone 1 (SQLite Authentication, PBKDF2 security, RBAC, Light Theme UI) and Milestone 2 (Content Analytics, Social Integrations, Demographics, Trends, Revenue, Notifications, Exports) are integrated into one unified pipeline.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
            <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
              <span className="text-xs font-bold text-[#705bd1] block mb-1">M1: Auth &amp; RBAC</span>
              <p className="text-[11px] text-[#70768a]">
                SQLite users.db + 4 Roles: Creator, Agency, Marketing Team, Admin.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
              <span className="text-xs font-bold text-[#db2777] block mb-1">
                M2: Content Studio
              </span>
              <p className="text-[11px] text-[#70768a]">
                8 Core metrics, A/B battle comparer, hook analysis.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
              <span className="text-xs font-bold text-[#2563eb] block mb-1">M2: Social Sync</span>
              <p className="text-[11px] text-[#70768a]">
                YouTube, IG, TikTok, X, LinkedIn, Facebook OAuth sync.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
              <span className="text-xs font-bold text-[#16965c] block mb-1">M1+M2: Revenue</span>
              <p className="text-[11px] text-[#70768a]">
                5 revenue streams, brand deals pipeline, payout tracking.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2]">
              <span className="text-xs font-bold text-[#b17b20] block mb-1">M1+M2: Reports</span>
              <p className="text-[11px] text-[#70768a]">
                1-click CSV datasets &amp; formatted printable PDF digest.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
