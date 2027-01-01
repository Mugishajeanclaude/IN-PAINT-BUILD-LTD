import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import { Field, Input } from "../Components/ui/Field";
import Container from "../Components/ui/Container";
import BackLink from "../Components/BackLink";
import { UserAvatar } from "../Components/ProfileMenu";
import { useAuth } from "../context/useAuth";
import { useNotifications } from "../context/useNotifications";
import { apiRequest } from "../services/api";
import { isValidPhone, normalizePhone } from "../utils/phone";
import { compressImage } from "../utils/image";
import { dashboardPath, roleLabels } from "../utils/roles";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

function passwordProblem(value) {
  if (value.length < 8) return "Password must be at least 8 characters";
  if (!/[A-Za-z]/.test(value)) return "Password must contain a letter";
  if (!/[0-9]/.test(value)) return "Password must contain a number";
  return "";
}

export default function ProfileSettings() {
  const { user, updateProfile } = useAuth();
  const notify = useNotifications();
  const fileInputRef = useRef(null);

  const [info, setInfo] = useState({ name: user?.name || "", phone: user?.phone || "" });
  const [infoErrors, setInfoErrors] = useState({});
  const [savingInfo, setSavingInfo] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);

  const updateInfo = (field) => (event) => {
    setInfo((prev) => ({ ...prev, [field]: event.target.value }));
    setInfoErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const updatePasswordField = (field) => (event) => {
    setPasswords((prev) => ({ ...prev, [field]: event.target.value }));
    setPasswordErrors((prev) => ({ ...prev, [field]: "", form: "" }));
  };

  async function handleAvatarUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const processed = await compressImage(file, 512, 250 * 1024);
      const body = new FormData();
      body.append("image", processed);
      const data = await apiRequest("/uploads/avatar", { method: "POST", body });
      if (!data?.url) throw new Error("Upload failed. Please try again.");
      await updateProfile({ avatar: data.url });
      notify.success("Profile picture updated.", "Profile picture");
    } catch (err) {
      notify.error(err.message || "Could not update profile picture.", "Upload failed");
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleRemoveAvatar() {
    setRemovingAvatar(true);
    try {
      await updateProfile({ avatar: "" });
      notify.success("Profile picture removed.", "Profile picture");
    } catch (err) {
      notify.error(err.message || "Could not remove profile picture.", "Remove failed");
    } finally {
      setRemovingAvatar(false);
    }
  }

  async function handleSaveInfo(event) {
    event.preventDefault();
    const next = {};
    if (info.name.trim().length < 2) next.name = "Name must be at least 2 characters";
    if (info.phone.trim() && !isValidPhone(info.phone)) {
      next.phone = "Enter a valid phone number, e.g. +250 788 123 456";
    }
    setInfoErrors(next);
    if (Object.keys(next).length) return;

    setSavingInfo(true);
    try {
      const phone = info.phone.trim() ? normalizePhone(info.phone) || info.phone.trim() : "";
      await updateProfile({ name: info.name.trim(), phone });
      notify.success("Your profile details have been saved.", "Profile updated");
    } catch (err) {
      notify.error(err.message || "Could not save profile.", "Save failed");
    } finally {
      setSavingInfo(false);
    }
  }

  async function handleChangePassword(event) {
    event.preventDefault();
    const next = {};
    if (!passwords.currentPassword) next.currentPassword = "Current password is required";
    const problem = passwordProblem(passwords.newPassword);
    if (problem) next.newPassword = problem;
    if (passwords.confirmPassword !== passwords.newPassword) {
      next.confirmPassword = "New passwords do not match";
    }
    setPasswordErrors(next);
    if (Object.keys(next).length) {
      const first = Object.values(next).find(Boolean);
      notify.error(first || "Please check the password fields.", "Check your password");
      return;
    }

    setSavingPassword(true);
    try {
      await updateProfile({
        currentPassword: passwords.currentPassword,
        password: passwords.newPassword,
      });
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      notify.success("Your password has been changed. Use it next time you sign in.", "Password updated");
    } catch (err) {
      const message = err.message || "Could not change password.";
      setPasswordErrors((prev) => ({ ...prev, form: message }));
      notify.error(message, "Password change failed");
    } finally {
      setSavingPassword(false);
    }
  }

  if (!user) return null;

  return (
    <Container className="py-10 sm:py-14">
      <BackLink fallback={dashboardPath(user.role)} label="Back to Dashboard" />
      <section className="text-navy-950">
        <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Account</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">Profile settings</h1>
        <p className="mt-4 max-w-2xl text-base text-ink-muted">
          Update your picture, personal details and password.
        </p>
      </section>

      <div className="mx-auto mt-10 max-w-2xl space-y-6">
        <Card className="p-6 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight text-navy-950">Profile picture</h2>
          <div className="mt-4 flex flex-wrap items-center gap-5">
            <UserAvatar user={user} className="h-24 w-24 text-3xl" />
            <div className="space-y-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                disabled={uploadingAvatar}
                aria-label="Upload profile picture"
                className="block text-sm text-ink-muted file:mr-4 file:rounded-lg file:border-0 file:bg-navy-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-navy-800 disabled:opacity-60"
              />
              <p className="text-xs text-ink-muted">JPG, PNG, WEBP or GIF. Large photos are resized automatically.</p>
              {uploadingAvatar && <p className="text-sm text-ink-muted">Uploading picture…</p>}
              {user.avatar && (
                <Button type="button" variant="danger" size="sm" disabled={removingAvatar} onClick={handleRemoveAvatar}>
                  {removingAvatar ? "Removing…" : "Remove picture"}
                </Button>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-6 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight text-navy-950">Personal information</h2>
          <form onSubmit={handleSaveInfo} noValidate className="mt-4 space-y-4">
            <Field label="Full name *" htmlFor="settings-name" error={infoErrors.name}>
              <Input
                id="settings-name"
                value={info.name}
                onChange={updateInfo("name")}
                placeholder="Your full name"
                autoComplete="name"
                maxLength={80}
              />
            </Field>
            <Field
              label="Phone"
              htmlFor="settings-phone"
              error={infoErrors.phone}
              hint="Optional. Mobile number we can reach you on, e.g. +250 788 123 456"
            >
              <Input
                id="settings-phone"
                type="tel"
                inputMode="tel"
                maxLength={20}
                value={info.phone}
                onChange={updateInfo("phone")}
                placeholder="+250 788 123 456"
                autoComplete="tel"
              />
            </Field>
            <Field label="Email" htmlFor="settings-email" hint="Your sign-in email. Contact us if it needs to change.">
              <Input id="settings-email" value={user.email} readOnly disabled />
            </Field>
            <Button type="submit" variant="accent" disabled={savingInfo}>
              {savingInfo ? "Saving…" : "Save changes"}
            </Button>
          </form>
        </Card>

        <Card className="p-6 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight text-navy-950">Change password</h2>
          {passwordErrors.form && (
            <p className="mt-3 rounded-xl border border-orange-100 bg-orange-50 px-4 py-3 text-sm text-orange-700">
              {passwordErrors.form}
            </p>
          )}
          <form onSubmit={handleChangePassword} noValidate className="mt-4 space-y-4">
            <Field label="Current password *" htmlFor="settings-current-password" error={passwordErrors.currentPassword}>
              <Input
                id="settings-current-password"
                type="password"
                value={passwords.currentPassword}
                onChange={updatePasswordField("currentPassword")}
                autoComplete="current-password"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="New password *"
                htmlFor="settings-new-password"
                error={passwordErrors.newPassword}
                hint="At least 8 characters, with a letter and a number"
              >
                <Input
                  id="settings-new-password"
                  type="password"
                  value={passwords.newPassword}
                  onChange={updatePasswordField("newPassword")}
                  autoComplete="new-password"
                />
              </Field>
              <Field label="Confirm new password *" htmlFor="settings-confirm-password" error={passwordErrors.confirmPassword}>
                <Input
                  id="settings-confirm-password"
                  type="password"
                  value={passwords.confirmPassword}
                  onChange={updatePasswordField("confirmPassword")}
                  autoComplete="new-password"
                />
              </Field>
            </div>
            <Button type="submit" variant="accent" disabled={savingPassword}>
              {savingPassword ? "Changing password…" : "Change password"}
            </Button>
          </form>
        </Card>

        <Card className="p-6 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight text-navy-950">Account</h2>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-navy-900">Role</dt>
              <dd className="mt-1">
                <Badge tone="navy">{roleLabels[user.role] || user.role}</Badge>
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-navy-900">Account status</dt>
              <dd className="mt-1 capitalize text-ink-muted">{user.status || "active"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy-900">Member since</dt>
              <dd className="mt-1 text-ink-muted">{formatDate(user.createdAt)}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy-900">Quick links</dt>
              <dd className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                <Link to={dashboardPath(user.role)} className="font-semibold text-orange-600 hover:text-orange-500">
                  My dashboard
                </Link>
                {user.role === "customer" && (
                  <>
                    <Link to="/cart" className="font-semibold text-orange-600 hover:text-orange-500">
                      My cart
                    </Link>
                    <Link to="/products" className="font-semibold text-orange-600 hover:text-orange-500">
                      Shop
                    </Link>
                  </>
                )}
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </Container>
  );
}
