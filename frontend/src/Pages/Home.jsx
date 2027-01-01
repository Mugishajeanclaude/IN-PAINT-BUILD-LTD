import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import Container from "../Components/ui/Container";
import { Section, SectionHeading } from "../Components/ui/SectionHeading";
import { company, services, serviceImages } from "../constants/site";
import TeamSection from "../Components/TeamSection";
import Reveal from "../Components/Reveal";

const highlights = [
  {
    title: "Skilled technicians",
    description: "Coordinated site teams assigned to every project with clear progress tracking.",
  },
  {
    title: "Quality materials",
    description: "Trusted paints, coatings and building supplies for lasting results.",
  },
  {
    title: "Clear communication",
    description: "Clients, technicians and management stay connected throughout each job.",
  },
];

function Home() {
  return (
    <>
      <section className="overflow-hidden border-b border-line bg-gradient-to-b from-navy-50 via-white to-white">
        <Container className="grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-2">
          <div>
            <p className="inline-flex items-center rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold tracking-widest text-orange-700 uppercase shadow-sm ring-1 ring-orange-100">
              {company.tagline}
            </p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-navy-950 sm:text-5xl">
              Building spaces and finishing them with{" "}
              <span className="text-orange-500">confidence.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
              {company.name} delivers construction, painting, interior and exterior finishing, and
              reliable building materials for homes and businesses.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button as={Link} to="/services" variant="accent" size="lg">
                Explore Our Services
              </Button>
              <Button as={Link} to="/products" variant="outline" size="lg">
                Browse Products
              </Button>
            </div>
          </div>
          <div className="flex justify-center lg:justify-end">
            <div className="w-full max-w-md">
              <div className="group relative overflow-hidden rounded-3xl border border-line shadow-lift transition-transform duration-300 hover:-translate-y-0.5">
                <img
                  src="/enhanced/finished-home.jpg"
                  alt="Finished modern home built and painted by IN Paint & Build"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-navy-950/50 to-transparent dark:from-black/60" aria-hidden="true" />
                <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-navy-900 shadow-sm backdrop-blur transition-transform duration-300 group-hover:scale-105">
                  Finished homes
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="group relative overflow-hidden rounded-2xl border border-line shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift">
                  <img
                    src="/enhanced/construction-scaffolding.jpg"
                    alt="Building under construction on scaffolding"
                    loading="lazy"
                    className="h-32 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-navy-900 shadow-sm backdrop-blur transition-transform duration-300 group-hover:scale-105">
                    On site
                  </span>
                </div>
                <div className="group relative overflow-hidden rounded-2xl border border-line shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift">
                  <img
                    src="/enhanced/House-Painting.jpg"
                    alt="Painter applying paint with a roller"
                    loading="lazy"
                    className="h-32 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-navy-900 shadow-sm backdrop-blur transition-transform duration-300 group-hover:scale-105">
                    Painting
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <Section className="bg-white">
        <Container>
          <SectionHeading
            eyebrow="What We Do"
            title="Complete construction and painting solutions"
            description="From the first structural work to the final coat of paint, our team handles every stage with care."
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.slice(0, 6).map((service, index) => (
              <Reveal key={service.title} delay={index * 70} className="h-full">
              <Card className="group h-full p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
                <div className="overflow-hidden rounded-xl">
                  <img
                    src={serviceImages[service.title]}
                    alt={service.title}
                    loading="lazy"
                    className="h-36 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <h3 className="mt-4 text-lg font-bold text-navy-950 group-hover:text-orange-600">{service.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{service.description}</p>
              </Card>
              </Reveal>
            ))}
          </div>
          <div className="mt-8">
            <Button as={Link} to="/services" variant="outline">
              View All Services
            </Button>
          </div>
        </Container>
      </Section>

      <Section className="bg-muted">
        <Container>
          <SectionHeading
            eyebrow="Why Choose Us"
            title="A partner you can count on"
            description="We combine practical building expertise with organized project coordination and quality supplies."
            align="center"
          />
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {highlights.map((item, index) => (
              <Reveal key={item.title} delay={index * 80} className="h-full">
              <div className="group h-full rounded-2xl border border-line bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
                <div className="h-1.5 w-10 rounded-full bg-orange-500" />
                <h3 className="mt-4 text-lg font-bold text-navy-950 group-hover:text-orange-600">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.description}</p>
              </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      <TeamSection reveal />

      <Section className="bg-white">
        <Container>
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-line bg-navy-50 p-8 sm:p-10 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-extrabold tracking-tight text-navy-950 sm:text-3xl">
                Ready to start your next project?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Request a construction or painting service, or explore our range of materials.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button as={Link} to="/contact" variant="accent" size="lg">
                Contact Us
              </Button>
              <Button as={Link} to="/products" variant="outline" size="lg">
                Shop Products
              </Button>
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}

export default Home;
