// Post-build route shell generator so every SPA route serves HTTP 200 on any static server
// with accurate <html lang> and <title>, plus 404.html fallback.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SHOWCASE } from "../src/data/showcase.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const websiteRoot = path.resolve(__dirname, "..");
const distDir = path.join(websiteRoot, "dist");
const navData = JSON.parse(fs.readFileSync(path.join(websiteRoot, "src/generated/nav-data.json"), "utf-8"));
const baseHtml = fs.readFileSync(path.join(distDir, "index.html"), "utf-8");

function escapeAttr(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function writeRouteShell(routePath, { lang, title }) {
  const shell = lang === "en"
    ? baseHtml.replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="Build Minecraft 1.21.1 mods with Lattice for NeoForge. Explore the documentation, watch rendering demos and configure Gradle.">')
    : baseHtml;
  const html = shell
    .replace(/<html lang="[^"]*">/, `<html lang="${escapeAttr(lang)}">`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(title)}</title>`);
  const targetDir = path.join(distDir, routePath.replace(/^\/+/, ""));
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, "index.html"), html, "utf-8");
}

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
    title: doc.slug === "README" ? doc.titleZh : `${doc.titleZh} — Lattice 文档`
  });
  writeRouteShell(`/en/docs/${doc.slug}`, {
    lang: "en",
    title: doc.slug === "README" ? doc.titleEn : `${doc.titleEn} — Lattice Documentation`
  });
}

fs.writeFileSync(path.join(distDir, "404.html"), baseHtml, "utf-8");
console.log(`Prerendered ${navData.slugs.length * 2 + 9} static SPA route shells + 404.html.`);
