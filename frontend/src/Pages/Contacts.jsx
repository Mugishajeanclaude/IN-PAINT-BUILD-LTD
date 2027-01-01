import { useEffect, useState } from "react";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import Container from "../Components/ui/Container";
import { Field, Input, Select, Textarea } from "../Components/ui/Field";
import { SectionHeading } from "../Components/ui/SectionHeading";
import { ErrorState } from "../Components/ui/States";
import { apiRequest } from "../services/api";
import { useNotifications } from "../context/useNotifications";

const SERVICES = [
  "House Painting",
  "Building Construction",
  "Interior & Exterior Finishing",
  "Renovation",
  "General Construction Services",
  "Other",
];

const initialForm = {
  name: "",
  phone: "",
  email: "",
  service: SERVICES[0],
  message: "",
};

function validate(form) {
  const next = {};
  if (!form.name.trim()) next.name = "Name is required";
  else if (form.name.trim().length < 2) next.name = "Name must be at least 2 characters";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Valid email required";
  if (!SERVICES.includes(form.service)) next.service = "Select a service type";
  if (!form.message.trim()) next.message = "Please describe your project";
  else if (form.message.trim().length < 10)
    next.message = "Please describe your project (at least 10 characters)";
  return next;
}

function Contacts() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [settings, setSettings] = useState(null);
  const notify = useNotifications();

  useEffect(() => {
    let active = true;
    apiRequest("/settings/public")
      .then((data) => {
        if (active) setSettings(data.settings || null);
      })
      .catch(() => {
        // Keep the fallback text if settings cannot be loaded.
      });
    return () => {
      active = false;
    };
  }, []);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: "", general: "" }));
    setSubmitted(false);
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
      await apiRequest("/inquiries", {
        method: "POST",
        body: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim().toLowerCase(),
          service: form.service,
          message: form.message.trim(),
        },
      });
      setForm(initialForm);
      setSubmitted(true);
      notify.success("Your enquiry has been sent. We'll be in touch soon.", "Enquiry sent");
    } catch (err) {
      const fieldErrors = {};
      if (Array.isArray(err.details)) {
        for (const detail of err.details) {
          if (detail?.field) fieldErrors[detail.field] = detail.message;
        }
      }
      setErrors({
        ...fieldErrors,
        general: err.message || "Could not send your enquiry. Please try again.",
      });
      notify.error(err.message || "Could not send your enquiry. Please try again.", "Enquiry not sent");
    } finally {
      setSubmitting(false);
    }
  }

  const hasContactDetails = settings && (settings.phone || settings.email || settings.address);

  return (
    <>
      <section className="border-b border-line bg-gradient-to-b from-navy-50 to-white text-navy-950">
        <Container className="py-16 sm:py-20">
          <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Contact Us</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">Let&apos;s talk about your project</h1>
          <p className="mt-4 max-w-2xl text-base text-ink-muted">
            Reach out about construction, painting, finishing work or building materials. Send the
            form below and our team will get back to you.
          </p>
        </Container>
      </section>

      <section className="py-14 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading
              eyebrow="Enquiries"
              title="Send us a message"
              description="Tell us about your project — required fields are marked with an asterisk."
            />
            <Card className="mt-8 p-6">
              {submitted && (
                <div
                  role="status"
                  className="mb-5 rounded-2xl border border-navy-100 bg-navy-50 px-5 py-4 text-sm font-medium text-navy-900"
                >
                  Thank you — your enquiry has been sent. We&apos;ll be in touch soon.
                </div>
              )}
              {errors.general && (
                <div className="mb-5">
                  <ErrorState message={errors.general} />
                </div>
              )}
              <form className="space-y-5" aria-label="Contact enquiry" onSubmit={handleSubmit} noValidate>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Full name *" htmlFor="contact-name" error={errors.name}>
                    <Input
                      id="contact-name"
                      name="name"
                      type="text"
                      placeholder="Your name"
                      autoComplete="name"
                      value={form.name}
                      onChange={update("name")}
                    />
                  </Field>
                  <Field label="Phone number" htmlFor="contact-phone" error={errors.phone}>
                    <Input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      placeholder="Your phone"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={update("phone")}
                    />
                  </Field>
                </div>
                <Field label="Email address *" htmlFor="contact-email" error={errors.email}>
                  <Input
                    id="contact-email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    value={form.email}
                    onChange={update("email")}
                  />
                </Field>
                <Field label="Service type *" htmlFor="contact-service" error={errors.service}>
                  <Select
                    id="contact-service"
                    name="service"
                    value={form.service}
                    onChange={update("service")}
                  >
                    {SERVICES.map((service) => (
                      <option key={service} value={service}>
                        {service}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  label="Project description *"
                  htmlFor="contact-message"
                  error={errors.message}
                  hint="At least 10 characters — where, what work, and when you'd like it done."
                >
                  <Textarea
                    id="contact-message"
                    name="message"
                    placeholder="Describe your project"
                    rows={5}
                    value={form.message}
                    onChange={update("message")}
                  />
                </Field>
                <Button type="submit" variant="accent" size="lg" disabled={submitting}>
                  {submitting ? "Sending…" : "Send Enquiry"}
                </Button>
              </form>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="overflow-hidden">
              <img
                src="/enhanced/finished-home.jpg"
                alt="Finished modern home opening onto a patio at dusk"
                loading="lazy"
                className="aspect-[16/10] w-full object-cover object-top"
              />
              <div className="p-5">
                <p className="text-sm font-bold text-navy-950">Your project could look like this</p>
                <p className="mt-1 text-sm text-ink-muted">
                  Construction · Painting · Finishing — tell us what you have in mind.
                </p>
              </div>
            </Card>
            <Card className="bg-muted p-6">
              <h2 className="text-lg font-bold text-navy-900">Company information</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="font-semibold text-navy-900">Company</dt>
                  <dd className="text-ink-muted">{settings?.companyName || "IN PAINT & BUILD LTD"}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-navy-900">What we do</dt>
                  <dd className="text-ink-muted">
                    Construction, painting, interior and exterior finishing, renovation and building
                    materials.
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-navy-900">Contact details</dt>
                  <dd className="mt-1 space-y-1 text-ink-muted">
                    {hasContactDetails ? (
                      <>
                        {settings.phone && (
                          <p>
                            Phone:{" "}
                            <a href={`tel:${settings.phone}`} className="font-medium text-navy-900 hover:text-orange-600">
                              {settings.phone}
                            </a>
                          </p>
                        )}
                        {settings.email && (
                          <p>
                            Email:{" "}
                            <a href={`mailto:${settings.email}`} className="font-medium text-navy-900 hover:text-orange-600">
                              {settings.email}
                            </a>
                          </p>
                        )}
                        {settings.address && <p>{settings.address}</p>}
                      </>
                    ) : (
                      "To be published here once configured in administration settings."
                    )}
                  </dd>
                </div>
              </dl>
            </Card>
          </div>
        </Container>
      </section>
    </>
  )
}

export default Contacts;
