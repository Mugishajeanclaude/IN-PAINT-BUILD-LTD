import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import { Field, Input, Select } from "../Components/ui/Field";
import { ErrorState, LoadingState } from "../Components/ui/States";
import Container from "../Components/ui/Container";
import BackLink from "../Components/BackLink";
import { useAuth } from "../context/useAuth";
import { apiRequest } from "../services/api";
import { useNotifications } from "../context/useNotifications";

const STATUSES = ["pending", "in-progress", "completed", "cancelled"];

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

function formatPrice(value) {
  if (!value) return "—";
  return `${Number(value).toLocaleString()} RWF`;
}

function assignedIdOf(project) {
  const assigned = project?.assignedTo;
  if (!assigned) return null;
  if (typeof assigned === "object") return assigned._id || assigned.id || null;
  return assigned;
}

function materialLabel(material) {
  if (typeof material === "string") return material;
  if (material && typeof material === "object") {
    const qty = material.quantity ? ` × ${material.quantity}${material.unit ? ` ${material.unit}` : ""}` : "";
    return `${material.name || "Material"}${qty}`;
  }
  return String(material);
}

export default function TechnicianProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const notify = useNotifications();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("pending");
  const [actualSpent, setActualSpent] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest(`/projects/${id}`)
      .then((data) => {
        if (!active) return;
        setProject(data.project || null);
        setStatus(data.project?.status || "pending");
        setActualSpent(data.project?.actualRWF ? String(data.project.actualRWF) : "");
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load this project. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function handleSaveStatus(event) {
    event.preventDefault();
    const amount = actualSpent.trim() === "" ? undefined : Number(actualSpent);
    if (amount !== undefined && (!Number.isFinite(amount) || amount < 0)) {
      const message = "Actual spent must be a number greater than or equal to 0";
      setSaveError(message);
      notify.error(message, "Check the amount");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const data = await apiRequest(`/projects/${id}`, {
        method: "PATCH",
        body: { status, ...(amount !== undefined ? { actualRWF: amount } : {}) },
      });
      setProject(data.project);
      setActualSpent(data.project?.actualRWF ? String(data.project.actualRWF) : "");
      notify.success("Project progress updated.", "Project updated");
    } catch (err) {
      setSaveError(err.message || "Could not update the project. Please try again.");
      notify.error(err.message || "Could not update the project. Please try again.", "Update failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Container className="py-14 sm:py-20">
        <BackLink fallback="/technician/projects" label="Back to My Projects" />
        <LoadingState message="Loading project…" />
      </Container>
    );
  }

  const myUserId = user?.id || user?._id;
  const isAssignedToMe = project && assignedIdOf(project) === myUserId;

  if (error || !project) {
    return (
      <Container className="py-14 sm:py-20">
        <BackLink fallback="/technician/projects" label="Back to My Projects" />
        <ErrorState message={error || "This project could not be found."} />
      </Container>
    );
  }

  if (!isAssignedToMe) {
    return (
      <Container className="py-14 sm:py-20">
        <BackLink fallback="/technician/projects" label="Back to My Projects" />
        <ErrorState message="This project is not assigned to you. Assigned projects appear under My Projects." />
      </Container>
    );
  }

  const spentNumber = actualSpent.trim() === "" ? null : Number(actualSpent);
  const progressUnchanged =
    status === project.status &&
    (spentNumber === null || spentNumber === (Number(project.actualRWF) || 0));

  const details = [
    ["Client", project.clientName || "—"],
    ["Client email", project.clientEmail || "—"],
    ["Client phone", project.clientPhone || "—"],
    ["Project type", project.projectType || "—"],
    ["Estimated start", formatDate(project.estimatedStart)],
    ["Actual start", formatDate(project.actualStart)],
    ["Estimated completion", formatDate(project.estimatedCompletion)],
    ["Actual completion", formatDate(project.actualCompletion)],
    ["Budget", formatPrice(project.budgetRWF)],
    ["Actual spent", formatPrice(project.actualRWF)],
  ];

  return (
    <Container className="py-14 sm:py-20">
      <BackLink fallback="/technician/projects" label="Back to My Projects" />

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-navy-950">{project.title}</h1>
        <Badge tone={project.status === "completed" ? "orange" : project.status === "in-progress" ? "navy" : "neutral"}>
          {project.status}
        </Badge>
      </div>

      {project.description && (
        <p className="mt-4 max-w-3xl leading-relaxed whitespace-pre-line text-ink-muted">
          {project.description}
        </p>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="p-6 sm:p-8">
          <h2 className="text-sm font-bold tracking-wider text-navy-900 uppercase">Project details</h2>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="font-semibold text-navy-900">{label}</dt>
                <dd className="mt-0.5 text-ink-muted">{value}</dd>
              </div>
            ))}
          </dl>

          {project.materials?.length > 0 && (
            <>
              <h3 className="mt-6 text-sm font-bold tracking-wider text-navy-900 uppercase">Materials</h3>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-muted">
                {project.materials.map((material, index) => (
                  <li key={`${materialLabel(material)}-${index}`}>{materialLabel(material)}</li>
                ))}
              </ul>
            </>
          )}

          {project.notes && (
            <>
              <h3 className="mt-6 text-sm font-bold tracking-wider text-navy-900 uppercase">Notes</h3>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-ink-muted">{project.notes}</p>
            </>
          )}
        </Card>

        <Card className="h-fit p-6">
          <h2 className="text-sm font-bold tracking-wider text-navy-900 uppercase">Update progress</h2>
          <p className="mt-2 text-sm text-ink-muted">
            Keep the status current so the admin and client can follow progress.
          </p>
          {saveError && (
            <div className="mt-4">
              <ErrorState message={saveError} />
            </div>
          )}
          <form onSubmit={handleSaveStatus} className="mt-4 space-y-4">
            <Field label="Status" htmlFor="project-status">
              <Select id="project-status" value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="Actual spent (RWF)"
              htmlFor="project-actual-spent"
              hint={`Budget: ${formatPrice(project.budgetRWF)} — enter the total amount used so far`}
            >
              <Input
                id="project-actual-spent"
                type="number"
                min="0"
                value={actualSpent}
                onChange={(e) => setActualSpent(e.target.value)}
                placeholder="0"
              />
            </Field>
            <Button type="submit" variant="accent" className="w-full" disabled={saving || progressUnchanged}>
              {saving ? "Saving…" : "Save progress"}
            </Button>
          </form>
        </Card>
      </div>
    </Container>
  );
}
