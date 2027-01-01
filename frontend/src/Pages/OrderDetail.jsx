import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import { ErrorState, LoadingState } from "../Components/ui/States";
import Container from "../Components/ui/Container";
import BackLink from "../Components/BackLink";
import { useAuth } from "../context/useAuth";
import { useNotifications } from "../context/useNotifications";
import { apiRequest } from "../services/api";
import { printOrder } from "../utils/print";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString();
}

function formatPrice(value) {
  return `${(Number(value) || 0).toLocaleString()} RWF`;
}

const STATUS_TONE = {
  pending: "orange",
  confirmed: "navy",
  completed: "navy",
  cancelled: "neutral",
};

const PAYMENT_METHOD_LABELS = {
  "mobile money": "Mobile Money",
  "bank transfer": "Bank Transfer",
  card: "Card",
};

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { success, error: notifyError } = useNotifications();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function handlePrint() {
    if (!printOrder(order)) {
      notifyError("Please allow popups to print this order.", "Print blocked");
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete order #${String(id).slice(-6)}? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await apiRequest(`/orders/${id}`, { method: "DELETE" });
      success("Order deleted");
      navigate(user?.role === "admin" ? "/admin/orders" : "/customer", { replace: true });
    } catch (err) {
      notifyError(err.message || "Could not delete order");
      setDeleting(false);
    }
  }

  async function handleCancel() {
    setCancelling(true);
    try {
      const data = await apiRequest(`/orders/${id}/status`, {
        method: "PATCH",
        body: { status: "cancelled" },
      });
      setOrder(data.order);
      success("Order cancelled");
    } catch (err) {
      notifyError(err.message || "Could not cancel order");
    } finally {
      setCancelling(false);
    }
  }

  useEffect(() => {
    let active = true;
    apiRequest(`/orders/${id}`)
      .then((data) => {
        if (!active) return;
        setOrder(data.order || null);
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load this order.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <Container className="py-16">
        <LoadingState message="Loading order…" />
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-16">
        <ErrorState message={error} />
      </Container>
    );
  }

  if (!order) {
    return (
      <Container className="py-16">
        <div className="mx-auto max-w-lg rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center shadow-sm">
          <h3 className="text-base font-semibold text-navy-900">Order not found</h3>
          <p className="mt-2 text-sm text-ink-muted">This order does not exist or is not accessible.</p>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-10">
      <BackLink
        fallback={user?.role === "admin" ? "/admin/orders" : "/customer"}
        label="Back to orders"
      />
      <div className="space-y-6">
        <Card className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-navy-950">
                Order #{String(order._id).slice(-6)}
              </h1>
              <p className="mt-1 text-sm text-ink-muted">Placed {formatDate(order.createdAt)}</p>
            </div>
            <Badge tone={STATUS_TONE[order.status] || "navy"}>{order.status}</Badge>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint}>
              Print order
            </Button>
            {order.status === "pending" && (user?.role === "customer" || user?.role === "technician") && (
              <Button
                variant="danger"
                size="sm"
                disabled={cancelling}
                onClick={handleCancel}
              >
                {cancelling ? "Cancelling…" : "Cancel order"}
              </Button>
            )}
            <Button variant="ghost" size="sm" disabled={deleting} onClick={handleDelete}>
              {deleting ? "Deleting…" : "Delete order"}
            </Button>
          </div>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6 sm:p-8">
            <h2 className="text-lg font-extrabold tracking-tight text-navy-950">Items</h2>
            <ul className="mt-4 divide-y divide-line">
              {(order.items || []).map((item) => (
                <li key={String(item.product)} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-navy-900">{item.name}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Qty {item.quantity} · {formatPrice(item.priceRwf)} each
                    </p>
                  </div>
                  <p className="text-sm font-bold text-navy-950">{formatPrice(item.priceRwf * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
              <span className="text-sm font-semibold text-navy-900">Total</span>
              <span className="text-lg font-extrabold tracking-tight text-navy-950">{formatPrice(order.totalRwf)}</span>
            </div>
          </Card>

          <Card className="p-6 sm:p-8">
            <h2 className="text-lg font-extrabold tracking-tight text-navy-950">Delivery details</h2>
            {order.details ? (
              <dl className="mt-4 grid gap-4 text-sm">
                <div>
                  <dt className="font-semibold text-navy-900">Name</dt>
                  <dd className="mt-0.5 text-ink-muted">{order.details.name || "—"}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-navy-900">Email</dt>
                  <dd className="mt-0.5 break-all text-ink-muted">{order.details.email || "—"}</dd>
                </div>
                {order.details.phone ? (
                  <div>
                    <dt className="font-semibold text-navy-900">Phone</dt>
                    <dd className="mt-0.5 text-ink-muted">{order.details.phone}</dd>
                  </div>
                ) : null}
                {order.details.address ? (
                  <div>
                    <dt className="font-semibold text-navy-900">Address</dt>
                    <dd className="mt-0.5 whitespace-pre-line text-ink-muted">{order.details.address}</dd>
                  </div>
                ) : null}
              </dl>
            ) : null}
            <div className="mt-6 border-t border-line pt-4 text-sm">
              <p>
                <span className="font-semibold text-navy-900">Payment method:</span>{" "}
                {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}
              </p>
            </div>
          </Card>
        </div>
      </div>
    </Container>
  );
}
