export function Field({ label, htmlFor, error, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-navy-900">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-ink-muted">{hint}</p>}
      {error && <p className="text-xs font-medium text-orange-700">{error}</p>}
    </div>
  )
}

const controlClass =
  "w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink shadow-sm placeholder:text-ink-muted/70 transition focus:border-navy-300 focus:outline-none focus:ring-4 focus:ring-navy-100 disabled:cursor-not-allowed disabled:bg-muted";

export function Input(props) {
  return <input className={`${controlClass} ${props.className || ""}`} {...props} />;
}

export function Select({ children, ...props }) {
  return (
    <select className={`${controlClass} ${props.className || ""}`} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ rows = 4, ...props }) {
  return <textarea rows={rows} className={`${controlClass} ${props.className || ""}`} {...props} />;
}
