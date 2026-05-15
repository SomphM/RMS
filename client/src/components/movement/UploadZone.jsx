import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

const UploadZone = ({ onFile, loading }) => {
  const { t } = useTranslation();
  const inputRef = useRef();
  const [dragging, setDragging] = useState(false);

  const handle = (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      alert('Only .xlsx files are accepted');
      return;
    }
    onFile(file);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); handle(e.dataTransfer.files[0]); }}
      onClick={() => !loading && inputRef.current.click()}
      className={`border-2 border-dashed rounded-xl p-12 flex flex-col items-center gap-3
                  transition-colors cursor-pointer select-none
                  ${loading ? 'opacity-50 cursor-wait' : ''}
                  ${dragging
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-blue-400 bg-gray-50/60 hover:bg-blue-50/30'}`}
    >
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors
                       ${dragging ? 'bg-blue-100' : 'bg-white shadow-sm border border-gray-100'}`}>
        {loading ? (
          <div className="w-6 h-6 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        ) : (
          <svg className={`w-7 h-7 ${dragging ? 'text-blue-600' : 'text-gray-400'}`}
               fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-gray-500 font-medium">Parsing file…</p>
      ) : (
        <>
          <div className="text-center">
            <p className="text-sm font-semibold text-gray-700">{t('movement.upload')}</p>
            <p className="text-xs text-gray-400 mt-0.5">
              {t('movement.dropHint')}
            </p>
          </div>
          <span className="px-3 py-1 bg-white border border-gray-200 rounded-full text-xs text-gray-500 shadow-sm">
            .xlsx · max 10 MB
          </span>
        </>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".xlsx"
        className="hidden"
        onChange={(e) => handle(e.target.files[0])}
      />
    </div>
  );
};

export default UploadZone;
