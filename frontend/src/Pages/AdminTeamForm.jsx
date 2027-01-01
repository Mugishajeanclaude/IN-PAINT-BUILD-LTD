import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Field, Input, Textarea } from "../Components/ui/Field";
import { ErrorState } from "../Components/ui/States";
import DashboardShell from "../Components/DashboardShell";
import BackLink from "../Components/BackLink";
import { apiRequest } from "../services/api";
import { compressImage } from "../utils/image";
import { useNotifications } from "../context/useNotifications";

const initialForm = {
  name: "",
  role: "",
  bio: "",
  shortBio: "",
  fullBio: "",
  email: "",
  phone: "",
  photo: "",
  sortOrder: 0,
};

function formFromMember(member) {
  return {
    name: member.name || "",
    role: member.role || "",
    bio: member.bio || "",
    shortBio: member.shortBio || member.bio || "",
    fullBio: member.fullBio || member.bio || "",
    email: member.email || "",
    phone: member.phone || "",
    photo: member.photo || "",
    sortOrder: member.sortOrder ?? 0,
  };
}

export default function AdminTeamForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useNotifications();
  const fileInputRef = useRef(null);
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    let active = true;
    if (!id) return undefined;
    apiRequest("/team")
      .then((data) => {
        if (!active) return;
        const found = (data.members || []).find((m) => String(m._id) === String(id));
        if (found) setForm(formFromMember(found));
      })
      .catch(() => {
        // Ignore load failures; the form stays as-is and save will surface errors.
      });
    return () => {
      active = false;
    };
  }, [id]);

  const update = (field) => (event) => {
    const value = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "", general: "" }));
  };

  async function handlePhotoUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setErrors((prev) => ({ ...prev, photo: "" }));
    try {
      const processed = await compressImage(file, 900, 500 * 1024);
      const body = new FormData();
      body.append("image", processed);
      const data = await apiRequest("/uploads/team", { method: "POST", body });
      if (!data?.url) throw new Error("Upload failed. Please try again.");
      setForm((prev) => ({ ...prev, photo: data.url }));
      notify.success("Photo uploaded. Save the member to keep it.", "Photo uploaded");
    } catch (err) {
      setErrors((prev) => ({ ...prev, photo: err.message || "Failed to upload photo." }));
      notify.error(err.message || "Failed to upload photo.", "Upload failed");
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function removePhoto() {
    setForm((prev) => ({ ...prev, photo: "" }));
  }

  function validate() {
    const next = {};
    if (!form.name.trim()) next.name = "Name is required";
    if (!form.role.trim()) next.role = "Role/title is required";
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Enter a valid email or leave it empty";
    }
    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const next = validate();
    if (Object.keys(next).length) {
      setErrors(next);
      const first = Object.values(next).find(Boolean);
      notify.error(first || "Please check the highlighted fields.", "Check the form");
      return;
    }
    setSubmitting(true);
    setErrors({});
    const payload = {
      name: form.name.trim(),
      role: form.role.trim(),
      bio: form.shortBio.trim(),
      shortBio: form.shortBio.trim(),
      fullBio: form.fullBio.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      photo: form.photo || "",
      sortOrder: Math.max(0, Number(form.sortOrder) || 0),
    };
    try {
      if (id) {
        await apiRequest(`/team/${id}`, { method: "PATCH", body: payload });
        notify.success(`"${payload.name}" has been updated.`, "Team member updated");
      } else {
        await apiRequest("/team", { method: "POST", body: payload });
        notify.success(`"${payload.name}" has been added to the team.`, "Team member added");
      }
      navigate("/admin/team", { replace: true });
    } catch (err) {
      setErrors({ general: err.message || "Failed to save team member. Please try again." });
      notify.error(err.message || "Failed to save team member. Please try again.", "Save failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardShell
      title={id ? "Edit Team Member" : "Add Team Member"}
      subtitle={id ? "Update this person's details." : "Add the founder or a co-worker to the website team section."}
    >
      <BackLink fallback="/admin/team" label="Back to Team Members" />
      <Card className="mx-auto max-w-3xl p-6 sm:p-8">
        {errors.general && (
          <div className="mb-5">
            <ErrorState message={errors.general} />
          </div>
        )}
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name *" htmlFor="team-name" error={errors.name}>
              <Input id="team-name" value={form.name} onChange={update("name")} placeholder="e.g. Jean Mugisha" maxLength={80} />
            </Field>
            <Field label="Role / title *" htmlFor="team-role" error={errors.role} hint="e.g. Founder & Managing Director, Senior Painter">
              <Input id="team-role" value={form.role} onChange={update("role")} placeholder="Role / title" maxLength={80} />
            </Field>
          </div>

          <Field label="Short bio" htmlFor="team-short-bio" error={errors.shortBio} hint="Shown on the card under their name (keep it brief)">
            <Textarea
              id="team-short-bio"
              rows={2}
              maxLength={200}
              value={form.shortBio}
              onChange={update("shortBio")}
              placeholder="One or two sentences shown on the card."
            />
          </Field>

          <Field label="Full bio" htmlFor="team-full-bio" error={errors.fullBio} hint="Shown in full when a visitor clicks their profile">
            <Textarea
              id="team-full-bio"
              rows={5}
              maxLength={2000}
              value={form.fullBio}
              onChange={update("fullBio")}
              placeholder="Experience, specialties and anything else visitors should know about this person."
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Email (optional)" htmlFor="team-email" error={errors.email}>
              <Input
                id="team-email"
                type="email"
                maxLength={160}
                value={form.email}
                onChange={update("email")}
                placeholder="name@example.com"
              />
            </Field>
            <Field label="Phone (optional)" htmlFor="team-phone" error={errors.phone}>
              <Input
                id="team-phone"
                type="tel"
                maxLength={30}
                value={form.phone}
                onChange={update("phone")}
                placeholder="+250 788 123 456"
              />
            </Field>
          </div>

          <Field
            label="Photo"
            htmlFor="team-photo"
            error={errors.photo}
            hint="Upload a clear photo (JPG, PNG, WEBP, GIF). Large photos are resized automatically."
          >
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                id="team-photo"
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                disabled={uploadingPhoto}
                className="block w-full max-w-md text-sm text-ink-muted file:mr-4 file:rounded-lg file:border-0 file:bg-navy-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-navy-800 disabled:opacity-60"
              />
              {uploadingPhoto && <p className="text-sm text-ink-muted">Uploading photo…</p>}
              {form.photo && (
                <div className="relative w-40 overflow-hidden rounded-xl border border-line">
                  <img src={form.photo} alt="Team member preview" className="h-32 w-full object-cover object-top" />
                  <button
                    type="button"
                    onClick={removePhoto}
                    className="absolute top-2 right-2 rounded-md bg-white/95 px-2 py-1 text-xs font-semibold text-red-700 shadow-sm ring-1 ring-red-200 hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </Field>

          <div className="max-w-xs">
            <Field label="Display order" htmlFor="team-sortOrder" hint="Lower numbers appear first. Give the founder the lowest number.">
              <Input
                id="team-sortOrder"
                type="number"
                min="0"
                value={form.sortOrder}
                onChange={update("sortOrder")}
              />
            </Field>
          </div>

          <Button type="submit" variant="accent" size="lg" className="w-full" disabled={submitting || uploadingPhoto}>
            {submitting ? "Saving…" : uploadingPhoto ? "Uploading photo…" : id ? "Save changes" : "Add Team Member"}
          </Button>
        </form>
      </Card>
    </DashboardShell>
  );
}
