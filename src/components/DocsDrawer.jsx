import { useCallback, useEffect, useRef, useState } from "react";
import { useViewNavigate } from "../hooks/useViewNavigate.js";

function treeContainsSlug(node, slug) {
  if (node.type === "page") return node.slug === slug;
  if (node.indexSlug === slug) return true;
  return (node.children || []).some((c) => treeContainsSlug(c, slug));
}

function SidebarNodes({ nodes, currentSlug, docsBase, isZh, onLinkNavigate }) {
  return nodes.map((node, idx) => {
    if (node.type === "page") {
      const href = `${docsBase}/${node.slug}`;
      const isCurrent = node.slug === currentSlug;
      return (
        <li key={node.slug}>
          <a
            className="docs-nav-link"
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            onClick={(e) => onLinkNavigate(e, href)}
          >
            {isZh ? node.titleZh : node.titleEn}
          </a>
        </li>
      );
    }

    const reference = node.indexSlug === "reference/README";
    const indexHref = node.indexSlug ? `${docsBase}/${node.indexSlug}` : null;
    if (reference) {
      return (
        <li key={`javadoc-${idx}`}>
          <a className="docs-nav-link" href={indexHref} onClick={(e) => onLinkNavigate(e, indexHref)}>Javadoc</a>
        </li>
      );
    }

    const label = isZh ? node.titleZh : node.titleEn;
    const isOpen = treeContainsSlug(node, currentSlug) || node.indexSlug === "getting-started/README";

    return (
      <li key={`${label}-${idx}`} className="docs-nav-section">
        <details className="docs-nav-details" open={isOpen}>
          <summary>{label}</summary>
          <ul className="docs-nav-list">
            {indexHref && !reference && (
              <li>
                <a
                  className="docs-nav-link"
                  href={indexHref}
                  aria-current={node.indexSlug === currentSlug ? "page" : undefined}
                  onClick={(e) => onLinkNavigate(e, indexHref)}
                >
                  {isZh ? `${label}（总览）` : `${label} (Overview)`}
                </a>
              </li>
            )}
            <SidebarNodes
              nodes={node.children || []}
              currentSlug={currentSlug}
              docsBase={docsBase}
              isZh={isZh}
              onLinkNavigate={onLinkNavigate}
            />
          </ul>
        </details>
      </li>
    );
  });
}

// Unified Desktop Sidebar + Mobile Swipeable Navigation Drawer (modern-web-guidance navigation-drawer)
export function DocsDrawer({ navTree, currentSlug, lang, openTriggerRef, drawerOpenSignal, onDrawerOpenChange }) {
  const isZh = lang === "zh";
  const docsBase = isZh ? "/docs" : "/en/docs";
  const viewNavigate = useViewNavigate();

  const hostRef = useRef(null);
  const scrollerRef = useRef(null);
  const sheetRef = useRef(null);
  const closeBtnRef = useRef(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 1024px)").matches : false
  );

  const setOutsideInert = useCallback((inert) => {
    for (const id of ["app-header", "app-footer", "docs-article-pane", "docs-toolbar-pane", "docs-toc-pane"]) {
      const el = document.getElementById(id);
      if (el) el.inert = inert;
    }
  }, []);

  const closeDrawer = useCallback(() => {
    const host = hostRef.current;
    if (!host?.hasAttribute("aria-modal")) return;
    host.removeAttribute("aria-modal");
    host.hidePopover();
    setOutsideInert(false);
    onDrawerOpenChange(false);
    openTriggerRef.current?.focus({ preventScroll: true });
  }, [onDrawerOpenChange, openTriggerRef, setOutsideInert]);

  const openDrawer = useCallback(async () => {
    const host = hostRef.current;
    const scroller = scrollerRef.current;
    if (!host || !scroller || !isMobile) return;

    host.showPopover();
    setOutsideInert(true);
    host.setAttribute("aria-modal", "true");

    if (!CSS.supports("scroll-initial-target", "nearest")) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: "instant" });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    scroller.scrollTo({ left: 0, behavior: "auto" });
  }, [isMobile, setOutsideInert]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1024px)");
    const sync = () => setIsMobile(mq.matches);
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Configure popover="manual" + role="dialog" ONLY when acting as mobile drawer
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    if (isMobile) {
      host.setAttribute("popover", "manual");
      host.setAttribute("role", "dialog");
      host.setAttribute("aria-label", isZh ? "文档目录导航" : "Documentation navigation");
    } else {
      if (host.hasAttribute("aria-modal")) {
        try {
          host.hidePopover();
        } catch {
          // Ignore
        }
        host.removeAttribute("aria-modal");
      }
      host.removeAttribute("popover");
      host.removeAttribute("role");
      host.removeAttribute("aria-label");
      setOutsideInert(false);
      onDrawerOpenChange(false);
    }
  }, [isMobile, isZh, setOutsideInert, onDrawerOpenChange]);

  useEffect(() => {
    if (drawerOpenSignal > 0) {
      openDrawer();
    }
  }, [drawerOpenSignal, openDrawer]);

  useEffect(() => {
    const host = hostRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!host || !scroller || !sheet) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape" && host.hasAttribute("aria-modal")) {
        closeDrawer();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    let cleanupScroll = () => {};
    if (!CSS.supports("animation-timeline", "scroll()")) {
      const onScroll = () => {
        const w = Math.max(1, sheet.offsetWidth);
        const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / w));
        host.style.setProperty("--drawer-backdrop", ratio.toFixed(3));
      };
      scroller.addEventListener("scroll", onScroll, { passive: true });
      cleanupScroll = () => scroller.removeEventListener("scroll", onScroll);
    }

    const visibleThreshold = 1 / Math.max(320, window.innerWidth);
    const io = new IntersectionObserver(
      (entries) => {
        if (!isMobile || !host.hasAttribute("aria-modal")) return;
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold) {
          closeDrawer();
        } else if (entry.intersectionRatio >= 0.99) {
          onDrawerOpenChange(true);
          closeBtnRef.current?.focus({ preventScroll: true });
        }
      },
      { root: host, threshold: [visibleThreshold, 1] }
    );
    io.observe(sheet);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      cleanupScroll();
      io.disconnect();
    };
  }, [isMobile, closeDrawer, onDrawerOpenChange]);

  // Scroll active sidebar link into view cleanly on desktop
  useEffect(() => {
    if (isMobile) return;
    const active = sheetRef.current?.querySelector('.docs-nav-link[aria-current="page"]');
    active?.scrollIntoView({ block: "center", inline: "nearest" });
  }, [currentSlug, isMobile]);

  const onLinkNavigate = (event, href) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (isMobile && hostRef.current?.hasAttribute("aria-modal")) {
      closeDrawer();
    }
    viewNavigate(href);
  };

  return (
    <div
      ref={hostRef}
      id="docs-sidebar-host"
      className="docs-sidebar-host"
      onClick={(e) => {
        if (isMobile && sheetRef.current && !sheetRef.current.contains(e.target)) {
          closeDrawer();
        }
      }}
    >
      <div ref={scrollerRef} className="docs-drawer-scroller">
        <nav ref={sheetRef} className="docs-drawer-sheet" aria-label={isZh ? "文档侧边目录" : "Documentation sidebar"}>
          <div className="drawer-head">
            <strong>{isZh ? "目录" : "Contents"}</strong>
            <button
              ref={closeBtnRef}
              type="button"
              id="docs-drawer-close"
              className="drawer-close-btn"
              onClick={closeDrawer}
            >
              {isZh ? "关闭" : "Close"}
            </button>
          </div>
          <ul className="docs-nav-tree">
            <SidebarNodes
              nodes={navTree}
              currentSlug={currentSlug}
              docsBase={docsBase}
              isZh={isZh}
              onLinkNavigate={onLinkNavigate}
            />
          </ul>
        </nav>
      </div>
    </div>
  );
}
