import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Field, Input, Select } from "../Components/ui/Field";
import { ErrorState } from "../Components/ui/States";
import DashboardShell from "../Components/DashboardShell";
import BackLink from "../Components/BackLink";
import { apiRequest } from "../services/api";
import { useNotifications } from "../context/useNotifications";

const initialForm = {
  name: "",
  email: "",
  password: "",
  phone: "",
  role: "customer",
  status: "active",
};

function validate(form) {
  const next = {};
  if (!form.name?.trim()) next.name = "Name is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Valid email required";
  if (!form.password) next.password = "Password is required";
  else if (form.password.length < 8) next.password = "Password must be at least 8 characters";
  else if (!/[A-Za-z]/.test(form.password)) next.password = "Password must contain a letter";
  else if (!/[0-9]/.test(form.password)) next.password = "Password must contain a number";
  return next;
}

export default function AdminUserCreate() {
  const navigate = useNavigate();
  const notify = useNotifications();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: "", general: "" }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    const next = validate(form);
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    setSubmitting(true);
    setErrors({});
    try {
      await apiRequest("/users", {
        method: "POST",
        body: {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          phone: form.phone.trim(),
          role: form.role,
          status: form.status,
        },
      });
      notify.success(`${form.name.trim()} can now sign in with the password you set.`, "User created");
      navigate("/admin/users", { replace: true });
    } catch (err) {
      const fieldErrors = {};
      if (Array.isArray(err.details)) {
        for (const detail of err.details) {
          if (detail?.field) fieldErrors[detail.field] = detail.message;
        }
      }
      setErrors({
        ...fieldErrors,
        general: fieldErrors.general || err.message || "Failed to create user. Please try again.",
      });
      notify.error(err.message || "Failed to create user. Please try again.", "User not created");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardShell title="Add User" subtitle="Register a new customer, technician or administrator.">
      <BackLink fallback="/admin/users" label="Back to Users" />
      <Card className="mx-auto max-w-2xl p-6 sm:p-8">
        {errors.general && (
          <div className="mb-5">
            <ErrorState message={errors.general} />
          </div>
        )}
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <Field label="Full name *" htmlFor="user-name" error={errors.name}>
            <Input
              id="user-name"
              value={form.name}
              onChange={update("name")}
              placeholder="Full name"
              autoComplete="name"
            />
          </Field>

          <Field label="Email *" htmlFor="user-email" error={errors.email}>
            <Input
              id="user-email"
              type="email"
              value={form.email}
              onChange={update("email")}
              placeholder="user@example.com"
              autoComplete="email"
            />
          </Field>

          <Field
            label="Password *"
            htmlFor="user-password"
            error={errors.password}
            hint="At least 8 characters, with a letter and a number. Share this with the new user so they can sign in."
          >
            <Input
              id="user-password"
              type="password"
              value={form.password}
              onChange={update("password")}
              placeholder="Set an initial password"
              autoComplete="new-password"
            />
          </Field>

          <Field label="Phone" htmlFor="user-phone" error={errors.phone}>
            <Input
              id="user-phone"
              type="tel"
              value={form.phone}
              onChange={update("phone")}
              placeholder="+250 788 000 000"
              autoComplete="tel"
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Role *" htmlFor="user-role" error={errors.role}>
              <Select id="user-role" value={form.role} onChange={update("role")}>
                <option value="customer">Customer</option>
                <option value="technician">Technician</option>
                <option value="admin">Admin</option>
              </Select>
            </Field>

            <Field label="Status *" htmlFor="user-status" error={errors.status}>
              <Select id="user-status" value={form.status} onChange={update("status")}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </Field>
          </div>

          <Button type="submit" variant="accent" size="lg" className="w-full" disabled={submitting}>
            {submitting ? "Creating user…" : "Create User"}
          </Button>
        </form>
      </Card>
    </DashboardShell>
  );
}
