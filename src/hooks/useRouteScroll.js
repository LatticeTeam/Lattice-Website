import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

function focusAnchor(hash, smooth) {
  let id = hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // A literal percent sign can occur in a pasted URL.
  }
  const target = document.getElementById(id);
  if (!target) return;
  if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({
    behavior: smooth && matchMedia("(prefers-reduced-motion: no-preference)").matches ? "smooth" : "instant"
  });
}

export function useRouteScroll() {
  const location = useLocation();
  const action = useNavigationType();
  const previous = useRef(null);
  const positions = useRef(new Map());

  useLayoutEffect(() => {
    const original = history.scrollRestoration;
    history.scrollRestoration = "manual";
    return () => { history.scrollRestoration = original; };
  }, []);

  useLayoutEffect(() => {
    const { key, hash, pathname, search } = location;
    const last = previous.current;
    const type = new URLSearchParams(search).get("type");
    const changedPage = pathname !== last?.pathname || type !== last?.type;
    const restore = action === "POP" && key !== last?.key ? positions.current.get(key) : undefined;
    const inPageEdit = !changedPage && last?.hash === hash &&
      (action === "REPLACE" || last?.search !== search);
    previous.current = { key, pathname, type, hash, search };

    const main = document.getElementById("main-content");
    let observer;
    if (restore !== undefined || !inPageEdit) {
      if (changedPage && last) {
        main.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: "instant" });
      }
      // The article and API reference render their anchors after fetching JSON.
      const position = () => {
        if (main.querySelector("[data-route-loading]")) return;
        observer?.disconnect();
        if (restore !== undefined) window.scrollTo({ top: restore, behavior: "instant" });
        else if (hash) focusAnchor(hash, !changedPage);
        else if (!changedPage) window.scrollTo({ top: 0, behavior: "instant" });
      };
      if ((hash || restore !== undefined) && main.querySelector("[data-route-loading]")) {
        observer = new MutationObserver(position);
        observer.observe(main, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-route-loading"] });
      } else {
        position();
      }
    }
    // A new route may shorten the document before cleanup and clamp scrollY.
    let lastY = window.scrollY;
    function remember() { lastY = window.scrollY; }
    window.addEventListener("scroll", remember, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", remember);
      const saved = positions.current;
      saved.set(key, lastY);
      if (saved.size > 100) saved.delete(saved.keys().next().value);
    };
  }, [action, location]);
}
