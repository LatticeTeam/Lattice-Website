// Post-build route shell generator so every SPA route serves HTTP 200 on any static server
// with accurate <html lang>, <title>, canonical/hreflang links, a no-JS fallback,
// plus 404.html fallback.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { docRedirects } from "../src/data/doc-redirects.mjs";
import { SITE_META } from "../src/data/site-content.mjs";
import { SHOWCASE } from "../src/data/showcase.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const websiteRoot = path.resolve(__dirname, "..");
const distDir = path.join(websiteRoot, "dist");
const navData = JSON.parse(fs.readFileSync(path.join(websiteRoot, "src/generated/nav-data.json"), "utf-8"));
const baseHtml = fs.readFileSync(path.join(distDir, "index.html"), "utf-8");
const ORIGIN = SITE_META.origin;

function escapeAttr(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function alternatePaths(routePath) {
  if (routePath === "/") return { zh: "/", en: "/en" };
  if (routePath === "/en") return { zh: "/", en: "/en" };
  if (routePath.startsWith("/en/")) return { zh: routePath.slice(3), en: routePath };
  return { zh: routePath, en: `/en${routePath}` };
}

function absoluteUrl(routePath) {
  return `${ORIGIN}${routePath === "/" ? "/" : routePath}`;
}

function headLinks(routePath) {
  const { zh, en } = alternatePaths(routePath);
  return (
    `<link rel="canonical" href="${escapeAttr(absoluteUrl(routePath))}">` +
    `<link rel="alternate" hreflang="zh-CN" href="${escapeAttr(absoluteUrl(zh))}">` +
    `<link rel="alternate" hreflang="en" href="${escapeAttr(absoluteUrl(en))}">` +
    `<link rel="alternate" hreflang="x-default" href="${escapeAttr(absoluteUrl(zh))}">`
  );
}

function noscriptBlock(html, lang) {
  if (html) {
    return `<noscript><div class="container docs-prose docs-noscript">${html}</div></noscript>`;
  }
  return `<noscript><p style="padding:1.5rem;text-align:center">${
    lang === "en"
      ? "This site needs JavaScript for navigation and interactive examples."
      : "本站的导航和交互示例需要启用 JavaScript。"
  }</p></noscript>`;
}

function loadDocHtml(langDir, slug, isZh) {
  const jsonPath = path.join(websiteRoot, "public", "docs-data", langDir, `${slug}.json`);
  if (!fs.existsSync(jsonPath)) return null;
  const data = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  return String(data.html || "").replace(
    /<figure class="mermaid-figure">[\s\S]*?<\/figure>/g,
    `<p><em>${isZh ? "Mermaid 图表需要启用 JavaScript 后查看。" : "Mermaid diagrams require JavaScript to render."}</em></p>`
  );
}

function decorateShell(source, routePath, { lang, title, noscript, description }) {
  let shell = source;
  if (lang === "en" && !description) {
    description = "Build Minecraft 1.21.1 mods with Lattice for NeoForge. Explore the documentation, watch rendering demos and configure Gradle.";
  }
  if (description) {
    shell = shell.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeAttr(description)}">`);
  }
  return shell
    .replace(/<html lang="[^"]*">/, `<html lang="${escapeAttr(lang)}">`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(title)}</title>`)
    .replace("</head>", `${headLinks(routePath)}</head>`)
    .replace('<div id="root"></div>', `<div id="root"></div>${noscriptBlock(noscript, lang === "en" ? "en" : "zh")}`);
}

let routeCount = 0;
function writeRouteShell(routePath, options) {
  routeCount++;
  const html = decorateShell(baseHtml, routePath, options);
  const targetDir = path.join(distDir, routePath.replace(/^\/+/, ""));
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, "index.html"), html, "utf-8");
}

writeRouteShell("/", {
  lang: "zh-CN",
  title: "Lattice | Minecraft 1.21.1 NeoForge 模组开发库"
});
writeRouteShell("/en", {
  lang: "en",
  title: "Lattice | Modding library for Minecraft 1.21.1 NeoForge"
});
writeRouteShell("/modules", {
  lang: "zh-CN",
  title: "模块生态 — Lattice"
});
writeRouteShell("/en/modules", {
  lang: "en",
  title: "Modules & Ecosystem — Lattice"
});
writeRouteShell("/downloads", { lang: "zh-CN", title: "下载 Lattice" });
writeRouteShell("/en/downloads", { lang: "en", title: "Download Lattice" });
writeRouteShell("/showcase", { lang: "zh-CN", title: SHOWCASE.zh.pageTitle });
writeRouteShell("/en/showcase", { lang: "en", title: SHOWCASE.en.pageTitle });
writeRouteShell("/docs", {
  lang: "zh-CN",
  title: "Lattice 文档"
});
writeRouteShell("/en/docs", {
  lang: "en",
  title: "Lattice Documentation"
});

for (const doc of navData.slugs) {
  if (doc.slug === "reference/README") {
    writeRouteShell("/docs/reference/README", { lang: "zh-CN", title: "Lattice Javadoc" });
    writeRouteShell("/en/docs/reference/README", { lang: "en", title: "Lattice Javadoc" });
    continue;
  }
  writeRouteShell(`/docs/${doc.slug}`, {
    lang: "zh-CN",
    title: doc.slug === "README" ? doc.titleZh : `${doc.titleZh} — Lattice 文档`,
    noscript: loadDocHtml("zh", doc.slug, true)
  });
  writeRouteShell(`/en/docs/${doc.slug}`, {
    lang: "en",
    title: doc.slug === "README" ? doc.titleEn : `${doc.titleEn} — Lattice Documentation`,
    noscript: loadDocHtml("en", doc.slug, false)
  });
}

// Serve old bookmarks even on hosts without an SPA fallback. Keep canonical metadata.
for (const [previous, current] of docRedirects) {
  for (const base of ["docs", "en/docs"]) {
    const oldDir = path.join(distDir, base, previous);
    fs.mkdirSync(oldDir, { recursive: true });
    fs.copyFileSync(path.join(distDir, base, current, "index.html"), path.join(oldDir, "index.html"));
    routeCount++;
  }
}

const notFoundHtml = decorateShell(baseHtml, "/", {
  lang: "zh-CN",
  title: "页面未找到 — Lattice"
}).replace("</head>", '<meta name="robots" content="noindex"></head>');
fs.writeFileSync(path.join(distDir, "404.html"), notFoundHtml, "utf-8");

console.log(`Prerendered ${routeCount} static SPA route shells + 404.html.`);
