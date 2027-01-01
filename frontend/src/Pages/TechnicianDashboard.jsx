import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import { EmptyState, ErrorState, LoadingState } from "../Components/ui/States";
import DashboardShell from "../Components/DashboardShell";
import { useAuth } from "../context/useAuth";
import { UserAvatar } from "../Components/ProfileMenu";
import { apiRequest } from "../services/api";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

function statusTone(status) {
  if (status === "completed") return "orange";
  if (status === "in-progress") return "navy";
  return "neutral";
}

function orderTone(status) {
  if (status === "pending") return "orange";
  if (status === "cancelled") return "neutral";
  return "navy";
}

function formatPrice(value) {
  return `${(Number(value) || 0).toLocaleString()} RWF`;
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

export default function TechnicianDashboard() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [orders, setOrders] = useState([]);
  const [ordersError, setOrdersError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


  const userId = user?.id || user?._id || "";

  useEffect(() => {
    if (!userId) return;
    let active = true;

    const projectsJob = apiRequest(`/projects?assignedTo=${encodeURIComponent(userId)}`)
      .then((data) => {
        if (!active) return;
        setProjects(data.projects || []);
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load your assignments.");
      });

    const ordersJob = apiRequest("/orders")
      .then((data) => {
        if (!active) return;
        setOrders(data.orders || []);
        setOrdersError("");
      })
      .catch((err) => {
        if (active) setOrdersError(err.message || "Could not load your orders.");
      });

    Promise.allSettled([projectsJob, ordersJob]).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  if (loading) {
    return (
      <DashboardShell title="Technician Portal">
        <LoadingState message="Loading your assignments…" />
      </DashboardShell>
    );
  }

  const inProgress = projects.filter((p) => p.status === "in-progress").length;
  const completed = projects.filter((p) => p.status === "completed").length;
  const pending = projects.filter((p) => p.status === "pending").length;

  return (
    <DashboardShell
      title="Technician Portal"
      subtitle={`Welcome${user?.name ? `, ${user.name.split(" ")[0]}` : ""} — here are the projects assigned to you.`}
    >
      <div className="flex flex-wrap gap-3">
        <Button as={Link} to="/technician/projects" variant="accent" size="lg">
          View My Projects
        </Button>
        <Button as={Link} to="/products" variant="outline" size="lg">
          Browse Products
        </Button>
        <Button as={Link} to="/contact" variant="ghost" size="lg">
          Contact Team
        </Button>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Assigned Projects" value={projects.length} />
        <StatCard label="In Progress" value={inProgress} />
        <StatCard label="Pending" value={pending} />
        <StatCard label="Completed" value={completed} />
      </div>

      {error ? (
        <div className="mt-6">
          <ErrorState message={error} />
        </div>
      ) : (
        <Card className="mt-6 p-6 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight text-navy-950">My assignments</h2>
          {projects.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No projects assigned yet"
                description="When an administrator assigns a project to you (Admin → Projects → Assigned To), it will appear here. Ask the admin if you're expecting work."
              />
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {projects.map((project) => (
                <li key={project._id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-900">{project.title}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {project.projectType || "Project"}
                      {project.clientName ? ` · ${project.clientName}` : ""} · {formatDate(project.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={statusTone(project.status)}>{project.status}</Badge>
                    <Link
                      to={`/technician/projects/${project._id}`}
                      className="text-sm font-semibold text-orange-600 hover:text-orange-500"
                    >
                      View →
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Card className="mt-6 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-extrabold tracking-tight text-navy-950">My personal orders</h2>
          <Button as={Link} to="/products" variant="outline" size="sm">
            Buy products
          </Button>
        </div>
        {ordersError ? (
          <div className="mt-4">
            <ErrorState message={ordersError} />
          </div>
        ) : orders.length === 0 ? (
          <p className="mt-4 text-sm leading-relaxed text-ink-muted">
            You have not ordered anything for personal use yet. Browse the shop and your orders will appear here.
          </p>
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
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-navy-950">{formatPrice(order.totalRwf)}</span>
                  <Badge tone={orderTone(order.status)}>{order.status}</Badge>
                  <Link
                    to={`/orders/${order._id}`}
                    className="text-sm font-semibold text-orange-600 hover:text-orange-500"
                  >
                    View
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mt-6 p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <UserAvatar user={user} className="h-11 w-11 text-base" />
            <h2 className="text-lg font-extrabold tracking-tight text-navy-950">My profile</h2>
          </div>
          <Button as={Link} to="/profile" variant="outline" size="sm">
            Edit profile
          </Button>
        </div>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="font-semibold text-navy-900">Name</dt>
            <dd className="mt-0.5 text-ink-muted">{user?.name || "—"}</dd>
          </div>
          <div>
            <dt className="font-semibold text-navy-900">Email</dt>
            <dd className="mt-0.5 break-all text-ink-muted">{user?.email || "—"}</dd>
          </div>
          <div>
            <dt className="font-semibold text-navy-900">Role</dt>
            <dd className="mt-0.5 text-ink-muted">Technician</dd>
          </div>
        </dl>
      </Card>
    </DashboardShell>
  );
}
