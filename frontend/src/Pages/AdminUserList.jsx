import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import { Input, Select } from "../Components/ui/Field";
import { EmptyState, ErrorState, LoadingState } from "../Components/ui/States";
import DashboardShell from "../Components/DashboardShell";
import BackLink from "../Components/BackLink";
import { useAuth } from "../context/useAuth";
import { useNotifications } from "../context/useNotifications";
import { apiRequest } from "../services/api";

export default function AdminUserList() {
  const { user: currentUser } = useAuth();
  const notify = useNotifications();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [edits, setEdits] = useState({});
  const [savingId, setSavingId] = useState("");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (role) params.append("role", role);
    if (search.trim()) params.append("q", search.trim());
    const query = params.toString() ? `?${params.toString()}` : "";

    apiRequest(`/users${query}`)
      .then((data) => {
        if (!active) return;
        const list = data.users || [];
        setUsers(list);
        setEdits(
          Object.fromEntries(list.map((u) => [u.id || u._id, { role: u.role, status: u.status }]))
        );
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Could not load users. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, role]);

  async function handleSave(u) {
    const id = u.id || u._id;
    const edit = edits[id] || { role: u.role, status: u.status };
    const changes = {};
    if (edit.role !== u.role) changes.role = edit.role;
    if (edit.status !== u.status) changes.status = edit.status;
    if (Object.keys(changes).length === 0) return;

    setSavingId(id);
    setError("");
    try {
      const data = await apiRequest(`/users/${id}`, { method: "PATCH", body: changes });
      setUsers((prev) => prev.map((item) => ((item.id || item._id) === id ? data.user : item)));
      setEdits((prev) => ({
        ...prev,
        [id]: { role: data.user.role, status: data.user.status },
      }));
      notify.success(
        `${data.user.name} is now ${data.user.role} (${data.user.status}). They may need to sign in again to use the new access.`,
        "User updated"
      );
    } catch (err) {
      setError(err.message || "Could not update this user. Please try again.");
      notify.error(err.message || "Could not update this user. Please try again.", "Update failed");
    } finally {
      setSavingId("");
    }
  }

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete user ${name}?`)) return;
    setDeletingId(id);
    setError("");
    try {
      await apiRequest(`/users/${id}`, { method: "DELETE" });
      setUsers((prev) => prev.filter((u) => (u.id || u._id) !== id));
      notify.success(`${name} has been removed.`, "User deleted");
    } catch (err) {
      setError(err.message || "Could not delete this user. Please try again.");
      notify.error(err.message || "Could not delete this user. Please try again.", "Delete failed");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <DashboardShell title="Users" subtitle="All accounts in the system. Change a role or status and click Save — e.g. promote a customer to technician or admin.">
      <BackLink fallback="/admin" label="Back to Dashboard" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap gap-3">
          <div className="w-56">
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone…"
              aria-label="Search users"
            />
          </div>
          <div className="w-44">
            <Select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role">
              <option value="">All roles</option>
              <option value="admin">Admin</option>
              <option value="technician">Technician</option>
              <option value="customer">Customer</option>
            </Select>
          </div>
        </div>
        <Button as={Link} to="/admin/users/create" variant="accent" size="lg">
          + Add User
        </Button>
      </div>

      <Card className="mt-6 p-6 sm:p-8">
        {loading ? (
          <LoadingState message="Loading users…" />
        ) : error ? (
          <ErrorState message={error} />
        ) : users.length === 0 ? (
          <EmptyState
            title="No users found"
            description="Try a different search or role filter, or add a new user."
            action={
              <Button as={Link} to="/admin/users/create" variant="accent">
                + Add User
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-navy-900">
              <thead>
                <tr className="border-b border-line text-left">
                  <th className="py-3 pr-4 font-semibold">Name</th>
                  <th className="py-3 pr-4 font-semibold">Email</th>
                  <th className="py-3 pr-4 font-semibold">Phone</th>
                  <th className="py-3 pr-4 font-semibold">Role</th>
                  <th className="py-3 pr-4 font-semibold">Status</th>
                  <th className="py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const id = u.id || u._id;
                  const isSelf = currentUser && id === currentUser.id;
                  return (
                    <tr key={id} className="border-b border-line transition-colors hover:bg-navy-50">
                      <td className="py-3 pr-4 font-medium">
                        {u.name}
                        {isSelf && <Badge tone="neutral" className="ml-2">You</Badge>}
                      </td>
                      <td className="py-3 pr-4 text-ink-muted">{u.email}</td>
                      <td className="py-3 pr-4 text-ink-muted">{u.phone || "—"}</td>
                      <td className="py-3 pr-4">
                        {isSelf ? (
                          <Badge tone="orange">{u.role}</Badge>
                        ) : (
                          <Select
                            aria-label={`Role for ${u.name}`}
                            className="w-36"
                            value={edits[id]?.role ?? u.role}
                            onChange={(e) =>
                              setEdits((prev) => ({ ...prev, [id]: { ...prev[id], role: e.target.value } }))
                            }
                          >
                            <option value="customer">Customer</option>
                            <option value="technician">Technician</option>
                            <option value="admin">Admin</option>
                          </Select>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {isSelf ? (
                          <Badge tone="navy">{u.status}</Badge>
                        ) : (
                          <Select
                            aria-label={`Status for ${u.name}`}
                            className="w-32"
                            value={edits[id]?.status ?? u.status}
                            onChange={(e) =>
                              setEdits((prev) => ({ ...prev, [id]: { ...prev[id], status: e.target.value } }))
                            }
                          >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                          </Select>
                        )}
                      </td>
                      <td className="py-3">
                        {!isSelf && (
                          <div className="flex flex-wrap justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={
                                savingId === id ||
                                ((edits[id]?.role ?? u.role) === u.role &&
                                  (edits[id]?.status ?? u.status) === u.status)
                              }
                              onClick={() => handleSave(u)}
                            >
                              {savingId === id ? "Saving…" : "Save"}
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              disabled={deletingId === id}
                              onClick={() => handleDelete(id, u.name)}
                            >
                              {deletingId === id ? "Deleting…" : "Delete"}
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </DashboardShell>
  );
}
