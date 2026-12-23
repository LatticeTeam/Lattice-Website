import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { SITE_META } from "../data/site-content.mjs";
import { useViewNavigate } from "../hooks/useViewNavigate.js";

export function Header({ lang, colorScheme, onOpenSearch }) {
  const isZh = lang === "zh";
  const location = useLocation();
  const viewNavigate = useViewNavigate();

  const headerRef = useRef(null);
  const innerRef = useRef(null);
  const menuBtnRef = useRef(null);
  const menuRef = useRef(null);
  const themeBtnRef = useRef(null);
  const themePopRef = useRef(null);

  const [isWide, setIsWide] = useState(true);
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);

  const homePath = isZh ? "/" : "/en";
  const docsBase = isZh ? "/docs" : "/en/docs";
  const guidesBase = docsBase + "/guides";
  const docsPath = docsBase + "/README";
  const guidesPath = guidesBase + "/README";
  const downloadsPath = isZh ? "/downloads" : "/en/downloads";
  const modulesPath = isZh ? "/modules" : "/en/modules";
  const showcasePath = isZh ? "/showcase" : "/en/showcase";
  const starterPath = `${homePath}#starter`;

  // Exact counterpart URL across languages
  const counterpartPath = (() => {
    const p = location.pathname || "/";
    if (isZh) {
      if (p === "/" || p === "/index.html") return "/en";
      return p.startsWith("/en") ? p : `/en${p}`;
    }
    const stripped = p.replace(/^\/en(?=\/|$)/, "") || "/";
    return stripped;
  })() + location.search + (location.hash === "#starter" || location.pathname.includes("/reference/README") ? location.hash : "");

  const activeKey = (() => {
    const path = location.pathname.replace(/\/$/, "");
    if (path === downloadsPath) return "downloads";
    if (path === modulesPath) return "modules";
    if (path === showcasePath) return "showcase";
    if (path === docsBase + "/reference/README") return "javadoc";
    if (path.startsWith(guidesBase + "/")) return "guides";
    if (path.startsWith(docsBase + "/")) return "docs";
    if (location.hash === "#starter") return "starter";
    return "home";
  })();
  const currentType = activeKey === "starter" ? "location" : "page";

  const navItems = isZh
    ? [
        { key: "home", label: "概览", to: homePath },
        { key: "downloads", label: "下载", to: downloadsPath },
        { key: "showcase", label: "能力展示", to: showcasePath },
        { key: "docs", label: "文档", to: docsPath },
        { key: "javadoc", label: "Javadoc", to: docsBase + "/reference/README" },
        { key: "guides", label: "指南", to: guidesPath },
        { key: "modules", label: "模块生态", to: modulesPath },
        { key: "starter", label: "快速构建", to: starterPath }
      ]
    : [
        { key: "home", label: "Overview", to: homePath },
        { key: "downloads", label: "Downloads", to: downloadsPath },
        { key: "showcase", label: "Showcase", to: showcasePath },
        { key: "docs", label: "Docs", to: docsPath },
        { key: "javadoc", label: "Javadoc", to: docsBase + "/reference/README" },
        { key: "guides", label: "Guides", to: guidesPath },
        { key: "modules", label: "Modules", to: modulesPath },
        { key: "starter", label: "Starter", to: starterPath }
      ];

  // Responsive single-tree width measurement (modern-web-guidance navbar)
  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    const menu = menuRef.current;
    const menuBtn = menuBtnRef.current;
    if (!header || !inner || !menu || !menuBtn) return;

    let lastCollapsedWidth = 0;

    const measure = () => {
      const currentlyWide = header.classList.contains("is-wide");
      const currentW = header.getBoundingClientRect().width;
      if (!currentlyWide && currentW <= lastCollapsedWidth && lastCollapsedWidth > 0) {
        return;
      }

      const wasOpen = !currentlyWide && menu.matches(":popover-open");
      setIsMeasuring(true);
      header.classList.add("is-wide");

      const fits = inner.scrollWidth <= inner.clientWidth + 1;
      if (fits) {
        menu.removeAttribute("popover");
        setIsWide(true);
        setMenuOpen(false);
      } else {
        header.classList.remove("is-wide");
        lastCollapsedWidth = currentW;
        menu.setAttribute("popover", "auto");
        setIsWide(false);
        if (wasOpen && typeof menu.showPopover === "function") {
          try {
            menu.showPopover({ source: menuBtn });
          } catch {
            // Ignore
          }
        }
      }

      requestAnimationFrame(() => setIsMeasuring(false));
    };

    const onMenuToggle = (e) => {
      const open = e.newState === "open";
      setMenuOpen(open);
      if (open && !CSS.supports("inset-block-start", "anchor(--menu-button bottom)")) {
        const rect = menuBtn.getBoundingClientRect();
        menu.style.top = `${Math.round(rect.bottom + 8)}px`;
        menu.style.right = `${Math.max(12, Math.round(window.innerWidth - rect.right))}px`;
      }
    };

    menu.addEventListener("toggle", onMenuToggle);
    const ro = new ResizeObserver(measure);
    ro.observe(header);
    ro.observe(menu);
    measure();

    return () => {
      menu.removeEventListener("toggle", onMenuToggle);
      ro.disconnect();
    };
  }, [lang]);

  // Anchor positioning fallback for theme popover
  useEffect(() => {
    const pop = themePopRef.current;
    const trigger = themeBtnRef.current;
    if (!pop || !trigger || CSS.supports("inset-block-start", "anchor(--theme-trigger bottom)")) return;

    const onToggle = (e) => {
      if (e.newState === "open") {
        const rect = trigger.getBoundingClientRect();
        pop.style.top = `${Math.round(rect.bottom + 6)}px`;
        pop.style.right = `${Math.max(12, Math.round(window.innerWidth - rect.right))}px`;
        pop.style.left = "auto";
      }
    };
    pop.addEventListener("toggle", onToggle);
    return () => pop.removeEventListener("toggle", onToggle);
  }, []);

  // Expose theme popover open state for aria-expanded
  useEffect(() => {
    const pop = themePopRef.current;
    if (!pop) return;
    const onToggle = (event) => setThemeOpen(event.newState === "open");
    pop.addEventListener("toggle", onToggle);
    return () => pop.removeEventListener("toggle", onToggle);
  }, []);

  const handleLinkClick = (event, to) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (menuRef.current?.hasAttribute("popover")) {
      try {
        menuRef.current.hidePopover();
      } catch {
        // Ignore
      }
    }
    viewNavigate(to);
  };

  const { mode, setMode, resolvedDark } = colorScheme;
  const platform = navigator.userAgentData?.platform || navigator.platform || "";
  const shortcut = /Mac|iPhone|iPad/.test(platform) ? "⌘K" : "Ctrl K";
  const searchLabel = isZh ? "搜索文档…" : "Search docs…";

  return (
    <header
      ref={headerRef}
      id="app-header"
      className={`site-header${isWide ? " is-wide" : ""}${isMeasuring ? " is-measuring" : ""}`}
    >
      <div ref={innerRef} className="header-inner">
        <a className="site-wordmark" href={homePath} onClick={(e) => handleLinkClick(e, homePath)}>
          <img className="wordmark" src="/lattice.svg" alt="Lattice" width="104" height="24" />
        </a>

        <nav className="site-nav" aria-label={isZh ? "主导航" : "Primary"}>
          <button
            ref={menuBtnRef}
            className="menu-button"
            type="button"
            {...{ popovertarget: "site-menu", popovertargetaction: "toggle" }}
            aria-controls="site-menu"
            aria-expanded={menuOpen}
            aria-label={isZh ? "菜单" : "Menu"}
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            <span>{isZh ? "菜单" : "Menu"}</span>
          </button>

          <ul ref={menuRef} id="site-menu" className="site-menu">
            {navItems.map((item) => (
              <li key={item.key}>
                <a
                  href={item.to}
                  aria-current={item.key === activeKey ? currentType : undefined}
                  onClick={(e) => handleLinkClick(e, item.to)}
                >
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <a href={SITE_META.repoUrl} target="_blank" rel="noopener noreferrer">
                GitHub <span aria-hidden="true">↗</span>
                <span className="visually-hidden">{isZh ? "（在新标签页打开）" : "(opens in a new tab)"}</span>
              </a>
            </li>
          </ul>
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="search-trigger"
            onClick={onOpenSearch}
            aria-keyshortcuts="Meta+k Control+k /"
            aria-label={`${searchLabel} ${shortcut}`}
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span className="search-trigger-label">{searchLabel}</span>
            <kbd>{shortcut}</kbd>
          </button>

          <a
            className="lang-link"
            href={counterpartPath}
            hrefLang={isZh ? "en" : "zh-CN"}
            lang={isZh ? "en" : "zh-CN"}
            onClick={(e) => handleLinkClick(e, counterpartPath)}
          >
            {isZh ? "EN" : "中文"}
            <span className="visually-hidden">{isZh ? " — Switch to English" : " — 切换到中文"}</span>
          </a>

          <button
            ref={themeBtnRef}
            type="button"
            className="icon-pill-btn theme-trigger"
            {...{ popovertarget: "theme-popover" }}
            aria-controls="theme-popover"
            aria-expanded={themeOpen}
            aria-label={isZh ? "切换颜色主题" : "Switch color theme"}
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
            </svg>
          </button>

          <div
            ref={themePopRef}
            id="theme-popover"
            className="theme-popover"
            {...{ popover: "auto" }}
            role="group"
            aria-label={isZh ? "颜色主题" : "Color theme"}
          >
            {[
              { id: "system", zh: "跟随系统", en: "System" },
              { id: "light", zh: "浅色模式", en: "Light" },
              { id: "dark", zh: "深色模式", en: "Dark" }
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="theme-option"
                aria-pressed={mode === opt.id}
                onClick={() => {
                  setMode(opt.id);
                  try {
                    themePopRef.current?.hidePopover();
                  } catch {
                    // Ignore
                  }
                }}
              >
                <span>{isZh ? opt.zh : opt.en}</span>
                {opt.id === "system" && (
                  <small className="muted">
                    {isZh ? (resolvedDark ? "当前: 深" : "当前: 浅") : resolvedDark ? "Dark" : "Light"}
                  </small>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
