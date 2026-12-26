import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSectionTracking } from "../hooks/useSectionTracking.js";

export function PageOutline({ toc, article, wide, label, isZh }) {
  const { search, state } = useLocation();
  const panel = useRef(null);
  const current = useSectionTracking(article, toc);

  function revealCurrent() {
    const box = panel.current;
    const row = box?.querySelector('[aria-current="location"]');
    if (!row) return;
    const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (top < 0 || top + row.offsetHeight > box.clientHeight) {
      box.scrollTop += top - box.clientHeight / 2;
    }
  }

  useEffect(() => {
    if (wide) revealCurrent();
  }, [current, wide]);

  return (
    <aside ref={panel} id="docs-toc-pane" className={wide ? "docs-toc" : "page-outline"}
      popover={wide ? undefined : "auto"} aria-label={label}
      onToggle={event => { if (event.newState === "open") revealCurrent(); }}>
      {wide && <div className="docs-toc-title">{label}</div>}
      <nav className="docs-toc-nav" aria-label={isZh ? "章节跳转" : "Page sections"}>
        {toc.map(heading => (
          <Link key={heading.id} state={state} to={{ search, hash: "#" + encodeURIComponent(heading.id) }}
            data-depth={heading.depth} aria-current={current === heading.id ? "location" : undefined}
            onClick={() => { if (!wide) panel.current.hidePopover(); }}>
            {heading.text}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
