// lo and th: DD/MM/YYYY  |  en: MM/DD/YYYY
export const formatDate = (date, lang = 'lo') => {
  if (!date) return '—';
  const d = new Date(date);
  if (isNaN(d)) return '—';
  const day   = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year  = d.getFullYear();
  return lang === 'en' ? `${month}/${day}/${year}` : `${day}/${month}/${year}`;
};

export const formatDateTime = (date, lang = 'lo') => {
  if (!date) return '—';
  const d = new Date(date);
  if (isNaN(d)) return '—';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${formatDate(date, lang)} ${hh}:${mm}`;
};

// Returns ISO date string YYYY-MM-DD suitable for <input type="date">
export const toInputDate = (date) => {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d)) return '';
  return d.toISOString().slice(0, 10);
};

// Returns Date at start-of-day N days ago
export const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
};
