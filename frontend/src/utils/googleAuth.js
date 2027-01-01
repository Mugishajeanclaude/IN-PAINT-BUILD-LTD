// Loads Google Identity Services once and resolves with `window.google`.
let loadingPromise = null;

export function loadGoogleScript() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  if (!loadingPromise) {
    loadingPromise = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => resolve(window.google || null);
      script.onerror = () => resolve(null);
      document.head.appendChild(script);
    });
  }
  return loadingPromise;
}
