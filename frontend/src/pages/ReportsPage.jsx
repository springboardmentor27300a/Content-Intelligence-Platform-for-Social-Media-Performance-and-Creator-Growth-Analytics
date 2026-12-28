import React, { useState, useEffect } from 'react';
import api from '../api/client';
import {
  FileText,
  FileSpreadsheet,
  Download,
  Calendar,
  Clock,
  CheckCircle2,
  Sparkles
} from 'lucide-react';

export default function ReportsPage() {
  const [reportTypes, setReportTypes] = useState([]);
  const [platforms, setPlatforms] = useState(['All', 'YouTube', 'Instagram', 'TikTok', 'Facebook', 'X', 'LinkedIn']);
  const [dateRanges, setDateRanges] = useState(['7d', '30d', '90d']);
  const [history, setHistory] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    report_type: 'analytics',
    platform: 'All',
    date_range: '30d',
    format: 'pdf',
  });
  const [generating, setGenerating] = useState(false);

  const [schedForm, setSchedForm] = useState({
    report_type: 'analytics',
    format: 'pdf',
    platform: 'All',
    frequency: 'weekly',
    is_enabled: true,
  });
  const [savingSched, setSavingSched] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchReportsMeta = async () => {
    try {
      setLoading(true);
      const [typesRes, histRes, schedRes] = await Promise.all([
        api.get('/reports/types'),
        api.get('/reports/history'),
        api.get('/reports/schedule'),
      ]);
      setReportTypes(typesRes.data.report_types || []);
      if (typesRes.data.platforms) setPlatforms(typesRes.data.platforms);
      if (typesRes.data.date_ranges) setDateRanges(typesRes.data.date_ranges);
      setHistory(histRes.data || []);
      setSchedules(schedRes.data || []);
      if (schedRes.data?.length > 0) {
        const s = schedRes.data[0];
        setSchedForm({
          report_type: s.report_type,
          format: s.format,
          platform: s.platform,
          frequency: s.frequency,
          is_enabled: s.is_enabled,
        });
      }
    } catch (err) {
      console.error('Failed to load reports data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportsMeta();
  }, []);

  const triggerBlobDownload = (blobData, filename) => {
    const url = window.URL.createObjectURL(new Blob([blobData]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleGenerateReport = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.post('/reports/generate', form, { responseType: 'blob' });
      const disposition = res.headers['content-disposition'] || '';
      const match = disposition.match(/filename="?([^"]+)"?/);
      const filename = match ? match[1] : `creatoriq_${form.report_type}_${form.date_range}.${form.format}`;
      triggerBlobDownload(res.data, filename);
      showToast(`Generated and downloaded ${filename}`);
      fetchReportsMeta();
    } catch (err) {
      console.error(err);
      showToast('Failed to generate report', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleRedownload = async (item) => {
    try {
      const res = await api.get(`/reports/history/${item.id}/download`, { responseType: 'blob' });
      triggerBlobDownload(res.data, item.filename);
      showToast(`Downloaded ${item.filename}`);
    } catch (err) {
      showToast('Download failed', 'error');
    }
  };

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    setSavingSched(true);
    try {
      await api.post('/reports/schedule', schedForm);
      showToast(`Saved ${schedForm.frequency} report schedule!`);
      fetchReportsMeta();
    } catch (err) {
      showToast('Failed to save schedule', 'error');
    } finally {
      setSavingSched(false);
    }
  };

  return (
    <div className="space-y-7 max-w-7xl mx-auto">
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold backdrop-blur-xl border ${
          toast.type === 'error'
            ? 'bg-rose-50/95 text-rose-700 border-rose-200'
            : 'bg-emerald-50/95 text-emerald-700 border-emerald-200'
        }`}>
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-sky-50/90 via-white/80 to-white/75 backdrop-blur-xl border border-sky-200/80 shadow-lg shadow-sky-100/60">
        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
          Module 9: Executive Reporting & Export Center
        </span>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-2">
          PDF & Excel Analytics Export Engine
        </h2>
        <p className="text-xs text-slate-600 mt-1 font-medium">
          Generate presentation-ready PDF executive briefs or multi-sheet Excel (.xlsx) workbooks across Analytics, Audience, Revenue, Growth, and Platform Comparison.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Interactive Report Builder */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 space-y-5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900">Build & Download Report</h3>
          </div>

          <form onSubmit={handleGenerateReport} className="space-y-5">
            {/* Report Type Cards */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">1. Select Report Type</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {reportTypes.map((rt) => {
                  const selected = form.report_type === rt.id;
                  return (
                    <button
                      key={rt.id}
                      type="button"
                      onClick={() => setForm({ ...form, report_type: rt.id })}
                      className={`p-3.5 rounded-2xl border text-left transition-all ${
                        selected
                          ? 'bg-sky-50/90 border-sky-500 ring-2 ring-sky-500/25 shadow-sm'
                          : 'bg-white/75 border-sky-200/70 hover:bg-white hover:border-sky-300'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">{rt.name}</div>
                      <div className="text-[11px] text-slate-600 mt-1">{rt.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Platform, Range, Format */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">2. Platform</label>
                <select
                  value={form.platform}
                  onChange={(e) => setForm({ ...form, platform: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-200 text-xs font-bold text-slate-900 outline-none focus:border-sky-500"
                >
                  {platforms.map((p) => (
                    <option key={p} value={p}>{p === 'All' ? 'All Platforms' : p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">3. Date Range</label>
                <select
                  value={form.date_range}
                  onChange={(e) => setForm({ ...form, date_range: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-200 text-xs font-bold text-slate-900 outline-none focus:border-sky-500"
                >
                  {dateRanges.map((r) => (
                    <option key={r} value={r}>Last {r.replace('d', ' Days')}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">4. Export Format</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, format: 'pdf' })}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      form.format === 'pdf'
                        ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                        : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, format: 'xlsx' })}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      form.format === 'xlsx'
                        ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                        : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                    }`}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Excel</span>
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={generating}
              className="w-full py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold transition-all shadow-lg shadow-sky-600/25 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{generating ? 'Generating Report...' : `Generate & Download ${form.format.toUpperCase()} Report`}</span>
            </button>
          </form>
        </div>

        {/* Scheduled Reporting Panel */}
        <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-sky-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">Scheduled Reports</h3>
              <p className="text-xs text-slate-600">Automate recurring Celery Beat digests</p>
            </div>
          </div>

          <form onSubmit={handleSaveSchedule} className="space-y-3.5 p-4 rounded-2xl bg-sky-50/70 border border-sky-200/70">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">Enable Automated Schedule</span>
              <input
                type="checkbox"
                checked={schedForm.is_enabled}
                onChange={(e) => setSchedForm({ ...schedForm, is_enabled: e.target.checked })}
                className="w-4 h-4 accent-sky-600 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Cadence</label>
              <div className="grid grid-cols-2 gap-2">
                {['weekly', 'monthly'].map((freq) => (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => setSchedForm({ ...schedForm, frequency: freq })}
                    className={`py-2 rounded-xl text-xs font-bold capitalize border transition-all ${
                      schedForm.frequency === freq
                        ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                        : 'bg-white text-slate-700 border-sky-200'
                    }`}
                  >
                    {freq}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Report Type</label>
              <select
                value={schedForm.report_type}
                onChange={(e) => setSchedForm({ ...schedForm, report_type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-slate-900"
              >
                {reportTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>{rt.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Format</label>
              <select
                value={schedForm.format}
                onChange={(e) => setSchedForm({ ...schedForm, format: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-slate-900"
              >
                <option value="pdf">PDF Document (.pdf)</option>
                <option value="xlsx">Excel Workbook (.xlsx)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={savingSched}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-all"
            >
              {savingSched ? 'Saving...' : 'Save Schedule Preference'}
            </button>
          </form>

          {schedules.length > 0 && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 font-medium">
              Active schedule: <strong className="capitalize">{schedules[0].frequency}</strong> {schedules[0].report_type} ({schedules[0].format.toUpperCase()})
            </div>
          )}
        </div>
      </div>

      {/* Recent Exports History Table */}
      <div className="p-6 rounded-3xl bg-white/75 backdrop-blur-xl border border-sky-200/70 shadow-lg shadow-sky-100/50 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900">Recent Exports History</h3>
          </div>
          <span className="text-xs font-bold text-sky-700 bg-sky-50 px-3 py-1 rounded-full border border-sky-200">
            {history.length} Generated
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-sky-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="pb-3 pl-2">Filename</th>
                <th className="pb-3 px-3">Report Type</th>
                <th className="pb-3 px-3">Platform / Range</th>
                <th className="pb-3 px-3">Format</th>
                <th className="pb-3 px-3">Generated At</th>
                <th className="pb-3 pr-2 text-right">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100">
              {loading ? (
                <tr><td colSpan={6} className="py-6 text-center text-slate-600">Loading export history...</td></tr>
              ) : history.map((h) => (
                <tr key={h.id} className="hover:bg-sky-50/70 transition-colors">
                  <td className="py-3 pl-2 pr-2 font-bold text-slate-900 max-w-[200px] truncate" title={h.filename}>{h.filename}</td>
                  <td className="py-3 px-2 capitalize font-semibold text-slate-700 whitespace-nowrap">{h.report_type.replace('_', ' ')}</td>
                  <td className="py-3 px-2 text-slate-700 whitespace-nowrap">{h.platform} • {h.date_range}</td>
                  <td className="py-3 px-2 whitespace-nowrap">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                      h.format === 'pdf'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}>
                      {h.format}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{new Date(h.created_at).toLocaleString()}</td>
                  <td className="py-3 pr-2 text-right whitespace-nowrap">
                    <button
                      onClick={() => handleRedownload(h)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white border border-sky-200 text-[11px] font-bold transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
