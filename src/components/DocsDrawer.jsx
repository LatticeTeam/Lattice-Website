import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useMediaQuery } from "../hooks/useMediaQuery.js";
import { screenQuery } from "../styles/breakpoints.mjs";
import { Icon } from "./Icon.jsx";

function treeContainsSlug(node, slug) {
  return node.slug === slug || node.indexSlug === slug ||
    node.children?.some(child => treeContainsSlug(child, slug));
}

function SidebarNodes({ nodes, currentSlug, lang, onNavigate }) {
  const isZh = lang === "zh";
  const base = isZh ? "/docs/" : "/en/docs/";
  function entry(slug, title) {
    return (
      <li key={slug}>
        <Link className="docs-nav-link" to={base + slug}
          aria-current={slug === currentSlug ? "page" : undefined} onClick={onNavigate}>
          {title}
        </Link>
      </li>
    );
  }

  return nodes.map(node => {
    const label = isZh ? node.titleZh : node.titleEn;
    if (node.type === "page") return entry(node.slug, label);
    const reference = node.indexSlug === "reference/README";
    const overview = reference ? (isZh ? "Javadoc 浏览器" : "Javadoc browser")
      : isZh ? label + "（总览）" : label + " (Overview)";
    const open = treeContainsSlug(node, currentSlug) ||
      (currentSlug === "README" && node.indexSlug === "getting-started/README");

    return (
      <li key={node.indexSlug || label} className="docs-nav-section">
        <details className="docs-nav-details" open={Boolean(open)}>
          <summary>{label}<Icon name="down" size={15} /></summary>
          <ul className="docs-nav-list">
            {node.indexSlug && entry(node.indexSlug, overview)}
            <SidebarNodes nodes={node.children || []} currentSlug={currentSlug} lang={lang} onNavigate={onNavigate} />
          </ul>
        </details>
      </li>
    );
  });
}

export function DocsDrawer({ navTree, currentSlug, lang, open, onOpenChange }) {
  const isZh = lang === "zh";
  const mobile = useMediaQuery(screenQuery("lg", "below"));
  const host = useRef(null);
  const sheet = useRef(null);
  const swipe = useRef(null);

  useLayoutEffect(() => {
    if (!mobile && open) onOpenChange(false);
    if (mobile) {
      if (!open) return;
      host.current.showModal();
    }
    // Keep the active row visible without scrolling the article.
    const current = sheet.current.querySelector('[aria-current="page"]');
    if (!current) return;
    for (let parent = current.parentElement; parent; parent = parent.parentElement) {
      if (parent.tagName === "DETAILS") parent.open = true;
    }
    const panel = sheet.current;
    const row = current.getBoundingClientRect();
    const bounds = panel.getBoundingClientRect();
    if (row.bottom > bounds.bottom || row.top < bounds.top + 56) {
      panel.scrollTop += row.top - bounds.top - panel.clientHeight / 2;
    }
  }, [currentSlug, mobile, open, onOpenChange]);

  function close() {
    if (mobile) host.current?.close();
  }

  function beginSwipe(event) {
    if (!event.isPrimary || event.pointerType !== "touch") return;
    swipe.current = { x: event.clientX, y: event.clientY, distance: 0 };
  }

  function drag(event) {
    const start = swipe.current;
    if (!start || !event.isPrimary) return;
    const dx = start.x - event.clientX;
    const dy = start.y - event.clientY;
    if (!start.distance && (dx < 10 || Math.abs(dy) > dx)) return;
    start.distance = Math.max(0, dx);
    sheet.current.style.setProperty("--drag-x", -start.distance + "px");
    sheet.current.dataset.dragging = "";
  }

  function endSwipe(event) {
    if (!swipe.current) return;
    const distance = swipe.current.distance;
    swipe.current = null;
    delete sheet.current.dataset.dragging;
    sheet.current.style.removeProperty("--drag-x");
    if (event.type === "pointerup" && distance >= sheet.current.clientWidth / 4) close();
  }

  const contents = (
    <nav ref={sheet} className="docs-drawer-sheet" aria-label={isZh ? "文档侧边目录" : "Documentation sidebar"}>
      {mobile && (
        <div className="drawer-head">
          <strong>{isZh ? "文档目录" : "Documentation"}</strong>
          <button type="button" id="docs-drawer-close" className="icon-button"
            onClick={close} aria-label={isZh ? "关闭目录" : "Close menu"}><Icon name="close" /></button>
        </div>
      )}
      <ul className="docs-nav-tree">
        <SidebarNodes nodes={navTree} currentSlug={currentSlug} lang={lang}
          onNavigate={event => {
            if (!(event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)) close();
          }} />
      </ul>
    </nav>
  );

  if (!mobile) return <aside className="docs-sidebar-host" id="docs-sidebar-host">{contents}</aside>;

  return (
    <dialog ref={host} id="docs-sidebar-host" className="docs-sidebar-host"
      aria-label={isZh ? "文档目录" : "Documentation"} onClose={() => onOpenChange(false)}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      onPointerDown={beginSwipe} onPointerMove={drag} onPointerUp={endSwipe} onPointerCancel={endSwipe}>
      {contents}
    </dialog>
  );
}
