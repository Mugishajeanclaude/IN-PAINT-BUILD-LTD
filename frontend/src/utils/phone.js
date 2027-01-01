// Phone check kept in sync with backend/src/utils/locations.js:
// Rwandan numbers as 07XXXXXXXX, 2507XXXXXXXX or +2507XXXXXXXX
// (spaces/dashes/parentheses allowed), or any other E.164 number.
export function isValidPhone(value) {
  const cleaned = String(value || "").replace(/[\s()-]/g, "");
  if (/^(\+250|250|0)7\d{8}$/.test(cleaned)) return true;
  return /^\+[1-9]\d{7,14}$/.test(cleaned);
}

export function normalizePhone(value) {
  const cleaned = String(value || "").replace(/[\s()-]/g, "");
  if (/^\+2507\d{8}$/.test(cleaned)) return cleaned;
  if (/^2507\d{8}$/.test(cleaned)) return `+${cleaned}`;
  if (/^07\d{8}$/.test(cleaned)) return `+250${cleaned.slice(1)}`;
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) return cleaned;
  return "";
}
