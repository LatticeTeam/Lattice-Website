import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { DocsDrawer } from "../components/DocsDrawer.jsx";
import { SITE_META } from "../data/site-content.mjs";
import navData from "../generated/nav-data.json";
import { Icon } from "../components/Icon.jsx";
import { useMediaQuery } from "../hooks/useMediaQuery.js";
import { PageOutline } from "../components/PageOutline.jsx";
import { screenQuery } from "../styles/breakpoints.mjs";

export function DocsPage({ lang, resolvedDark }) {
  const isZh = lang === "zh";
  const params = useParams();
  const navigate = useNavigate();

  const rawSlug = params["*"] || "README";
  const currentSlug = rawSlug.replace(/\.html$/, "").replace(/\/$/, "") || "README";
  const docsBase = isZh ? "/docs" : "/en/docs";

  const documentKey = lang + "/" + currentSlug;
  const [documentResult, setDocumentResult] = useState(null);
  const currentResult = documentResult?.key === documentKey ? documentResult : null;
  const doc = currentResult?.data;
  const error = currentResult?.error;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const wide = useMediaQuery(screenQuery("wide"));
  const html = useMemo(() => ({ __html: doc?.html }), [doc]);

  const proseRef = useRef(null);

  // Fetch pre-compiled doc JSON chunk
  useEffect(() => {
    const controller = new AbortController();
    const base = import.meta.env.BASE_URL || "/";
    fetch(`${base}docs-data/${lang}/${currentSlug}.json`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          for (const link of [...data.breadcrumbs, data.prev, data.next]) {
            if (link?.slug === "reference/README") link.title = "Javadoc";
          }
          setDocumentResult({ key: documentKey, data });
          document.title = currentSlug === "README" ? data.title : `${data.title} — ${isZh ? "Lattice 文档" : "Lattice Documentation"}`;
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          const known = navData.slugs.some(item => item.slug === currentSlug);
          setDocumentResult({ key: documentKey, error: known ? "network" : "missing" });
          document.title = isZh ? "无法打开文档 — Lattice" : "Document unavailable — Lattice";
        }
      });
    return () => controller.abort();
  }, [lang, currentSlug, isZh, documentKey, attempt]);

  useLayoutEffect(() => {
    if (!doc) return;
    const prose = proseRef.current;
    if (!prose) return;
    for (const link of prose.querySelectorAll(".heading-anchor")) {
      link.removeAttribute("aria-hidden");
      const heading = link.parentElement.textContent.replace(/#$/, "").trim();
      link.setAttribute("aria-label", isZh ? `链接到${heading}` : `Link to ${heading}`);
    }
    // Give long inline identifiers natural breakpoints. wbr leaves copied text intact.
    for (const code of prose.querySelectorAll(":not(pre) > code")) {
      if (code.childElementCount || code.textContent.length < 22) continue;
      const parts = code.textContent.split(/(?<=[./_#:(-])|(?<=[a-z\d])(?=[A-Z])/);
      code.replaceChildren(...parts.flatMap((part, index) => index ? [document.createElement("wbr"), part] : [part]));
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
      // The same Markdown also ships on GitHub, where Javadoc needs absolute URLs.
      if (link.origin === SITE_META.origin && /^\/(?:en\/)?docs\/reference\/README\/?$/.test(link.pathname)) {
        link.href = docsBase + "/reference/README" + link.search + link.hash;
        link.dataset.docLink = "true";
        link.removeAttribute("target");
        link.removeAttribute("rel");
        continue;
      }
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
  }, [doc, isZh, docsBase]);

  // Reserve the anchor scroll until diagrams above the target have their final size.
  useLayoutEffect(() => {
    const container = proseRef.current;
    if (!doc || !container) return;

    const mermaidBlocks = Array.from(container.querySelectorAll(".mermaid"));
    if (mermaidBlocks.length === 0) return;

    container.setAttribute("data-route-loading", "");
    // Save original diagram source so switching light/dark theme re-renders cleanly
    for (const el of mermaidBlocks) {
      el.classList.remove("mermaid-source");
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
      const styles = getComputedStyle(container);
      const color = token => styles.getPropertyValue(token).trim();
      mermaid.initialize({
        startOnLoad: false,
        theme: "base",
        securityLevel: "loose",
        fontFamily: "var(--font-sans)",
        // In forced colors the browser applies system keywords that Mermaid cannot parse.
        themeVariables: matchMedia("(forced-colors: active)").matches ? {} : {
          darkMode: resolvedDark,
          background: color("--bg-subtle"),
          primaryColor: color("--bg-muted"),
          primaryTextColor: color("--text-primary"),
          primaryBorderColor: color("--border-control"),
          lineColor: color("--text-muted"),
          secondaryColor: color("--bg-elevated"),
          tertiaryColor: color("--bg-subtle")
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
    }).catch(() => {
      if (cancelled) return;
      for (const block of mermaidBlocks) {
        if (!block.querySelector("svg") || block.querySelector(".error-icon")) {
          block.textContent = block.dataset.mermaidSource;
          block.classList.add("mermaid-source");
        }
      }
    }).finally(() => {
      if (!cancelled) container.removeAttribute("data-route-loading");
    });

    return () => {
      cancelled = true;
      container.removeAttribute("data-route-loading");
    };
  }, [doc, resolvedDark, isZh]);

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
        clearTimeout(Number(copyBtn.dataset.reset));
        copyBtn.dataset.reset = window.setTimeout(() => {
          copyBtn.textContent = orig;
        }, 2000);
      }
      return;
    }

    const link = event.target.closest('a[data-doc-link="true"], a[href^="#"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const url = new URL(link.href);
    if (url.origin !== window.location.origin) return;
    event.preventDefault();
    navigate(url.pathname + url.search + url.hash);
  };

  const editUrl = doc ? `${SITE_META.repoUrl}/edit/master/doc/${doc.sourceMdFile}` : SITE_META.repoUrl;

  return (
    <>
      <div id="docs-toolbar-pane" className="docs-toolbar">
        <div className="container">
          <button type="button" id="docs-drawer-open" className="drawer-open-btn"
            aria-expanded={drawerOpen} aria-controls="docs-sidebar-host" aria-haspopup="dialog"
            onClick={event => {
              event.currentTarget.focus({ preventScroll: true });
              setDrawerOpen(true);
            }}>
            <Icon name="list" />
            {isZh ? "文档目录" : "Docs menu"}
          </button>
          {!wide && Boolean(doc?.toc?.length) && (
            <button type="button" className="outline-trigger" popoverTarget="docs-toc-pane" aria-controls="docs-toc-pane">
              {isZh ? "本页章节" : "On this page"} <Icon name="down" size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="docs-shell">
        <DocsDrawer navTree={navData.tree} currentSlug={currentSlug} lang={lang}
          open={drawerOpen} onOpenChange={setDrawerOpen} />
        <article id="docs-article-pane" className="docs-article">
          {error ? (
            <div className="docs-prose docs-error" role="alert">
              <h1>{error === "network"
                ? (isZh ? "暂时无法加载文档" : "Could not load this document")
                : (isZh ? "未找到文档页面" : "Document not found")}</h1>
              <p>{currentSlug}</p>
              {error === "network" && (
                <button className="btn btn-secondary" type="button" onClick={() => {
                  setDocumentResult(null);
                  setAttempt(n => n + 1);
                }}>
                  <Icon name="replay" />{isZh ? "重试" : "Retry"}
                </button>
              )}
              <Link className="text-link" to={docsBase + "/README"}>
                {isZh ? "返回文档首页" : "Return to documentation"} <Icon name="arrow" />
              </Link>
            </div>
          ) : !doc ? (
            <div className="docs-prose docs-loading" aria-busy="true" data-route-loading>
              <p role="status">{isZh ? "正在加载文档…" : "Loading documentation…"}</p>
            </div>
          ) : (
            <>
              {currentSlug !== "README" && (
                <nav className="docs-breadcrumbs" aria-label={isZh ? "面包屑导航" : "Breadcrumb"}>
                  <Link to={docsBase + "/README"}>{isZh ? "文档" : "Docs"}</Link>
                  {doc.breadcrumbs.map(crumb => (
                    <span key={crumb.title}>
                      <span aria-hidden="true">/</span>
                      {crumb.slug ? <Link to={docsBase + "/" + crumb.slug}>{crumb.title}</Link> : crumb.title}
                    </span>
                  ))}
                  <span aria-current="page"><span aria-hidden="true">/</span>{doc.title}</span>
                </nav>
              )}

              <div
                ref={proseRef}
                className={currentSlug === "README" ? "docs-prose docs-index" : "docs-prose"}
                onClick={handleProseClick}
                dangerouslySetInnerHTML={html}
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
                  <Link className="docs-pager-card prev" to={docsBase + "/" + doc.prev.slug}>
                    <span className="docs-pager-dir"><span aria-hidden="true">←</span> {isZh ? "上一篇" : "Previous"}</span>
                    <span className="docs-pager-title">{doc.prev.title}</span>
                  </Link>
                ) : null}

                {doc.next ? (
                  <Link className="docs-pager-card next" to={docsBase + "/" + doc.next.slug}>
                    <span className="docs-pager-dir">{isZh ? "下一篇" : "Next"} <span aria-hidden="true">→</span></span>
                    <span className="docs-pager-title">{doc.next.title}</span>
                  </Link>
                ) : null}
              </nav>
            </>
          )}
        </article>

        {doc?.toc?.length > 0 && (
          <PageOutline toc={doc.toc} article={proseRef} isZh={isZh} wide={wide}
            label={isZh ? "本页目录" : "On this page"} />
        )}
      </div>

      <Link to="#main-content" className="back-to-top icon-button" aria-label={isZh ? "返回页面顶部" : "Back to top"}>
        <Icon name="up" />
      </Link>
    </>
  );
}
