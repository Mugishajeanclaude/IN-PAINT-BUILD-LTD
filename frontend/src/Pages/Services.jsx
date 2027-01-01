import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import Container from "../Components/ui/Container";
import { Section } from "../Components/ui/SectionHeading";
import { services, serviceImages } from "../constants/site";

function Services(){
  return(
    <>
      <section className="border-b border-line bg-gradient-to-b from-navy-50 to-white text-navy-950">
        <Container className="py-16 sm:py-20">
          <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Our Services</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">
            Construction, painting and finishing
          </h1>
          <p className="mt-4 max-w-2xl text-base text-ink-muted">
            Whether you are building from the ground up or refreshing an existing space, our team
            handles each stage with clear coordination and quality materials.
          </p>
        </Container>
      </section>

      <Section>
        <Container>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service, index) => (
              <Card key={service.title} className="group h-full p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
                <div className="overflow-hidden rounded-xl">
                  <img
                    src={serviceImages[service.title]}
                    alt={service.title}
                    loading="lazy"
                    className="h-40 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <span className="mt-4 inline-flex h-9 w-9 items-center justify-center rounded-md bg-navy-50 text-sm font-bold text-navy-900">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h2 className="mt-4 text-lg font-bold text-navy-900 group-hover:text-orange-600">{service.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{service.description}</p>
              </Card>
            ))}
          </div>
        </Container>
      </Section>

      <Section className="bg-muted">
        <Container className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold text-navy-900">Need a tailored service?</h2>
            <p className="mt-2 text-sm text-ink-muted">
              Tell us about your project and our team will follow up with the right plan.
            </p>
          </div>
          <Button as={Link} to="/contact" variant="accent" size="lg">
            Request a Service
          </Button>
        </Container>
      </Section>
    </>
  )
}

export default Services;
