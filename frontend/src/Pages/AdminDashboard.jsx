import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import { EmptyState, ErrorState, LoadingState } from "../Components/ui/States";
import DashboardShell from "../Components/DashboardShell";
import { apiRequest } from "../services/api";

const STATUS_META = [
  { key: "completed", label: "Completed", color: "#f97316" },
  { key: "inProgress", label: "In Progress", color: "#0f2744" },
  { key: "pending", label: "Pending", color: "#8fadd1" },
  { key: "cancelled", label: "Cancelled", color: "#cbd5e1" },
];

function ProjectDonut({ projectCounts, completionRate }) {
  const total = projectCounts.total || 0;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const segments = STATUS_META.map((s) => ({ ...s, value: projectCounts[s.key] || 0 }))
    .filter((s) => s.value > 0)
    .reduce((acc, segment) => {
      const length = total > 0 ? (segment.value / total) * circumference : 0;
      acc.push({ ...segment, length, dashOffset: -acc.reduce((sum, s) => sum + s.length, 0) });
      return acc;
    }, []);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
      <div className="relative h-44 w-44 shrink-0">
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90" role="img" aria-label="Project status chart">
          <circle cx="90" cy="90" r={radius} fill="none" stroke="#e3e9f2" strokeWidth="26" />
          {segments.map((segment) => (
            <circle
              key={segment.key}
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke={segment.color}
              strokeWidth="26"
              strokeDasharray={`${segment.length} ${circumference - segment.length}`}
              strokeDashoffset={segment.dashOffset}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold tracking-tight text-navy-950">{completionRate}%</span>
          <span className="text-xs font-medium text-ink-muted">completed</span>
        </div>
      </div>
      <ul className="w-full space-y-2.5">
        {STATUS_META.map((segment) => {
          const value = projectCounts[segment.key] || 0;
          const pct = total > 0 ? Math.round((value / total) * 100) : 0;
          return (
            <li key={segment.key} className="flex items-center gap-2.5 text-sm">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} />
              <span className="flex-1 font-medium text-navy-900">{segment.label}</span>
              <span className="font-semibold text-navy-950">{value}</span>
              <span className="w-10 text-right text-xs text-ink-muted">{pct}%</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function RoleBars({ counts }) {
  const rows = [
    { label: "Administrators", value: counts.admins || 0, className: "bg-orange-500" },
    { label: "Technicians", value: counts.technicians || 0, className: "bg-navy-800" },
    { label: "Customers", value: counts.customers || 0, className: "bg-navy-300" },
  ];
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-4">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-navy-900">{row.label}</span>
            <span className="font-semibold text-navy-950">{row.value}</span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-navy-50">
            <div
              className={`h-full rounded-full ${row.className}`}
              style={{ width: `${Math.max((row.value / max) * 100, row.value > 0 ? 4 : 0)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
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

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/admin/summary")
      .then((result) => {
        if (!active) return;
        setData(result);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        console.error("Admin summary error:", err);
        setError(err.message || "Could not load dashboard data. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <DashboardShell title="Administration Panel">
        <LoadingState message="Loading dashboard…" />
      </DashboardShell>
    );
  }

  if (error || !data) {
    return (
      <DashboardShell title="Administration Panel">
        <ErrorState message={error || "Could not load dashboard data. Please try again."} />
      </DashboardShell>
    );
  }

  const counts = data.counts || {};
  const projectCounts = data.projectCounts || { total: 0, pending: 0, inProgress: 0, completed: 0, cancelled: 0 };
  const completionRate = data.completionRate ?? 0;
  const recentUsers = data.recentUsers || [];
  const recentProjects = data.recentProjects || [];
  const inquiryCounts = data.inquiryCounts || { total: 0, newCount: 0 };
  const recentInquiries = data.recentInquiries || [];
  const orderCounts = data.orderCounts || { total: 0, pending: 0 };
  const recentOrders = data.recentOrders || [];

  return (
    <DashboardShell title="Administration Panel" subtitle="Overview of users, projects and company settings.">
      <div className="flex flex-wrap gap-3">
        <Button as={Link} to="/admin/users/create" variant="accent" size="lg">
          + Add User
        </Button>
        <Button as={Link} to="/admin/projects/create" variant="outline" size="lg">
          + Add Project
        </Button>
        <Button as={Link} to="/admin/users" variant="ghost" size="lg">
          View Users
        </Button>
        <Button as={Link} to="/admin/projects" variant="ghost" size="lg">
          View Projects
        </Button>
        <Button as={Link} to="/admin/products" variant="ghost" size="lg">
          Products
        </Button>
        <Button as={Link} to="/admin/team" variant="ghost" size="lg">
          Team Members
        </Button>
        <Button as={Link} to="/admin/inquiries" variant="ghost" size="lg">
          Enquiries{inquiryCounts.newCount > 0 ? ` (${inquiryCounts.newCount} new)` : ""}
        </Button>
        <Button as={Link} to="/admin/orders" variant="ghost" size="lg">
          Orders{orderCounts.pending > 0 ? ` (${orderCounts.pending} pending)` : ""}
        </Button>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Users" value={counts.totalUsers ?? 0} hint={`${counts.activeUsers ?? 0} active`} />
        <StatCard label="Total Projects" value={projectCounts.total} />
        <StatCard label="In Progress" value={projectCounts.inProgress} />
        <StatCard label="Completed" value={projectCounts.completed} hint={`${completionRate}% completion rate`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-6 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight text-navy-950">Project progress</h2>
          <p className="mt-1 text-sm text-ink-muted">Projects by status, out of {projectCounts.total} total.</p>
          <div className="mt-6">
            {projectCounts.total === 0 ? (
              <EmptyState
                title="No projects yet"
                description="Add your first project to start tracking progress here."
                action={
                  <Button as={Link} to="/admin/projects/create" variant="accent">
                    + Add Project
                  </Button>
                }
              />
            ) : (
              <ProjectDonut projectCounts={projectCounts} completionRate={completionRate} />
            )}
          </div>
        </Card>

        <Card className="p-6 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight text-navy-950">Users by role</h2>
          <p className="mt-1 text-sm text-ink-muted">Accounts per role, out of {counts.totalUsers ?? 0} total users.</p>
          <div className="mt-6">
            <RoleBars counts={counts} />
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <span className="flex items-center gap-2 text-sm font-medium text-navy-900">
              Company settings
              {data.settingsConfigured ? (
                <Badge tone="navy">Configured</Badge>
              ) : (
                <Badge tone="orange">Not configured</Badge>
              )}
            </span>
            <Link to="/admin/settings" className="text-sm font-semibold text-orange-600 hover:text-orange-500">
              Configure →
            </Link>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-extrabold tracking-tight text-navy-950">Recent users</h2>
            <Link to="/admin/users" className="text-sm font-semibold text-orange-600 hover:text-orange-500">
              View all →
            </Link>
          </div>
          {recentUsers.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">No users yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {recentUsers.map((u) => (
                <li key={u.id || u._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-900">{u.name}</p>
                    <p className="truncate text-xs text-ink-muted">{u.email}</p>
                  </div>
                  <Badge tone={u.role === "admin" ? "orange" : "navy"}>{u.role}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-extrabold tracking-tight text-navy-950">Recent projects</h2>
            <Link to="/admin/projects" className="text-sm font-semibold text-orange-600 hover:text-orange-500">
              View all →
            </Link>
          </div>
          {recentProjects.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">No projects yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {recentProjects.map((project) => (
                <li key={project._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-900">{project.title}</p>
                    <p className="truncate text-xs text-ink-muted">
                      {project.clientName || project.projectType || "—"}
                    </p>
                  </div>
                  <Badge tone={project.status === "completed" ? "orange" : "navy"}>
                    {project.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-6 p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-extrabold tracking-tight text-navy-950">Recent enquiries</h2>
          <Link to="/admin/inquiries" className="text-sm font-semibold text-orange-600 hover:text-orange-500">
            View all →
          </Link>
        </div>
        {recentInquiries.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">
            No enquiries yet. Submissions from the contact form will appear here.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {recentInquiries.map((inquiry) => (
              <li key={inquiry._id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-navy-900">
                    {inquiry.name} <span className="font-normal text-ink-muted">· {inquiry.service}</span>
                  </p>
                  <p className="truncate text-xs text-ink-muted">{inquiry.message}</p>
                </div>
                <Badge tone={inquiry.status === "new" ? "orange" : "navy"}>{inquiry.status}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mt-6 p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-extrabold tracking-tight text-navy-950">Recent orders</h2>
          <Link to="/admin/orders" className="text-sm font-semibold text-orange-600 hover:text-orange-500">
            Manage orders →
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">
            No orders yet. Customer orders from the shop will appear here as pending for your confirmation.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {recentOrders.map((order) => {
              const customer = order.customer && typeof order.customer === "object" ? order.customer : null;
              return (
                <li key={order._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-900">
                      #{String(order._id).slice(-6)} · {customer?.name || order.details?.name || "Customer"}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {(order.items || []).map((item) => `${item.name} × ${item.quantity}`).join(", ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-navy-950">
                      {(Number(order.totalRwf) || 0).toLocaleString()} RWF
                    </span>
                    <Badge tone={order.status === "pending" ? "orange" : order.status === "cancelled" ? "neutral" : "navy"}>
                      {order.status}
                    </Badge>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </DashboardShell>
  );
}
