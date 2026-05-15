import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../lib/api';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import Pagination from '../components/ui/Pagination';
import { TableSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';

const LAO_PROVINCES = [
  { value: 'Attapu',                key: 'attapu'              },
  { value: 'Bokeo',                 key: 'bokeo'               },
  { value: 'Bolikhamxai',           key: 'bolikhamxai'         },
  { value: 'Champasak',             key: 'champasak'           },
  { value: 'Houaphan',              key: 'houaphan'            },
  { value: 'Khammouan',             key: 'khammouan'           },
  { value: 'Louang Namtha',         key: 'louangNamtha'        },
  { value: 'Louangphrabang',        key: 'louangphrabang'      },
  { value: 'Oudômxai',              key: 'oudomxai'            },
  { value: 'Phôngsali',             key: 'phongsali'           },
  { value: 'Saravan',               key: 'saravan'             },
  { value: 'Savannakhét',           key: 'savannakhet'         },
  { value: 'Vientiane',             key: 'vientiane'           },
  { value: 'Vientiane [prefecture]',key: 'vientianePrefecture' },
  { value: 'Xaignabouri',           key: 'xaignabouri'         },
  { value: 'Xaisômboun',            key: 'xaisomboun'          },
  { value: 'Xékong',                key: 'xekong'              },
  { value: 'Xiangkhoang',           key: 'xiangkhoang'         },
];

function EditModal({ loc, onClose, onSaved }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [form, setForm] = useState({
    Location:   loc.Location   || '',
    Department: loc.Department || '',
    Province:   loc.Province   || '',
    Limit:      loc.Limit      ?? '',
    SaleCode:   loc.SaleCode   || '',
    IsActive:   !!loc.IsActive,
  });
  const [saving,     setSaving]     = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const doSave = async () => {
    setSaving(true);
    try {
      await api.put(`/api/locations/${loc.LocationID}`, {
        ...form,
        Limit: form.Limit !== '' ? parseInt(form.Limit) : null,
      });
      toast(t('locations.saved'), 'success');
      onSaved();
    } catch (e) {
      toast(e.response?.data?.message || t('common.errorSave'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    // Confirm before deactivating
    if (loc.IsActive && !form.IsActive) {
      setConfirmOff(true);
    } else {
      doSave();
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-800">{t('locations.edit')}</h2>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">{t('locations.location')}</label>
              <input className="input" value={form.Location} onChange={e => set('Location', e.target.value)} />
            </div>
            <div>
              <label className="label">{t('locations.department')}</label>
              <input className="input" value={form.Department} onChange={e => set('Department', e.target.value)} />
            </div>
            <div>
              <label className="label">{t('locations.province')}</label>
              <select className="input" value={form.Province} onChange={e => set('Province', e.target.value)}>
                <option value="">—</option>
                {LAO_PROVINCES.map(p => (
                  <option key={p.value} value={p.value}>{t(`provinces.${p.key}`)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">{t('locations.limit')}</label>
              <input type="number" className="input" value={form.Limit} onChange={e => set('Limit', e.target.value)} />
            </div>
            <div>
              <label className="label">{t('locations.saleCode')}</label>
              <input className="input" value={form.SaleCode} onChange={e => set('SaleCode', e.target.value)} />
            </div>
            <div>
              <label className="label">{t('locations.balance')}</label>
              <input className="input bg-slate-50 cursor-not-allowed text-slate-500" value={loc.Balance ?? 0} readOnly />
            </div>
            <div className="flex items-center gap-2 col-span-1">
              <input id="isActive" type="checkbox" className="h-4 w-4 accent-blue-600"
                checked={form.IsActive} onChange={e => set('IsActive', e.target.checked)} />
              <label htmlFor="isActive" className="text-sm text-slate-700">{t('locations.isActive')}</label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
            <button className="btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? t('common.loading') : t('common.save')}
            </button>
          </div>
        </div>
      </div>

      {confirmOff && (
        <ConfirmDialog
          title={t('common.confirmAction')}
          message={t('common.deactivateConfirm')}
          confirmLabel={t('common.confirm')}
          confirmClass="btn-primary bg-amber-500 hover:bg-amber-600 focus:ring-amber-400"
          onConfirm={() => { setConfirmOff(false); doSave(); }}
          onCancel={() => setConfirmOff(false)}
        />
      )}
    </>
  );
}

export default function LocationsPage() {
  const { t } = useTranslation();
  const toast = useToast();

  const [rows,        setRows]        = useState([]);
  const [departments, setDepartments] = useState([]);
  const [provinces,   setProvinces]   = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [search,      setSearch]      = useState('');
  const [filters,     setFilters]     = useState({ department: '', province: '', isActive: '1' });
  const [editing,     setEditing]     = useState(null);
  const [page,        setPage]        = useState(1);
  const [pageSize,    setPageSize]    = useState(20);

  const debouncedSearch = useDebounce(search, 300);

  const setF = (k, v) => { setFilters(f => ({ ...f, [k]: v })); setPage(1); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (debouncedSearch)      params.search     = debouncedSearch;
      if (filters.department)   params.department = filters.department;
      if (filters.province)     params.province   = filters.province;
      if (filters.isActive !== '') params.isActive = filters.isActive;
      const { data } = await api.get('/api/locations', { params });
      setRows(data);
      setPage(1);
    } catch (e) {
      toast(e.response?.data?.message || t('common.errorLoad'), 'error');
    }
    setLoading(false);
  }, [debouncedSearch, filters, t, toast]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    api.get('/api/locations/departments').then(r => setDepartments(r.data)).catch(() => {});
    api.get('/api/locations/provinces').then(r => setProvinces(r.data)).catch(() => {});
  }, []);

  const total  = rows.length;
  const sliced = rows.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="p-6 space-y-5">
      <h1 className="text-xl font-bold text-slate-800">{t('locations.title')}</h1>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
        <input
          className="input col-span-2 md:col-span-1"
          placeholder={t('common.search')}
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
        />
        <select className="input" value={filters.department} onChange={e => setF('department', e.target.value)}>
          <option value="">{t('locations.allDepts')}</option>
          {departments.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className="input" value={filters.province} onChange={e => setF('province', e.target.value)}>
          <option value="">{t('locations.allProvinces')}</option>
          {provinces.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="input" value={filters.isActive} onChange={e => setF('isActive', e.target.value)}>
          <option value="">{t('locations.allStatus')}</option>
          <option value="1">{t('locations.active')}</option>
          <option value="0">{t('locations.inactive')}</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
              <tr>
                {['#','locations.location','locations.department','locations.province',
                  'locations.balance','locations.limit','locations.saleCode','locations.isActive',''].map((k, i) => (
                  <th key={i} className="px-4 py-3 text-left font-medium whitespace-nowrap">
                    {k.includes('.') ? t(k) : k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <TableSkeleton rows={6} cols={9} />
              ) : !sliced.length ? (
                <EmptyState title={t('common.noResults')} message={t('common.tryDifferentFilter')} />
              ) : sliced.map((r, i) => (
                <tr key={r.LocationID} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-slate-400 text-xs">{(page - 1) * pageSize + i + 1}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{r.Location}</td>
                  <td className="px-4 py-3 text-slate-600">{r.Department}</td>
                  <td className="px-4 py-3 text-slate-600">{r.Province}</td>
                  <td className="px-4 py-3 font-semibold text-blue-700">{r.Balance ?? 0}</td>
                  <td className="px-4 py-3 text-slate-500">{r.Limit ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-500 font-mono text-xs">{r.SaleCode || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                      ${r.IsActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                      {r.IsActive ? t('locations.active') : t('locations.inactive')}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => setEditing(r)}
                      className="text-xs text-blue-600 hover:text-blue-800 font-medium">
                      {t('common.edit')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page} pageSize={pageSize} total={total}
          onChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
        />
      </div>

      {editing && (
        <EditModal
          loc={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}
    </div>
  );
}
