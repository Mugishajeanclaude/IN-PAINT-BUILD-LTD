import { useEffect, useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

function scrollToTopInstantly() {
  // The app CSS sets smooth scrolling, which would animate a long jump
  // to the top; force an instant jump for page changes.
  const root = document.documentElement;
  const previousBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  window.scrollTo(0, 0);
  root.style.scrollBehavior = previousBehavior;
}

export default function ScrollToTop() {
  const { pathname } = useLocation();

  // Every page change starts at the top instead of keeping the previous
  // page's scroll position (e.g. landing on the new page's footer when
  // following a footer link).
  useLayoutEffect(() => {
    scrollToTopInstantly();
  }, [pathname]);

  // Clicking a link to the page you're already on (e.g. "Home" in the
  // footer while at the bottom of Home) also returns to the top.
  useEffect(() => {
    function handleClick(event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const anchor = event.target.closest?.("a");
      if (!anchor || anchor.target === "_blank") return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      let url;
      try {
        url = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }
      if (url.origin === window.location.origin && url.pathname === pathname && !url.hash) {
        scrollToTopInstantly();
      }
    }
    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [pathname]);

  return null;
}
