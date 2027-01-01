export default function Card({ children, className = "" }) {
  return (
    <div className={`rounded-2xl border border-line bg-surface shadow-card transition-shadow duration-200 hover:shadow-lift ${className}`}>
      {children}
    </div>
  )
}

export { Card };
