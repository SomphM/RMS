import { useTranslation } from 'react-i18next';

const LANGUAGES = [
  { code: 'lo', flag: '🇱🇦', label: 'ລາວ' },
  { code: 'th', flag: '🇹🇭', label: 'ไทย' },
  { code: 'en', flag: '🇬🇧', label: 'EN' },
];

// dark prop: true on dark backgrounds (login page), false on light backgrounds
const LanguageSwitcher = ({ dark = false }) => {
  const { i18n } = useTranslation();
  const current = i18n.language;

  const inactiveClass = dark
    ? 'bg-slate-700 text-slate-300 hover:bg-slate-600'
    : 'bg-gray-100 text-gray-600 hover:bg-gray-200';

  return (
    <div className="flex items-center gap-1">
      {LANGUAGES.map(({ code, flag, label }) => (
        <button
          key={code}
          onClick={() => i18n.changeLanguage(code)}
          title={label}
          className={`px-2 py-1 rounded text-sm transition-colors ${
            current === code ? 'bg-blue-600 text-white font-semibold' : inactiveClass
          }`}
        >
          {flag} {label}
        </button>
      ))}
    </div>
  );
};

export default LanguageSwitcher;
