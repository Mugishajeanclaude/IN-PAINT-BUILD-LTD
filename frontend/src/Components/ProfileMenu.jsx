import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useNotifications } from "../context/useNotifications";
import { dashboardPath, roleLabels } from "../utils/roles";

export function userInitials(user) {
  const parts = String(user?.name || "?").trim().split(/\s+/).filter(Boolean);
  const letters = parts.slice(0, 2).map((part) => part[0]).join("");
  return (letters || "?").toUpperCase();
}

export function UserAvatar({ user, className = "h-9 w-9 text-sm" }) {
  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={user.name ? `${user.name}'s profile picture` : "Profile picture"}
        className={`${className} shrink-0 rounded-full border border-line object-cover`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${className} inline-flex shrink-0 items-center justify-center rounded-full bg-navy-900 font-bold text-white`}
    >
      {userInitials(user)}
    </span>
  );
}

export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const notify = useNotifications();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function onPointerDown(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function handleSignOut() {
    setOpen(false);
    await logout();
    notify.info("You have been signed out.", "Signed out");
    navigate("/", { replace: true });
  }

  if (!user) return null;

  const linkClass =
    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-navy-900 transition-colors hover:bg-navy-50";

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
        className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pr-3 pl-1.5 text-sm font-semibold text-navy-900 shadow-sm transition-colors hover:bg-navy-50"
      >
        <UserAvatar user={user} />
        <span className="hidden max-w-[120px] truncate md:inline">{user.name}</span>
        <svg
          viewBox="0 0 24 24"
          className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="animate-scale-in absolute top-[calc(100%+8px)] right-0 z-50 w-72 rounded-2xl border border-line bg-white p-2 shadow-lift"
        >
          <div className="flex items-center gap-3 px-3 py-3">
            <UserAvatar user={user} className="h-11 w-11 text-base" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-navy-950">{user.name}</p>
              <p className="truncate text-xs text-ink-muted">{user.email}</p>
              <p className="mt-0.5 text-xs font-semibold text-orange-700">
                {roleLabels[user.role] || user.role}
              </p>
            </div>
          </div>
          <div className="border-t border-line pt-1">
            <Link to="/profile" className={linkClass} onClick={() => setOpen(false)}>
              Profile settings
            </Link>
            <Link to={dashboardPath(user.role)} className={linkClass} onClick={() => setOpen(false)}>
              My dashboard
            </Link>
            <div className="mt-1 border-t border-line pt-1">
              <button type="button" className={`${linkClass} w-full text-left`} onClick={handleSignOut}>
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
