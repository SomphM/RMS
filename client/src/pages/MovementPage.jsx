import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../lib/api';
import { useToast } from '../context/ToastContext';
import UploadZone        from '../components/movement/UploadZone';
import PreviewModal      from '../components/movement/PreviewModal';
import BatchHistoryTable from '../components/movement/BatchHistoryTable';
import MsisdnSearch      from '../components/movement/MsisdnSearch';
import PermissionGate    from '../components/PermissionGate';

const TABS = [
  { key: 'upload',  labelKey: 'movement.upload'       },
  { key: 'history', labelKey: 'movement.batchHistory' },
  { key: 'search',  labelKey: 'movement.history'      },
];

const COL_GUIDE = [
  ['A', 'No'], ['B', 'MSISDN ★'], ['C', 'IMSI'], ['D', 'ICCID'], ['E', 'Box No'],
  ['F', 'Type Sim'], ['G', 'Issue Date'], ['H', 'Issued To ★'], ['I', 'Qty'], ['J', 'SRF No'],
];

export default function MovementPage() {
  const { t }   = useTranslation();
  const toast   = useToast();

  const [tab,        setTab]        = useState('upload');
  const [uploading,  setUploading]  = useState(false);
  const [preview,    setPreview]    = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [batches,    setBatches]    = useState([]);
  const [bLoading,   setBLoading]   = useState(false);

  const fetchBatches = useCallback(async () => {
    setBLoading(true);
    try {
      const r = await api.get('/api/movement/batches');
      setBatches(r.data);
    } catch {}
    finally { setBLoading(false); }
  }, []);

  useEffect(() => { fetchBatches(); }, [fetchBatches]);

  const handleFile = async (file) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const r = await api.post('/api/movement/upload', form);
      setPreview(r.data);
    } catch (err) {
      toast(err.response?.data?.message || t('movement.uploadError'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleConfirm = async (batchID) => {
    setConfirming(true);
    try {
      const r = await api.post(`/api/movement/confirm/${batchID}`);
      setPreview(null);
      await fetchBatches();
      setTab('history');
      toast(t('movement.confirmSuccess', { count: r.data.moved }), 'success');
    } catch (err) {
      toast(err.response?.data?.message || t('movement.confirmError'), 'error');
    } finally {
      setConfirming(false);
    }
  };

  const handleCancelPreview = async () => {
    if (preview?.batchID) {
      try { await api.post(`/api/movement/cancel/${preview.batchID}`); } catch {}
    }
    setPreview(null);
  };

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="flex gap-1 bg-white rounded-xl p-1 shadow-sm w-fit">
        {TABS.map(({ key, labelKey }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === key ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-500 hover:bg-gray-100'
            }`}>
            {t(labelKey)}
          </button>
        ))}
      </div>

      {/* Upload tab */}
      {tab === 'upload' && (
        <PermissionGate module="movement" action="upload"
          fallback={
            <div className="bg-white rounded-xl shadow-sm p-12 text-center">
              <p className="text-gray-400 text-sm">{t('common.noPermission')}</p>
            </div>
          }>
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="mb-4">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                {t('movement.upload')}
              </h3>
              <p className="text-xs text-gray-400 mt-1">{t('movement.uploadHint')}</p>
            </div>
            <UploadZone onFile={handleFile} loading={uploading} />
          </div>

          <div className="bg-white rounded-xl shadow-sm px-5 py-4">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">
              {t('movement.columnGuide')}
            </p>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              {COL_GUIDE.map(([col, label]) => (
                <div key={col} className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs
                  ${label.includes('★') ? 'bg-blue-50 border border-blue-100' : 'bg-gray-50'}`}>
                  <span className="font-mono font-bold text-gray-500">{col}</span>
                  <span className={label.includes('★') ? 'text-blue-700 font-medium' : 'text-gray-500'}>
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </PermissionGate>
      )}

      {/* History tab */}
      {tab === 'history' && (
        <BatchHistoryTable batches={batches} loading={bLoading} onRefresh={fetchBatches} />
      )}

      {/* MSISDN Search tab */}
      {tab === 'search' && <MsisdnSearch />}

      {/* Preview modal */}
      {preview && (
        <PreviewModal
          data={preview}
          onConfirm={handleConfirm}
          onCancel={handleCancelPreview}
          confirming={confirming}
        />
      )}
    </div>
  );
}
