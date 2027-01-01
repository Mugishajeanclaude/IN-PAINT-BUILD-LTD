import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import Container from "../Components/ui/Container";
import { Section, SectionHeading } from "../Components/ui/SectionHeading";
import { company } from "../constants/site";
import TeamSection from "../Components/TeamSection";

const values = [
  { title: "Quality workmanship", description: "Attention to detail on every surface and structure." },
  { title: "Reliability", description: "Clear schedules, deadlines and accountable site coordination." },
  { title: "Customer focus", description: "Transparent communication from enquiry through completion." },
  { title: "Safety", description: "Responsible practices on every construction and painting site." },
];

function About() {
  return (
    <>
      <section className="border-b border-line bg-gradient-to-b from-navy-50 to-white text-navy-950">
        <Container className="py-16 sm:py-20">
          <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">About Us</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">{company.name}</h1>
          <p className="mt-4 max-w-2xl text-base text-ink-muted">
            {company.description} {company.tagline} is more than a slogan — it reflects how we take
            every project from its foundation through to the final finish.
          </p>
        </Container>
      </section>

      <Section>
        <Container className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading
              eyebrow="Our Mission"
              title="Dependable building and finishing for every client"
              description="We bring together skilled technicians, organized project management and quality materials so that residential and commercial clients receive consistent, professional results."
            />
            <div className="mt-6">
              <Button as={Link} to="/contact" variant="accent">Work With Us</Button>
            </div>
          </div>
          <Card className="overflow-hidden p-4">
            <img
              src="/enhanced/about-before-after.jpg"
              alt="IN Paint & Build project, before and after completion"
              loading="lazy"
              className="h-52 w-full rounded-xl object-cover"
            />
            <img
              src="/logo.png"
              alt="IN Paint & Build Ltd logo"
              className="mx-auto mt-5 h-28 w-auto object-contain"
            />
            <p className="mt-3 text-center text-sm font-semibold text-navy-900">{company.tagline}</p>
          </Card>
        </Container>
      </Section>

      <TeamSection />

      <Section className="bg-muted">
        <Container>
          <SectionHeading eyebrow="Our Values" title="What guides our work" align="center" />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value) => (
              <Card key={value.title} className="p-6">
                <div className="h-1 w-8 rounded-full bg-orange-500" />
                <h3 className="mt-4 font-bold text-navy-900">{value.title}</h3>
                <p className="mt-2 text-sm text-ink-muted">{value.description}</p>
              </Card>
            ))}
          </div>
        </Container>
      </Section>
    </>
  )
}

export default About;
