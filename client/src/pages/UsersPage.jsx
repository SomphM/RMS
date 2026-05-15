import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../lib/api';
import { useToast } from '../context/ToastContext';
import Pagination from '../components/ui/Pagination';
import { TableSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';

const ROLES = ['admin', 'manager', 'staff', 'viewer'];
const ROLE_BADGE = {
  admin:   'bg-purple-100 text-purple-700',
  manager: 'bg-blue-100 text-blue-700',
  staff:   'bg-green-100 text-green-700',
  viewer:  'bg-gray-100 text-gray-600',
};

function UserModal({ user, locations, onClose, onSaved }) {
  const { t } = useTranslation();
  const toast = useToast();
  const isEdit = !!user;
  const [form, setForm] = useState({
    FullName:   user?.FullName   || '',
    Username:   user?.Username   || '',
    Password:   '',
    Role:       user?.Role       || 'staff',
    LocationID: user?.LocationID || '',
    IsActive:   user != null ? !!user.IsActive : true,
  });
  const [saving,     setSaving]     = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const doSave = async () => {
    setSaving(true);
    try {
      const body = { ...form, LocationID: form.LocationID || null };
      if (isEdit) {
        const { Password: _pw, Username: _un, ...editBody } = body;
        await api.put(`/api/admin/users/${user.UserID}`, editBody);
      } else {
        if (!body.Password) { toast(t('users.pwRequired'), 'warning'); setSaving(false); return; }
        await api.post('/api/admin/users', body);
      }
      toast(t('users.saved'), 'success');
      onSaved();
    } catch (e) {
      toast(e.response?.data?.message || t('common.errorSave'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    if (isEdit && user.IsActive && !form.IsActive) {
      setConfirmOff(true);
    } else {
      doSave();
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-800">
            {isEdit ? t('users.editUser') : t('users.addUser')}
          </h2>

          <div className="space-y-3">
            <div>
              <label className="label">{t('users.fullName')}</label>
              <input className="input" value={form.FullName}
                onChange={e => set('FullName', e.target.value)} />
            </div>
            {!isEdit && (
              <>
                <div>
                  <label className="label">{t('auth.username')}</label>
                  <input className="input" value={form.Username}
                    onChange={e => set('Username', e.target.value)} />
                </div>
                <div>
                  <label className="label">{t('auth.password')}</label>
                  <input type="password" className="input" value={form.Password}
                    onChange={e => set('Password', e.target.value)} />
                </div>
              </>
            )}
            <div>
              <label className="label">{t('users.role')}</label>
              <select className="input" value={form.Role} onChange={e => set('Role', e.target.value)}>
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t('users.linkLocation')}</label>
              <select className="input" value={form.LocationID}
                onChange={e => set('LocationID', e.target.value)}>
                <option value="">— {t('users.noLocation')} —</option>
                {locations.map(l => (
                  <option key={l.LocationID} value={l.LocationID}>{l.Location}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input id="uActive" type="checkbox" className="h-4 w-4 accent-blue-600"
                checked={form.IsActive} onChange={e => set('IsActive', e.target.checked)} />
              <label htmlFor="uActive" className="text-sm text-slate-700">{t('users.active')}</label>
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
          confirmClass="btn-primary bg-amber-500 hover:bg-amber-600 focus:ring-amber-400"
          onConfirm={() => { setConfirmOff(false); doSave(); }}
          onCancel={() => setConfirmOff(false)}
        />
      )}
    </>
  );
}

function ResetPasswordModal({ user, onClose }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [pw,    setPw]    = useState('');
  const [saving,setSaving] = useState(false);
  const [done,  setDone]  = useState(false);

  const save = async () => {
    if (pw.length < 6) { toast(t('users.pwMinLength'), 'warning'); return; }
    setSaving(true);
    try {
      await api.post(`/api/admin/users/${user.UserID}/reset-password`, { newPassword: pw });
      setDone(true);
      toast(t('users.pwReset'), 'success');
    } catch (e) {
      toast(e.response?.data?.message || t('common.errorSave'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-800">{t('users.resetPw')}</h2>
        <p className="text-sm text-slate-500">{user.FullName} ({user.Username})</p>

        {!done ? (
          <input type="password" className="input" placeholder={t('users.newPassword')}
            value={pw} onChange={e => setPw(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && save()} />
        ) : (
          <p className="text-green-600 text-sm">{t('users.pwReset')}</p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
          {!done && (
            <button className="btn-primary" onClick={save} disabled={saving}>
              {saving ? t('common.loading') : t('users.resetPw')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const { t } = useTranslation();
  const toast = useToast();

  const [users,     setUsers]     = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [modal,     setModal]     = useState(null);
  const [page,      setPage]      = useState(1);
  const [pageSize,  setPageSize]  = useState(20);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/admin/users');
      setUsers(data);
    } catch (e) {
      toast(e.response?.data?.message || t('common.errorLoad'), 'error');
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    api.get('/api/locations', { params: { isActive: '1' } })
      .then(r => setLocations(r.data))
      .catch(() => {});
  }, []);

  const total  = users.length;
  const sliced = users.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">{t('users.title')}</h1>
        <button className="btn-primary text-sm" onClick={() => setModal({ type: 'create' })}>
          + {t('users.addUser')}
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
              <tr>
                {['#','users.fullName','users.username','users.role',
                  'users.location','users.active',''].map((k, i) => (
                  <th key={i} className="px-4 py-3 text-left font-medium whitespace-nowrap">
                    {k.includes('.') ? t(k) : k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <TableSkeleton rows={6} cols={7} />
              ) : !sliced.length ? (
                <EmptyState title={t('common.noResults')} />
              ) : sliced.map((u, i) => (
                <tr key={u.UserID} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-slate-400 text-xs">{(page - 1) * pageSize + i + 1}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{u.FullName}</td>
                  <td className="px-4 py-3 text-slate-500 font-mono text-xs">{u.Username}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                      ${ROLE_BADGE[u.Role] || 'bg-gray-100 text-gray-600'}`}>
                      {u.Role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.Location || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                      ${u.IsActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                      {u.IsActive ? t('users.active') : t('users.inactive')}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3">
                      <button onClick={() => setModal({ type: 'edit', user: u })}
                        className="text-xs text-blue-600 hover:text-blue-800 font-medium">
                        {t('common.edit')}
                      </button>
                      <button onClick={() => setModal({ type: 'reset', user: u })}
                        className="text-xs text-amber-600 hover:text-amber-800 font-medium">
                        {t('users.resetPw')}
                      </button>
                    </div>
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

      {(modal?.type === 'create' || modal?.type === 'edit') && (
        <UserModal
          user={modal.user ?? null}
          locations={locations}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load(); }}
        />
      )}
      {modal?.type === 'reset' && (
        <ResetPasswordModal user={modal.user} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
