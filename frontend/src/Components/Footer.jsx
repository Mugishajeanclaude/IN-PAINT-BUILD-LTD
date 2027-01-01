import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Container from "./ui/Container";
import { apiRequest } from "../services/api";

const quickLinks = [
  { label: "Home", to: "/" },
  { label: "About Us", to: "/about" },
  { label: "Services", to: "/services" },
  { label: "Products", to: "/products" },
  { label: "Projects", to: "/projects" },
  { label: "Contact Us", to: "/contact" },
];

function Footer() {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    let active = true;
    apiRequest("/settings/public")
      .then((data) => {
        if (active) setSettings(data.settings || null);
      })
      .catch(() => {
        // Keep the fallback text if settings cannot be loaded.
      });
    return () => {
      active = false;
    };
  }, []);

  const companyName = settings?.companyName || "IN PAINT & BUILD LTD";
  const tagline = settings?.tagline || "From foundation to final color";
  const hasContactDetails = Boolean(settings?.phone || settings?.email || settings?.address);

  return (
    <footer className="footer-scope border-t border-line bg-navy-950 text-navy-100">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <div className="inline-block rounded-2xl bg-white p-3 shadow-card">
            <img src="/logo.png" alt="IN Paint & Build Ltd" className="h-16 w-auto object-contain" />
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-navy-100/90">
            Construction, painting, finishing and building materials — from foundation to final color.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-bold tracking-wider text-white uppercase">Quick Links</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {quickLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="text-navy-100/90 transition-colors hover:text-orange-400">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-bold tracking-wider text-white uppercase">Get In Touch</h2>
          {hasContactDetails ? (
            <dl className="mt-4 space-y-3 text-sm">
              {settings.phone && (
                <div>
                  <dt className="font-semibold text-white">Phone</dt>
                  <dd>
                    <a href={`tel:${settings.phone}`} className="text-navy-100/90 transition-colors hover:text-orange-400">
                      {settings.phone}
                    </a>
                  </dd>
                </div>
              )}
              {settings.email && (
                <div>
                  <dt className="font-semibold text-white">Email</dt>
                  <dd>
                    <a href={`mailto:${settings.email}`} className="break-all text-navy-100/90 transition-colors hover:text-orange-400">
                      {settings.email}
                    </a>
                  </dd>
                </div>
              )}
              {settings.address && (
                <div>
                  <dt className="font-semibold text-white">Address</dt>
                  <dd className="leading-relaxed whitespace-pre-line text-navy-100/90">{settings.address}</dd>
                </div>
              )}
            </dl>
          ) : (
            <p className="mt-4 text-sm leading-relaxed text-navy-100/90">
              Official contact details are configured by company administration.
            </p>
          )}
          <Link
            to="/contact"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-400 transition-colors hover:text-orange-300"
          >
            Send an enquiry <span aria-hidden="true">→</span>
          </Link>
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-5 text-xs text-navy-100/80 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {companyName}. All rights reserved.</p>
          <p>{tagline}</p>
        </Container>
      </div>
    </footer>
  )
}

export default Footer;
