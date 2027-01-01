import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { LoadingState } from "./ui/States";
import Container from "./ui/Container";
import Button from "./ui/Button";
import { dashboardPath, roleLabels } from "../utils/roles";

export default function ProtectedRoute({ roles }) {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  async function handleSwitchAccount() {
    await logout();
    navigate("/login", { replace: true });
  }

  if (loading) {
    return (
      <Container className="py-16">
        <LoadingState message="Checking your session…" />
      </Container>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    const required = roles.map((role) => roleLabels[role] || role).join(" or ");
    return (
      <Container className="py-16">
        <div className="mx-auto max-w-lg rounded-2xl border border-orange-100 bg-orange-50 p-8 text-center shadow-card">
          <h1 className="text-xl font-extrabold tracking-tight text-navy-950">Access denied</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            This page is for <strong className="text-navy-900">{required}</strong> accounts only.
            You are signed in as{" "}
            <strong className="text-navy-900">
              {user.name} ({user.email})
            </strong>{" "}
            with the <strong className="text-navy-900">{roleLabels[user.role] || user.role}</strong> role.
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            To open it, sign in with an account that has the required role.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button as={Link} to={dashboardPath(user.role)} variant="accent">
              Go to my dashboard
            </Button>
            <Button type="button" variant="outline" onClick={handleSwitchAccount}>
              Switch account
            </Button>
            <Button as={Link} to="/" variant="ghost">
              Return Home
            </Button>
          </div>
        </div>
      </Container>
    );
  }

  return <Outlet />;
}
