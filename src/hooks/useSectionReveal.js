import { useEffect } from "react";
import { useMediaQuery } from "./useMediaQuery.js";

export function useSectionReveal() {
  const motion = useMediaQuery("(prefers-reduced-motion: no-preference)");

  useEffect(() => {
    if (!motion || !window.IntersectionObserver) return;
    const items = document.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        // Don't replay earlier sections when restoring a position or following an anchor.
        if (entry.boundingClientRect.top > 0 && !entry.target.matches(":focus-within")) {
          entry.target.dataset.revealed = "";
        }
      }
    }, { rootMargin: "0px 0px 24px" });

    for (const item of items) observer.observe(item);
    return () => {
      observer.disconnect();
      for (const item of items) delete item.dataset.revealed;
    };
  }, [motion]);
}
