// Compiles bilingual Lattice Markdown pages + Mermaid diagrams
// into chunked JSON payloads for the React SPA and search index.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mdPathToSlug, renderMarkdown } from "./markdown.mjs";
import { flattenNav, loadNavTree } from "./nav-data.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const websiteRoot = path.resolve(__dirname, "..");
const docRoot = path.resolve(process.argv[2] ?? path.join(websiteRoot, "../Lattice/doc"));
const mkdocsPath = path.resolve(process.argv[3] ?? path.join(websiteRoot, "../KasugaLib-Documentation/mkdocs.yml"));

if (!fs.existsSync(path.join(docRoot, "README.md"))) {
  throw new Error(`No Lattice documentation found in ${docRoot}. Pass the path to its doc directory.`);
}

const generatedDir = path.join(websiteRoot, "src", "generated");
const publicDocsDir = path.join(websiteRoot, "public", "docs-data");
const publicDir = path.join(websiteRoot, "public");

fs.rmSync(publicDocsDir, { recursive: true, force: true });
fs.mkdirSync(generatedDir, { recursive: true });
fs.mkdirSync(path.join(publicDocsDir, "zh"), { recursive: true });
fs.mkdirSync(path.join(publicDocsDir, "en"), { recursive: true });

let navTree = loadNavTree(mkdocsPath, docRoot);
const exists = (mdPath) => fs.existsSync(path.join(docRoot, mdPath));
// Preserve the published bilingual navigation when the companion MkDocs
// configuration still references documentation that has since moved.
if (flattenNav(navTree).some((p) => !exists(p.mdPath))) {
  const previous = JSON.parse(fs.readFileSync(path.join(generatedDir, "nav-data.json"), "utf-8"));
  function restoreTree(nodes) {
    return nodes.flatMap(({ type, titleZh, titleEn, slug, indexSlug, children }) => {
      if (type === "page") {
        const mdPath = slug + ".md";
        return exists(mdPath) ? [{ type, titleZh, titleEn, mdPath }] : [];
      }
      const indexPath = indexSlug && exists(indexSlug + ".md") ? indexSlug + ".md" : undefined;
      const restored = restoreTree(children || []);
      return indexPath || restored.length ? [{ type, titleZh, titleEn, indexPath, children: restored }] : [];
    });
  }
  navTree = restoreTree(previous.tree);
}
const reference = navTree.find((node) => node.type === "group" && node.indexPath === "reference/README.md");
if (reference) {
  const listed = new Set(flattenNav(navTree).map((p) => p.mdPath));
  for (const [mdPath, titleZh, titleEn] of [
    ["reference/api-capabilities.md", "API 能力列表", "API Capabilities"],
    ["reference/train-carriage-devices.md", "列车与车厢设备", "Train and Carriage Devices"]
  ]) {
    if (exists(mdPath) && !listed.has(mdPath)) reference.children.push({ type: "page", mdPath, titleZh, titleEn });
  }
}
// The external MkDocs navigation still uses earlier names in a few labels.
// Keep repository paths, URL slugs and the translated page contents intact.
function updateTitles(nodes) {
  for (const node of nodes) {
    for (const field of ["titleZh", "titleEn"]) {
      node[field] = node[field].replace(/^Kasuga(?:Lib(?:Next)?)?(?=\s|$)/, "Lattice");
    }
    if (node.children) updateTitles(node.children);
  }
}
updateTitles(navTree);
const flatPages = flattenNav(navTree);

// Collect any extra public doc pages not explicitly listed in navTree
const listedSet = new Set(flatPages.map((p) => p.mdPath));
const allDocPages = [...flatPages];
function walkDocs(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "local") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDocs(full);
    } else if (entry.name.endsWith(".md") && !entry.name.endsWith(".en.md")) {
      const rel = path.relative(docRoot, full).replace(/\\/g, "/");
      if (!listedSet.has(rel)) {
        allDocPages.push({ type: "page", titleZh: rel, titleEn: rel, mdPath: rel, parents: [], unlisted: true });
      }
    }
  }
}
walkDocs(docRoot);

// Compute section stats for homepage
const stats = {
  total: flatPages.length,
  gettingStarted: flatPages.filter((p) => p.mdPath.startsWith("getting-started/")).length,
  guides: flatPages.filter((p) => p.mdPath.startsWith("guides/")).length,
  reference: flatPages.filter((p) => p.mdPath.startsWith("reference/")).length,
  explanation: flatPages.filter((p) => p.mdPath.startsWith("explanation/")).length,
  meta: flatPages.filter((p) => p.mdPath.startsWith("meta/")).length
};

// Annotate navTree nodes with slugs so React sidebar links work directly
function mapTreeSlugs(nodes) {
  return nodes.map((node) => {
    if (node.type === "page") {
      return {
        type: "page",
        slug: mdPathToSlug(node.mdPath),
        titleZh: node.titleZh,
        titleEn: node.titleEn
      };
    }
    return {
      type: "group",
      titleZh: node.titleZh,
      titleEn: node.titleEn,
      indexSlug: node.indexPath ? mdPathToSlug(node.indexPath) : null,
      children: mapTreeSlugs(node.children || [])
    };
  });
}

// Only publish referenced illustrations, never a copy of the entire source directory.
function copyImage(relative) {
  if (relative.startsWith("../") || !/\.(?:jpe?g|png|webp|gif|svg)$/i.test(relative)) {
    throw new Error(`Invalid documentation image: ${relative}`);
  }
  const target = path.join(publicDocsDir, "assets", relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(docRoot, relative), target);
  return `/docs-data/assets/${relative}`;
}

const searchIndex = { zh: [], en: [] };
// Earlier world-lights guides wrapped this repository link in a code span.
const filmCode = "`the optional film workflow in [Lattice-Demos](https://github.com/KasugaLibGroup/Lattice-Demos)`";
const demosLink = "[Lattice-Demos](https://github.com/LatticeTeam/Lattice-Demos)";

for (const lang of ["zh", "en"]) {
  for (let idx = 0; idx < allDocPages.length; idx++) {
    const entry = allDocPages[idx];
    const slug = mdPathToSlug(entry.mdPath);
    // The Javadoc browser owns this route. Keep it searchable without shipping
    // a second, unreachable Markdown directory in both languages.
    if (slug === 'reference/README') {
      searchIndex[lang].push({
        slug, title: 'Lattice Javadoc', section: 'Javadoc', headings: [],
        url: `${lang === 'zh' ? '' : '/en'}/docs/${slug}`,
        summary: lang === 'zh' ? '查询 Java 类型、构造器、字段和方法。' : 'Search Java types, constructors, fields and methods.'
      });
      continue;
    }
    const enCandidate = entry.mdPath.slice(0, -3) + ".en.md";
    const sourceFile = lang === "en" && fs.existsSync(path.join(docRoot, enCandidate)) ? enCandidate : entry.mdPath;
    // The brand changed, but the companion repositories kept their GitHub names.
    const rawMd = fs.readFileSync(path.join(docRoot, sourceFile), "utf-8")
      .replaceAll("github.com/KasugaLibGroup/Lattice-BlockBenchPlugin", "github.com/KasugaLibGroup/KasugaLib-BlockBenchPlugin")
      .replaceAll("Lattice-Documentation", "KasugaLib-Documentation")
      .replaceAll(filmCode, lang === "zh" ? demosLink : "the optional film workflow in " + demosLink);

    const parsed = renderMarkdown(rawMd, { currentRelPath: entry.mdPath, lang, copyImage });
    const navIdx = flatPages.findIndex((p) => p.mdPath === entry.mdPath);
    const prev = navIdx > 0 ? flatPages[navIdx - 1] : null;
    const next = navIdx >= 0 && navIdx < flatPages.length - 1 ? flatPages[navIdx + 1] : null;
    const displayTitle = parsed.title || (lang === "zh" ? entry.titleZh : entry.titleEn);
    if (entry.unlisted) entry[lang === "zh" ? "titleZh" : "titleEn"] = displayTitle;

    const payload = {
      slug,
      lang,
      title: displayTitle,
      sourceMdFile: sourceFile,
      toc: parsed.toc,
      summary: parsed.summary,
      html: parsed.html,
      breadcrumbs: entry.parents.map((p) => ({
        title: lang === "zh" ? p.titleZh : p.titleEn,
        slug: p.indexPath ? mdPathToSlug(p.indexPath) : null
      })),
      prev: prev ? { slug: mdPathToSlug(prev.mdPath), title: lang === "zh" ? prev.titleZh : prev.titleEn } : null,
      next: next ? { slug: mdPathToSlug(next.mdPath), title: lang === "zh" ? next.titleZh : next.titleEn } : null
    };

    const outJsonPath = path.join(publicDocsDir, lang, `${slug}.json`);
    fs.mkdirSync(path.dirname(outJsonPath), { recursive: true });
    fs.writeFileSync(outJsonPath, JSON.stringify(payload), "utf-8");

    if (!entry.unlisted) {
      const topSection = entry.parents[0]
        ? lang === "zh"
          ? entry.parents[0].titleZh
          : entry.parents[0].titleEn
        : lang === "zh"
          ? "文档首页"
          : "Docs";

      searchIndex[lang].push({
        slug,
        title: displayTitle,
        section: topSection,
        url: lang === "zh" ? `/docs/${slug}` : `/en/docs/${slug}`,
        headings: parsed.toc.map((t) => t.text),
        summary: parsed.summary
      });
    }
  }
}

fs.writeFileSync(
  path.join(generatedDir, "nav-data.json"),
  JSON.stringify(
    {
      stats,
      tree: mapTreeSlugs(navTree),
      slugs: allDocPages.map((p) => ({
        slug: mdPathToSlug(p.mdPath),
        titleZh: p.titleZh,
        titleEn: p.titleEn,
        unlisted: Boolean(p.unlisted)
      }))
    },
    null,
    2
  ),
  "utf-8"
);

fs.writeFileSync(path.join(publicDir, "search-index.zh.json"), JSON.stringify(searchIndex.zh), "utf-8");
fs.writeFileSync(path.join(publicDir, "search-index.en.json"), JSON.stringify(searchIndex.en), "utf-8");

console.log(`Synced ${allDocPages.length} ZH + ${allDocPages.length} EN docs (${flatPages.length} in sidebar tree).`);
