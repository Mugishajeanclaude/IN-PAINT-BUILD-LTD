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

const PROJECT_STATUSES = ["pending", "in-progress", "completed", "cancelled"];

function assignedIdOf(project) {
  const assigned = project?.assignedTo;
  if (!assigned) return "";
  if (typeof assigned === "object") return assigned._id || assigned.id || "";
  return assigned;
}

export default function AdminProjectList() {
  const notify = useNotifications();
  const [projects, setProjects] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [techniciansLoaded, setTechniciansLoaded] = useState(false);
  const [assignments, setAssignments] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [assigningId, setAssigningId] = useState("");
  const [statusId, setStatusId] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/projects")
      .then((data) => {
        if (!active) return;
        const list = data.projects || [];
        setProjects(list);
        setAssignments(
          Object.fromEntries(list.map((project) => [project._id, assignedIdOf(project)]))
        );
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Could not load projects. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest("/users?role=technician")
      .then((data) => {
        if (active) setTechnicians(data.users || []);
      })
      .catch(() => {
        // Assignment dropdown will only show "Unassigned" if this fails.
      })
      .finally(() => {
        if (active) setTechniciansLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleAssign(project) {
    const selected = assignments[project._id] || "";
    setAssigningId(project._id);
    setError("");
    try {
      const data = await apiRequest(`/projects/${project._id}`, {
        method: "PATCH",
        body: { assignedTo: selected || null },
      });
      setProjects((prev) => prev.map((p) => (p._id === project._id ? data.project : p)));
      const tech = technicians.find((t) => (t.id || t._id) === selected);
      notify.success(
        selected ? `"${project.title}" assigned to ${tech?.name || "technician"}.` : `"${project.title}" is now unassigned.`,
        "Technician assigned"
      );
    } catch (err) {
      setError(err.message || "Could not assign this project. Please try again.");
      notify.error(err.message || "Could not assign this project. Please try again.", "Assign failed");
    } finally {
      setAssigningId("");
    }
  }

  async function handleStatusChange(project, status) {
    setStatusId(project._id);
    setError("");
    try {
      const data = await apiRequest(`/projects/${project._id}`, {
        method: "PATCH",
        body: { status },
      });
      setProjects((prev) => prev.map((p) => (p._id === project._id ? data.project : p)));
      notify.success(`"${project.title}" is now ${status}.`, "Project updated");
    } catch (err) {
      setError(err.message || "Could not update this project. Please try again.");
      notify.error(err.message || "Could not update this project. Please try again.", "Update failed");
    } finally {
      setStatusId("");
    }
  }

  async function handlePublishToggle(project) {
    const nextPublished = !project.published;
    setError("");
    try {
      const data = await apiRequest(`/projects/${project._id}`, {
        method: "PATCH",
        body: { published: nextPublished },
      });
      setProjects((prev) => prev.map((p) => (p._id === project._id ? data.project : p)));
      notify.success(
        nextPublished
          ? `"${project.title}" is now published and visible in the public project gallery.`
          : `"${project.title}" has been removed from the public gallery.`,
        nextPublished ? "Project published" : "Project unpublished"
      );
    } catch (err) {
      setError(err.message || "Could not update publishing. Please try again.");
      notify.error(err.message || "Could not update publishing. Please try again.", "Update failed");
    }
  }

  async function handleDelete(project) {
    if (!window.confirm(`Delete project "${project.title}"?`)) return;
    setDeletingId(project._id);
    setError("");
    try {
      await apiRequest(`/projects/${project._id}`, { method: "DELETE" });
      setProjects((prev) => prev.filter((p) => p._id !== project._id));
      notify.success(`"${project.title}" has been deleted.`, "Project deleted");
    } catch (err) {
      setError(err.message || "Could not delete this project. Please try again.");
      notify.error(err.message || "Could not delete this project. Please try again.", "Delete failed");
    } finally {
      setDeletingId("");
    }
  }

  const hasTechnicians = technicians.length > 0;

  return (
    <DashboardShell title="Projects" subtitle="All projects in the system. Assign technicians and track status here.">
      <BackLink fallback="/admin" label="Back to Dashboard" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">
          {projects.length} {projects.length === 1 ? "project" : "projects"} total
        </p>
        <Button as={Link} to="/admin/projects/create" variant="accent" size="lg">
          + Add Project
        </Button>
      </div>

      {techniciansLoaded && !hasTechnicians && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-orange-50 px-5 py-4">
          <p className="text-sm text-orange-700">
            No technician accounts yet — create one first, then you can assign projects to them.
          </p>
          <Button as={Link} to="/admin/users/create" variant="accent" size="sm">
            + Add Technician
          </Button>
        </div>
      )}

      <Card className="mt-6 p-6 sm:p-8">
        {loading ? (
          <LoadingState message="Loading projects…" />
        ) : error ? (
          <ErrorState message={error} />
        ) : projects.length === 0 ? (
          <EmptyState
            title="No projects yet"
            description="Create your first project and it will appear here. You can assign a technician when you create it or afterwards from this list."
            action={
              <Button as={Link} to="/admin/projects/create" variant="accent">
                + Add Project
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-navy-900">
              <thead>
                <tr className="border-b border-line text-left">
                  <th className="py-3 pr-4 font-semibold">Title</th>
                  <th className="py-3 pr-4 font-semibold">Client</th>
                  <th className="py-3 pr-4 font-semibold">Type</th>
                  <th className="py-3 pr-4 font-semibold">Status</th>
                  <th className="py-3 pr-4 font-semibold">Assigned To (Technician)</th>
                  <th className="py-3 pr-4 font-semibold">Budget (RWF)</th>
                  <th className="py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => {
                  const currentAssignedId = assignedIdOf(project);
                  const selectedAssignedId = assignments[project._id] ?? currentAssignedId;
                  return (
                    <tr key={project._id} className="border-b border-line transition-colors hover:bg-navy-50">
                      <td className="py-3 pr-4 font-medium">
                        {project.title}
                        <span className="mt-1 block">
                          <Badge tone={project.published ? "navy" : "neutral"}>
                            {project.published ? "Published" : "Not published"}
                          </Badge>
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <div>{project.clientName || "—"}</div>
                        <div className="text-xs text-ink-muted">{project.clientEmail || ""}</div>
                      </td>
                      <td className="py-3 pr-4 text-ink-muted">{project.projectType || "—"}</td>
                      <td className="py-3 pr-4">
                        <Select
                          aria-label={`Status for ${project.title}`}
                          className="w-36"
                          value={project.status}
                          disabled={statusId === project._id}
                          onChange={(e) => handleStatusChange(project, e.target.value)}
                        >
                          {PROJECT_STATUSES.map((value) => (
                            <option key={value} value={value}>
                              {value}
                            </option>
                          ))}
                        </Select>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <Select
                            aria-label={`Technician for ${project.title}`}
                            className="w-44"
                            value={selectedAssignedId}
                            onChange={(e) =>
                              setAssignments((prev) => ({ ...prev, [project._id]: e.target.value }))
                            }
                          >
                            <option value="">Unassigned</option>
                            {technicians.map((tech) => (
                              <option key={tech.id || tech._id} value={tech.id || tech._id}>
                                {tech.name}
                              </option>
                            ))}
                          </Select>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={assigningId === project._id || selectedAssignedId === currentAssignedId}
                            onClick={() => handleAssign(project)}
                          >
                            {assigningId === project._id ? "Assigning…" : "Assign"}
                          </Button>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-ink-muted">
                        {project.budgetRWF ? Number(project.budgetRWF).toLocaleString() : "—"}
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handlePublishToggle(project)}
                          >
                            {project.published ? "Unpublish" : "Publish"}
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={deletingId === project._id}
                            onClick={() => handleDelete(project)}
                          >
                            {deletingId === project._id ? "Deleting…" : "Delete"}
                          </Button>
                        </div>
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
