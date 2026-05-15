const DefaultIcon = () => (
  <svg className="w-12 h-12 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.2}
      d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
  </svg>
);

export default function EmptyState({ icon, title, message, action }) {
  return (
    <tr>
      <td colSpan={99}>
        <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-2">
          {icon || <DefaultIcon />}
          {title   && <p className="font-medium text-slate-500 text-sm mt-1">{title}</p>}
          {message && <p className="text-xs text-slate-400">{message}</p>}
          {action  && <div className="mt-3">{action}</div>}
        </div>
      </td>
    </tr>
  );
}
