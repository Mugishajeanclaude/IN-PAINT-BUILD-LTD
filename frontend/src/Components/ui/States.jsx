export function LoadingState({ message = "Loading…" }) {
  return (
    <div role="status" className="rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-card">
      <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-navy-100 border-t-navy-900" />
      <p className="mt-4 text-sm font-medium text-ink-muted">{message}</p>
    </div>
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center shadow-sm">
      <h3 className="text-base font-semibold text-navy-900">{title}</h3>
      {description && <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ message = "Something went wrong. Please try again." }) {
  return (
    <div role="alert" className="rounded-2xl border border-orange-100 bg-orange-50 px-6 py-8 text-center">
      <p className="text-sm font-semibold text-orange-700">{message}</p>
    </div>
  )
}
