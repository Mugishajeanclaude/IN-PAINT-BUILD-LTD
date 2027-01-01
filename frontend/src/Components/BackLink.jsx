import { useNavigate } from "react-router-dom";

/**
 * "Go back" link shown at the top of inner pages.
 * Uses real browser history when the user arrived from another in-app
 * page (react-router tracks an index in history.state); otherwise
 * (direct landing / refresh with no in-app predecessor) it falls back
 * to the given route.
 */
export default function BackLink({ fallback = "/", label = "Back", className = "" }) {
  const navigate = useNavigate();

  function handleBack() {
    const index = window.history.state?.idx;
    if (typeof index === "number" && index > 0) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      className={`mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 transition-colors hover:text-orange-600 ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        aria-hidden="true"
      >
        <path d="M19 12H5m0 0l6-6m-6 6l6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </button>
  );
}
