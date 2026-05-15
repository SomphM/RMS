import { useTranslation } from 'react-i18next';

export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  confirmClass = 'btn-primary',
  onConfirm,
  onCancel,
}) {
  const { t } = useTranslation();

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40" onClick={onCancel}>
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 space-y-4"
        onClick={e => e.stopPropagation()}
      >
        {title && <h3 className="font-semibold text-slate-800">{title}</h3>}
        <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
        <div className="flex justify-end gap-3 pt-1">
          <button className="btn-ghost" onClick={onCancel}>{t('common.cancel')}</button>
          <button className={confirmClass} onClick={onConfirm}>
            {confirmLabel || t('common.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
