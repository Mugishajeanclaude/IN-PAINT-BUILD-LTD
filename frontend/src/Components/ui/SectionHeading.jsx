import Container from "./Container";

export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  light = false,
}) {
  const alignment = align === "center" ? "text-center mx-auto" : "text-left";
  return (
    <div className={`max-w-2xl ${alignment}`}>
      {eyebrow && (
        <p className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold tracking-widest uppercase ${light ? "bg-white/10 text-orange-300" : "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-100"}`}>
          {eyebrow}
        </p>
      )}
      <h2 className={`mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl ${light ? "text-white" : "text-navy-950"}`}>
        {title}
      </h2>
      {description && (
        <p className={`mt-3 text-base leading-relaxed ${light ? "text-navy-100" : "text-ink-muted"}`}>
          {description}
        </p>
      )}
    </div>
  )
}

export function Section({ children, className = "" }) {
  return <section className={`py-14 sm:py-20 ${className}`}>{children}</section>
}

export { Container, SectionHeading };
