import { useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { SITE_META } from "../data/site-content.mjs";
import { useMediaQuery } from "../hooks/useMediaQuery.js";
import { screenQuery } from "../styles/breakpoints.mjs";
import { useIndicator } from "../hooks/useIndicator.js";
import { Icon } from "./Icon.jsx";

const themes = [
  { id: "system", zh: "跟随系统", en: "System" },
  { id: "light", zh: "浅色模式", en: "Light" },
  { id: "dark", zh: "深色模式", en: "Dark" }
];

export function Header({ lang, colorScheme, onOpenSearch }) {
  const isZh = lang === "zh";
  const { pathname, search, hash } = useLocation();
  const prefix = isZh ? "" : "/en";
  const path = pathname.slice(prefix.length).replace(/\/$/, "") || "/";
  const home = prefix || "/";
  const isHome = path === "/";
  const sameAnchor = isHome || path === "/docs/reference/README" || path === "/showcase";
  const counterpart = (isZh ? "/en" + (isHome ? "" : path) : path) + search + (sameAnchor ? hash : "");
  const wide = useMediaQuery(screenQuery("xl"));
  const menuRef = useRef(null);
  const themeRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const { mode, setMode, resolvedDark } = colorScheme;
  const platform = navigator.userAgentData?.platform || navigator.platform || "";
  const shortcut = /Mac|iPhone|iPad/.test(platform) ? "⌘ K" : "Ctrl K";
  const searchLabel = isZh ? "搜索文档" : "Search docs";

  const navItems = [
    ["/", "概览", "Overview"],
    ["/downloads", "下载", "Downloads"],
    ["/showcase", "能力展示", "Showcase"],
    ["/docs/README", "文档", "Docs"],
    ["/docs/reference/README", "Javadoc", "Javadoc"],
    ["/docs/guides/README", "指南", "Guides"],
    ["/modules", "模块生态", "Modules"],
    ["/#starter", "快速构建", "Starter"]
  ];

  function activePath() {
    if (isHome && hash === "#starter") return "/#starter";
    if (path.startsWith("/docs/guides/")) return "/docs/guides/README";
    if (path.startsWith("/docs/") && path !== "/docs/reference/README") return "/docs/README";
    return path;
  }

  const active = activePath();
  useIndicator(menuRef, active, wide);
  return (
    <header id="app-header" className="site-header" data-wide={wide}
      data-ink={isHome || path === "/downloads" || path === "/showcase" || undefined}>
      <div className="container header-inner">
        <Link className="site-wordmark" to={home}>
          <img className="wordmark" src="/lattice.svg" alt="Lattice" width="104" height="24" />
        </Link>
        <nav className="site-nav" aria-label={isZh ? "主导航" : "Primary"}>
          {!wide && (
            <button className="menu-button" type="button" popoverTarget="site-menu"
              aria-controls="site-menu" aria-expanded={menuOpen} aria-label={isZh ? "菜单" : "Menu"}>
              <Icon name={menuOpen ? "close" : "menu"} size={21} />
            </button>
          )}
          <ul ref={menuRef} id="site-menu" className="site-menu" popover={wide ? undefined : "auto"}
            onToggle={event => setMenuOpen(event.newState === "open")}>
            {navItems.map(([target, zh, en]) => (
              <li key={target}>
                <Link to={target === "/#starter" ? home + "#starter" : target === "/" ? home : prefix + target}
                  aria-current={target === active ? (target === "/#starter" ? "location" : "page") : undefined}
                  onClick={() => { if (menuOpen) menuRef.current.hidePopover(); }}>
                  {isZh ? zh : en}
                </Link>
              </li>
            ))}
            <li>
              <a href={SITE_META.repoUrl} target="_blank" rel="noopener noreferrer">
                GitHub <Icon name="external" size={13} />
                <span className="visually-hidden">{isZh ? "（在新标签页打开）" : " (opens in a new tab)"}</span>
              </a>
            </li>
          </ul>
        </nav>
        <div className="nav-actions">
          <button type="button" className="search-trigger" onClick={onOpenSearch}
            aria-keyshortcuts="Meta+k Control+k /" aria-haspopup="dialog">
            <Icon name="search" size={17} />
            <span className="search-trigger-label">{searchLabel}</span>{" "}
            <kbd>{shortcut}</kbd>
          </button>
          <Link className="lang-link" to={counterpart} hrefLang={isZh ? "en" : "zh-CN"} lang={isZh ? "en" : "zh-CN"}>
            {isZh ? "EN" : "中文"}
            <span className="visually-hidden">{isZh ? " — Switch to English" : " — 切换到中文"}</span>
          </Link>
          <button type="button" className="theme-trigger" popoverTarget="theme-popover"
            aria-controls="theme-popover" aria-expanded={themeOpen}
            aria-label={isZh ? "切换颜色主题" : "Switch color theme"}>
            <Icon name={resolvedDark ? "dark" : "light"} />
          </button>
          <div ref={themeRef} id="theme-popover" className="theme-popover" popover="auto"
            onToggle={event => setThemeOpen(event.newState === "open")}
            role="group" aria-label={isZh ? "颜色主题" : "Color theme"}>
            {themes.map(option => (
              <button key={option.id} type="button" className="theme-option" aria-pressed={mode === option.id}
                onClick={() => {
                  setMode(option.id);
                  themeRef.current.hidePopover();
                }}>
                <Icon name={option.id} size={17} />
                {option[lang]}
                {mode === option.id && <Icon name="check" size={16} />}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
