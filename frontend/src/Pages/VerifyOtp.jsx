import { useState } from "react";
import { useAuth } from "../context/useAuth";
import { useNotifications } from "../context/useNotifications";
import { useLocation, useNavigate } from "react-router-dom";
import { Card, Container } from "../Components/ui";
import BackLink from "../Components/BackLink";
import { useSearchParams } from "react-router-dom";

function VerifyOtp() {
  const { login } = useAuth();
  const notify = useNotifications();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Pre-fill email from the send-otp flow if available
    const params = new URLSearchParams(searchParams.toString());
    const emailed = params.get("email");
    if (emailed && !email) setEmail(emailed);
  }, [searchParams]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!code) {
      notify.error("Enter the verification code", "Missing code");
      return;
    }
    setSubmitting(true);
    try {
      await authService.verifyOtp(email, code);
      notify.success("Your verification code is valid. You're now signed in.", "Signed in");
      setSuccess(true);
      const target = "/customer";
      navigate(target, { replace: true });
    } catch (err) {
      notify.error(err.message || "Invalid or expired verification code.", "Code invalid");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return null; // Already redirected
  }

  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto max-w-md">
        <BackLink fallback="/send-otp" label="Back to verification request" />
        <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Account Access</p>
        <h1 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">Verify verification code</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Enter the 6-digit verification code sent to your email. It expires in 10 minutes.
        </p>

        <Card className="mt-8 p-6 sm:p-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <Field label="Email address" htmlFor="verify-email" disabled>
              <Input
                id="verify-email"
                type="email"
                value={email}
                placeholder="you@example.com"
                aria-describedby="email-help"
                readOnly
              />
              <p id="email-help" className="text-orange-500 text-xs">
                (Code was sent to this address)
              </p>
            </Field>
            <Field label="Verification code" htmlFor="verify-code" error={undefined}>
              <Input
                id="verify-code"
                type="number"
                minLength="6"
                maxLength="6"
                value={code}
                onChange={(e) => setCode(e.target.value.padStart(6, "0"))}
                placeholder="123456"
                aria-invalid={false}
              />
            </Field>
            <Button type="submit" variant="accent" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Verifying…" : "Verify code"}
            </Button>
          </form>
        </Card>
      </div>
    </Container>
  );
}

export default VerifyOtp;