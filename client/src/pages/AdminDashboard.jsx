import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area,
} from 'recharts';
import api from '../lib/api';

const safeGet = (url) => api.get(url).catch(() => ({ data: null }));

const Spinner = () => (
  <div className="flex items-center justify-center h-64">
    <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
  </div>
);

const EmptyChart = ({ height = 220 }) => (
  <div className={`flex items-center justify-center text-gray-300 text-sm`} style={{ height }}>
    No data available
  </div>
);

const StatCard = ({ title, value, colorClass, icon }) => (
  <div className={`bg-white rounded-xl p-5 shadow-sm border-l-4 ${colorClass}`}>
    <div className="flex items-start justify-between">
      <div className="min-w-0">
        <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider truncate">{title}</p>
        <p className="text-2xl font-bold text-gray-800 mt-1 tabular-nums">
          {Number(value).toLocaleString()}
        </p>
      </div>
      <span className="text-2xl leading-none mt-0.5">{icon}</span>
    </div>
  </div>
);

const STATUS_BADGE = {
  Active:    'bg-green-100 text-green-700',
  Pool:      'bg-yellow-100 text-yellow-700',
  Suspended: 'bg-red-100 text-red-700',
};

export default function AdminDashboard() {
  const { t } = useTranslation();

  const [stats,     setStats]     = useState(null);
  const [deptData,  setDeptData]  = useState([]);
  const [movData,   setMovData]   = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([
      safeGet('/api/dashboard/admin-stats'),
      safeGet('/api/dashboard/dept-chart'),
      safeGet('/api/dashboard/movement-chart'),
      safeGet('/api/dashboard/recent-movements'),
    ]).then(([sRes, dRes, mRes, rRes]) => {
      if (sRes.data)  setStats(sRes.data);
      if (dRes.data)  setDeptData(dRes.data);
      if (mRes.data)  setMovData(
        mRes.data.map((r) => ({
          ...r,
          day: new Date(r.day).toLocaleDateString('en-GB', { month: 'short', day: 'numeric' }),
        }))
      );
      if (rRes.data)  setMovements(rRes.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">

      {/* ── Stats cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard title={t('dashboard.totalSims')} value={stats?.total     ?? 0} colorClass="border-blue-500"   icon="📱" />
        <StatCard title={t('dashboard.active')}    value={stats?.active    ?? 0} colorClass="border-green-500"  icon="✅" />
        <StatCard title={t('dashboard.pool')}      value={stats?.pool      ?? 0} colorClass="border-yellow-500" icon="📦" />
        <StatCard title={t('dashboard.suspended')} value={stats?.suspended ?? 0} colorClass="border-red-500"    icon="🚫" />
        <StatCard title={t('dashboard.locations')} value={stats?.locations ?? 0} colorClass="border-purple-500" icon="🗺️" />
      </div>

      {/* ── Charts ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* SIMs by Department */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
            {t('dashboard.byDepartment')}
          </h3>
          {deptData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={deptData} margin={{ top: 0, right: 8, bottom: 0, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="Department" tick={{ fontSize: 11, fill: '#6b7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}
                  formatter={(v) => [v.toLocaleString(), 'SIMs']}
                />
                <Bar dataKey="cnt" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </div>

        {/* Movement last 30 days */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
            {t('dashboard.last30days')}
          </h3>
          {movData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={movData} margin={{ top: 0, right: 8, bottom: 0, left: -10 }}>
                <defs>
                  <linearGradient id="movGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#6b7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}
                  formatter={(v) => [v, 'Moves']}
                />
                <Area
                  type="monotone" dataKey="moves"
                  stroke="#3b82f6" strokeWidth={2}
                  fill="url(#movGrad)" dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </div>

      </div>

      {/* ── Recent Movements table ── */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            {t('dashboard.recentMovements')}
          </h3>
          <span className="text-xs text-gray-400">{movements.length} records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-[11px] text-gray-400 uppercase tracking-wide">
                <th className="px-4 py-3 text-left font-semibold">MSISDN</th>
                <th className="px-4 py-3 text-left font-semibold">From</th>
                <th className="px-4 py-3 text-left font-semibold">To</th>
                <th className="px-4 py-3 text-left font-semibold">Description</th>
                <th className="px-4 py-3 text-left font-semibold">By</th>
                <th className="px-4 py-3 text-left font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-gray-300 text-sm">
                    No movement records yet
                  </td>
                </tr>
              ) : movements.map((m) => (
                <tr key={m.MovementHisID} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold text-gray-700">{m.MSISDN}</td>
                  <td className="px-4 py-2.5 text-gray-600 text-xs">{m.FromLocation}</td>
                  <td className="px-4 py-2.5 text-gray-600 text-xs">{m.ToLocation}</td>
                  <td className="px-4 py-2.5 text-gray-500 text-xs max-w-[200px] truncate">{m.LocationMoveDesc || '—'}</td>
                  <td className="px-4 py-2.5 text-gray-500 text-xs">{m.aUser || '—'}</td>
                  <td className="px-4 py-2.5 text-gray-400 text-xs whitespace-nowrap">
                    {m.aDate ? new Date(m.aDate).toLocaleString() : '—'}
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
