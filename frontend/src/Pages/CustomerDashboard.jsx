import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import { EmptyState, ErrorState, LoadingState } from "../Components/ui/States";
import DashboardShell from "../Components/DashboardShell";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/CartContext";
import { UserAvatar } from "../Components/ProfileMenu";
import { useNotifications } from "../context/useNotifications";
import { apiRequest } from "../services/api";
import { printOrder, printInquiry } from "../utils/print";

function formatPrice(value) {
  return `${(Number(value) || 0).toLocaleString()} RWF`;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

function orderTone(status) {
  if (status === "pending") return "orange";
  if (status === "cancelled") return "neutral";
  return "navy";
}

function enquiryTone(status) {
  if (status === "new") return "orange";
  if (status === "read") return "navy";
  return "neutral";
}

function StatCard({ label, value, hint }) {
  return (
    <Card className="p-6">
      <h3 className="text-xs font-bold tracking-wider text-navy-900 uppercase">{label}</h3>
      <p className="mt-2 text-3xl font-extrabold tracking-tight text-navy-950">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </Card>
  );
}

function SectionError({ message }) {
  return (
    <div className="mt-4">
      <ErrorState message={message} />
    </div>
  );
}

export default function CustomerDashboard() {
  const { user } = useAuth();
  const { cartCount, cartTotal } = useCart();
  const { success: notifySuccess, error: notifyError } = useNotifications();
  const [orders, setOrders] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [projects, setProjects] = useState([]);
  const [ordersError, setOrdersError] = useState("");
  const [enquiriesError, setEnquiriesError] = useState("");
  const [projectsError, setProjectsError] = useState("");
  const [loading, setLoading] = useState(true);

  const [cancellingId, setCancellingId] = useState("");
  const [deletingOrderId, setDeletingOrderId] = useState("");
  const [deletingEnquiryId, setDeletingEnquiryId] = useState("");

  const email = user?.email || "";

  async function handleCancelOrder(order) {
    setCancellingId(order._id);
    try {
      const data = await apiRequest(`/orders/${order._id}/status`, {
        method: "PATCH",
        body: { status: "cancelled" },
      });
      setOrders((prev) => prev.map((o) => (o._id === order._id ? data.order : o)));
      notifySuccess(`Order #${String(order._id).slice(-6)} cancelled`);
    } catch (err) {
      notifyError(err.message || "Could not cancel order");
    } finally {
      setCancellingId("");
    }
  }

  async function handleDeleteOrder(order) {
    if (!window.confirm(`Delete order #${String(order._id).slice(-6)}? This cannot be undone.`)) return;
    setDeletingOrderId(order._id);
    try {
      await apiRequest(`/orders/${order._id}`, { method: "DELETE" });
      setOrders((prev) => prev.filter((o) => o._id !== order._id));
      notifySuccess(`Order #${String(order._id).slice(-6)} deleted`);
    } catch (err) {
      notifyError(err.message || "Could not delete order");
    } finally {
      setDeletingOrderId("");
    }
  }

  async function handleDeleteEnquiry(enquiry) {
    if (!window.confirm("Delete this enquiry? This cannot be undone.")) return;
    setDeletingEnquiryId(enquiry._id);
    try {
      await apiRequest(`/inquiries/mine/${enquiry._id}`, { method: "DELETE" });
      setEnquiries((prev) => prev.filter((e) => e._id !== enquiry._id));
      notifySuccess("Enquiry deleted");
    } catch (err) {
      notifyError(err.message || "Could not delete enquiry");
    } finally {
      setDeletingEnquiryId("");
    }
  }

  function handlePrintOrder(order) {
    if (!printOrder(order)) notifyError("Please allow popups to print this order.", "Print blocked");
  }

  function handlePrintEnquiry(enquiry) {
    if (!printInquiry(enquiry)) notifyError("Please allow popups to print this enquiry.", "Print blocked");
  }

  useEffect(() => {
    let active = true;

    const ordersJob = apiRequest("/orders")
      .then((data) => {
        if (!active) return;
        setOrders(data.orders || []);
        setOrdersError("");
      })
      .catch((err) => {
        if (active) setOrdersError(err.message || "Could not load your orders.");
      });

    const enquiriesJob = apiRequest("/inquiries/mine")
      .then((data) => {
        if (!active) return;
        setEnquiries(data.inquiries || []);
        setEnquiriesError("");
      })
      .catch((err) => {
        if (active) setEnquiriesError(err.message || "Could not load your enquiries.");
      });

    const projectsJob = email
      ? apiRequest(`/projects?clientEmail=${encodeURIComponent(email)}`)
          .then((data) => {
            if (!active) return;
            setProjects(data.projects || []);
            setProjectsError("");
          })
          .catch((err) => {
            if (active) setProjectsError(err.message || "Could not load your projects.");
          })
      : Promise.resolve();

    Promise.allSettled([ordersJob, enquiriesJob, projectsJob]).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [email]);

  if (loading) {
    return (
      <DashboardShell title="Customer Portal">
        <LoadingState message="Loading your account…" />
      </DashboardShell>
    );
  }

  const pendingOrders = orders.filter((order) => order.status === "pending").length;
  const totalSpent = orders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + (Number(order.totalRwf) || 0), 0);

  return (
    <DashboardShell
      title="Customer Portal"
      subtitle={`Welcome${user?.name ? `, ${user.name.split(" ")[0]}` : ""} — your orders, enquiries and projects.`}
    >
      <div className="flex flex-wrap gap-3">
        <Button as={Link} to="/products" variant="accent" size="lg">
          Browse Products
        </Button>
        <Button as={Link} to="/cart" variant="outline" size="lg">
          View Cart{cartCount > 0 ? ` (${cartCount})` : ""}
        </Button>
        <Button as={Link} to="/contact" variant="ghost" size="lg">
          Send Enquiry
        </Button>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="My Orders" value={orders.length} hint={totalSpent > 0 ? `${formatPrice(totalSpent)} total` : undefined} />
        <StatCard label="Pending Orders" value={pendingOrders} hint="Awaiting confirmation" />
        <StatCard label="Cart Items" value={cartCount} hint={cartCount > 0 ? formatPrice(cartTotal) : "Cart is empty"} />
        <StatCard label="My Enquiries" value={enquiries.length} hint={enquiries.filter((e) => e.status === "new").length > 0 ? `${enquiries.filter((e) => e.status === "new").length} new` : undefined} />
      </div>

      <Card className="mt-6 p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <UserAvatar user={user} className="h-11 w-11 text-base" />
            <h2 className="text-lg font-extrabold tracking-tight text-navy-950">My profile</h2>
          </div>
          <Button as={Link} to="/profile" variant="outline" size="sm">
            Edit profile
          </Button>
        </div>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="font-semibold text-navy-900">Name</dt>
            <dd className="mt-0.5 text-ink-muted">{user?.name || "—"}</dd>
          </div>
          <div>
            <dt className="font-semibold text-navy-900">Email</dt>
            <dd className="mt-0.5 break-all text-ink-muted">{user?.email || "—"}</dd>
          </div>
          <div>
            <dt className="font-semibold text-navy-900">Phone</dt>
            <dd className="mt-0.5 text-ink-muted">{user?.phone || "—"}</dd>
          </div>
          <div>
            <dt className="font-semibold text-navy-900">Member since</dt>
            <dd className="mt-0.5 text-ink-muted">{formatDate(user?.createdAt)}</dd>
          </div>
        </dl>
      </Card>

      <Card className="mt-6 p-6 sm:p-8">
        <h2 className="text-lg font-extrabold tracking-tight text-navy-950">My orders</h2>
        {ordersError ? (
          <SectionError message={ordersError} />
        ) : orders.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No orders yet"
              description="Orders you place from the shop will appear here with their status and total."
              action={
                <Button as={Link} to="/products" variant="accent">
                  Browse Products
                </Button>
              }
            />
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {orders.map((order) => (
              <li key={order._id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-navy-900">
                    Order #{String(order._id).slice(-6)} · {formatDate(order.createdAt)}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                    {(order.items || []).map((item) => `${item.name} × ${item.quantity}`).join(", ")}
                  </p>
                  {order.details?.address && (
                    <p className="mt-0.5 truncate text-xs text-ink-muted">Delivery: {order.details.address}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-navy-950">{formatPrice(order.totalRwf)}</span>
                  <Badge tone={orderTone(order.status)}>{order.status}</Badge>
                  {order.status === "pending" && (
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={cancellingId === order._id}
                      onClick={() => handleCancelOrder(order)}
                    >
                      {cancellingId === order._id ? "Cancelling…" : "Cancel order"}
                    </Button>
                  )}
                  <Link
                    to={`/orders/${order._id}`}
                    className="text-sm font-semibold text-orange-600 hover:text-orange-500"
                  >
                    View
                  </Link>
                  <Button variant="outline" size="sm" onClick={() => handlePrintOrder(order)}>
                    Print
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={deletingOrderId === order._id}
                    onClick={() => handleDeleteOrder(order)}
                  >
                    {deletingOrderId === order._id ? "Deleting…" : "Delete"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-extrabold tracking-tight text-navy-950">My enquiries</h2>
            <Link to="/contact" className="text-sm font-semibold text-orange-600 hover:text-orange-500">
              New enquiry →
            </Link>
          </div>
          {enquiriesError ? (
            <SectionError message={enquiriesError} />
          ) : enquiries.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">
              No enquiries yet. Enquiries you send from the contact form using {email || "your account email"} will appear here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {enquiries.map((enquiry) => (
                <li key={enquiry._id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-navy-900">
                      {enquiry.service} <span className="font-normal text-ink-muted">· {formatDate(enquiry.createdAt)}</span>
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-ink-muted">{enquiry.message}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Badge tone={enquiryTone(enquiry.status)}>{enquiry.status}</Badge>
                    <Button variant="outline" size="sm" onClick={() => handlePrintEnquiry(enquiry)}>
                      Print
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={deletingEnquiryId === enquiry._id}
                      onClick={() => handleDeleteEnquiry(enquiry)}
                    >
                      {deletingEnquiryId === enquiry._id ? "Deleting…" : "Delete"}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight text-navy-950">My projects</h2>
          {projectsError ? (
            <SectionError message={projectsError} />
          ) : projects.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">
              No projects are registered under {email || "your email"} yet. When our team creates a project for you using this email, it will appear here with its progress status.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {projects.map((project) => (
                <li key={project._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-900">{project.title}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {project.projectType || "Project"} · {formatDate(project.createdAt)}
                    </p>
                  </div>
                  <Badge tone={project.status === "completed" ? "orange" : project.status === "in-progress" ? "navy" : "neutral"}>
                    {project.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </DashboardShell>
  );
}
