import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import { Select } from "../Components/ui/Field";
import { EmptyState, ErrorState, LoadingState } from "../Components/ui/States";
import DashboardShell from "../Components/DashboardShell";
import BackLink from "../Components/BackLink";
import { apiRequest } from "../services/api";
import { useNotifications } from "../context/useNotifications";
import { printOrder } from "../utils/print";

function statusTone(status) {
  if (status === "pending") return "orange";
  if (status === "cancelled") return "neutral";
  return "navy";
}

function formatPrice(value) {
  return `${(Number(value) || 0).toLocaleString()} RWF`;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

function customerLabel(order) {
  const customer = order.customer;
  if (customer && typeof customer === "object") return customer.name || customer.email || "Customer";
  return order.details?.name || "Customer";
}

function customerEmail(order) {
  const customer = order.customer;
  if (customer && typeof customer === "object" && customer.email) return customer.email;
  return order.details?.email || "";
}

export default function AdminOrderList() {
  const notify = useNotifications();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let active = true;
    const query = statusFilter ? `?status=${statusFilter}` : "";
    apiRequest(`/orders${query}`)
      .then((data) => {
        if (!active) return;
        setOrders(data.orders || []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Could not load orders. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  async function changeStatus(order, status) {
    setBusyId(order._id);
    setError("");
    try {
      const data = await apiRequest(`/orders/${order._id}/status`, {
        method: "PATCH",
        body: { status },
      });
      setOrders((prev) => prev.map((item) => (item._id === order._id ? data.order : item)));
      notify.success(
        `Order #${String(order._id).slice(-6)} marked as ${status}. The customer can see the update on their dashboard.`,
        "Order updated"
      );
    } catch (err) {
      setError(err.message || "Could not update this order. Please try again.");
      notify.error(err.message || "Could not update this order. Please try again.", "Update failed");
    } finally {
      setBusyId("");
    }
  }

  async function handleDelete(order) {
    if (!window.confirm(`Delete order #${String(order._id).slice(-6)}? This cannot be undone.`)) return;
    setBusyId(order._id);
    setError("");
    try {
      await apiRequest(`/orders/${order._id}`, { method: "DELETE" });
      setOrders((prev) => prev.filter((item) => item._id !== order._id));
      notify.success(`Order #${String(order._id).slice(-6)} has been deleted.`, "Order deleted");
    } catch (err) {
      setError(err.message || "Could not delete this order. Please try again.");
      notify.error(err.message || "Could not delete this order. Please try again.", "Delete failed");
    } finally {
      setBusyId("");
    }
  }

  function handlePrint(order) {
    if (!printOrder(order)) {
      notify.error("Please allow popups to print this order.", "Print blocked");
    }
  }

  return (
    <DashboardShell title="Orders" subtitle="Confirm and manage customer orders. New orders arrive as pending.">
      <BackLink fallback="/admin" label="Back to Dashboard" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="w-48">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </div>
        <p className="text-sm text-ink-muted">
          {orders.length} {orders.length === 1 ? "order" : "orders"}
        </p>
      </div>

      <Card className="mt-6 p-6 sm:p-8">
        {loading ? (
          <LoadingState message="Loading orders…" />
        ) : error ? (
          <ErrorState message={error} />
        ) : orders.length === 0 ? (
          <EmptyState
            title="No orders found"
            description="Orders placed by customers from the shop will appear here as pending for confirmation."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-navy-900">
              <thead>
                <tr className="border-b border-line text-left">
                  <th className="py-3 pr-4 font-semibold">Order</th>
                  <th className="py-3 pr-4 font-semibold">Customer</th>
                  <th className="py-3 pr-4 font-semibold">Items</th>
                  <th className="py-3 pr-4 font-semibold">Total</th>
                  <th className="py-3 pr-4 font-semibold">Status</th>
                  <th className="py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id} className="border-b border-line align-top transition-colors hover:bg-navy-50">
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <div className="font-medium">#{String(order._id).slice(-6)}</div>
                      <div className="text-xs text-ink-muted">{formatDate(order.createdAt)}</div>
                      {order.paymentMethod && (
                        <div className="text-xs text-ink-muted capitalize">{order.paymentMethod}</div>
                      )}
                      <Link
                        to={`/orders/${order._id}`}
                        className="text-xs font-semibold text-orange-600 hover:text-orange-500"
                      >
                        View →
                      </Link>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-medium">{customerLabel(order)}</div>
                      <div className="text-xs text-ink-muted">{customerEmail(order)}</div>
                      {order.details?.address && (
                        <div className="max-w-[180px] truncate text-xs text-ink-muted" title={order.details.address}>
                          {order.details.address}
                        </div>
                      )}
                    </td>
                    <td className="max-w-[220px] py-3 pr-4 text-ink-muted">
                      {(order.items || []).map((item) => `${item.name} × ${item.quantity}`).join(", ") || "—"}
                    </td>
                    <td className="py-3 pr-4 font-semibold whitespace-nowrap">{formatPrice(order.totalRwf)}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={statusTone(order.status)}>{order.status}</Badge>
                      {order.deletedByCustomer && (
                        <div className="mt-1 text-xs font-semibold text-orange-700">Deleted by customer</div>
                      )}
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        {order.status === "pending" && (
                          <Button
                            type="button"
                            variant="accent"
                            size="sm"
                            disabled={busyId === order._id}
                            onClick={() => changeStatus(order, "confirmed")}
                          >
                            Confirm order
                          </Button>
                        )}
                        {order.status === "confirmed" && (
                          <Button
                            type="button"
                            variant="accent"
                            size="sm"
                            disabled={busyId === order._id}
                            onClick={() => changeStatus(order, "completed")}
                          >
                            Mark completed
                          </Button>
                        )}
                        {(order.status === "pending" || order.status === "confirmed") && (
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            disabled={busyId === order._id}
                            onClick={() => changeStatus(order, "cancelled")}
                          >
                            Cancel
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busyId === order._id}
                          onClick={() => handlePrint(order)}
                        >
                          Print
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={busyId === order._id}
                          onClick={() => handleDelete(order)}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </DashboardShell>
  );
}
