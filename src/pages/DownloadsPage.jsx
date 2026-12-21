import { useEffect } from "react";
import { CodeTabs } from "../components/CodeTabs.jsx";
import { LATTICE_DOWNLOAD, MAVEN_SETUP_TABS } from "../data/downloads.mjs";
import { SITE_META } from "../data/site-content.mjs";

export function DownloadsPage({ lang }) {
  const isZh = lang === "zh";
  const title = isZh ? "下载 Lattice" : "Download Lattice";
  const build = LATTICE_DOWNLOAD;

  useEffect(() => {
    document.title = `${title} — Lattice`;
  }, [title]);

  return (
    <section className="downloads-page" aria-labelledby="downloads-title">
      <div className="container">
        <header className="page-heading">
          <h1 id="downloads-title">{title}</h1>
          <p className="section-sub">
            {isZh
              ? "从 KyCraft Maven 下载 Nightly JAR，或将 Lattice 添加为开发依赖。"
              : "Get the nightly JAR from KyCraft Maven or add Lattice as a development dependency."}
          </p>
        </header>

        <section className="download-release" aria-labelledby="download-build-title">
          <h2 id="download-build-title">Lattice Nightly</h2>
          <p><a href={build.sourceUrl}><code>{build.version}</code></a></p>
          <p className="section-sub">
            {isZh
              ? `将 JAR 放入 Minecraft ${SITE_META.mcVersion} 的 mods 目录。使用 NeoForge ${SITE_META.neoVersion} 或更新的兼容版本，以及 Java ${SITE_META.javaVersion}。`
              : `Put the JAR in the mods folder for Minecraft ${SITE_META.mcVersion}. Use NeoForge ${SITE_META.neoVersion} or a newer compatible version, and Java ${SITE_META.javaVersion}.`}
          </p>
          <div className="download-actions">
            <a className="btn btn-primary" href={build.jarUrl}>
              {isZh ? "下载 JAR" : "Download JAR"}
            </a>
            <a className="btn btn-secondary" href={build.versionsUrl}>
              {isZh ? "浏览所有 Nightly 版本" : "Browse all nightly versions"}
            </a>
          </div>
        </section>

        <section aria-labelledby="download-dependency-title">
          <h2 id="download-dependency-title">{isZh ? "作为项目依赖" : "Add as a dependency"}</h2>
          <CodeTabs
            items={MAVEN_SETUP_TABS}
            queryKey="build-tool"
            ariaLabel={isZh ? "依赖配置示例" : "Dependency configuration examples"}
            isZh={isZh}
          />
        </section>
      </div>
    </section>
  );
}
