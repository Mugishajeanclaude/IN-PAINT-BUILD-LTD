export function Badge({ tone = "navy", children, className = "" }) {
  const styles = {
    navy: "bg-navy-50 text-navy-800 ring-1 ring-inset ring-navy-100",
    orange: "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-100",
    neutral: "bg-muted text-ink-muted ring-1 ring-inset ring-line",
  };
  const style = styles[tone] || styles.navy;
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${style} ${className}`}>
      {children}
    </span>
  );
}
