import { useCallback, useMemo, useRef, useState } from "react";
import { NotificationsContext } from "./notificationsContextDefinition";

const AUTO_DISMISS_MS = 4500;
const MAX_TOASTS = 4;

const TYPE_STYLES = {
  success: {
    iconBg: "bg-emerald-100 text-emerald-700",
    bar: "bg-emerald-500",
    label: "Success",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
        <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  error: {
    iconBg: "bg-orange-100 text-orange-700",
    bar: "bg-orange-500",
    label: "Error",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
        <path d="M12 8v5m0 3.5v.5" strokeLinecap="round" />
        <circle cx="12" cy="12" r="9" />
      </svg>
    ),
  },
  info: {
    iconBg: "bg-navy-50 text-navy-800",
    bar: "bg-navy-800",
    label: "Notification",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
        <path d="M12 11v5m0-8.5v.5" strokeLinecap="round" />
        <circle cx="12" cy="12" r="9" />
      </svg>
    ),
  },
};

function ToastStack({ notifications, dismiss }) {
  if (notifications.length === 0) return null;
  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6">
      {notifications.map((toast) => {
        const style = TYPE_STYLES[toast.type] || TYPE_STYLES.info;
        return (
          <div
            key={toast.id}
            role={toast.type === "error" ? "alert" : "status"}
            className="toast-in pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-2xl border border-line bg-white p-4 shadow-lift"
          >
            <span className={`absolute inset-y-0 left-0 w-1 ${style.bar}`} aria-hidden="true" />
            <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${style.iconBg}`}>
              {style.icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-navy-950">{toast.title}</p>
              {toast.message && <p className="mt-0.5 text-sm leading-snug text-ink-muted">{toast.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-full p-1 text-ink-muted transition-colors hover:bg-navy-50 hover:text-navy-900"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function NotificationsProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const idCounter = useRef(0);

  const dismiss = useCallback((id) => {
    setNotifications((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (type, message, title) => {
      idCounter.current += 1;
      const id = `toast-${idCounter.current}-${Date.now()}`;
      const fallbackTitle = (TYPE_STYLES[type] || TYPE_STYLES.info).label;
      setNotifications((prev) => [...prev.slice(-(MAX_TOASTS - 1)), { id, type, message, title: title || fallbackTitle }]);
      window.setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
    },
    [dismiss]
  );

  const value = useMemo(
    () => ({
      notifications,
      dismiss,
      notify,
      success: (message, title) => notify("success", message, title),
      error: (message, title) => notify("error", message, title),
      info: (message, title) => notify("info", message, title),
    }),
    [notifications, dismiss, notify]
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
      <ToastStack notifications={notifications} dismiss={dismiss} />
    </NotificationsContext.Provider>
  );
}
