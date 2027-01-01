const nodemailer = require('nodemailer');
const { smtp, env } = require('../config/env');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!smtp.host) return null;
  transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
  });
  return transporter;
}

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// Sends the password-reset email. When SMTP is not configured yet (local
// development), the link is printed to the server console instead so the
// flow stays testable; configure SMTP_* in backend/.env for real delivery.
async function sendPasswordResetEmail(email, resetLink) {
  const transport = getTransporter();
  if (!transport) {
    if (env === 'production') {
      console.error(`[mailer] SMTP is not configured; cannot send password reset email to ${email}`);
    } else {
      console.log(`[mailer:dev] Password reset link for ${email}: ${resetLink}`);
    }
    return false;
  }

  const from = smtp.from || smtp.user;
  const safeLink = escapeHtml(resetLink);
  await transport.sendMail({
    from,
    to: email,
    subject: 'Reset your IN PAINT & BUILD LTD password',
    text:
      `We received a request to reset your password.\n\n` +
      `Open this link within 30 minutes to choose a new password:\n${resetLink}\n\n` +
      `If you did not request this, you can ignore this email — your password will not change.`,
    html:
      `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#16233a">` +
      `<h2 style="color:#0f2744;margin:0 0 8px">Reset your password</h2>` +
      `<p>We received a request to reset the password for your IN PAINT &amp; BUILD LTD account.</p>` +
      `<p style="margin:24px 0">` +
      `<a href="${safeLink}" style="background:#f97316;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px;display:inline-block">Reset password</a>` +
      `</p>` +
      `<p style="color:#60708a;font-size:13px">This link expires in 30 minutes. If you did not request this, ignore this email — your password will not change.</p>` +
      `<p style="color:#60708a;font-size:13px">If the button does not work, copy this link into your browser:<br>${safeLink}</p>` +
      `</div>`,
  });
  return true;
}

module.exports = { sendPasswordResetEmail };
