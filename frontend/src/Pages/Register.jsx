import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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

function Register() {
  const { register } = useAuth();
  const notify = useNotifications();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
    setFormError("");
  };

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = "Name must be at least 2 characters";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Enter a valid email";
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      next.password = "At least 8 characters, including a letter and a number";
    }
    if (form.password !== form.confirm) next.confirm = "Passwords do not match";
    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
      });
      notify.success(`Welcome, ${user.name.split(" ")[0]} — your account is ready.`, "Account created");
      navigate("/customer", { replace: true });
    } catch (err) {
      setFormError(err.message);
      if (err.details?.length) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleGoogleSuccess(user) {
    notify.success(`Welcome, ${user.name.split(" ")[0]} — your account is ready.`, "Account created");
    navigate(dashboardPath(user.role), { replace: true });
  }

  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto max-w-lg">
        <BackLink fallback="/login" label="Back to Sign In" />
        <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Customer Account</p>
        <h1 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">Create an account</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Register to place orders, request services and track your requests. Technician and
          administrator accounts are created by company management.
        </p>

        <Card className="mt-8 p-6 sm:p-8">
          {formError && (
            <div className="mb-5">
              <ErrorState message={formError} />
            </div>
          )}
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <Field label="Full name" htmlFor="reg-name" error={errors.name}>
              <Input
                id="reg-name"
                autoComplete="name"
                value={form.name}
                onChange={update("name")}
                placeholder="Your full name"
                aria-invalid={Boolean(errors.name)}
              />
            </Field>
            <Field label="Email address" htmlFor="reg-email" error={errors.email}>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={update("email")}
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
              />
            </Field>
            <Field label="Phone number (optional)" htmlFor="reg-phone" error={errors.phone}>
              <Input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={update("phone")}
                placeholder="Your phone number"
              />
            </Field>
            <Field
              label="Password"
              htmlFor="reg-password"
              error={errors.password}
              hint="At least 8 characters with a letter and a number"
            >
              <Input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={update("password")}
                aria-invalid={Boolean(errors.password)}
              />
            </Field>
            <Field label="Confirm password" htmlFor="reg-confirm" error={errors.confirm}>
              <Input
                id="reg-confirm"
                type="password"
                autoComplete="new-password"
                value={form.confirm}
                onChange={update("confirm")}
                aria-invalid={Boolean(errors.confirm)}
              />
            </Field>
            <Button type="submit" variant="accent" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Creating accountâ€¦" : "Create Account"}
            </Button>
          </form>
          <div className="mt-6">
            <GoogleButton onSuccess={handleGoogleSuccess} />
          </div>
          <p className="mt-6 text-center text-sm text-ink-muted">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-navy-900 hover:text-orange-600">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </Container>
  )
}

export default Register;
