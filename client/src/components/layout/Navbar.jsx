import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import LanguageSwitcher from '../LanguageSwitcher';

const ROLE_BADGE = {
  admin:       'bg-purple-100 text-purple-700',
  inventory:   'bg-blue-100   text-blue-700',
  rse:         'bg-cyan-100   text-cyan-700',
  des:         'bg-teal-100   text-teal-700',
  team_leader: 'bg-orange-100 text-orange-700',
  sale:        'bg-green-100  text-green-700',
};

const Navbar = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const badgeClass = ROLE_BADGE[user?.Role] ?? 'bg-gray-100 text-gray-600';

  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0 z-10">

      <span className="text-sm font-semibold text-gray-700 tracking-tight">
        {t('app.title')}
      </span>

      <div className="flex items-center gap-3">
        <LanguageSwitcher />

        <div className="h-5 w-px bg-gray-200" />

        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide ${badgeClass}`}>
          {user?.Role}
        </span>

        <span className="text-sm text-gray-700 font-medium">
          {user?.FullName || user?.Username}
        </span>

        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-red-600
                     px-2.5 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
          title={t('auth.logout')}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          {t('auth.logout')}
        </button>
      </div>

    </header>
  );
};

export default Navbar;
