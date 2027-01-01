import { company } from "../constants/site";

const PRINT_CSS = `
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 32px; font-size: 14px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  h2 { font-size: 15px; margin: 24px 0 8px; }
  .brand { color: #334155; font-size: 13px; margin-bottom: 18px; }
  .meta { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
  .meta td { padding: 3px 8px 3px 0; vertical-align: top; }
  .meta td:first-child { font-weight: bold; width: 150px; }
  table.items { width: 100%; border-collapse: collapse; margin-top: 8px; }
  table.items th, table.items td { border: 1px solid #999; padding: 6px 8px; text-align: left; }
  table.items th { background: #f1f5f9; }
  table.items td.num, table.items th.num { text-align: right; }
  .total { font-size: 16px; font-weight: bold; text-align: right; margin-top: 10px; }
  .message { white-space: pre-wrap; border: 1px solid #999; padding: 10px; }
  .footer { margin-top: 32px; color: #64748b; font-size: 12px; }
`;

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatMoney(value) {
  return `${(Number(value) || 0).toLocaleString()} RWF`;
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function openPrintWindow(title, bodyHtml) {
  const win = window.open("", "_blank");
  if (!win) return false;
  win.document.write(
    `<!doctype html><html><head><title>${escapeHtml(title)}</title><style>${PRINT_CSS}</style></head>` +
      `<body>${bodyHtml}</body></html>`
  );
  win.document.close();
  win.focus();
  win.onafterprint = () => win.close();
  setTimeout(() => win.print(), 300);
  return true;
}

const PAYMENT_LABELS = {
  "mobile money": "Mobile Money",
  "bank transfer": "Bank Transfer",
  card: "Card",
};

export function printOrder(order) {
  if (!order) return false;
  const shortId = String(order._id || "").slice(-6).toUpperCase();
  const details = order.details || {};
  const addressHtml = escapeHtml(details.address || "—").replaceAll("\n", "<br>");
  const rows = (order.items || [])
    .map(
      (item) =>
        `<tr><td>${escapeHtml(item.name)}</td><td class="num">${Number(item.quantity) || 0}</td>` +
        `<td class="num">${formatMoney(item.priceRwf)}</td>` +
        `<td class="num">${formatMoney((Number(item.priceRwf) || 0) * (Number(item.quantity) || 0))}</td></tr>`
    )
    .join("");

  const body =
    `<div class="brand"><strong>${escapeHtml(company.name)}</strong> — ${escapeHtml(company.tagline)}</div>` +
    `<h1>Order #${escapeHtml(shortId)}</h1>` +
    `<table class="meta">` +
    `<tr><td>Date</td><td>${escapeHtml(formatDateTime(order.createdAt))}</td></tr>` +
    `<tr><td>Status</td><td>${escapeHtml(order.status || "—")}</td></tr>` +
    `<tr><td>Payment method</td><td>${escapeHtml(PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod || "—")}</td></tr>` +
    `</table>` +
    `<h2>Customer &amp; Delivery</h2>` +
    `<table class="meta">` +
    `<tr><td>Name</td><td>${escapeHtml(details.name || "—")}</td></tr>` +
    `<tr><td>Email</td><td>${escapeHtml(details.email || "—")}</td></tr>` +
    `<tr><td>Phone</td><td>${escapeHtml(details.phone || "—")}</td></tr>` +
    `<tr><td>Delivery address</td><td>${addressHtml}</td></tr>` +
    `</table>` +
    `<h2>Items</h2>` +
    `<table class="items"><thead><tr><th>Product</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Subtotal</th></tr></thead>` +
    `<tbody>${rows}</tbody></table>` +
    `<div class="total">Total: ${formatMoney(order.totalRwf)}</div>` +
    `<div class="footer">Printed from the ${escapeHtml(company.name)} website for record keeping.</div>`;

  return openPrintWindow(`Order #${shortId}`, body);
}

export function printInquiry(inquiry) {
  if (!inquiry) return false;
  const body =
    `<div class="brand"><strong>${escapeHtml(company.name)}</strong> — ${escapeHtml(company.tagline)}</div>` +
    `<h1>Customer Enquiry</h1>` +
    `<table class="meta">` +
    `<tr><td>Date</td><td>${escapeHtml(formatDateTime(inquiry.createdAt))}</td></tr>` +
    `<tr><td>Status</td><td>${escapeHtml(inquiry.status || "—")}</td></tr>` +
    `<tr><td>Name</td><td>${escapeHtml(inquiry.name || "—")}</td></tr>` +
    `<tr><td>Email</td><td>${escapeHtml(inquiry.email || "—")}</td></tr>` +
    `<tr><td>Phone</td><td>${escapeHtml(inquiry.phone || "—")}</td></tr>` +
    `<tr><td>Service</td><td>${escapeHtml(inquiry.service || "—")}</td></tr>` +
    `</table>` +
    `<h2>Message</h2>` +
    `<div class="message">${escapeHtml(inquiry.message || "—")}</div>` +
    `<div class="footer">Printed from the ${escapeHtml(company.name)} website for record keeping.</div>`;

  return openPrintWindow(`Enquiry from ${inquiry.name || "customer"}`, body);
}
