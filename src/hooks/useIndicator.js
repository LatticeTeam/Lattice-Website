import { useLayoutEffect } from "react";

// One underline moves across the group. Measure on selection or resize, never on scroll.
export function useIndicator(group, selected, enabled = true) {
  useLayoutEffect(() => {
    const list = group.current;
    if (!list || !enabled) return;
    const active = list.querySelector('[aria-current], [aria-selected="true"]');

    function update() {
      list.style.setProperty("--marker-width", active?.offsetWidth ?? 0);
      if (active) list.style.setProperty("--marker-left", active.offsetLeft + "px");
    }

    update();
    const observer = new ResizeObserver(update);
    observer.observe(list);
    for (const item of list.children) observer.observe(item);
    return () => observer.disconnect();
  }, [group, selected, enabled]);
}
