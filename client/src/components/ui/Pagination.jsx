import { useTranslation } from 'react-i18next';

const PAGE_SIZES = [20, 50, 100];

export default function Pagination({ page, pageSize, total, onChange, onPageSizeChange }) {
  const { t } = useTranslation();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total ? (page - 1) * pageSize + 1 : 0;
  const end   = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 text-xs text-slate-500 bg-white">
      <div className="flex items-center gap-2">
        <span>{t('common.rowsPerPage')}:</span>
        <select
          className="border border-slate-200 rounded px-1.5 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-400"
          value={pageSize}
          onChange={e => { onPageSizeChange(parseInt(e.target.value)); onChange(1); }}
        >
          {PAGE_SIZES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <span>{start}–{end} / {total}</span>

      <div className="flex items-center gap-1">
        <PageBtn onClick={() => onChange(1)}       disabled={page <= 1}        label="«" />
        <PageBtn onClick={() => onChange(page - 1)} disabled={page <= 1}        label="‹" />
        <span className="px-2 py-1 text-slate-700 font-medium">{page} / {totalPages}</span>
        <PageBtn onClick={() => onChange(page + 1)} disabled={page >= totalPages} label="›" />
        <PageBtn onClick={() => onChange(totalPages)} disabled={page >= totalPages} label="»" />
      </div>
    </div>
  );
}

function PageBtn({ onClick, disabled, label }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-7 h-7 flex items-center justify-center rounded text-slate-500 hover:bg-slate-100
                 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-medium"
    >
      {label}
    </button>
  );
}
