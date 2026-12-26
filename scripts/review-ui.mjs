import { readFile, mkdir, writeFile } from "node:fs/promises";
import { chromium, firefox, webkit } from "playwright";
import { preview } from "vite";
import axe from "axe-core";
import { breakpoints } from "../src/styles/breakpoints.mjs";
import { checkInteractions, nightlyFixture } from "./review-interactions.mjs";

const allDocs = process.argv.includes("--all-docs");
const engine = process.argv.find(arg => arg.startsWith("--browser="))?.split("=")[1] || "chromium";
const out = engine === "chromium" ? "ui-review" : "ui-review/" + engine;
const reference = "/docs/reference/README";
const lights = reference + "?type=cn.kycraft.lattice.rendering.effect.builtin.light.WorldLights";
const guide = "/docs/guides/world-lights";
const sizes = [
  { width: 1440, height: 900 },
  { width: 820, height: 1180 },
  { width: 390, height: 844 }
];
const pages = [
  ["home", "/", ".hero"],
  ["modules", "/modules", ".module-card"],
  ["downloads", "/downloads", ".release-select"],
  ["showcase", "/showcase", ".film-play"],
  ["docs", "/docs/README", ".docs-index table"],
  ["guide", guide, ".doc-code-figure"],
  ["diagram", "/docs/explanation/lifecycle", ".mermaid svg"],
  ["javadoc", reference, ".api-row"],
  ["type", lights, ".api-member"],
  ["member", lights + "#member-spawn", "#member-spawn"],
  ["404", "/missing-page", ".not-found-page"]
];
const sections = {
  gallery: ".demo-gallery", code: ".home-code", capabilities: ".capabilities",
  architecture: ".arch-card", starter: "#starter", example: ".starter-layout .code-tabs",
  catalog: "#modules", project: ".case-study", portal: "#docs-portal-heading", footer: ".site-footer"
};
const records = [];
const issues = [];
let scans = 0;
let docs = 0;
const docTargets = new Map();
const docLinks = [];
let boundaries = 0;
const interactions = [];
let browser;
let server;

function problem(scope, detail) {
  issues.push({ scope, detail });
  console.error(scope, detail);
}

async function check(page, name, work) {
  const failed = error => problem(name, error.message);
  page.on("pageerror", failed);
  try {
    await work();
    return true;
  } catch (error) {
    problem(name, error.stack || error.message);
    await page.screenshot({ path: `${out}/failure-${issues.length}.png` }).catch(() => {});
    return false;
  } finally {
    page.off("pageerror", failed);
  }
}

async function load(page, path, selector) {
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await page.locator(selector).first().waitFor({ state: "visible" });
  await page.waitForFunction(() => !document.querySelector("[data-route-loading]") &&
    [...document.querySelectorAll(".mermaid")].every(block => block.querySelector("svg") || block.matches(".mermaid-source")));
  await page.evaluate(() => document.fonts.ready);
}

async function layout(page, scope) {
  const failures = await page.evaluate(() => {
    const errors = [];
    const html = document.documentElement;
    if (html.scrollWidth > html.clientWidth) errors.push(`page width ${html.scrollWidth} > ${html.clientWidth}`);
    if (document.querySelectorAll("main h1").length !== 1) errors.push("Expected a single main heading");
    if (document.querySelector(".mermaid-source, .mermaid .error-icon")) errors.push("Broken diagram");
    const check = "h1,h2,h3,.header-inner,.site-menu,.hero-cta-group,.showcase-caption,.download-actions,.api-row,.module-card,.btn,.code-panel-bar,.docs-pager,.docs-breadcrumbs,.docs-article,.starter-controls,.docs-drawer-sheet,.footer-grid";
    for (const element of document.querySelectorAll(check)) {
      // Screen-reader-only headings are intentionally clipped to 1px.
      if (element.matches(".visually-hidden") && getComputedStyle(element).clipPath !== "none") continue;
      if (element.clientWidth && element.scrollWidth > element.clientWidth + 1) {
        errors.push(`${element.className || element.localName} overflows by ${element.scrollWidth - element.clientWidth}px`);
      }
    }
    const ctas = document.querySelectorAll(".hero-cta-group .btn");
    if (ctas.length === 3 && ctas[0].offsetTop !== ctas[2].offsetTop) errors.push("Hero actions wrap unevenly");
    for (const img of document.images) {
      if (img.complete && !img.naturalWidth && img.currentSrc) errors.push("Missing " + img.currentSrc);
    }
    return [...new Set(errors)];
  });
  for (const message of failures) problem(scope, message);
}

async function capture(page, scope, name, scan = false) {
  const id = scope + "-" + name;
  await page.evaluate(() => document.fonts.ready);
  // Off-screen carousel slides can stay lazy until scrolled into view on WebKit.
  await page.waitForFunction(() => [...document.images].every(img => {
    const rect = img.getBoundingClientRect();
    const visible = rect.width && rect.top < innerHeight && rect.bottom > 0 && rect.left < innerWidth && rect.right > 0;
    return !visible || (img.complete && img.naturalWidth > 0);
  }));
  await layout(page, id);
  await page.screenshot({ path: `${out}/${id}.png` });
  records.push({ scope, name, file: id + ".png", path: new URL(page.url()).pathname + new URL(page.url()).search + new URL(page.url()).hash });
  if (!scan) return;
  if (!await page.evaluate(() => Boolean(window.axe))) await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
    return result.violations.map(({ id, nodes }) => ({
      id, count: nodes.length, examples: nodes.slice(0, 3).map(node => [node.target, node.failureSummary])
    }));
  });
  scans++;
  for (const violation of violations) problem(id, JSON.stringify(violation));
}

// Collect each language once. Use the IDs and links the reader actually renders.
async function collectDocLinks(page, path) {
  const { ids, links } = await page.locator(".docs-prose").evaluate(article => ({
    ids: Array.from(article.querySelectorAll("[id]"), node => node.id),
    links: Array.from(article.querySelectorAll("a[href]"))
      .filter(link => link.origin === location.origin && link.pathname.includes("/docs/"))
      .map(link => [link.pathname, decodeURIComponent(link.hash.slice(1)), new URL(link.href).searchParams.get("type")])
  }));
  docTargets.set(path, new Set(ids));
  for (const [target, id, type] of links) docLinks.push({ path, target, id, type });
}

async function checkDocLinks() {
  const index = JSON.parse(await readFile("public/javadoc/index.json", "utf8"));
  const types = new Set(index.map(type => type.pkg + "." + type.name));
  for (const { path, target, id, type } of docLinks) {
    if (type && !types.has(type)) problem(path, "Unknown Javadoc type " + type);
    if (!docTargets.has(target) || (id && !docTargets.get(target).has(id))) {
      problem(path, "Broken link to " + target + (id ? "#" + id : ""));
    }
  }
}

async function review(viewport, lang) {
  const theme = lang === "zh" ? "light" : "dark";
  const scope = [viewport.width, lang, theme].join("-");
  const prefix = lang === "zh" ? "" : "/en";
  const context = await browser.newContext({
    baseURL, viewport, hasTouch: viewport.width < breakpoints.lg * 16, reducedMotion: "reduce",
    colorScheme: theme, locale: lang === "zh" ? "zh-CN" : "en-US"
  });
  context.setDefaultTimeout(10000);
  await context.addInitScript(mode => localStorage.setItem("color-scheme", mode), theme);
  const page = await context.newPage();
  const shot = (name, scan) => capture(page, scope, name, scan);
  try {
    for (const [name, path, ready] of pages) {
      await check(page, scope + "-" + name, async () => {
        if (name === "downloads") await page.route("**/maven-metadata.xml", nightlyFixture, { times: 1 });
        await load(page, prefix + path, ready);
        if (name === "member") await page.waitForFunction(() => document.activeElement?.id === "member-spawn");
        await shot(name, engine === "chromium" && name !== "member");
        if (name === "home") {
          await page.keyboard.press("/");
          await page.locator(".search-result-item").first().waitFor();
          await shot("search", engine === "chromium");
          await page.keyboard.press("Escape");
          for (const [section, selector] of Object.entries(sections)) {
            await page.locator(selector).first().evaluate(node => node.scrollIntoView());
            await shot(section);
          }
        }
        if (name === "modules" && viewport.width < breakpoints.xl * 16) {
          await page.click(".menu-button");
          await shot("menu", engine === "chromium");
        }
        if (name === "guide" && viewport.width < breakpoints.lg * 16) {
          await page.click(".drawer-open-btn");
          await shot("drawer", engine === "chromium");
        }
        if (name === "diagram") {
          await page.locator(".mermaid-figure").first().evaluate(element => element.scrollIntoView());
          await shot("chart");
        }
      });
    }
    if (engine === "chromium" && viewport.width === 390) {
      await check(page, scope + "-contrast", async () => {
        await page.emulateMedia({ forcedColors: "active", colorScheme: theme });
        try {
          await load(page, prefix + "/", ".hero");
          await shot("contrast-home");
          await load(page, prefix + "/docs/explanation/lifecycle", ".mermaid svg");
          await page.locator(".mermaid-figure").first().evaluate(el => el.scrollIntoView());
          await shot("contrast-chart");
        } finally {
          await page.emulateMedia({ forcedColors: "none", colorScheme: theme });
        }
      });
    }
    if (allDocs) {
      docTargets.set(prefix + reference, new Set());
      const { slugs } = JSON.parse(await readFile("src/generated/nav-data.json", "utf8"));
      for (const { slug } of slugs) {
        if (slug === "reference/README") continue;
        const path = prefix + "/docs/" + slug;
        await check(page, scope + path, async () => {
          await load(page, path, ".docs-prose:not(.docs-error) h1");
          await layout(page, scope + path);
          if (viewport === sizes[0]) await collectDocLinks(page, path);
          docs++;
        });
      }
    }
  } finally {
    await context.close();
  }
  console.log("Reviewed " + scope);
}

async function reviewBreakpoints() {
  const widths = [320, ...Object.values(breakpoints).flatMap(rem => [rem * 16 - 1, rem * 16])];
  const page = await browser.newPage({ baseURL, reducedMotion: "reduce" });
  page.setDefaultTimeout(10000);
  try {
    for (const [name, path, selector] of pages) {
      await check(page, "breakpoints-" + name, async () => {
        if (name === "downloads") await page.route("**/maven-metadata.xml", nightlyFixture, { times: 1 });
        await load(page, "/en" + path, selector);
        for (const width of widths) {
          await page.setViewportSize({ width, height: width < breakpoints.sm * 16 ? 740 : 900 });
          await page.waitForFunction(wide => document.querySelector("#app-header").dataset.wide === String(wide), width >= breakpoints.xl * 16);
          await layout(page, width + "-" + name);
          boundaries++;
        }
        if (name === "home") {
          await page.setViewportSize({ width: 320, height: 680 });
          await page.waitForSelector(".menu-button");
          await capture(page, "320-en-light", name);
          await page.setViewportSize({ width: 1024, height: 1366 });
          await capture(page, "1024-en-light", name);
        }
      });
    }
  } finally {
    await page.close();
  }
}

async function report() {
  const summary = { browser: engine, screenshots: records.length, scans, docs, docLinks: docLinks.length, boundaries, interactions, issues };
  await writeFile(out + "/report.json", JSON.stringify({ ...summary, records }, null, 2));
  records.sort((a, b) => a.scope.localeCompare(b.scope, "en", { numeric: true }));
  const cards = records.map(({ scope, name, file }) =>
    `<a href="${file}" data-section="${name}"><img loading="lazy" src="${file}" alt="${scope} ${name}"><span>${name} · ${scope}</span></a>`);
  const options = [...new Set(records.map(record => record.name))].map(name => `<option>${name}</option>`);
  await writeFile(out + "/index.html", `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Lattice 界面审查</title>
<style>body{margin:4vw;background:#fafafa;color:#161617;font:16px/1.6 system-ui,sans-serif}
h1{letter-spacing:-.03em;margin:0}select{font:inherit;padding:.5rem;margin:0 0 1rem}
main{display:grid;gap:24px;grid-template-columns:repeat(auto-fill,minmax(min(100%,360px),1fr))}
a{color:inherit;text-underline-offset:4px}img{width:100%;height:320px;object-fit:contain;background:#eee;border-radius:8px}span{display:block;padding-block:8px}</style>
<h1>Lattice 界面审查</h1><p>${engine} · ${records.length} 张截图 · ${scans} 次 axe 检查 · ${docs} 次文档遍历 · ${docLinks.length} 处文档链接 · ${boundaries} 次断点检查 · ${interactions.length} 组交互通过 · <a href="report.json">${issues.length} 个问题</a></p>
<p>截图使用减少动态效果模式。下载页使用固定的 Nightly 元数据。点击截图查看原图。</p>
<label>按区域查看 <select id="filter"><option value="">全部</option>${options.join("")}</select></label>
<main>${cards.join("")}</main><script>
document.getElementById("filter").onchange = event => {
  const filter = event.target.value;
  for (const card of document.querySelectorAll("[data-section]")) card.hidden = Boolean(filter && card.dataset.section !== filter);
};
</script></html>`);
  console.log(`${engine} • ${records.length} captures • ${scans} axe scans • ${docs} docs • ${docLinks.length} links • ${boundaries} breakpoint checks • ${interactions.length} flows • ${issues.length} issues. Open ${out}/index.html`);
  if (issues.length) process.exitCode = 1;
}

if (!["chromium", "webkit", "firefox"].includes(engine)) throw new Error("Unknown browser " + engine);
await mkdir(out, { recursive: true });
let baseURL;
try {
  server = await preview({ logLevel: "error", preview: { host: "127.0.0.1", port: 0, open: false } });
  baseURL = "http://127.0.0.1:" + server.httpServer.address().port;
  browser = engine === "chromium"
    ? await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch())
    : await ({ firefox, webkit }[engine]).launch();
  await checkInteractions({ browser, baseURL, check, interactions, engine });
  await reviewBreakpoints();
  for (const viewport of sizes) {
    await Promise.all(["zh", "en"].map(lang => review(viewport, lang)));
  }
  if (allDocs) await checkDocLinks();
} catch (error) {
  problem("review", error.stack);
} finally {
  await browser?.close();
  await server?.close();
  await report();
}
