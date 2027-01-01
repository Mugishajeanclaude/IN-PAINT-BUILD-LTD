// Rwanda provinces and their districts (30 districts total).
// Keep in sync with frontend/src/constants/locations.js.
const PROVINCE_DISTRICTS = {
  'Kigali City': ['Gasabo', 'Kicukiro', 'Nyarugenge'],
  'Eastern Province': ['Bugesera', 'Gatsibo', 'Kayonza', 'Kirehe', 'Ngoma', 'Nyagatare', 'Rwamagana'],
  'Northern Province': ['Burera', 'Gakenke', 'Gicumbi', 'Musanze', 'Rulindo'],
  'Southern Province': ['Gisagara', 'Huye', 'Kamonyi', 'Muhanga', 'Nyamagabe', 'Nyanza', 'Nyaruguru', 'Ruhango'],
  'Western Province': ['Karongi', 'Ngororero', 'Nyabihu', 'Nyamasheke', 'Rubavu', 'Rusizi', 'Rutsiro'],
};

// Accepts Rwandan numbers in local or international form and returns the
// normalized +2507XXXXXXXX form (also accepts other E.164 numbers).
// Returns null when the number is not a plausible phone number.
function normalizePhone(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const cleaned = String(raw).replace(/[\s()-]/g, '');
  if (/^\+2507\d{8}$/.test(cleaned)) return cleaned;
  if (/^2507\d{8}$/.test(cleaned)) return `+${cleaned}`;
  if (/^07\d{8}$/.test(cleaned)) return `+250${cleaned.slice(1)}`;
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) return cleaned;
  return null;
}

function clean(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}

function fail(field, message) {
  return { error: { field, message } };
}

// Validates a structured delivery address and composes the one-line address
// string shown to admins/riders. Returns { value } or { error: {field,message} }.
function validateDeliveryAddress(address) {
  if (!address || typeof address !== 'object' || Array.isArray(address)) {
    return fail('province', 'Please provide a structured delivery address (province, district, sector, cell and street)');
  }

  const province = clean(address.province);
  if (!province) return fail('province', 'Province is required');
  if (!Object.prototype.hasOwnProperty.call(PROVINCE_DISTRICTS, province)) {
    return fail('province', 'Select a valid province');
  }

  const district = clean(address.district);
  if (!district) return fail('district', 'District is required');
  if (!PROVINCE_DISTRICTS[province].includes(district)) {
    return fail('district', 'District must belong to the selected province');
  }

  const sector = clean(address.sector);
  if (sector.length < 3) return fail('sector', 'Sector is required (at least 3 characters)');
  if (sector.length > 60) return fail('sector', 'Sector is too long (max 60 characters)');

  const cell = clean(address.cell);
  if (cell.length < 3) return fail('cell', 'Cell / village is required (at least 3 characters)');
  if (cell.length > 60) return fail('cell', 'Cell / village is too long (max 60 characters)');

  const street = clean(address.street);
  if (street.length < 3) return fail('street', 'Street & house number is required (at least 3 characters)');
  if (street.length > 100) return fail('street', 'Street & house number is too long (max 100 characters)');

  const deliveryNotes = clean(address.deliveryNotes);
  if (deliveryNotes.length > 200) return fail('deliveryNotes', 'Delivery notes are too long (max 200 characters)');

  const composed =
    `${street}, ${cell} Cell, ${sector} Sector, ${district} District, ${province}` +
    (deliveryNotes ? `\nDelivery note: ${deliveryNotes}` : '');

  return { value: { province, district, sector, cell, street, deliveryNotes, composed } };
}

module.exports = { PROVINCE_DISTRICTS, normalizePhone, validateDeliveryAddress };
