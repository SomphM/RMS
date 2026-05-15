import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../lib/api';

const STATUS_BADGE = {
  Active:    'bg-green-100  text-green-700',
  Pool:      'bg-yellow-100 text-yellow-700',
  Suspended: 'bg-red-100    text-red-700',
};

export default function MsisdnSearch() {
  const { t } = useTranslation();
  const [query,   setQuery]   = useState('');
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    const msisdn = query.trim();
    if (!msisdn) return;
    setLoading(true); setError(''); setResult(null);
    try {
      const r = await api.get(`/api/movement/history/${msisdn}`);
      setResult(r.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
        {t('movement.history')}
      </h3>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex gap-2 mb-5">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter MSISDN (e.g. 0201234567)…"
          className="flex-1 px-4 py-2.5 rounded-lg border border-gray-200 text-sm
                     focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold
                     rounded-lg disabled:opacity-50 transition-colors shadow-sm"
        >
          {loading
            ? <span className="flex items-center gap-1.5">
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
              </span>
            : t('common.search')
          }
        </button>
      </form>

      {error && (
        <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-lg px-4 py-2.5 mb-4">{error}</p>
      )}

      {result && (
        <div className="space-y-5">

          {/* Current location card */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <p className="text-[10px] font-semibold text-blue-500 uppercase tracking-wider mb-3">
              Current Status
            </p>
            {result.current ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'MSISDN',     value: result.current.MSISDN,     mono: true },
                  { label: 'Status',     value: result.current.SubStatus },
                  { label: 'Location',   value: result.current.Location },
                  { label: 'Department', value: result.current.Department },
                ].map(({ label, value, mono }) => (
                  <div key={label}>
                    <p className="text-[10px] text-blue-400 uppercase font-semibold">{label}</p>
                    <p className={`text-sm font-bold text-gray-800 mt-0.5 ${mono ? 'font-mono' : ''}`}>
                      {value || '—'}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-400 text-sm">MSISDN not found in RMS_MSISDN</p>
            )}
          </div>

          {/* Movement timeline */}
          {result.history.length > 0 ? (
            <div>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-3">
                {t('movement.history')} — {result.history.length} move{result.history.length > 1 ? 's' : ''}
              </p>
              <div className="space-y-0 max-h-72 overflow-y-auto pr-1">
                {result.history.map((h, i) => (
                  <div key={h.MovementHisID ?? i} className="flex gap-3">
                    {/* Timeline spine */}
                    <div className="flex flex-col items-center pt-0.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
                      {i < result.history.length - 1 && (
                        <div className="w-px flex-1 bg-gray-200 my-1" style={{ minHeight: 24 }} />
                      )}
                    </div>
                    {/* Content */}
                    <div className="pb-4 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-gray-600">{h.FromLocation}</span>
                        <svg className="w-3 h-3 text-gray-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                        <span className="text-xs font-bold text-blue-700">{h.ToLocation}</span>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-[11px] text-gray-400">
                          {h.aDate ? new Date(h.aDate).toLocaleString() : '—'}
                        </span>
                        {h.aUser && (
                          <span className="text-[11px] text-gray-400">by {h.aUser}</span>
                        )}
                      </div>
                      {h.LocationMoveDesc && (
                        <p className="text-[11px] text-gray-500 mt-0.5 truncate">{h.LocationMoveDesc}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : result.current ? (
            <p className="text-sm text-gray-400">No movement history for this MSISDN</p>
          ) : null}

        </div>
      )}
    </div>
  );
}
