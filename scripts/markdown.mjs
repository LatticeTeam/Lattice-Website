// Off-the-shelf Markdown compilation powered by markdown-it, markdown-it-anchor,
// markdown-it-task-lists, and highlight.js, with Mermaid blocks preserved for official mermaid runtime.

import path from "node:path";
import { docRedirects } from "../src/data/doc-redirects.mjs";
import { SITE_META } from "../src/data/site-content.mjs";
import MarkdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import markdownItTaskLists from "markdown-it-task-lists";
import hljs from "highlight.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function slugifyUnicode(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/`+/g, "")
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "section";
}

export function mdPathToSlug(mdPath) {
  if (mdPath.endsWith(".en.md")) return mdPath.slice(0, -6);
  if (mdPath.endsWith(".md")) return mdPath.slice(0, -3);
  return mdPath;
}

function normalizeHljsLang(lang) {
  const l = (lang || "").toLowerCase().trim();
  const aliases = {
    js: "javascript",
    sh: "bash",
    shell: "bash",
    zsh: "bash",
    toml: "ini",
    properties: "properties",
    gradle: "groovy",
    kts: "kotlin",
    kt: "kotlin",
    py: "python",
    vsh: "glsl",
    fsh: "glsl",
    vert: "glsl",
    frag: "glsl",
    text: "plaintext"
  };
  return aliases[l] || l;
}

function resolveDocLink(href, currentRelPath, lang) {
  if (!href || /^(https?:|mailto:|#|data:)/i.test(href)) {
    return href;
  }

  const [pathPart, hashPart] = href.split("#");
  if (!pathPart) {
    return `#${hashPart || ""}`;
  }

  if (pathPart.endsWith(".json") && !pathPart.startsWith("../")) {
    const file = path.posix.join("doc", path.posix.dirname(currentRelPath), pathPart);
    return `${SITE_META.repoUrl}/blob/master/${file}${hashPart ? "#" + hashPart : ""}`;
  }

  if (
    pathPart.includes("../../examples/") ||
    pathPart.includes("../../../modules/") ||
    pathPart.includes("../../../external/") ||
    pathPart.includes("../../scripts/") ||
    pathPart.endsWith(".json") ||
    pathPart.endsWith(".py") ||
    pathPart.endsWith(".java")
  ) {
    const cleanRel = pathPart.replace(/^(\.\.\/)+/, "");
    return `${SITE_META.repoUrl}/blob/master/${cleanRel}${hashPart ? "#" + hashPart : ""}`;
  }

  const curParts = currentRelPath.split("/");
  curParts.pop();
  for (const seg of pathPart.split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") {
      if (curParts.length === 0) {
        const cleanRel = pathPart.replace(/^(\.\.\/)+/, "");
        return `${SITE_META.repoUrl}/blob/master/${cleanRel}`;
      }
      curParts.pop();
    } else {
      curParts.push(seg);
    }
  }

  let resolved = curParts.join("/");
  if (resolved.endsWith("/")) resolved += "README";
  else if (resolved.endsWith(".en.md")) resolved = resolved.slice(0, -6);
  else if (resolved.endsWith(".md")) resolved = resolved.slice(0, -3);
  else if (!resolved.includes(".")) resolved += "/README";

  const routePrefix = lang === "en" ? "/en/docs/" : "/docs/";
  const hashSuffix = hashPart ? `#${hashPart}` : "";
  return `${routePrefix}${docRedirects.get(resolved) || resolved}${hashSuffix}`;
}

export function renderMarkdown(mdSource, { currentRelPath, lang = "zh", copyImage } = {}) {
  const toc = [];
  let pageTitle = "";
  const copyLabel = lang === "zh" ? "复制" : "Copy";
  const diagramCaption = lang === "zh" ? "架构图（Mermaid）" : "Architecture Diagram (Mermaid)";

  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: false
  });

  md.use(markdownItTaskLists, { enabled: false });
  md.use(markdownItAnchor, {
    level: [2, 3, 4, 5, 6],
    slugify: slugifyUnicode,
    tabIndex: -1,
    permalink: markdownItAnchor.permalink.ariaHidden({
      placement: "after",
      class: "heading-anchor",
      symbol: "#",
      space: true
    })
  });

  // Wrap tables cleanly for keyboard-accessible horizontal scrolling
  md.renderer.rules.table_open = () => `<div class="table-wrap" tabindex="0"><table>`;
  md.renderer.rules.table_close = () => `</table></div>`;
  md.renderer.rules.th_open = (tokens, idx, options, env, self) => {
    if (!tokens[idx].attrGet("scope")) tokens[idx].attrSet("scope", "col");
    return self.renderToken(tokens, idx, options);
  };

  const renderImage = md.renderer.rules.image;
  md.renderer.rules.image = (tokens, idx, options, env, self) => {
    const image = tokens[idx];
    const src = image.attrGet("src");
    if (copyImage && src && !/^(?:[a-z]+:|\/|#)/i.test(src)) {
      const relative = path.posix.join(path.posix.dirname(currentRelPath), src);
      image.attrSet("src", copyImage(relative));
    }
    return renderImage(tokens, idx, options, env, self);
  };

  // Rewrite cross-page links and external links
  const defaultLinkOpen =
    md.renderer.rules.link_open || ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));

  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const hrefAttr = tokens[idx].attrGet("href");
    if (hrefAttr) {
      const resolved = resolveDocLink(hrefAttr.trim(), currentRelPath, lang);
      tokens[idx].attrSet("href", resolved);
      if (/^https?:\/\//i.test(resolved)) {
        tokens[idx].attrSet("target", "_blank");
        tokens[idx].attrSet("rel", "noopener noreferrer");
      } else if (resolved.startsWith("/docs/") || resolved.startsWith("/en/docs/")) {
        tokens[idx].attrSet("data-doc-link", "true");
      }
    }
    return defaultLinkOpen(tokens, idx, options, env, self);
  };

  // Code fence + Mermaid rendering
  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx];
    const info = (token.info || "").trim().split(/\s+/)[0] || "text";
    const content = token.content;

    if (info.toLowerCase() === "mermaid") {
      const heading = token.meta?.diagramHeading;
      const caption = heading
        ? `${heading} · Mermaid ${lang === "zh" ? "图" : "diagram"}`
        : diagramCaption;
      return (
        `<figure class="mermaid-figure">` +
        `<div class="mermaid">${escapeHtml(content)}</div>` +
        `<figcaption>${escapeHtml(caption)}</figcaption>` +
        `</figure>\n`
      );
    }

    const hlLang = normalizeHljsLang(info);
    let highlighted;
    if (hlLang && hljs.getLanguage(hlLang)) {
      highlighted = hljs.highlight(content, { language: hlLang, ignoreIllegals: true }).value;
    } else {
      highlighted = escapeHtml(content);
    }

    const langLabel = escapeHtml(info.toUpperCase());
    return (
      `<figure class="doc-code-figure code-surface">` +
      `<figcaption class="visually-hidden">${lang === "zh" ? `${langLabel} 代码示例` : `${langLabel} code example`}</figcaption>` +
      `<div class="code-panel-bar"><span>${langLabel}</span><button type="button" class="copy-btn">${copyLabel}</button></div>` +
      `<pre tabindex="0"><code class="hljs language-${escapeHtml(
        info
      )}">${highlighted}</code></pre>` +
      `</figure>\n`
    );
  };

  // Indented Markdown code needs the same scroll container and copy button.
  md.renderer.rules.code_block = md.renderer.rules.fence;

  // Run full core pipeline (including markdown-it-anchor) so t.attrGet("id") matches rendered HTML 100%
  const env = {};
  const tokens = md.parse(mdSource, env);
  const summaryParts = [];
  let currentSection = "";

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === "heading_open") {
      const level = Number(t.tag.slice(1));
      const inlineToken = tokens[i + 1];
      const plain = (inlineToken?.children || [])
        .filter((c) => c.type === "text" || c.type === "code_inline")
        .map((c) => c.content)
        .join("")
        .trim();

      if (level === 1 && !pageTitle) {
        pageTitle = plain;
      } else if (level === 2 || level === 3) {
        currentSection = plain;
        const headingId = t.attrGet("id");
        if (headingId) {
          toc.push({ depth: level, id: headingId, text: plain });
        }
      }
    } else if (t.type === "fence" && /^mermaid\b/i.test((t.info || "").trim())) {
      t.meta = { ...(t.meta || {}), diagramHeading: currentSection };
    } else if (t.type === "inline" && tokens[i - 1]?.type !== "heading_open") {
      summaryParts.push(t.content);
    }
  }

  const html = md.renderer.render(tokens, md.options, env);
  const summary = summaryParts
    .join(" ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 600);

  return { title: pageTitle, toc, summary, html };
}
