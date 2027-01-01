import { useEffect, useRef } from "react";
import { useAuth } from "../context/useAuth";
import { useNotifications } from "../context/useNotifications";
import { loadGoogleScript } from "../utils/googleAuth";

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

// Official Google "Continue with Google" button (Google Identity Services).
// Renders nothing until VITE_GOOGLE_CLIENT_ID is configured in frontend/.env.
export default function GoogleButton({ onSuccess }) {
  const { googleLogin } = useAuth();
  const notify = useNotifications();
  const buttonRef = useRef(null);
  const successRef = useRef(onSuccess);
  successRef.current = onSuccess;

  useEffect(() => {
    if (!CLIENT_ID) return undefined;
    let cancelled = false;
    loadGoogleScript().then((google) => {
      if (cancelled || !google?.accounts?.id || !buttonRef.current) return;
      google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: async (response) => {
          try {
            const user = await googleLogin(response.credential);
            successRef.current?.(user);
          } catch (err) {
            notify.error(err.message || "Google sign-in failed. Please try again.", "Google sign-in failed");
          }
        },
      });
      google.accounts.id.renderButton(buttonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        shape: "pill",
        width: 280,
        text: "continue_with",
      });
    });
    return () => {
      cancelled = true;
    };
    // Initialise once on mount; onSuccess is read through a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!CLIENT_ID) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-[11px] font-bold tracking-widest text-ink-muted uppercase">
        <span className="h-px flex-1 bg-line" />
        or continue with
        <span className="h-px flex-1 bg-line" />
      </div>
      <div ref={buttonRef} className="flex justify-center" />
    </div>
  );
}
