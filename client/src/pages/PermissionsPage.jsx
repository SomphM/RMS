import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../lib/api';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { CardSkeleton } from '../components/ui/Skeleton';

const ROLES   = ['admin', 'manager', 'staff', 'viewer'];
const MODULES = ['dashboard', 'movement', 'locations', 'users', 'permissions', 'reports'];
const ACTIONS = [
  { key: 'CanView',    label: 'permissions.view'    },
  { key: 'CanUpload',  label: 'permissions.upload'  },
  { key: 'CanApprove', label: 'permissions.approve' },
];

function emptyMatrix() {
  const m = {};
  for (const role of ROLES) {
    m[role] = {};
    for (const mod of MODULES) {
      m[role][mod] = { CanView: false, CanUpload: false, CanApprove: false };
    }
  }
  return m;
}

export default function PermissionsPage() {
  const { t } = useTranslation();
  const toast  = useToast();

  const [matrix,  setMatrix]  = useState(emptyMatrix());
  const [loading, setLoading] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [dirty,   setDirty]   = useState(false);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.get('/api/admin/permissions')
      .then(({ data }) => {
        const m = emptyMatrix();
        for (const row of data) {
          if (m[row.Role]?.[row.Module]) {
            m[row.Role][row.Module] = {
              CanView:    !!row.CanView,
              CanUpload:  !!row.CanUpload,
              CanApprove: !!row.CanApprove,
            };
          }
        }
        setMatrix(m);
      })
      .catch(e => toast(e.response?.data?.message || t('common.errorLoad'), 'error'))
      .finally(() => setLoading(false));
  }, []);

  const toggle = (role, mod, action) => {
    setMatrix(m => ({
      ...m,
      [role]: { ...m[role], [mod]: { ...m[role][mod], [action]: !m[role][mod][action] } },
    }));
    setDirty(true);
  };

  const doSave = async () => {
    setSaving(true);
    const rows = [];
    for (const role of ROLES) {
      for (const mod of MODULES) {
        rows.push({ Role: role, Module: mod, ...matrix[role][mod] });
      }
    }
    try {
      await api.put('/api/admin/permissions', rows);
      setDirty(false);
      toast(t('permissions.saved'), 'success');
    } catch (e) {
      toast(e.response?.data?.message || t('common.errorSave'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">{t('permissions.title')}</h1>
        <button
          className="btn-primary text-sm disabled:opacity-50"
          onClick={() => setConfirm(true)}
          disabled={!dirty || saving}
        >
          {saving ? t('common.loading') : t('common.save')}
          {dirty && !saving && <span className="ml-1.5 w-2 h-2 bg-amber-300 rounded-full inline-block" />}
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <CardSkeleton lines={8} />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm border-collapse">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider w-36">
                    {t('permissions.module')}
                  </th>
                  {ROLES.map(role => (
                    <th key={role} colSpan={3}
                      className="px-3 py-3 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider border-l border-slate-200">
                      {role}
                    </th>
                  ))}
                </tr>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th />
                  {ROLES.map(role =>
                    ACTIONS.map(act => (
                      <th key={`${role}-${act.key}`}
                        className="px-2 py-2 text-center text-[10px] font-normal text-slate-400 border-l border-slate-100">
                        {t(act.label)}
                      </th>
                    ))
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {MODULES.map(mod => (
                  <tr key={mod} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 font-medium text-slate-700">
                      {t(`nav.${mod}`) || mod}
                    </td>
                    {ROLES.map(role =>
                      ACTIONS.map(act => (
                        <td key={`${role}-${act.key}`}
                          className="px-2 py-3 text-center border-l border-slate-100">
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-blue-600 cursor-pointer"
                            checked={!!matrix[role]?.[mod]?.[act.key]}
                            onChange={() => toggle(role, mod, act.key)}
                          />
                        </td>
                      ))
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-400">{t('permissions.hint')}</p>

      {confirm && (
        <ConfirmDialog
          title={t('common.confirmAction')}
          message={t('permissions.saveConfirm')}
          onConfirm={() => { setConfirm(false); doSave(); }}
          onCancel={() => setConfirm(false)}
        />
      )}
    </div>
  );
}
