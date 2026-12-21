import { useEffect } from "react";
import { CodeTabs } from "../components/CodeTabs.jsx";
import { LATTICE_DOWNLOAD, MAVEN_SETUP_TABS } from "../data/downloads.mjs";
import { SITE_META } from "../data/site-content.mjs";

export function DownloadsPage({ lang }) {
  const isZh = lang === "zh";
  const title = isZh ? "下载 Lattice" : "Download Lattice";
  const build = LATTICE_DOWNLOAD;

  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <section className="downloads-page" aria-labelledby="downloads-title">
      <header className="download-release">
        <div className="container">
          <div className="release-info">
            <a className="release-version" href={build.sourceUrl}>
              {build.version} <span aria-hidden="true">↗</span>
            </a>
            <h1 id="downloads-title">{title}</h1>
            <p>{isZh ? <>将下载的 JAR 放入游戏目录下的 <code>mods</code> 文件夹。</>
              : <>Place the JAR in your Minecraft <code>mods</code> folder.</>}</p>
            <div className="download-actions">
              <a className="btn btn-primary" href={build.jarUrl}>
                <svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none" aria-hidden="true">
                  <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
                </svg>
                {isZh ? "下载 JAR" : "Download JAR"}
              </a>
              <a href={build.versionsUrl}>{isZh ? "所有 Nightly 版本" : "All nightly builds"} <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          <dl className="release-requirements">
            <div><dt>Minecraft</dt><dd>{SITE_META.mcVersion}</dd></div>
            <div><dt>NeoForge</dt><dd>{SITE_META.neoVersion}+</dd></div>
            <div><dt>Java</dt><dd>{SITE_META.javaVersion}</dd></div>
          </dl>
        </div>
      </header>

      <section className="container dependency-setup" aria-labelledby="download-dependency-title">
        <div>
          <h2 id="download-dependency-title">{isZh ? "接入项目" : "Add as a dependency"}</h2>
          <p>{isZh ? "在构建文件中添加 KyCraft Nightly 仓库和 Lattice 依赖，然后重新加载项目。"
            : "Add the KyCraft Nightly repository and Lattice dependency to your build file, then reload the project."}</p>
          <a href={isZh ? "/docs/getting-started/minimal-example" : "/en/docs/getting-started/minimal-example"}>
            {isZh ? "查看最小示例" : "View minimal example"} <span aria-hidden="true">→</span>
          </a>
        </div>
        <CodeTabs
          items={MAVEN_SETUP_TABS}
          queryKey="build-tool"
          ariaLabel={isZh ? "依赖配置示例" : "Dependency configuration examples"}
          isZh={isZh}
        />
      </section>
    </section>
  );
}
