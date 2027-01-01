import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import { EmptyState, ErrorState, LoadingState } from "../Components/ui/States";
import Container from "../Components/ui/Container";
import BackLink from "../Components/BackLink";
import { useAuth } from "../context/useAuth";
import { apiRequest } from "../services/api";

function statusTone(status) {
  if (status === "completed") return "orange";
  if (status === "in-progress") return "navy";
  return "neutral";
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

export default function TechnicianProjects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const userId = user?.id || user?._id || "";

  useEffect(() => {
    if (!userId) return;
    let active = true;
    apiRequest(`/projects?assignedTo=${encodeURIComponent(userId)}`)
      .then((data) => {
        if (!active) return;
        setProjects(data.projects || []);
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load your projects. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <Container className="py-14 sm:py-20">
      <BackLink fallback="/technician" label="Back to Dashboard" />
      <section className="text-navy-950">
        <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Technician Projects</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">My Project Assignments</h1>
        <p className="mt-4 max-w-2xl text-base text-ink-muted">
          Only projects assigned to you are shown here. Open a project to update its progress status.
        </p>
      </section>

      <div className="mt-10">
        {loading ? (
          <LoadingState message="Loading your projects…" />
        ) : error ? (
          <ErrorState message={error} />
        ) : projects.length === 0 ? (
          <EmptyState
            title="No projects assigned yet"
            description="When an administrator assigns a project to you, it will appear here. Ask the admin if you're expecting work."
            action={
              <Button as={Link} to="/technician" variant="outline">
                Back to Dashboard
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <Card key={project._id} className="p-6">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={statusTone(project.status)}>{project.status}</Badge>
                  <span className="text-xs text-ink-muted">{formatDate(project.createdAt)}</span>
                </div>
                <h3 className="mt-3 text-lg font-bold text-navy-950">{project.title}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-ink-muted">
                  {project.description || "No description provided"}
                </p>
                <dl className="mt-4 space-y-1.5 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-muted">Client</dt>
                    <dd className="font-medium text-navy-900">{project.clientName || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-muted">Type</dt>
                    <dd className="font-medium text-navy-900">{project.projectType || "—"}</dd>
                  </div>
                </dl>
                <Button
                  as={Link}
                  to={`/technician/projects/${project._id}`}
                  variant="outline"
                  size="sm"
                  className="mt-5 w-full"
                >
                  View details & update status
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Container>
  );
}
