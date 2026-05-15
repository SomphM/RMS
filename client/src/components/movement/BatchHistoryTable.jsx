import { useTranslation } from 'react-i18next';

const STATUS = {
  pending:   { cls: 'bg-yellow-100 text-yellow-700', label: 'Pending' },
  confirmed: { cls: 'bg-green-100  text-green-700',  label: 'Confirmed' },
  cancelled: { cls: 'bg-gray-100   text-gray-500',   label: 'Cancelled' },
};

export default function BatchHistoryTable({ batches, loading, onRefresh }) {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          {t('movement.batchHistory')}
        </h3>
        <button
          onClick={onRefresh}
          className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-medium"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-14">
          <div className="w-7 h-7 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-[11px] text-gray-400 uppercase tracking-wide">
                <th className="px-4 py-3 text-left font-semibold">{t('movement.srfNo')}</th>
                <th className="px-4 py-3 text-left font-semibold">{t('movement.typeSim')}</th>
                <th className="px-4 py-3 text-right font-semibold">Qty</th>
                <th className="px-4 py-3 text-left font-semibold">{t('movement.to')}</th>
                <th className="px-4 py-3 text-left font-semibold">Uploaded By</th>
                <th className="px-4 py-3 text-left font-semibold">Date</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {batches.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-300 text-sm">
                    No upload batches yet
                  </td>
                </tr>
              ) : batches.map((b) => {
                const st = STATUS[b.Status] ?? { cls: 'bg-gray-100 text-gray-500', label: b.Status };
                return (
                  <tr key={b.BatchID} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-gray-700">{b.SRF_No || '—'}</td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{b.TypeSim || '—'}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-gray-700 text-xs">
                      {b.TotalQty?.toLocaleString() ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{b.ToLocation || '—'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{b.UploadedByName || '—'}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">
                      {b.UploadedAt ? new Date(b.UploadedAt).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${st.cls}`}>
                        {st.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
