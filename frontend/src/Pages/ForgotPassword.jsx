import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Field, Input } from "../Components/ui/Field";
import Container from "../Components/ui/Container";
import BackLink from "../Components/BackLink";
import { useNotifications } from "../context/useNotifications";
import { authService } from "../services/authService";

function ForgotPassword() {
  const notify = useNotifications();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await authService.forgotPassword(email.trim().toLowerCase());
      setSent(true);
      notify.success("If that account exists, a reset link is on its way to your inbox.", "Check your email");
    } catch (err) {
      setError(err.message || "Could not send the reset email. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto max-w-md">
        <BackLink fallback="/login" label="Back to Sign In" />
        <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Account Access</p>
        <h1 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">Forgot password</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Enter the email you signed up with and we’ll send you a link to choose a new password.
        </p>

        <Card className="mt-8 p-6 sm:p-8">
          {sent ? (
            <div className="space-y-4 text-center">
              <p className="font-semibold text-navy-950">Check your inbox</p>
              <p className="text-sm leading-relaxed text-ink-muted">
                If an account exists for <span className="font-semibold text-navy-900">{email.trim().toLowerCase()}</span>,
                a password reset link is on its way. It expires in 30 minutes — check your spam folder if you don’t see it.
              </p>
              <Button as={Link} to="/login" variant="accent" className="w-full">
                Back to Sign In
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <Field label="Email address" htmlFor="forgot-email" error={error}>
                <Input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(error)}
                />
              </Field>
              <Button type="submit" variant="accent" size="lg" className="w-full" disabled={submitting}>
                {submitting ? "Sending…" : "Send reset link"}
              </Button>
              <p className="text-center text-sm text-ink-muted">
                Remembered it?{" "}
                <Link to="/login" className="font-semibold text-navy-900 hover:text-orange-600">
                  Sign in
                </Link>
              </p>
            </form>
          )}
        </Card>
      </div>
    </Container>
  );
}

export default ForgotPassword;
