import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import LanguageSwitcher from '../components/LanguageSwitcher';

export default function LoginPage() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(username, password);
      navigate(user.Role === 'admin' ? '/admin/dashboard' : '/dashboard', { replace: true });
    } catch (err) {
      const msgKey = err.response?.data?.message ?? 'login.error.invalid';
      setError(t(msgKey, { defaultValue: t('login.error.invalid') }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      {/* Top bar — language switcher */}
      <div className="flex justify-end px-6 pt-5">
        <LanguageSwitcher dark />
      </div>

      {/* Main content */}
      <div className="flex flex-1 items-center justify-center px-4">
        <div className="w-full max-w-sm">

          {/* Logo */}
          <div className="flex flex-col items-center mb-8 select-none">
            <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-900/50 mb-4">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                  d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-white tracking-wide">{t('login.title')}</h1>
            <p className="text-slate-400 text-sm mt-1">{t('login.subtitle')}</p>
          </div>

          {/* Card */}
          <div className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl px-8 py-8">
            <form onSubmit={handleSubmit} className="space-y-5">

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  {t('login.username')}
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoFocus
                  autoComplete="username"
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-700 border border-slate-600
                             text-white placeholder-slate-500
                             focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500
                             transition-colors text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  {t('login.password')}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-700 border border-slate-600
                             text-white placeholder-slate-500
                             focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500
                             transition-colors text-sm"
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">
                  <svg className="w-4 h-4 text-red-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <span className="text-red-400 text-sm">{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-500 active:bg-blue-700
                           disabled:opacity-50 disabled:cursor-not-allowed
                           text-white text-sm font-semibold py-2.5 rounded-lg
                           transition-colors shadow-lg shadow-blue-900/30 mt-1"
              >
                {loading
                  ? <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      {t('common.loading')}
                    </span>
                  : t('login.submit')
                }
              </button>

            </form>
          </div>

          <p className="text-center text-slate-600 text-xs mt-6">
            Unitel © {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </div>
  );
}
