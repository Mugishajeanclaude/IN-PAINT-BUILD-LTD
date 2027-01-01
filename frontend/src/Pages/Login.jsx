import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import Container from "../Components/ui/Container";
import BackLink from "../Components/BackLink";
import { Field, Input } from "../Components/ui/Field";
import { ErrorState } from "../Components/ui/States";
import { useAuth } from "../context/useAuth";
import { useNotifications } from "../context/useNotifications";
import { dashboardPath } from "../utils/roles";
import GoogleButton from "../Components/GoogleButton";

function Login() {
  const { login } = useAuth();
  const notify = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = "Enter a valid email";
    if (!form.password) nextErrors.password = "Password is required";
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: form.email.trim().toLowerCase(), password: form.password });
      notify.success(`Welcome back, ${user.name.split(" ")[0]}.`, "Signed in");
      const target = location.state?.from || dashboardPath(user.role);
      navigate(target, { replace: true });
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleGoogleSuccess(user) {
    notify.success(`Welcome${user.name ? `, ${user.name.split(" ")[0]}` : ""}.`, "Signed in with Google");
    const target = location.state?.from || dashboardPath(user.role);
    navigate(target, { replace: true });
  }

  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto max-w-md">
        <BackLink fallback="/" label="Back to Home" />
        <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Account Access</p>
        <h1 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">Sign in</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Access your dashboard, projects, messages and orders.
        </p>

        <Card className="mt-8 p-6 sm:p-8">
          {formError && (
            <div className="mb-5">
              <ErrorState message={formError} />
            </div>
          )}
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <Field label="Email address" htmlFor="login-email" error={errors.email}>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={update("email")}
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
              />
            </Field>
            <Field label="Password" htmlFor="login-password" error={errors.password}>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={form.password}
                onChange={update("password")}
                placeholder="Your password"
                aria-invalid={Boolean(errors.password)}
              />
            </Field>
            <div className="text-right">
              <Link to="/forgot-password" className="text-sm font-semibold text-orange-600 hover:text-orange-500">
                Forgot password?
              </Link>
            </div>
            <Button type="submit" variant="accent" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Signing inââ¦" : "Sign In"}
            </Button>
          </form>
          <div className="mt-6">
            <GoogleButton onSuccess={handleGoogleSuccess} />
          </div>
          <p className="mt-6 text-center text-sm text-ink-muted">
            New customer?{" "}
            <Link to="/register" className="font-semibold text-navy-900 hover:text-orange-600">
              Create an account
            </Link>
          </p>
        </Card>
      </div>
    </Container>
  )
}

export default Login;
