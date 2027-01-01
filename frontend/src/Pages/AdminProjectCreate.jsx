import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Field, Input, Select, Textarea } from "../Components/ui/Field";
import { ErrorState } from "../Components/ui/States";
import DashboardShell from "../Components/DashboardShell";
import BackLink from "../Components/BackLink";
import { apiRequest } from "../services/api";
import { useNotifications } from "../context/useNotifications";

const initialForm = {
  title: "",
  description: "",
  status: "pending",
  assignedTo: "",
  clientName: "",
  clientEmail: "",
  clientPhone: "",
  projectType: "",
  estimatedStart: "",
  actualStart: "",
  estimatedCompletion: "",
  actualCompletion: "",
  budgetRWF: "",
  actualRWF: "",
  materials: "",
  notes: "",
};

function validate(form) {
  const next = {};
  if (!form.title?.trim()) next.title = "Title is required";
  if (!form.description?.trim()) next.description = "Description is required";
  if (!form.clientName?.trim()) next.clientName = "Client name is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.clientEmail.trim())) next.clientEmail = "Valid email required";
  if (!form.projectType?.trim()) next.projectType = "Project type required";
  return next;
}

export default function AdminProjectCreate() {
  const navigate = useNavigate();
  const notify = useNotifications();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [technicians, setTechnicians] = useState([]);
  const [techniciansLoaded, setTechniciansLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest("/users?role=technician")
      .then((data) => {
        if (active) setTechnicians(data.users || []);
      })
      .catch(() => {
        // Assignment is optional; the project can still be created unassigned.
      })
      .finally(() => {
        if (active) setTechniciansLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: "", general: "" }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    const next = validate(form);
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    setSubmitting(true);
    setErrors({});
    try {
      await apiRequest("/projects", {
        method: "POST",
        body: {
          title: form.title.trim(),
          description: form.description.trim(),
          status: form.status,
          assignedTo: form.assignedTo || undefined,
          clientName: form.clientName.trim(),
          clientEmail: form.clientEmail.trim().toLowerCase(),
          clientPhone: form.clientPhone.trim(),
          projectType: form.projectType,
          estimatedStart: form.estimatedStart || undefined,
          actualStart: form.actualStart || undefined,
          estimatedCompletion: form.estimatedCompletion || undefined,
          actualCompletion: form.actualCompletion || undefined,
          budgetRWF: form.budgetRWF === "" ? undefined : Number(form.budgetRWF),
          actualRWF: form.actualRWF === "" ? undefined : Number(form.actualRWF),
          materials: form.materials.trim() || undefined,
          notes: form.notes.trim(),
        },
      });
      notify.success(`"${form.title.trim()}" has been created.`, "Project created");
      navigate("/admin/projects", { replace: true });
    } catch (err) {
      const fieldErrors = {};
      if (Array.isArray(err.details)) {
        for (const detail of err.details) {
          if (detail?.field) fieldErrors[detail.field] = detail.message;
        }
      }
      setErrors({
        ...fieldErrors,
        general: err.message || "Failed to create project. Please try again.",
      });
      notify.error(err.message || "Failed to create project. Please try again.", "Project not created");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardShell title="Add Project" subtitle="Register a new construction, painting or finishing project.">
      <BackLink fallback="/admin/projects" label="Back to Projects" />
      <Card className="mx-auto max-w-3xl p-6 sm:p-8">
        {errors.general && (
          <div className="mb-5">
            <ErrorState message={errors.general} />
          </div>
        )}
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Title *" htmlFor="project-title" error={errors.title}>
              <Input
                id="project-title"
                value={form.title}
                onChange={update("title")}
                placeholder="e.g. House Painting - River Road"
              />
            </Field>
            <Field label="Project type *" htmlFor="project-type" error={errors.projectType}>
              <Select id="project-type" value={form.projectType} onChange={update("projectType")}>
                <option value="">Select project type</option>
                <option value="House Painting">House Painting</option>
                <option value="Building Construction">Building Construction</option>
                <option value="Interior & Exterior Finishing">Interior &amp; Exterior Finishing</option>
                <option value="Renovation">Renovation</option>
                <option value="General Construction">General Construction Services</option>
              </Select>
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Client name *" htmlFor="project-client-name" error={errors.clientName}>
              <Input
                id="project-client-name"
                value={form.clientName}
                onChange={update("clientName")}
                placeholder="John Doe"
              />
            </Field>
            <Field label="Client email *" htmlFor="project-client-email" error={errors.clientEmail}>
              <Input
                id="project-client-email"
                type="email"
                value={form.clientEmail}
                onChange={update("clientEmail")}
                placeholder="client@example.com"
              />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Client phone" htmlFor="project-client-phone" error={errors.clientPhone}>
              <Input
                id="project-client-phone"
                type="tel"
                value={form.clientPhone}
                onChange={update("clientPhone")}
                placeholder="+250 788 000 000"
              />
            </Field>
            <Field label="Status *" htmlFor="project-status" error={errors.status}>
              <Select id="project-status" value={form.status} onChange={update("status")}>
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </Select>
            </Field>
          </div>

          <Field label="Assign technician" htmlFor="project-assigned" error={errors.assignedTo} hint="Optional — leave unassigned to assign later.">
            <Select id="project-assigned" value={form.assignedTo} onChange={update("assignedTo")}>
              <option value="">Unassigned</option>
              {technicians.map((tech) => (
                <option key={tech.id || tech._id} value={tech.id || tech._id}>
                  {tech.name} ({tech.email})
                </option>
              ))}
            </Select>
          </Field>

          {techniciansLoaded && technicians.length === 0 && (
            <p className="rounded-2xl border border-orange-100 bg-orange-50 px-4 py-3 text-sm text-orange-700">
              No technician accounts exist yet.{" "}
              <Link to="/admin/users/create" className="font-semibold underline hover:text-orange-600">
                Add a technician first
              </Link>{" "}
              (role: Technician), then assign them here — or create the project unassigned and assign later from the Projects list.
            </p>
          )}

          <Field label="Description *" htmlFor="project-description" error={errors.description}>
            <Textarea
              id="project-description"
              value={form.description}
              onChange={update("description")}
              placeholder="Describe the project scope, rooms, surfaces, requirements..."
              rows={4}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Estimated start date" htmlFor="project-estimated-start">
              <Input id="project-estimated-start" value={form.estimatedStart} onChange={update("estimatedStart")} type="date" />
            </Field>
            <Field label="Actual start date" htmlFor="project-actual-start">
              <Input id="project-actual-start" value={form.actualStart} onChange={update("actualStart")} type="date" />
            </Field>
            <Field label="Estimated completion" htmlFor="project-estimated-completion">
              <Input id="project-estimated-completion" value={form.estimatedCompletion} onChange={update("estimatedCompletion")} type="date" />
            </Field>
            <Field label="Actual completion" htmlFor="project-actual-completion">
              <Input id="project-actual-completion" value={form.actualCompletion} onChange={update("actualCompletion")} type="date" />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Budget (RWF)" htmlFor="project-budget" error={errors.budgetRWF}>
              <Input id="project-budget" value={form.budgetRWF} onChange={update("budgetRWF")} type="number" min="0" placeholder="0" />
            </Field>
            <Field label="Actual spent (RWF)" htmlFor="project-actual" error={errors.actualRWF}>
              <Input id="project-actual" value={form.actualRWF} onChange={update("actualRWF")} type="number" min="0" placeholder="0" />
            </Field>
          </div>

          <Field label="Materials (comma-separated)" htmlFor="project-materials" hint="e.g. paint, brushes, rollers, primer">
            <Input
              id="project-materials"
              value={form.materials}
              onChange={update("materials")}
              placeholder="paint, brushes, rollers, primer, drywall"
            />
          </Field>

          <Field label="Notes" htmlFor="project-notes">
            <Textarea
              id="project-notes"
              value={form.notes}
              onChange={update("notes")}
              placeholder="Additional notes about the project..."
              rows={3}
            />
          </Field>

          <Button type="submit" variant="accent" size="lg" className="w-full" disabled={submitting}>
            {submitting ? "Creating project…" : "Create Project"}
          </Button>
        </form>
      </Card>
    </DashboardShell>
  );
}
