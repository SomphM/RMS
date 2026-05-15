import { useTranslation } from 'react-i18next';

const BADGE = {
  ok:       'bg-green-100  text-green-700',
  warning:  'bg-yellow-100 text-yellow-700',
  error:    'bg-red-100    text-red-700',
};

const MetaCell = ({ label, value }) => (
  <div className="bg-gray-50 rounded-xl p-3 min-w-0">
    <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold truncate">{label}</p>
    <p className="text-sm font-bold text-gray-800 mt-0.5 truncate">{value || '—'}</p>
  </div>
);

export default function PreviewModal({ data, onConfirm, onCancel, confirming }) {
  const { t } = useTranslation();
  const { batchID, metadata, preview, totalCount, unmatchedNames, errors } = data;

  const validCount = totalCount - errors.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={!confirming ? onCancel : undefined} />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
          <h2 className="font-bold text-gray-800 text-base">{t('movement.preview')}</h2>
          {!confirming && (
            <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

          {/* Metadata */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <MetaCell label={t('movement.srfNo')}   value={metadata.SRF_No} />
            <MetaCell label={t('movement.typeSim')} value={metadata.TypeSim} />
            <MetaCell label={t('movement.issuedTo')} value={metadata.Requester} />
            <MetaCell label="Total" value={totalCount} />
            <MetaCell label="Issue Date" value={metadata.IssueDate ? new Date(metadata.IssueDate).toLocaleDateString() : null} />
          </div>

          {/* Unmatched warning */}
          {unmatchedNames.length > 0 && (
            <div className="flex items-start gap-3 bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3">
              <svg className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div>
                <p className="text-sm font-semibold text-yellow-800">{t('movement.unmatchedWarning')}</p>
                <p className="text-xs text-yellow-700 mt-0.5 break-all">{unmatchedNames.join(', ')}</p>
              </div>
            </div>
          )}

          {/* Validation errors */}
          {errors.length > 0 && (
            <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <svg className="w-4 h-4 text-red-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <p className="text-sm text-red-700 font-medium">
                {errors.length} row{errors.length > 1 ? 's' : ''} have validation errors and will be skipped
              </p>
            </div>
          )}

          {/* Preview table */}
          <div>
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Preview — first {preview.length} of {totalCount} rows
            </p>
            <div className="rounded-xl border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-50 text-[10px] text-gray-400 uppercase tracking-wide">
                      <th className="px-3 py-2.5 text-left font-semibold">MSISDN</th>
                      <th className="px-3 py-2.5 text-left font-semibold">IMSI</th>
                      <th className="px-3 py-2.5 text-left font-semibold">{t('movement.issuedTo')}</th>
                      <th className="px-3 py-2.5 text-left font-semibold">{t('movement.matchedLocation')}</th>
                      <th className="px-3 py-2.5 text-left font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {preview.map((row, i) => {
                      const hasErr    = row.validationErrors?.length > 0;
                      const unmatched = !row.LocationID;
                      const badge     = hasErr ? 'error' : unmatched ? 'warning' : 'ok';
                      const label     = hasErr ? row.validationErrors[0] : unmatched ? 'Unmatched' : 'Ready';
                      return (
                        <tr key={i} className={hasErr ? 'bg-red-50/40' : unmatched ? 'bg-yellow-50/40' : ''}>
                          <td className="px-3 py-2 font-mono font-semibold text-gray-700">{row.MSISDN}</td>
                          <td className="px-3 py-2 font-mono text-gray-400">{row.IMSI || '—'}</td>
                          <td className="px-3 py-2 text-gray-600">{row.IssuedTo || '—'}</td>
                          <td className="px-3 py-2 text-gray-600">
                            {row.LocationName || <span className="text-yellow-600 font-medium">Not matched</span>}
                          </td>
                          <td className="px-3 py-2">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${BADGE[badge]}`}>
                              {label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-3 shrink-0">
          <p className="text-xs text-gray-400">
            <span className="font-semibold text-gray-700">{validCount}</span> of {totalCount} SIMs ready to move
          </p>
          <div className="flex gap-2">
            <button
              onClick={onCancel}
              disabled={confirming}
              className="px-4 py-2 rounded-lg text-sm border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 transition-colors"
            >
              {t('movement.cancel')}
            </button>
            <button
              onClick={() => onConfirm(batchID)}
              disabled={confirming || validCount === 0}
              className="px-5 py-2 rounded-lg text-sm bg-blue-600 hover:bg-blue-500 active:bg-blue-700
                         text-white font-semibold disabled:opacity-40 flex items-center gap-2 transition-colors
                         shadow-md shadow-blue-900/20"
            >
              {confirming && (
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
              )}
              {t('movement.confirm')} ({validCount} SIMs)
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
