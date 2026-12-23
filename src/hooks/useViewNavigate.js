import { useCallback } from "react";
import { flushSync } from "react-dom";
import { useNavigate } from "react-router-dom";

export function useViewNavigate() {
  const navigate = useNavigate();

  return useCallback((to, options) => {
    flushSync(() => navigate(to, options));
    const target = String(to);
    const hashIndex = target.indexOf("#");
    if (hashIndex === -1) {
      document.getElementById("main-content")?.focus({ preventScroll: true });
      return;
    }
    const id = decodeURIComponent(target.slice(hashIndex + 1));
    if (!id) return;
    requestAnimationFrame(() => {
      const element = document.getElementById(id);
      if (!element) return;
      if (!element.hasAttribute("tabindex")) element.setAttribute("tabindex", "-1");
      element.focus({ preventScroll: true });
      element.scrollIntoView();
    });
  }, [navigate]);
}
