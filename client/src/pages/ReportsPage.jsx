import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import api from '../lib/api';
import { useToast } from '../context/ToastContext';
import { TableSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';
import { formatDateTime, toInputDate, daysAgo } from '../lib/dateFormat';

// ─── Export helper ─────────────────────────────────────────────────────────────
const downloadXlsx = async (url, filename) => {
  const res = await api.get(url, { responseType: 'blob' });
  const href = window.URL.createObjectURL(new Blob([res.data]));
  const a = document.createElement('a');
  a.href = href; a.download = filename; a.click();
  window.URL.revokeObjectURL(href);
};

const usePage = (data, pageSize) => {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(pageSize);
  const total   = data.length;
  const sliced  = data.slice((page - 1) * size, page * size);
  const setPageSize = (s) => { setSize(s); setPage(1); };
  return { sliced, page, setPage, size, setPageSize, total };
};

// ─── Tab 1: SIM by Location ────────────────────────────────────────────────────
function SimByLocation() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [rows,     setRows]     = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [exporting,setExporting]= useState(false);
  const lang = i18n.language;

  const { sliced, page, setPage, size, setPageSize, total } = usePage(rows, 20);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/reports/sim-by-location');
      setRows(data);
    } catch (e) {
      toast(e.response?.data?.message || t('common.errorLoad'), 'error');
    }
    setLoading(false);
  }, [t, toast]);

  useEffect(() => { load(); }, [load]);

  const doExport = async () => {
    setExporting(true);
    try {
      await downloadXlsx('/api/reports/sim-by-location?format=xlsx', `sim_by_location.xlsx`);
    } catch {
      toast(t('reports.exportError'), 'error');
    }
    setExporting(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">{t('reports.realtimeNote')}</p>
        <div className="flex gap-2">
          <button className="btn-ghost text-xs px-3 py-1.5" onClick={load}>{t('common.refresh')}</button>
          <button className="btn-primary text-xs px-3 py-1.5" onClick={doExport} disabled={exporting || !rows.length}>
            {exporting ? t('reports.exporting') : t('reports.export')}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
              <tr>
                {['#','reports.location','reports.department','reports.province',
                  'reports.balance','reports.simCount','reports.limit','reports.limitStatus'].map((k, i) => (
                  <th key={i} className="px-4 py-3 text-left font-medium whitespace-nowrap">
                    {k.includes('.') ? t(k) : k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <TableSkeleton rows={6} cols={8} />
              ) : !sliced.length ? (
                <EmptyState title={t('common.noResults')} />
              ) : sliced.map((r, i) => (
                <tr key={r.LocationID} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-slate-400 text-xs">{(page - 1) * size + i + 1}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{r.Location}</td>
                  <td className="px-4 py-3 text-slate-600">{r.Department}</td>
                  <td className="px-4 py-3 text-slate-600">{r.Province}</td>
                  <td className="px-4 py-3 font-semibold text-blue-700">{r.Balance ?? 0}</td>
                  <td className="px-4 py-3 text-slate-600">{r.SimCount ?? 0}</td>
                  <td className="px-4 py-3 text-slate-500">{r.Limit ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                      ${r.LimitStatus === 'Over' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                      {r.LimitStatus === 'Over' ? t('reports.over') : t('reports.ok')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={size} total={total} onChange={setPage} onPageSizeChange={setPageSize} />
      </div>
    </div>
  );
}

// ─── Tab 2: Movement History ───────────────────────────────────────────────────
function MovementHistory() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const lang = i18n.language;

  const [startDate, setStartDate] = useState(toInputDate(daysAgo(30)));
  const [endDate,   setEndDate]   = useState(toInputDate(new Date()));
  const [rows,     setRows]       = useState([]);
  const [loading,  setLoading]    = useState(false);
  const [exporting,setExporting]  = useState(false);
  const [searched, setSearched]   = useState(false);

  const { sliced, page, setPage, size, setPageSize, total } = usePage(rows, 20);

  const load = useCallback(async () => {
    if (!startDate || !endDate) return;
    setLoading(true); setSearched(true);
    try {
      const { data } = await api.get('/api/reports/movement-history', {
        params: { startDate, endDate },
      });
      setRows(data);
    } catch (e) {
      toast(e.response?.data?.message || t('common.errorLoad'), 'error');
      setRows([]);
    }
    setLoading(false);
  }, [startDate, endDate, t, toast]);

  const doExport = async () => {
    setExporting(true);
    try {
      await downloadXlsx(
        `/api/reports/movement-history?format=xlsx&startDate=${startDate}&endDate=${endDate}`,
        `movement_history_${startDate}_${endDate}.xlsx`
      );
    } catch {
      toast(t('reports.exportError'), 'error');
    }
    setExporting(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="label">{t('reports.startDate')}</label>
          <input type="date" className="input" value={startDate} onChange={e => setStartDate(e.target.value)} />
        </div>
        <div>
          <label className="label">{t('reports.endDate')}</label>
          <input type="date" className="input" value={endDate} onChange={e => setEndDate(e.target.value)} />
        </div>
        <button className="btn-primary" onClick={load}>{t('reports.apply')}</button>
        {!!rows.length && (
          <button className="btn-ghost text-xs px-3 py-1.5 self-end" onClick={doExport} disabled={exporting}>
            {exporting ? t('reports.exporting') : t('reports.export')}
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
              <tr>
                {['#','reports.msisdn','reports.from','reports.to',
                  'reports.description','reports.user','reports.date'].map((k, i) => (
                  <th key={i} className="px-4 py-3 text-left font-medium whitespace-nowrap">
                    {k.includes('.') ? t(k) : k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <TableSkeleton rows={6} cols={7} />
              ) : !searched ? (
                <EmptyState title={t('reports.selectRange')} />
              ) : !sliced.length ? (
                <EmptyState title={t('reports.noData')} />
              ) : sliced.map((r, i) => (
                <tr key={i} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-slate-400 text-xs">{(page - 1) * size + i + 1}</td>
                  <td className="px-4 py-3 font-mono text-xs font-medium text-slate-800">{r.MSISDN}</td>
                  <td className="px-4 py-3 text-slate-600">{r.From}</td>
                  <td className="px-4 py-3 text-slate-600">{r.To}</td>
                  <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate" title={r.Description}>{r.Description || '—'}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{r.User}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                    {formatDateTime(r.Date, lang)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={size} total={total} onChange={setPage} onPageSizeChange={setPageSize} />
      </div>
    </div>
  );
}

// ─── Tab 3: Sale Performance ───────────────────────────────────────────────────
function SalePerformance() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const lang = i18n.language;

  const [rows,     setRows]     = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [exporting,setExporting]= useState(false);

  const { sliced, page, setPage, size, setPageSize, total } = usePage(rows, 20);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/reports/sale-performance');
      setRows(data);
    } catch (e) {
      toast(e.response?.data?.message || t('common.errorLoad'), 'error');
    }
    setLoading(false);
  }, [t, toast]);

  useEffect(() => { load(); }, [load]);

  const doExport = async () => {
    setExporting(true);
    try {
      await downloadXlsx('/api/reports/sale-performance?format=xlsx', 'sale_performance.xlsx');
    } catch {
      toast(t('reports.exportError'), 'error');
    }
    setExporting(false);
  };

  const chartData = rows.slice(0, 15).map(r => ({
    name: r.SaleName?.length > 14 ? r.SaleName.slice(0, 13) + '…' : r.SaleName,
    value: r.CurrentHolding || 0,
  }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">{t('reports.top15Note')}</p>
        <div className="flex gap-2">
          <button className="btn-ghost text-xs px-3 py-1.5" onClick={load}>{t('common.refresh')}</button>
          <button className="btn-primary text-xs px-3 py-1.5" onClick={doExport} disabled={exporting || !rows.length}>
            {exporting ? t('reports.exporting') : t('reports.export')}
          </button>
        </div>
      </div>

      {/* Bar chart */}
      {!loading && !!chartData.length && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
            {t('reports.chartTitle')}
          </p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} margin={{ top: 0, right: 16, left: 0, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#64748b' }}
                angle={-40}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
                formatter={(v) => [v, t('reports.currentHolding')]}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={i % 2 === 0 ? '#3b82f6' : '#6366f1'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
              <tr>
                {['#','reports.saleName','reports.saleCode','reports.currentHolding',
                  'reports.totalReceived','reports.lastReceived'].map((k, i) => (
                  <th key={i} className="px-4 py-3 text-left font-medium whitespace-nowrap">
                    {k.includes('.') ? t(k) : k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <TableSkeleton rows={6} cols={6} />
              ) : !sliced.length ? (
                <EmptyState title={t('common.noResults')} />
              ) : sliced.map((r, i) => (
                <tr key={i} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-slate-400 text-xs">{(page - 1) * size + i + 1}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{r.SaleName}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{r.SaleCode || '—'}</td>
                  <td className="px-4 py-3 font-semibold text-blue-700">{r.CurrentHolding ?? 0}</td>
                  <td className="px-4 py-3 text-slate-600">{r.TotalReceived ?? 0}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                    {r.LastReceived ? formatDateTime(r.LastReceived, lang) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={size} total={total} onChange={setPage} onPageSizeChange={setPageSize} />
      </div>
    </div>
  );
}

// ─── Page shell ───────────────────────────────────────────────────────────────
const TABS = [
  { key: 'sim',      label: 'reports.tab1',  Component: SimByLocation  },
  { key: 'history',  label: 'reports.tab2',  Component: MovementHistory },
  { key: 'sale',     label: 'reports.tab3',  Component: SalePerformance },
];

export default function ReportsPage() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('sim');
  const Active = TABS.find(t => t.key === activeTab)?.Component;

  return (
    <div className="p-6 space-y-5">
      <h1 className="text-xl font-bold text-slate-800">{t('reports.title')}</h1>

      <div className="flex gap-1 bg-white rounded-xl border border-slate-200 p-1 w-fit">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === key
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>

      {Active && <Active />}
    </div>
  );
}
