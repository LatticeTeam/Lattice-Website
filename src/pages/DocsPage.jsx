import { useEffect, useRef, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { DocsDrawer } from "../components/DocsDrawer.jsx";
import { SITE_META } from "../data/site-content.mjs";
import navData from "../generated/nav-data.json";
import { useViewNavigate } from "../hooks/useViewNavigate.js";

export function DocsPage({ lang, resolvedDark }) {
  const isZh = lang === "zh";
  const params = useParams();
  const location = useLocation();
  const viewNavigate = useViewNavigate();

  const rawSlug = params["*"] || "README";
  const currentSlug = rawSlug.replace(/\.html$/, "").replace(/\/$/, "") || "README";
  const docsBase = isZh ? "/docs" : "/en/docs";

  const documentKey = lang + "/" + currentSlug;
  const [documentResult, setDocumentResult] = useState(null);
  const currentResult = documentResult?.key === documentKey ? documentResult : null;
  const doc = currentResult?.data;
  const error = currentResult?.error;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSignal, setDrawerSignal] = useState(0);
  const [activeTocId, setActiveTocId] = useState("");

  const proseRef = useRef(null);
  const tocNavRef = useRef(null);
  const drawerTriggerRef = useRef(null);

  // Fetch pre-compiled doc JSON chunk
  useEffect(() => {
    let cancelled = false;
    const base = import.meta.env.BASE_URL || "/";
    fetch(`${base}docs-data/${lang}/${currentSlug}.json`)
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then((data) => {
        if (!cancelled) {
          // Synced docs use middle dots for navigation, version lists and multiplication.
          for (const link of [...data.breadcrumbs, data.prev, data.next]) {
            if (link?.slug === "reference/README") link.title = "Javadoc";
          }
          data.html = data.html.replaceAll("</a> \u00b7 <a", "</a> / <a")
            .replace(/ \u00b7 (?=NeoForge|Parchment|Java 21)/g, ", ")
            .replaceAll("\u00b7", "×");
          setDocumentResult({ key: documentKey, data });
          document.title = currentSlug === "README" ? data.title : `${data.title} — ${isZh ? "Lattice 文档" : "Lattice Documentation"}`;
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDocumentResult({ key: documentKey, error: true });
          document.title = isZh ? "文档未找到 — Lattice" : "Document Not Found — Lattice";
        }
      });
    return () => {
      cancelled = true;
    };
  }, [lang, currentSlug, isZh, documentKey]);

  useEffect(() => {
    if (!doc) return;
    const prose = proseRef.current;
    if (!prose) return;
    for (const link of prose.querySelectorAll(".heading-anchor")) {
      link.removeAttribute("aria-hidden");
      const heading = link.parentElement.textContent.replace(/#$/, "").trim();
      link.setAttribute("aria-label", isZh ? `链接到${heading}` : `Link to ${heading}`);
    }
    for (const button of prose.querySelectorAll(".copy-btn")) {
      button.setAttribute("aria-live", "polite");
    }
    for (const figure of prose.querySelectorAll(".doc-code-figure")) {
      const pre = figure.querySelector("pre");
      if (pre) {
        pre.removeAttribute("role");
        pre.removeAttribute("aria-label");
        pre.setAttribute("tabindex", "0");
      }
      if (!figure.querySelector("figcaption")) {
        const label =
          figure.querySelector(".code-panel-bar span")?.textContent?.trim() ||
          (isZh ? "代码" : "Code");
        const caption = document.createElement("figcaption");
        caption.className = "visually-hidden";
        caption.textContent = isZh ? `${label} 代码示例` : `${label} code example`;
        figure.prepend(caption);
      }
    }
    for (const link of prose.querySelectorAll('a[target="_blank"]')) {
      if (link.querySelector(".visually-hidden")) continue;
      const note = document.createElement("span");
      note.className = "visually-hidden";
      note.textContent = isZh ? "（在新标签页打开）" : " (opens in a new tab)";
      link.append(note);
    }
    for (const wrap of prose.querySelectorAll(".table-wrap")) {
      wrap.setAttribute("tabindex", "0");
    }
    // Keep table semantics explicit when narrow layouts restyle table parts as blocks.
    for (const table of prose.querySelectorAll("table")) {
      table.setAttribute("role", "table");
      for (const group of table.querySelectorAll("thead, tbody")) group.setAttribute("role", "rowgroup");
      for (const row of table.querySelectorAll("tr")) row.setAttribute("role", "row");
      for (const cell of table.querySelectorAll("th")) {
        cell.setAttribute("role", "columnheader");
        if (cell.closest("thead") && !cell.hasAttribute("scope")) cell.setAttribute("scope", "col");
      }
      for (const cell of table.querySelectorAll("td")) cell.setAttribute("role", "cell");
    }
  }, [doc, isZh]);

  // Handle #hash scrolling after doc loads
  useEffect(() => {
    if (!doc || !location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (target) {
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
        target.scrollIntoView();
      }
    });
  }, [doc, location.hash]);

  // Dynamically load official Mermaid runtime ONLY if current doc has .mermaid diagrams
  useEffect(() => {
    const container = proseRef.current;
    if (!doc || !container) return;

    const mermaidBlocks = Array.from(container.querySelectorAll(".mermaid"));
    if (mermaidBlocks.length === 0) return;

    // Save original diagram source so switching light/dark theme re-renders cleanly
    for (const el of mermaidBlocks) {
      if (!el.dataset.mermaidSource) {
        el.dataset.mermaidSource = el.textContent || "";
      } else {
        el.removeAttribute("data-processed");
        el.textContent = el.dataset.mermaidSource;
      }
    }

    let cancelled = false;
    import("mermaid").then(async ({ default: mermaid }) => {
      if (cancelled) return;
      mermaid.initialize({
        startOnLoad: false,
        theme: "base",
        securityLevel: "loose",
        fontFamily: "var(--font-sans)",
        themeVariables: {
          darkMode: resolvedDark,
          background: resolvedDark ? "#242320" : "#f7f6f3",
          primaryColor: resolvedDark ? "#34322e" : "#efedea",
          primaryTextColor: resolvedDark ? "#ebe9e3" : "#37352f",
          primaryBorderColor: resolvedDark ? "#68645a" : "#aaa69e",
          lineColor: resolvedDark ? "#b4b0a5" : "#6b6860",
          secondaryColor: resolvedDark ? "#2a2926" : "#ffffff",
          tertiaryColor: resolvedDark ? "#242320" : "#f7f6f3"
        },
        flowchart: { useMaxWidth: false, htmlLabels: true },
        sequence: { useMaxWidth: false },
        state: { useMaxWidth: false }
      });
      await mermaid.run({ nodes: mermaidBlocks });
      if (cancelled) return;

      let index = 0;
      for (const figure of container.querySelectorAll(".mermaid-figure")) {
        index += 1;
        for (const old of figure.querySelectorAll(".mermaid-desc")) old.remove();
        const caption = figure.querySelector("figcaption");
        const svg = figure.querySelector("svg");
        const labels = svg
          ? Array.from(svg.querySelectorAll("text, .nodeLabel"))
              .map((node) => node.textContent.replace(/\s+/g, " ").trim())
              .filter((text, i, all) => text && all.indexOf(text) === i)
          : [];
        let headingNode = figure.previousElementSibling;
        while (headingNode && !/^H[1-4]$/.test(headingNode.tagName)) {
          headingNode = headingNode.previousElementSibling;
        }
        const headingText = headingNode?.textContent.replace(/#$/, "").trim();
        if (caption && /mermaid/i.test(caption.textContent) && headingText) {
          caption.textContent = `${headingText} ${isZh ? "— Mermaid 图" : "— Mermaid diagram"}`;
        }
        const desc = document.createElement("p");
        desc.id = `mermaid-desc-${index}`;
        desc.className = "mermaid-desc visually-hidden";
        desc.textContent = labels.length
          ? (isZh ? `图中标签：${labels.join("；")}` : `Diagram labels: ${labels.join("; ")}`)
          : (isZh ? "Mermaid 图表" : "Mermaid diagram");
        figure.append(desc);
        figure.setAttribute("tabindex", "0");
        if (svg) {
          svg.removeAttribute("aria-labelledby");
          svg.setAttribute("role", "img");
          svg.setAttribute("aria-label", caption?.textContent || (isZh ? "Mermaid 图" : "Mermaid diagram"));
          svg.setAttribute("aria-describedby", desc.id);
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [doc, resolvedDark, isZh]);

  // Right-hand TOC Scrollspy (scroll-target-group aria-current sync + IntersectionObserver fallback)
  useEffect(() => {
    const tocNav = tocNavRef.current;
    if (!doc || !tocNav || !doc.toc?.length) return;

    if (CSS.supports("scroll-target-group", "auto")) {
      const syncAria = () => {
        const current = tocNav.querySelector("a:target-current");
        setActiveTocId(current?.getAttribute("href")?.slice(1) || "");
      };
      syncAria();
      document.addEventListener("scrollend", syncAria);
      return () => document.removeEventListener("scrollend", syncAria);
    }

    if ("IntersectionObserver" in window) {
      const targets = doc.toc.map((h) => document.getElementById(h.id)).filter(Boolean);
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setActiveTocId(entry.target.id);
            }
          }
        },
        { rootMargin: "-20% 0px -65% 0px", threshold: 0 }
      );
      for (const target of targets) observer.observe(target);
      return () => observer.disconnect();
    }
  }, [doc]);

  // Delegated interactions inside rendered Markdown HTML (copy buttons + SPA links)
  const handleProseClick = async (event) => {
    const copyBtn = event.target.closest(".copy-btn");
    if (copyBtn) {
      const figure = copyBtn.closest(".doc-code-figure");
      const codeEl = figure?.querySelector("pre code");
      if (codeEl) {
        const orig = copyBtn.dataset.origLabel || copyBtn.textContent;
        copyBtn.dataset.origLabel = orig;
        try {
          await navigator.clipboard.writeText(codeEl.textContent || "");
          copyBtn.textContent = isZh ? "已复制 ✓" : "Copied ✓";
        } catch {
          copyBtn.textContent = isZh ? "复制失败，请手动复制" : "Select and copy manually";
        }
        setTimeout(() => {
          copyBtn.textContent = orig;
        }, 2500);
      }
      return;
    }

    const link = event.target.closest('a[data-doc-link="true"]');
    if (link) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      const url = new URL(link.href, window.location.origin);
      viewNavigate(`${url.pathname}${url.hash}`);
    }
  };

  const onNavLink = (event, to) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    viewNavigate(to);
  };

  const editUrl = doc ? `${SITE_META.repoUrl}/edit/master/doc/${doc.sourceMdFile}` : SITE_META.repoUrl;

  return (
    <>
      <div id="docs-toolbar-pane" className="container docs-toolbar">
        <button
          ref={drawerTriggerRef}
          type="button"
          id="docs-drawer-open"
          className="drawer-open-btn"
          aria-expanded={drawerOpen}
          aria-controls="docs-sidebar-host"
          onClick={() => setDrawerSignal((s) => s + 1)}
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M4 6h16M4 12h10M4 18h16" />
          </svg>
          <span>{isZh ? "文档目录" : "Docs Menu"}</span>
        </button>
        <span className="muted" style={{ fontSize: "0.82rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {doc?.title || (isZh ? "文档" : "Docs")}
        </span>
      </div>

      <div className="docs-shell">
        <DocsDrawer
          navTree={navData.tree}
          currentSlug={currentSlug}
          lang={lang}
          openTriggerRef={drawerTriggerRef}
          drawerOpenSignal={drawerSignal}
          onDrawerOpenChange={setDrawerOpen}
        />

        <article id="docs-article-pane" className="docs-article">
          {error ? (
            <div className="docs-prose docs-error">
              <h1>{isZh ? "未找到文档页面" : "Document Not Found"}</h1>
              <p>
                {isZh ? `请求的文档路径 "${currentSlug}" 不存在。` : `Requested doc path "${currentSlug}" does not exist.`}
              </p>
              <p>
                <a href={`${docsBase}/README`} onClick={(e) => onNavLink(e, `${docsBase}/README`)}>
                  {isZh ? "返回文档首页" : "Return to Documentation Home"} <span aria-hidden="true">→</span>
                </a>
              </p>
            </div>
          ) : !doc ? (
            <div className="docs-prose" aria-busy="true">
              <p className="docs-loading" role="status">
                {isZh ? "正在加载文档…" : "Loading documentation…"}
              </p>
            </div>
          ) : (
            <>
              <nav className="docs-breadcrumbs" aria-label={isZh ? "面包屑导航" : "Breadcrumb"}>
                <a href={`${docsBase}/README`} onClick={(e) => onNavLink(e, `${docsBase}/README`)}>
                  {isZh ? "文档首页" : "Docs"}
                </a>
                {doc.breadcrumbs.map((b, idx) => (
                  <span key={idx} style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                    <span aria-hidden="true">/</span>
                    {b.slug ? (
                      <a href={`${docsBase}/${b.slug}`} onClick={(e) => onNavLink(e, `${docsBase}/${b.slug}`)}>
                        {b.title}
                      </a>
                    ) : (
                      <span>{b.title}</span>
                    )}
                  </span>
                ))}
                <span aria-hidden="true">/</span>
                <span aria-current="location">{doc.title}</span>
              </nav>

              <div
                ref={proseRef}
                className={currentSlug === "README" ? "docs-prose docs-index" : "docs-prose"}
                onClick={handleProseClick}
                dangerouslySetInnerHTML={{ __html: doc.html }}
              />

              <div className="docs-meta-footer">
                <span>{isZh ? `源文件: doc/${doc.sourceMdFile}` : `Source: doc/${doc.sourceMdFile}`}</span>
                <a href={editUrl} target="_blank" rel="noopener noreferrer">
                  {isZh ? "在 GitHub 编辑此页" : "Edit this page on GitHub"} <span aria-hidden="true">↗</span>
                  <span className="visually-hidden">{isZh ? "（在新标签页打开）" : "(opens in a new tab)"}</span>
                </a>
              </div>

              <nav className="docs-pager" aria-label={isZh ? "上下篇导航" : "Page navigation"}>
                {doc.prev ? (
                  <a
                    className="docs-pager-card prev"
                    href={`${docsBase}/${doc.prev.slug}`}
                    onClick={(e) => onNavLink(e, `${docsBase}/${doc.prev.slug}`)}
                  >
                    <span className="docs-pager-dir"><span aria-hidden="true">←</span> {isZh ? "上一篇" : "Previous"}</span>
                    <span className="docs-pager-title">{doc.prev.title}</span>
                  </a>
                ) : (
                  <div />
                )}

                {doc.next ? (
                  <a
                    className="docs-pager-card next"
                    href={`${docsBase}/${doc.next.slug}`}
                    onClick={(e) => onNavLink(e, `${docsBase}/${doc.next.slug}`)}
                  >
                    <span className="docs-pager-dir">{isZh ? "下一篇" : "Next"} <span aria-hidden="true">→</span></span>
                    <span className="docs-pager-title">{doc.next.title}</span>
                  </a>
                ) : (
                  <div />
                )}
              </nav>
            </>
          )}
        </article>

        {doc?.toc?.length > 0 && (
          <aside id="docs-toc-pane" className="docs-toc" aria-label={isZh ? "本页目录" : "On this page"}>
            <div className="docs-toc-title">{isZh ? "本页目录" : "On This Page"}</div>
            <nav ref={tocNavRef} className="docs-toc-nav" aria-label={isZh ? "章节跳转" : "Page sections"}>
              {doc.toc.map((h) => {
                const active = activeTocId === h.id;
                return (
                  <a
                    key={h.id}
                    href={`#${h.id}`}
                    data-depth={h.depth}
                    className={active ? "target-current" : undefined}
                    aria-current={active ? "location" : undefined}
                  >
                    {h.text}
                  </a>
                );
              })}
            </nav>
          </aside>
        )}
      </div>

      <a href="#main-content" className="back-to-top" aria-label={isZh ? "返回页面顶部" : "Back to top"}>
        ↑ {isZh ? "回到顶部" : "Top"}
      </a>
    </>
  );
}
