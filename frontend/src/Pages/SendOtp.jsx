import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Field, Input } from "../Components/ui/Field";
import { useNotifications } from "../context/useNotifications";
import { authService } from "../services/authService";
import Container from "../Components/ui/Container";
import BackLink from "../Components/BackLink";

function SendOtp() {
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
      await authService.sendOtp(email.trim().toLowerCase());
      setSent(true);
      notify.success(
        "If an account exists for that email, a verification code has been sent to your inbox.",
        "Check your email"
      );
    } catch (err) {
      setError(err.message || "Could not send the verification code. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto max-w-md">
        <BackLink fallback="/login" label="Back to Sign In" />
        <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Account Access</p>
        <h1 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">Verification code</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Enter your email address and we'll send a 6-digit verification code to your inbox. Enter the code below to sign in.
        </p>

        <Card className="mt-8 p-6 sm:p-8">
          {sent ? (
            <div className="space-y-4 text-center">
              <p className="font-semibold text-navy-950">Check your inbox</p>
              <p className="text-sm leading-relaxed text-ink-muted">
                A verification code has been sent to <span className="font-semibold text-navy-900">{email.trim().toLowerCase()}</span>. It expires in 10 minutes — check your spam folder if you don't see it.
              </p>
              <p className="text-orange-500 text-sm">(Code printed to server console in development)</p>
              <Button as={Link} to="/login" variant="accent" className="w-full">
                Back to Sign In
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <Field label="Email address" htmlFor="otp-email" error={error}>
                <Input
                  id="otp-email"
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
                {submitting ? "Sending…" : "Send verification code"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </Container>
  );
}

export default SendOtp;