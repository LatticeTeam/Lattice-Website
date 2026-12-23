import { useEffect, useState } from "react";
import { CodeTabs } from "../components/CodeTabs.jsx";
import { downloadFor, loadVersions, mavenSetupTabs, versionsUrl } from "../data/downloads.mjs";
import { useQueryChoice } from "../hooks/useQueryChoice.js";
import { SITE_META } from "../data/site-content.mjs";

export function DownloadsPage({ lang }) {
  const isZh = lang === "zh";
  const title = isZh ? "下载 Lattice" : "Download Lattice";
  const [versions, setVersions] = useState([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [version, selectVersion] = useQueryChoice("version", versions);
  const build = version && downloadFor(version);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let active = true;
    loadVersions(controller.signal)
      .then((items) => { if (active) setVersions(items); })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);

  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <section className="downloads-page" aria-labelledby="downloads-title">
      <header className="download-release">
        <div className="container">
          <div className="release-info">
            <div className="release-version">
              {build ? (
                <>
                  <select aria-label={isZh ? "选择 Nightly 版本" : "Select nightly build"}
                    value={version} onChange={(event) => selectVersion(event.target.value)}>
                    {versions.map((item, index) => (
                      <option key={item} value={item}>
                        {item}{index === 0 && (isZh ? " · 最新" : " · Latest")}
                      </option>
                    ))}
                  </select>
                  {build.sourceUrl && (
                    <a href={build.sourceUrl}>
                      {isZh ? "源码" : "Source"} <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </>
              ) : failed ? (
                <>
                  <span>{isZh ? "无法获取版本列表" : "Could not load builds"}</span>
                  <button type="button" className="retry-btn" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>
                    {isZh ? "重试" : "Retry"}
                  </button>
                </>
              ) : (
                <span>{isZh ? "正在获取 Nightly 版本…" : "Loading nightly builds…"}</span>
              )}
            </div>
            <p className="visually-hidden" role="status">
              {build
                ? ""
                : failed
                  ? (isZh ? "无法获取版本列表" : "Could not load builds")
                  : (isZh ? "正在获取 Nightly 版本…" : "Loading nightly builds…")}
            </p>
            <h1 id="downloads-title">{title}</h1>
            <p>{isZh ? <>将下载的 JAR 放入游戏目录下的 <code>mods</code> 文件夹。</>
              : <>Place the JAR in your Minecraft <code>mods</code> folder.</>}</p>
            <div className="download-actions">
              {build && <a className="btn btn-primary" href={build.jarUrl}>
                <svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none" aria-hidden="true">
                  <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
                </svg>
                {isZh ? "下载 JAR" : "Download JAR"}
              </a>}
              <a href={versionsUrl}>{isZh ? "所有 Nightly 版本" : "All nightly builds"} <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          <dl className="release-requirements">
            <div><dt>Minecraft</dt><dd>{SITE_META.mcVersion}</dd></div>
            <div><dt>NeoForge</dt><dd>{SITE_META.neoVersion}+</dd></div>
            <div><dt>Java</dt><dd>{SITE_META.javaVersion}</dd></div>
          </dl>
        </div>
      </header>

      {build && <section className="container dependency-setup" aria-labelledby="download-dependency-title">
        <div>
          <h2 id="download-dependency-title">{isZh ? "接入项目" : "Add as a dependency"}</h2>
          <p>{isZh ? "在构建文件中添加 KyCraft Nightly 仓库和 Lattice 依赖，然后重新加载项目。"
            : "Add the KyCraft Nightly repository and Lattice dependency to your build file, then reload the project."}</p>
          <a href={isZh ? "/docs/getting-started/minimal-example" : "/en/docs/getting-started/minimal-example"}>
            {isZh ? "查看最小示例" : "View minimal example"} <span aria-hidden="true">→</span>
          </a>
        </div>
        <CodeTabs
          items={mavenSetupTabs(version)}
          queryKey="build-tool"
          ariaLabel={isZh ? "依赖配置示例" : "Dependency configuration examples"}
          isZh={isZh}
        />
      </section>}
    </section>
  );
}
