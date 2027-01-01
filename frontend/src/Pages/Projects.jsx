import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import Container from "../Components/ui/Container";
import { Section, SectionHeading } from "../Components/ui/SectionHeading";
import { EmptyState, ErrorState, LoadingState } from "../Components/ui/States";
import { apiRequest } from "../services/api";
import { serviceImages } from "../constants/site";

const FILTERS = [
  { label: "All Work", value: "all" },
  { label: "Completed", value: "completed" },
  { label: "In Progress", value: "in-progress" },
];

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined, { year: "numeric", month: "short" });
}

function ProjectCard({ project }) {
  const image = project.photos?.[0] || serviceImages[project.projectType] || "/enhanced/finished-home.jpg";
  const dateLabel =
    project.status === "completed"
      ? formatDate(project.actualCompletion || project.updatedAt)
      : formatDate(project.createdAt);
  return (
    <Card className="group h-full overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative">
        <img src={image} alt={project.title} loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        {project.status === "completed" && (
          <span className="absolute top-3 left-3">
            <Badge tone="orange">Completed</Badge>
          </span>
        )}
        {project.status === "in-progress" && (
          <span className="absolute top-3 left-3">
            <Badge tone="navy">In Progress</Badge>
          </span>
        )}
      </div>
      <div className="p-6">
        <h3 className="text-lg font-bold text-navy-950 group-hover:text-orange-600">{project.title}</h3>
        {project.description && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-muted">{project.description}</p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
          {project.projectType && <span className="font-medium text-navy-900">{project.projectType}</span>}
          {project.clientName && <span>For {project.clientName}</span>}
          {dateLabel && <span>{dateLabel}</span>}
        </div>
      </div>
    </Card>
  );
}

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let active = true;
    apiRequest("/projects?published=true")
      .then((data) => {
        if (!active) return;
        setProjects(data.projects || []);
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load projects. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleProjects =
    filter === "all" ? projects : projects.filter((project) => project.status === filter);

  return (
    <>
      <section className="border-b border-line bg-gradient-to-b from-navy-50 to-white text-navy-950">
        <Container className="py-16 sm:py-20">
          <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Projects / Portfolio</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">Our work in progress and completed</h1>
          <p className="mt-4 max-w-2xl text-base text-ink-muted">
            Construction, painting and finishing projects coordinated by our management and
            technician teams.
          </p>
        </Container>
      </section>

      <Section className="bg-white">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="Portfolio"
              title="Project gallery"
              description="Published work from our team — building, painting and finishing projects we've delivered or are currently delivering."
            />
            <div className="flex flex-wrap gap-2">
              {FILTERS.map((item) => (
                <Button
                  key={item.value}
                  type="button"
                  variant={filter === item.value ? "accent" : "outline"}
                  size="sm"
                  onClick={() => setFilter(item.value)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="mt-10">
            {loading ? (
              <LoadingState message="Loading projects…" />
            ) : error ? (
              <ErrorState message={error} />
            ) : visibleProjects.length === 0 ? (
              <EmptyState
                title="No published projects yet"
                description="Our published portfolio is being prepared. In the meantime, tell us about your project and we'll discuss how we can help."
                action={
                  <Button as={Link} to="/contact" variant="accent">
                    Discuss Your Project
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {visibleProjects.map((project) => (
                  <ProjectCard key={project._id} project={project} />
                ))}
              </div>
            )}
          </div>
        </Container>
      </Section>

      <Section className="bg-muted">
        <Container>
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-line bg-white p-8 shadow-card sm:p-10 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-extrabold tracking-tight text-navy-950">
                Have a project in mind?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                From a fresh coat of paint to a full build — send us an enquiry and we'll plan it with you.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button as={Link} to="/contact" variant="accent" size="lg">
                Send an Enquiry
              </Button>
              <Button as={Link} to="/services" variant="outline" size="lg">
                View Services
              </Button>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
