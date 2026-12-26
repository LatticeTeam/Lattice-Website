import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

// Cache heading positions between layout changes. A scroll only reads scrollY.
export function useSectionTracking(prose, toc) {
  const { hash } = useLocation();
  const [active, setActive] = useState("");
  useEffect(() => {
    const article = prose.current;
    if (!article || !toc?.length) return;
    const headings = toc.map(item => document.getElementById(item.id)).filter(Boolean);
    if (!headings.length) return;
    const linked = headings.findIndex(h => "#" + h.id === hash || "#" + encodeURIComponent(h.id) === hash);
    let offsets = [];
    let maxScroll = 0;
    let topInset = 0;
    let marker = 0;
    let previousIndex;
    function update() {
      const y = window.scrollY;
      let index = offsets.findLastIndex(offset => offset <= y + marker);
      // On tall screens the last few headings cannot reach the top of the page.
      // Keep the selected one active even if the next click does not scroll.
      if (y >= maxScroll - 1) {
        if (linked >= 0 && offsets[linked] >= maxScroll + topInset - 1) index = linked;
        else if (maxScroll > 0) index = headings.length - 1;
      }
      if (previousIndex === index) return;
      previousIndex = index;
      setActive(headings[Math.max(0, index)]?.id ?? "");
    }
    function measure() {
      topInset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
      maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      marker = Math.max(topInset + 12, innerHeight * .22);
      offsets = headings.map(heading => heading.getBoundingClientRect().top + window.scrollY);
      update();
    }
    const observer = new ResizeObserver(measure);
    observer.observe(article);
    observer.observe(document.body);
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", update);
    };
  }, [prose, toc, hash]);

  return active;
}
