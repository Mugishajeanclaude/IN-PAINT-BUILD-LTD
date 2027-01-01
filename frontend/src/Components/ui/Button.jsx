const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 enabled:hover:-translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none enabled:active:scale-[0.98]";

const variants = {
  primary: "bg-navy-900 text-white shadow-card hover:bg-navy-800 hover:shadow-lift",
  accent: "bg-orange-500 text-white shadow-[0_8px_20px_-8px_rgb(249_115_22/0.7)] hover:bg-orange-600 hover:shadow-lift",
  outline: "border border-line bg-white text-navy-900 shadow-sm hover:border-navy-200 hover:bg-navy-50",
  ghost: "text-navy-900 hover:bg-navy-50",
  danger: "bg-white text-orange-700 border border-orange-100 hover:bg-orange-50",
};

const sizes = {
  sm: "px-4 py-2 text-sm",
  md: "px-5 py-2.5 text-sm",
  lg: "px-6 py-3 text-base",
};

export default function Button({
  as: Component = "button",
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}) {
  return (
    <Component
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
}
