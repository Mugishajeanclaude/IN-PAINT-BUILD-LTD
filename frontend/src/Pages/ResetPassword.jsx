import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Field, Input } from "../Components/ui/Field";
import { ErrorState } from "../Components/ui/States";
import Container from "../Components/ui/Container";
import BackLink from "../Components/BackLink";
import { useNotifications } from "../context/useNotifications";
import { authService } from "../services/authService";

function passwordProblem(value) {
  if (value.length < 8) return "Password must be at least 8 characters";
  if (!/[A-Za-z]/.test(value)) return "Password must contain a letter";
  if (!/[0-9]/.test(value)) return "Password must contain a number";
  return "";
}

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const navigate = useNavigate();
  const notify = useNotifications();
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
    setFormError("");
  };

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    const problem = passwordProblem(form.password);
    if (problem) nextErrors.password = problem;
    if (form.password !== form.confirm) nextErrors.confirm = "Passwords do not match";
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      notify.error(Object.values(nextErrors).find(Boolean), "Check your password");
      return;
    }

    setSubmitting(true);
    try {
      await authService.resetPassword(token, form.password);
      notify.success("Your password has been changed. Sign in with your new password.", "Password updated");
      navigate("/login", { replace: true });
    } catch (err) {
      setFormError(err.message || "Could not reset your password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto max-w-md">
        <BackLink fallback="/login" label="Back to Sign In" />
        <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Account Access</p>
        <h1 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">Choose a new password</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Enter a new password for your account. At least 8 characters, with a letter and a number.
        </p>

        <Card className="mt-8 p-6 sm:p-8">
          {!token ? (
            <div className="space-y-4">
              <ErrorState message="This reset link is missing its token. Please request a new password reset link." />
              <Button as={Link} to="/forgot-password" variant="accent" className="w-full">
                Request a new reset link
              </Button>
            </div>
          ) : (
            <>
              {formError && (
                <div className="mb-5">
                  <ErrorState message={formError} />
                </div>
              )}
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <Field label="New password" htmlFor="reset-password" error={errors.password}>
                  <Input
                    id="reset-password"
                    type="password"
                    autoComplete="new-password"
                    value={form.password}
                    onChange={update("password")}
                    placeholder="At least 8 characters, incl. a number"
                    aria-invalid={Boolean(errors.password)}
                  />
                </Field>
                <Field label="Confirm new password" htmlFor="reset-confirm" error={errors.confirm}>
                  <Input
                    id="reset-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={form.confirm}
                    onChange={update("confirm")}
                    aria-invalid={Boolean(errors.confirm)}
                  />
                </Field>
                <Button type="submit" variant="accent" size="lg" className="w-full" disabled={submitting}>
                  {submitting ? "Updating password…" : "Reset password"}
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </Container>
  );
}

export default ResetPassword;
