import { Link, useLocation } from "react-router-dom";
import Container from "./ui/Container";
import ProfileMenu from "./ProfileMenu";
import ThemeToggle from "./ThemeToggle";
import { useAuth } from "../context/useAuth";
import { roleLabels } from "../utils/roles";

export default function DashboardShell({ title, subtitle, children }) {
  const { user, error } = useAuth();
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-muted">
      <header className="sticky top-0 z-50 border-b border-line bg-white/85 backdrop-blur-md">
        <Container className="flex flex-wrap items-center justify-between gap-4 py-3">
          <div className="flex items-center gap-4">
            <img src="/logo.png" alt="IN Paint & Build Ltd" className="h-12 w-auto rounded-lg bg-white p-1 object-contain dark:bg-[#ffffff]" />
            <div>
              <p className="text-[11px] font-bold tracking-widest text-orange-600 uppercase">
                {roleLabels[user.role]} Portal
              </p>
              <p className="text-sm font-semibold text-navy-900">{title}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="text-sm font-medium text-navy-900 transition-colors hover:text-orange-600">
              Website
            </Link>
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </Container>
      </header>
      <Container className="flex-1 py-10">
        {error && (
          <p className="mb-6 rounded-2xl border border-orange-100 bg-orange-50 p-4 text-sm text-orange-700">
            Service notice: {error}
          </p>
        )}
        <h1 className="text-2xl font-extrabold tracking-tight text-navy-950">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-ink-muted">{subtitle}</p>}
        <div key={location.pathname} className="page-in mt-8">{children}</div>
      </Container>
    </div>
  )
}
