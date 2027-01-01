import { useEffect, useState } from "react";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Field, Input, Textarea } from "../Components/ui/Field";
import { ErrorState, LoadingState } from "../Components/ui/States";
import DashboardShell from "../Components/DashboardShell";
import BackLink from "../Components/BackLink";
import { apiRequest } from "../services/api";
import { useNotifications } from "../context/useNotifications";

const initialForm = {
  companyName: "",
  tagline: "",
  phone: "",
  email: "",
  address: "",
  acceptedPaymentMethods: ["mobile money", "bank transfer"],
  mobileMoneyProvider: "",
  mobileMoneyNumber: "",
  bankName: "",
  bankAccountName: "",
  bankAccountNumber: "",
};

const PAYMENT_METHOD_OPTIONS = [
  { value: "mobile money", label: "Mobile Money" },
  { value: "bank transfer", label: "Bank Transfer" },
];

function validate(form) {
  const next = {};
  if (!form.companyName.trim()) next.companyName = "Company name is required";
  else if (form.companyName.trim().length < 2) next.companyName = "Company name must be at least 2 characters";
  if (form.tagline.trim().length > 160) next.tagline = "Tagline is too long (max 160 characters)";
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    next.email = "Valid email required";
  }
  if (form.phone.trim().length > 40) next.phone = "Phone is too long";
  if (form.address.trim().length > 300) next.address = "Address is too long";
  if (!form.acceptedPaymentMethods?.length) next.acceptedPaymentMethods = "Select at least one payment method";
  return next;
}

export default function AdminSettings() {
  const notify = useNotifications();
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest("/settings")
      .then((data) => {
        if (!active) return;
        const settings = data.settings || {};
        setForm({
          companyName: settings.companyName || "",
          tagline: settings.tagline || "",
          phone: settings.phone || "",
          email: settings.email || "",
          address: settings.address || "",
          acceptedPaymentMethods:
            settings.acceptedPaymentMethods?.length > 0
              ? settings.acceptedPaymentMethods
              : ["mobile money", "bank transfer"],
          mobileMoneyProvider: settings.mobileMoneyProvider || "",
          mobileMoneyNumber: settings.mobileMoneyNumber || "",
          bankName: settings.bankName || "",
          bankAccountName: settings.bankAccountName || "",
          bankAccountNumber: settings.bankAccountNumber || "",
        });
        setLoadError("");
      })
      .catch((err) => {
        if (active) setLoadError(err.message || "Could not load company settings. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function togglePaymentMethod(method) {
    setForm((prev) => ({
      ...prev,
      acceptedPaymentMethods: prev.acceptedPaymentMethods.includes(method)
        ? prev.acceptedPaymentMethods.filter((m) => m !== method)
        : [...prev.acceptedPaymentMethods, method],
    }));
    setErrors((prev) => ({ ...prev, acceptedPaymentMethods: "", general: "" }));
  }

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
      const data = await apiRequest("/settings", {
        method: "PATCH",
        body: {
          companyName: form.companyName.trim(),
          tagline: form.tagline.trim(),
          phone: form.phone.trim(),
          email: form.email.trim().toLowerCase(),
          address: form.address.trim(),
          acceptedPaymentMethods: form.acceptedPaymentMethods,
          mobileMoneyProvider: form.mobileMoneyProvider.trim(),
          mobileMoneyNumber: form.mobileMoneyNumber.trim(),
          bankName: form.bankName.trim(),
          bankAccountName: form.bankAccountName.trim(),
          bankAccountNumber: form.bankAccountNumber.trim(),
        },
      });
      const settings = data.settings || {};
      setForm({
        companyName: settings.companyName || form.companyName,
        tagline: settings.tagline || "",
        phone: settings.phone || "",
        email: settings.email || "",
        address: settings.address || "",
        acceptedPaymentMethods:
          settings.acceptedPaymentMethods?.length > 0
            ? settings.acceptedPaymentMethods
            : ["mobile money", "bank transfer"],
        mobileMoneyProvider: settings.mobileMoneyProvider || "",
        mobileMoneyNumber: settings.mobileMoneyNumber || "",
        bankName: settings.bankName || "",
        bankAccountName: settings.bankAccountName || "",
        bankAccountNumber: settings.bankAccountNumber || "",
      });
      notify.success("Footer and contact page now show the updated details.", "Company settings saved");
    } catch (err) {
      const fieldErrors = {};
      if (Array.isArray(err.details)) {
        for (const detail of err.details) {
          if (detail?.field) fieldErrors[detail.field] = detail.message;
        }
      }
      setErrors({
        ...fieldErrors,
        general: err.message || "Could not save settings. Please try again.",
      });
      notify.error(err.message || "Could not save settings. Please try again.", "Save failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardShell
      title="Company Settings"
      subtitle="Official contact details shown in the footer and on the contact page."
    >
      <BackLink fallback="/admin" label="Back to Dashboard" />

      {loading ? (
        <LoadingState message="Loading company settings…" />
      ) : loadError ? (
        <ErrorState message={loadError} />
      ) : (
        <Card className="mx-auto max-w-2xl p-6 sm:p-8">
          {errors.general && (
            <div className="mb-5">
              <ErrorState message={errors.general} />
            </div>
          )}
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <Field label="Company name *" htmlFor="settings-company-name" error={errors.companyName}>
              <Input
                id="settings-company-name"
                value={form.companyName}
                onChange={update("companyName")}
                placeholder="IN PAINT & BUILD LTD"
              />
            </Field>

            <Field label="Tagline" htmlFor="settings-tagline" error={errors.tagline} hint="Shown at the bottom of the footer.">
              <Input
                id="settings-tagline"
                value={form.tagline}
                onChange={update("tagline")}
                placeholder="From foundation to final color"
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Phone" htmlFor="settings-phone" error={errors.phone} hint="Shown in the footer — leave blank to hide.">
                <Input
                  id="settings-phone"
                  type="tel"
                  value={form.phone}
                  onChange={update("phone")}
                  placeholder="+250 788 000 000"
                  autoComplete="tel"
                />
              </Field>
              <Field label="Email" htmlFor="settings-email" error={errors.email} hint="Shown in the footer — leave blank to hide.">
                <Input
                  id="settings-email"
                  type="email"
                  value={form.email}
                  onChange={update("email")}
                  placeholder="info@inpaint.com"
                  autoComplete="email"
                />
              </Field>
            </div>

            <Field label="Address" htmlFor="settings-address" error={errors.address} hint="Shown in the footer and on the contact page — leave blank to hide.">
              <Textarea
                id="settings-address"
                value={form.address}
                onChange={update("address")}
                placeholder="City, Street, Rwanda"
                rows={2}
              />
            </Field>

            <div className="space-y-4 border-t border-line pt-6">
              <div>
                <h2 className="text-base font-bold text-navy-950">Payment methods</h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Choose which payment methods customers can pick at checkout, and the details they
                  should pay to. Online card payments need a payment provider integration and are not
                  offered yet.
                </p>
              </div>

              <div>
                <div className="flex flex-wrap gap-5">
                  {PAYMENT_METHOD_OPTIONS.map((option) => (
                    <label key={option.value} className="flex items-center gap-2 text-sm font-medium text-navy-900">
                      <input
                        type="checkbox"
                        checked={form.acceptedPaymentMethods.includes(option.value)}
                        onChange={() => togglePaymentMethod(option.value)}
                        className="h-4 w-4 rounded accent-orange-500"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
                {errors.acceptedPaymentMethods && (
                  <p className="mt-1.5 text-xs font-medium text-orange-700">{errors.acceptedPaymentMethods}</p>
                )}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Mobile Money provider" htmlFor="settings-mm-provider" hint="e.g. MTN Rwanda, Airtel Money">
                  <Input
                    id="settings-mm-provider"
                    value={form.mobileMoneyProvider}
                    onChange={update("mobileMoneyProvider")}
                    placeholder="MTN Rwanda"
                  />
                </Field>
                <Field label="Mobile Money number" htmlFor="settings-mm-number" hint="Number customers send payment to">
                  <Input
                    id="settings-mm-number"
                    type="tel"
                    value={form.mobileMoneyNumber}
                    onChange={update("mobileMoneyNumber")}
                    placeholder="+250 788 000 000"
                  />
                </Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                <Field label="Bank name" htmlFor="settings-bank-name">
                  <Input
                    id="settings-bank-name"
                    value={form.bankName}
                    onChange={update("bankName")}
                    placeholder="Bank name"
                  />
                </Field>
                <Field label="Account name" htmlFor="settings-bank-account-name">
                  <Input
                    id="settings-bank-account-name"
                    value={form.bankAccountName}
                    onChange={update("bankAccountName")}
                    placeholder="IN PAINT & BUILD LTD"
                  />
                </Field>
                <Field label="Account number" htmlFor="settings-bank-account-number">
                  <Input
                    id="settings-bank-account-number"
                    value={form.bankAccountNumber}
                    onChange={update("bankAccountNumber")}
                    placeholder="Account number"
                  />
                </Field>
              </div>
            </div>

            <Button type="submit" variant="accent" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Saving…" : "Save Company Settings"}
            </Button>
          </form>
        </Card>
      )}
    </DashboardShell>
  );
}
