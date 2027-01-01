import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Badge } from "./ui/Badge";
import Container from "./ui/Container";
import { Section, SectionHeading } from "./ui/SectionHeading";
import { apiRequest } from "../services/api";
import { userInitials } from "./ProfileMenu";
import Reveal from "./Reveal";

// The founder is identified by their title (e.g. "Founder & Managing
// Director") — no separate flag needed.
function isFounder(member) {
  return /founder/i.test(member.role || "");
}

function CirclePhoto({ member, sizeClass = "h-28 w-28 text-3xl" }) {
  if (member.photo) {
    return (
      <div className={`${sizeClass} shrink-0 overflow-hidden rounded-full ring-4 ring-navy-50`}>
        <img
          src={member.photo}
          alt={member.name}
          loading="lazy"
          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} grid shrink-0 place-items-center rounded-full bg-navy-50 font-extrabold text-navy-900 ring-4 ring-navy-50`}
    >
      {userInitials(member)}
    </div>
  );
}

function MemberCard({ member, onSelect, large = false }) {
  const shortBio = member.shortBio || member.bio;
  return (
    <button
      type="button"
      onClick={() => onSelect(member)}
      aria-haspopup="dialog"
      className="group h-full w-full cursor-pointer rounded-2xl border border-line bg-surface p-6 text-center shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
    >
      <div className="flex justify-center">
        <CirclePhoto member={member} sizeClass={large ? "h-36 w-36 text-4xl" : "h-28 w-28 text-3xl"} />
      </div>
      {isFounder(member) && (
        <span className="mt-4 inline-block">
          <Badge tone="orange">Founder</Badge>
        </span>
      )}
      <h3 className={`mt-3 font-extrabold tracking-tight text-navy-950 group-hover:text-orange-600 ${large ? "text-xl" : "text-lg"}`}>
        {member.name}
      </h3>
      <p className="mt-0.5 text-sm font-semibold text-orange-600">{member.role}</p>
      {shortBio && (
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-muted">{shortBio}</p>
      )}
      <span className="mt-3 inline-block text-xs font-bold tracking-wide text-orange-600 uppercase group-hover:text-orange-500">
        View profile →
      </span>
    </button>
  );
}

function MemberModal({ member, onClose }) {
  useEffect(() => {
    if (!member) return;
    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [member, onClose]);

  if (!member) return null;

  const fullBio = member.fullBio || member.bio || member.shortBio;

  // Portal to <body> so no ancestor transform/filter can trap the fixed
  // positioning (the popup must always cover the viewport).
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-navy-950/50 dark:bg-black/60"
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${member.name} profile`}
        className="animate-scale-in-center relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-line bg-surface p-6 shadow-lift sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profile"
          className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full text-navy-900 transition-colors hover:bg-navy-50"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>

        <div className="flex flex-col items-center text-center">
          <CirclePhoto member={member} sizeClass="h-40 w-40 text-5xl" />
          {isFounder(member) && (
            <span className="mt-4 inline-block">
              <Badge tone="orange">Founder</Badge>
            </span>
          )}
          <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-navy-950">{member.name}</h3>
          <p className="mt-1 font-semibold text-orange-600">{member.role}</p>
          {fullBio ? (
            <p className="mt-4 leading-relaxed whitespace-pre-line text-ink-muted">{fullBio}</p>
          ) : (
            <p className="mt-4 text-ink-muted">No bio provided yet.</p>
          )}
          {(member.email || member.phone) && (
            <div className="mt-5 w-full space-y-1.5 border-t border-line pt-4 text-sm">
              {member.email && (
                <p>
                  <a href={`mailto:${member.email}`} className="font-semibold break-all text-orange-600 hover:text-orange-500">
                    {member.email}
                  </a>
                </p>
              )}
              {member.phone && (
                <p>
                  <a href={`tel:${member.phone}`} className="font-semibold text-orange-600 hover:text-orange-500">
                    {member.phone}
                  </a>
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function TeamSection({ reveal = false }) {
  const [members, setMembers] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    apiRequest("/team")
      .then((data) => {
        if (!active) return;
        setMembers(Array.isArray(data.members) ? data.members : []);
      })
      .catch(() => {
        // Hide the section if the team cannot be loaded.
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!loaded || members.length === 0) return null;

  const founders = members.filter((m) => isFounder(m));
  const coworkers = members.filter((m) => !isFounder(m));

  return (
    <Section>
      <Container>
        <SectionHeading
          eyebrow="Our Team"
          title="Meet the founder and co-workers"
          description="The people behind IN PAINT & BUILD LTD — from our founder's vision to the technicians and specialists on site every day. Tap a profile to read more."
        />

        {founders.length > 0 && (
          <div className="mt-12 flex flex-wrap justify-center gap-6 sm:gap-8">
            {founders.map((member, index) => {
              const card = <MemberCard member={member} onSelect={setSelected} large />;
              return reveal ? (
                <Reveal key={member._id} delay={index * 80} className="w-full max-w-sm">
                  {card}
                </Reveal>
              ) : (
                <div key={member._id} className="w-full max-w-sm">
                  {card}
                </div>
              );
            })}
          </div>
        )}

        {coworkers.length > 0 && (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {coworkers.map((member, index) =>
              reveal ? (
                <Reveal key={member._id} delay={Math.min(index, 8) * 60} className="h-full">
                  <MemberCard member={member} onSelect={setSelected} />
                </Reveal>
              ) : (
                <MemberCard key={member._id} member={member} onSelect={setSelected} />
              )
            )}
          </div>
        )}
      </Container>

      {selected && <MemberModal member={selected} onClose={() => setSelected(null)} />}
    </Section>
  );
}
