// Per-identity cart storage.
//
// Each account (and the guest session) gets its own localStorage key, so
// one user's cart never leaks into another user's session on a shared
// browser: logging out falls back to the guest cart, logging in loads
// that account's own cart and merges any guest items into it.

const LEGACY_KEY = "inpaint_cart";
const GUEST_KEY = "inpaint_cart_guest";

export function cartKeyForIdentity(identity) {
  if (!identity || identity === "guest") return GUEST_KEY;
  return `inpaint_cart_${identity}`;
}

function defaultStorage() {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

function stockCap(item) {
  const qty = Number(item?.stockQty);
  return Number.isFinite(qty) && qty > 0 ? qty : null;
}

// Keep only well-formed cart lines (protects against corrupted storage).
export function sanitizeItems(value) {
  if (!Array.isArray(value)) return [];
  const items = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object" || !raw.productId) continue;
    const quantity = Math.floor(Number(raw.quantity));
    if (!Number.isFinite(quantity) || quantity < 1) continue;
    items.push({
      productId: String(raw.productId),
      slug: typeof raw.slug === "string" ? raw.slug : "",
      name: typeof raw.name === "string" ? raw.name : "",
      priceRwf: Number.isFinite(Number(raw.priceRwf)) && Number(raw.priceRwf) >= 0 ? Number(raw.priceRwf) : 0,
      image: typeof raw.image === "string" ? raw.image : "",
      stockQty: stockCap(raw),
      quantity,
    });
  }
  return items;
}

export function readCartItems(identity, storage = defaultStorage()) {
  if (!storage) return [];
  try {
    let raw = storage.getItem(cartKeyForIdentity(identity));
    // One-time migration: carts saved by older versions lived under a
    // single shared key. Treat that as the guest cart from now on.
    if (raw == null && (!identity || identity === "guest")) {
      raw = storage.getItem(LEGACY_KEY);
      if (raw != null) storage.removeItem(LEGACY_KEY);
    }
    return raw ? sanitizeItems(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export function writeCartItems(identity, items, storage = defaultStorage()) {
  if (!storage) return;
  try {
    storage.setItem(cartKeyForIdentity(identity), JSON.stringify(items));
  } catch {
    // Storage full/blocked — cart still works in memory for this session.
  }
}

export function clearCartItems(identity, storage = defaultStorage()) {
  if (!storage) return;
  try {
    storage.removeItem(cartKeyForIdentity(identity));
  } catch {}
}

// Merge guest items into an account cart on login: quantities add up,
// capped at the stock quantity known for the item.
export function mergeCartItems(primary, secondary) {
  const byId = new Map();
  for (const item of sanitizeItems(primary)) byId.set(item.productId, { ...item });
  for (const item of sanitizeItems(secondary)) {
    const existing = byId.get(item.productId);
    if (!existing) {
      byId.set(item.productId, { ...item });
      continue;
    }
    const cap = stockCap(existing) ?? stockCap(item);
    existing.quantity = cap ? Math.min(existing.quantity + item.quantity, cap) : existing.quantity + item.quantity;
    if (existing.stockQty == null && item.stockQty != null) existing.stockQty = item.stockQty;
  }
  return [...byId.values()];
}
