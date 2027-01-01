import { useEffect } from "react";
import { useAuth } from "../context/useAuth";
import { useNotifications } from "../context/useNotifications";
import { useLocation, useNavigate } from "react-router-dom";
import { Container } from "../Components/ui";
import BackLink from "../Components/BackLink";

function MagicLoginConfirm() {
  const { user, loading } = useAuth();
  const notify = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();
  const { token } = location.state || new URLSearchParams(location.search);

  useEffect(() => {
    // Wait for auth state to settle after the backend sets the cookie
    const settle = setTimeout(() => {
      if (user) {
        notify.success(`Welcome${user.name ?`, ${user.name.split(" ")[0]}` : ""}.`, "Signed in");
        const target = location.state?.from || "/customer";
        navigate(target, { replace: true });
      } else {
        // Link invalid or expired
        notify.error("This magic login link is invalid or has expired.", "Link expired");
        setTimeout(() => navigate("/magic-login"), { replace: true });
      }
    }, 500);

    return () => clearTimeout(settle);
  }, [user, loading, token, notify]);

  if (loading) {
    return (
      <Container className="py-14 sm:py-20">
        <div className="mx-auto max-w-md">
          <p className="text-center text-sm text-ink-muted">Verifying your link...</p>
        </div>
      </Container>
    );
  }

  // If we get here without a user, show persistent message
  // (the useEffect already handled the redirect, but keep UI in case)
  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto max-w-md">
        <BackLink fallback="/magic-login" label="Back to magic login requests" />
        <h1 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">Magic login link</h1>
        <p className="mt-4 text-sm text-ink-muted">
          This link expires in 15 minutes. If you didn't receive it, request a new one below.
        </p>
      </div>
    </Container>
  );
}

export default MagicLoginConfirm;