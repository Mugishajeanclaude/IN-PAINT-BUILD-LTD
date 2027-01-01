import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/useAuth";
import { useNotifications } from "../context/useNotifications";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Field, Input, Select, Textarea } from "../Components/ui/Field";
import { ErrorState } from "../Components/ui/States";
import Container from "../Components/ui/Container";
import BackLink from "../Components/BackLink";
import { apiRequest } from "../services/api";
import { PROVINCES, PROVINCE_DISTRICTS } from "../constants/locations";
import { isValidPhone } from "../utils/phone";

function formatPrice(value) {
  return `${(Number(value) || 0).toLocaleString()} RWF`;
}

export default function Checkout() {
  const { items, cartTotal, cartCount, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const notify = useNotifications();
  const [form, setForm] = useState({
    fullName: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    province: "",
    district: "",
    sector: "",
    cell: "",
    street: "",
    deliveryNotes: "",
    paymentMethod: "mobile money",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    let active = true;
    apiRequest("/settings/public")
      .then((data) => {
        if (active) setSettings(data.settings || null);
      })
      .catch(() => {
        // Fall back to the default payment options below.
      });
    return () => {
      active = false;
    };
  }, []);

  const acceptedPaymentMethods =
    settings?.acceptedPaymentMethods?.length > 0
      ? settings.acceptedPaymentMethods
      : ["mobile money", "bank transfer"];

  const selectedPaymentMethod = acceptedPaymentMethods.includes(form.paymentMethod)
    ? form.paymentMethod
    : acceptedPaymentMethods[0];

  const paymentLabels = {
    "mobile money": `Mobile Money${settings?.mobileMoneyProvider ? ` (${settings.mobileMoneyProvider})` : " (MTN MoMo, Airtel Money)"}`,
    "bank transfer": "Bank Transfer",
    card: "Card (Not yet available)",
  };

  const update = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) =>
      field === "province" ? { ...prev, province: value, district: "" } : { ...prev, [field]: value }
    );
    setErrors((prev) => ({ ...prev, [field]: "", general: "" }));
  };

  function validate() {
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = "Full name is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Valid email required";
    if (!isValidPhone(form.phone)) next.phone = "Enter a valid phone number, e.g. +250 788 123 456";
    if (!form.province) next.province = "Province is required";
    if (!form.district) {
      next.district = "District is required";
    } else if (form.province && !(PROVINCE_DISTRICTS[form.province] || []).includes(form.district)) {
      next.district = "District must belong to the selected province";
    }
    if (form.sector.trim().length < 3) next.sector = "Sector is required (at least 3 characters)";
    if (form.cell.trim().length < 3) next.cell = "Cell / village is required (at least 3 characters)";
    if (form.street.trim().length < 3) next.street = "Street & house number is required (at least 3 characters)";
    if (form.deliveryNotes.trim().length > 200) next.deliveryNotes = "Delivery notes are too long (max 200 characters)";
    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const next = validate();
    if (Object.keys(next).length) {
      setErrors(next);
      const fieldOrder = [
        "fullName",
        "email",
        "phone",
        "province",
        "district",
        "sector",
        "cell",
        "street",
        "deliveryNotes",
      ];
      const fieldIds = {
        fullName: "checkout-name",
        email: "checkout-email",
        phone: "checkout-phone",
        province: "checkout-province",
        district: "checkout-district",
        sector: "checkout-sector",
        cell: "checkout-cell",
        street: "checkout-street",
        deliveryNotes: "checkout-deliveryNotes",
      };
      const firstField = fieldOrder.find((field) => next[field]);
      const target = firstField ? document.getElementById(fieldIds[firstField]) : null;
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.focus({ preventScroll: true });
      }
      notify.error(
        (firstField && next[firstField]) || "Please check the highlighted fields.",
        "Check your details"
      );
      return;
    }
    setSubmitting(true);
    setErrors({});
    try {
      const data = await apiRequest("/orders", {
        method: "POST",
        body: {
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
          customer: {
            name: form.fullName.trim(),
            email: form.email.trim().toLowerCase(),
            phone: form.phone.trim(),
            address: {
              province: form.province,
              district: form.district,
              sector: form.sector.trim(),
              cell: form.cell.trim(),
              street: form.street.trim(),
              deliveryNotes: form.deliveryNotes.trim(),
            },
          },
          paymentMethod: selectedPaymentMethod,
        },
      });
      notify.success("Your order has been placed and is pending confirmation. You can track it from your dashboard.", "Order placed");
      clearCart();
      navigate(
        user?.role === "technician" && data?.order?._id ? `/orders/${data.order._id}` : "/customer",
        { replace: true }
      );
    } catch (err) {
      const fieldErrors = {};
      if (Array.isArray(err.details)) {
        for (const detail of err.details) {
          if (detail?.field) fieldErrors[detail.field] = detail.message;
        }
      }
      setErrors({
        ...fieldErrors,
        general: err.message || "Checkout failed. Please try again.",
      });
      notify.error(err.message || "Checkout failed. Please try again.", "Order not placed");
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <Container className="py-14 sm:py-20">
        <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-card">
          <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Checkout</p>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-navy-950">Cart is empty</h1>
          <p className="mt-4 text-base text-ink-muted">
            Browse products and add items to your cart before checking out.
          </p>
          <div className="mt-6">
            <Button as={Link} to="/products" variant="accent" size="lg">
              Continue Shopping
            </Button>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-14 sm:py-20">
      <BackLink fallback="/cart" label="Back to Cart" />
      <section className="text-navy-950">
        <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Checkout</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">Payment Details</h1>
        <p className="mt-4 max-w-2xl text-base text-ink-muted">
          Confirm your details to place the order. Payment will be marked Pending until a verified
          Rwandan provider is integrated.
        </p>
      </section>

      <div className="mx-auto mt-10 grid max-w-4xl gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-6 sm:p-8">
          {errors.general && (
            <div className="mb-5">
              <ErrorState message={errors.general} />
            </div>
          )}
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <Field label="Full Name *" htmlFor="checkout-name" error={errors.fullName}>
              <Input
                id="checkout-name"
                value={form.fullName}
                onChange={update("fullName")}
                placeholder="Your full name"
                autoComplete="name"
              />
            </Field>

            <Field label="Email *" htmlFor="checkout-email" error={errors.email}>
              <Input
                id="checkout-email"
                type="email"
                value={form.email}
                onChange={update("email")}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </Field>

            <Field
              label="Phone *"
              htmlFor="checkout-phone"
              error={errors.phone}
              hint="Mobile number we can reach you on for delivery, e.g. +250 788 123 456"
            >
              <Input
                id="checkout-phone"
                type="tel"
                inputMode="tel"
                maxLength={20}
                value={form.phone}
                onChange={update("phone")}
                placeholder="+250 788 123 456"
                autoComplete="tel"
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Province *" htmlFor="checkout-province" error={errors.province}>
                <Select id="checkout-province" value={form.province} onChange={update("province")}>
                  <option value="">Select province</option>
                  {PROVINCES.map((province) => (
                    <option key={province} value={province}>
                      {province}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="District *" htmlFor="checkout-district" error={errors.district}>
                <Select
                  id="checkout-district"
                  value={form.district}
                  onChange={update("district")}
                  disabled={!form.province}
                >
                  <option value="">{form.province ? "Select district" : "Select a province first"}</option>
                  {(PROVINCE_DISTRICTS[form.province] || []).map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Sector *" htmlFor="checkout-sector" error={errors.sector}>
                <Input
                  id="checkout-sector"
                  maxLength={60}
                  value={form.sector}
                  onChange={update("sector")}
                  placeholder="e.g. Kacyiru"
                  autoComplete="address-level3"
                />
              </Field>
              <Field label="Cell / Village *" htmlFor="checkout-cell" error={errors.cell}>
                <Input
                  id="checkout-cell"
                  maxLength={60}
                  value={form.cell}
                  onChange={update("cell")}
                  placeholder="e.g. Kamatamu"
                  autoComplete="address-level4"
                />
              </Field>
            </div>

            <Field
              label="Street & House Number *"
              htmlFor="checkout-street"
              error={errors.street}
              hint="The street name and house number the rider should deliver to"
            >
              <Input
                id="checkout-street"
                maxLength={100}
                value={form.street}
                onChange={update("street")}
                placeholder="e.g. KG 2 Ave, House 12"
                autoComplete="street-address"
              />
            </Field>

            <Field
              label="Delivery Notes (optional)"
              htmlFor="checkout-deliveryNotes"
              error={errors.deliveryNotes}
              hint="Landmark or directions to help the rider find you, e.g. near the petrol station"
            >
              <Textarea
                id="checkout-deliveryNotes"
                maxLength={200}
                rows={2}
                value={form.deliveryNotes}
                onChange={update("deliveryNotes")}
                placeholder="Landmark / directions for the rider"
              />
            </Field>

            <Field label="Payment Method *" htmlFor="checkout-payment" error={errors.paymentMethod}>
              <Select id="checkout-payment" value={selectedPaymentMethod} onChange={update("paymentMethod")}>
                {acceptedPaymentMethods.map((method) => (
                  <option key={method} value={method}>
                    {paymentLabels[method] || method}
                  </option>
                ))}
              </Select>
            </Field>

            {selectedPaymentMethod === "mobile money" && settings?.mobileMoneyNumber && (
              <div className="rounded-2xl border border-navy-100 bg-navy-50 px-5 py-4 text-sm text-navy-900">
                Send payment via{" "}
                <strong>{settings.mobileMoneyProvider || "Mobile Money"}</strong> to{" "}
                <strong>{settings.mobileMoneyNumber}</strong>. Your order stays Pending until payment
                is verified — quote your name when sending.
              </div>
            )}
            {selectedPaymentMethod === "bank transfer" && settings?.bankAccountNumber && (
              <div className="rounded-2xl border border-navy-100 bg-navy-50 px-5 py-4 text-sm text-navy-900">
                <p>
                  <strong>{settings.bankName || "Bank"}</strong>
                  {settings.bankAccountName ? ` — ${settings.bankAccountName}` : ""}
                </p>
                <p className="mt-1">
                  Account number: <strong>{settings.bankAccountNumber}</strong>. Your order stays
                  Pending until payment is verified.
                </p>
              </div>
            )}
            {selectedPaymentMethod === "card" && (
              <div className="rounded-2xl border border-orange-100 bg-orange-50 px-5 py-4 text-sm text-orange-700">
                Card payments are not available yet. Please use Mobile Money or Bank Transfer.
              </div>
            )}

            <p className="text-sm text-ink-muted">
              Order status: <strong>Pending</strong> — payment will be processed once a verified
              Rwandan provider is integrated. Your order will be held until payment verification completes.
            </p>

            <Button type="submit" variant="accent" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Placing order…" : `Place Order — ${formatPrice(cartTotal)}`}
            </Button>
          </form>
        </Card>

        <Card className="h-fit p-6">
          <h2 className="text-sm font-bold tracking-wider text-navy-900 uppercase">Order summary</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {items.map((item) => (
              <li key={item.productId} className="flex justify-between gap-3">
                <span className="text-ink-muted">
                  {item.name} <span className="whitespace-nowrap">× {item.quantity}</span>
                </span>
                <span className="font-medium whitespace-nowrap text-navy-900">
                  {formatPrice(item.priceRwf * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between border-t border-line pt-4 text-sm">
            <span className="text-ink-muted">Items</span>
            <span className="font-semibold text-navy-950">{cartCount}</span>
          </div>
          <div className="mt-1 flex justify-between text-base font-bold text-navy-950">
            <span>Total</span>
            <span>{formatPrice(cartTotal)}</span>
          </div>
        </Card>
      </div>
    </Container>
  );
}
