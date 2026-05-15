import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../lib/api';

const Spinner = () => (
  <div className="flex items-center justify-center h-64">
    <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
  </div>
);

const STATUS_BADGE = {
  Active:    'bg-green-100  text-green-700',
  Pool:      'bg-yellow-100 text-yellow-700',
  Suspended: 'bg-red-100    text-red-700',
};

export default function UserDashboard() {
  const { t } = useTranslation();
  const [data,    setData]    = useState({ location: null, sims: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/dashboard/my-stats')
      .then((r) => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  const { location, sims } = data;

  return (
    <div className="space-y-6">

      {/* ── Location + Balance cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {/* My Location */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">
            {t('dashboard.myLocation')}
          </p>
          {location ? (
            <div className="space-y-1.5">
              <p className="text-lg font-bold text-gray-800">{location.Location}</p>
              <p className="text-sm text-gray-500">
                {location.Department}
                {location.Province ? ` · ${location.Province}` : ''}
              </p>
              {location.Position && (
                <span className="inline-block px-2.5 py-0.5 bg-blue-50 text-blue-700 text-xs font-medium rounded-full">
                  {location.Position}
                </span>
              )}
            </div>
          ) : (
            <p className="text-gray-300 text-sm">No location assigned</p>
          )}
        </div>

        {/* Balance */}
        <div className="bg-white rounded-xl shadow-sm p-5 border-l-4 border-green-500">
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">
            {t('dashboard.myBalance')}
          </p>
          <p className="text-3xl font-bold text-gray-800 tabular-nums">
            {Number(location?.Balance ?? 0).toLocaleString()}
          </p>
          <p className="text-xs text-gray-400 mt-1">SIM units in stock</p>
        </div>

      </div>

      {/* ── My SIMs table ── */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">My SIMs</h3>
          <span className="text-xs text-gray-400">{sims.length} records (top 100)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-[11px] text-gray-400 uppercase tracking-wide">
                <th className="px-4 py-3 text-left font-semibold">MSISDN</th>
                <th className="px-4 py-3 text-left font-semibold">IMSI</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3 text-left font-semibold">Type</th>
                <th className="px-4 py-3 text-left font-semibold">Date</th>
                <th className="px-4 py-3 text-left font-semibold">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {sims.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-gray-300 text-sm">
                    No SIMs at this location
                  </td>
                </tr>
              ) : sims.map((s, i) => (
                <tr key={i} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold text-gray-700">{s.MSISDN}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-400">{s.IMSI || '—'}</td>
                  <td className="px-4 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      STATUS_BADGE[s.SubStatus] ?? 'bg-gray-100 text-gray-600'
                    }`}>
                      {s.SubStatus}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-gray-600 text-xs">{s.SubType || '—'}</td>
                  <td className="px-4 py-2.5 text-gray-400 text-xs whitespace-nowrap">
                    {s.LocationDate ? new Date(s.LocationDate).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-gray-500 text-xs max-w-[200px] truncate">
                    {s.LocationMoveDesc || '—'}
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
