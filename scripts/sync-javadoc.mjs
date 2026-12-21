import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const repo = path.resolve(process.argv[2] || path.join(root, "../Lattice"));
const work = fs.mkdtempSync(path.join(os.tmpdir(), "lattice-api-"));
const inputs = path.join(work, "inputs.json");

function decodePayload(value) {
  if (!value) return { doc: "" };
  const decoded = Buffer.from(value, "base64").toString("utf8");
  if (!decoded) return { doc: "" };
  return JSON.parse(decoded);
}

function summaryOf(html) {
  if (!html) return "";
  const text = html
    .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", "\"")
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= 220) return text;
  const cut = text.lastIndexOf(" ", 216);
  return text.slice(0, cut < 120 ? 216 : cut).trim() + "…";
}

try {
  execFileSync("./gradlew", ["--no-configuration-cache", "-I", path.join(root, "scripts/javadoc.init.gradle"),
    "-Dwebsite.api.inputs=" + inputs, "websiteApiInputs", ...process.argv.slice(3)], { cwd: repo, stdio: "inherit" });
  const projects = JSON.parse(fs.readFileSync(inputs, "utf8"));
  const owners = new Map();
  const classpath = new Set();
  for (const project of projects) {
    for (const file of project.sources) {
      // Mixin targets can require access transformations and are not public API.
      if (!/\/mixins?\//.test(file)) owners.set(file, project.module.split(":").pop());
    }
    for (const file of project.classpath) classpath.add(file);
  }
  execFileSync("javac", ["-d", work, path.join(root, "scripts/WebsiteDoclet.java")]);
  const args = ["-quiet", "-encoding", "UTF-8", "-protected", "-doclet", "WebsiteDoclet",
    "-docletpath", work, "-classpath", [...classpath].join(path.delimiter), ...owners.keys()];
  fs.writeFileSync(path.join(work, "args"), args.map(arg => JSON.stringify(arg)).join("\n"));
  const output = execFileSync("javadoc", ["@args"], {
    cwd: work, stdio: ["ignore", "pipe", "inherit"], maxBuffer: 128 * 1024 * 1024, encoding: "utf8"
  });
  const types = [];
  const generated = [];
  const packageDocs = new Map();
  let current;
  for (const row of output.trimEnd().split(/\r?\n/)) {
    const [kind, name, signature, value] = row.split("\t");
    if (kind === "SOURCE") {
      const module = owners.get(name);
      if (!module) throw new Error("Unknown source " + name);
      current = { module, pkg: signature, name: value.slice(signature.length + 1), members: [] };
      types.push(current);
      if (name.includes('/build/generated/')) generated.push(current);
      continue;
    }
    if (kind === "PACKAGE") {
      const payload = decodePayload(value);
      if (payload.doc) packageDocs.set(signature, payload);
      continue;
    }
    const payload = decodePayload(value);
    const doc = payload.doc || "";
    if (!current.kind) {
      Object.assign(current, { kind, signature, doc, summary: summaryOf(doc) });
      if (payload.tags) current.tags = payload.tags;
    } else {
      const member = { kind, name, signature, doc };
      if (payload.tags) member.tags = payload.tags;
      current.members.push(member);
    }
  }
  if (!types.length) throw new Error("No Java API found");
  for (const type of types) {
    if (type.kind !== "RECORD" || !Array.isArray(type.tags?.params)) continue;
    const byName = new Map(type.tags.params.map(param => [param.name, param.doc || ""]));
    for (const member of type.members) {
      if (member.kind === "RECORD_COMPONENT" && !member.doc) {
        member.doc = byName.get(member.name) || "";
      }
    }
  }
  // Code generators can emit methods in hash iteration order. Preserve authored
  // source order and enum ordinals, but stabilize generated method overloads.
  for (const type of generated) {
    const methods = type.members.filter(member => member.kind === 'METHOD');
    methods.sort((a, b) => a.name.localeCompare(b.name, 'en') || a.signature.localeCompare(b.signature, 'en'));
    let next = 0;
    type.members = type.members.map(member => member.kind === 'METHOD' ? methods[next++] : member);
  }
  const folder = path.join(root, "public/javadoc");
  fs.mkdirSync(folder, { recursive: true });
  types.sort((a,b) => a.name.localeCompare(b.name, "en") || a.pkg.localeCompare(b.pkg, "en"));
  const overview = [];
  const packages = Map.groupBy(types, t => t.module + "/" + t.pkg);
  const packageOverview = [];
  for (const [key, entries] of packages) {
    const [module, pkg] = key.split("/");
    const file = path.join(folder, module, pkg + ".json");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(entries));
    const packageInfo = packageDocs.get(pkg);
    if (packageInfo) {
      packageOverview.push({ module, pkg, doc: packageInfo.doc, summary: summaryOf(packageInfo.doc) });
    }
    for (const type of entries) {
      const names = [...new Set(type.members.map(m => m.name))];
      overview.push({ module, pkg, name: type.name, kind: type.kind, names, summary: type.summary || "" });
    }
  }
  const indexFile = path.join(folder, "index.json");
  if (fs.existsSync(indexFile)) {
    // Remove only obsolete package snapshots previously tracked by the index.
    for (const { module, pkg } of JSON.parse(fs.readFileSync(indexFile, "utf8"))) {
      if (!packages.has(module + "/" + pkg) && /^[\w-]+$/.test(module) && /^[\w.]+$/.test(pkg)) {
        fs.rmSync(path.join(folder, module, pkg + ".json"), { force: true });
      }
    }
  }
  fs.writeFileSync(indexFile, JSON.stringify(overview));
  packageOverview.sort((a, b) => a.module.localeCompare(b.module, "en") || a.pkg.localeCompare(b.pkg, "en"));
  fs.writeFileSync(path.join(folder, "packages.json"), JSON.stringify(packageOverview));
  console.log(types.length, "types,", packages.size, "module/package pairs,", types.reduce((n,t) => n + t.members.length, 0), "members");
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
