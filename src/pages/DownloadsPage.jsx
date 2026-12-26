import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Icon } from "../components/Icon.jsx";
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
  const [params] = useSearchParams();
  const requested = params.get("version");
  const unavailable = build && requested && requested !== version;
  const loading = !build && !failed;
  const docsBase = isZh ? "/docs/" : "/en/docs/";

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
      <header className="download-release" data-ink>
        <div className="container">
          <div className="release-info">
            <h1 id="downloads-title">{title}</h1>
            <p>{isZh ? <>将下载的 JAR 放入游戏目录下的 <code>mods</code> 文件夹。</>
              : <>Place the JAR in your Minecraft <code>mods</code> folder.</>}</p>
            <div className="release-version">
              {build ? (
                <label className="release-select">
                  <span aria-hidden="true">{version}</span>
                  {version === versions[0] && <span className="release-latest" aria-hidden="true">{isZh ? "最新" : "Latest"}</span>}
                  <Icon name="down" />
                  <select aria-label={isZh ? "选择 Nightly 版本" : "Select nightly build"}
                    value={version} onChange={event => selectVersion(event.target.value)}>
                    {versions.map((item, index) => (
                      <option key={item} value={item}>
                        {item}{index === 0 && (isZh ? " · 最新" : " · Latest")}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <span role="status">{failed
                  ? (isZh ? "无法获取 Nightly 版本列表" : "Could not load nightly builds")
                  : (isZh ? "正在获取 Nightly 版本…" : "Loading nightly builds…")}</span>
              )}
            </div>
            {unavailable && <p className="release-note" role="status">
              {isZh ? "链接中的版本已不可用，当前显示最新版本。" : "The linked build is unavailable. Showing the latest version."}
            </p>}
            <div className="download-actions">
              {build && <a className="btn btn-primary" href={build.jarUrl}>
                <Icon name="download" size={19} /> {isZh ? "下载 JAR" : "Download JAR"}
              </a>}
              {failed && <button type="button" className="btn btn-primary retry-btn"
                onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>
                <Icon name="replay" /> {isZh ? "重试" : "Retry"}
              </button>}
              {loading && <button type="button" className="btn btn-primary" disabled>
                <Icon name="download" /> {isZh ? "下载 JAR" : "Download JAR"}
              </button>}
              <a className="text-link" href={versionsUrl}>
                {isZh ? "所有 Nightly 版本" : "All nightly builds"} <Icon name="external" size={16} />
              </a>
              {build?.sourceUrl && <a className="text-link" href={build.sourceUrl}>
                {isZh ? "源码" : "Source"} <Icon name="external" size={16} />
              </a>}
            </div>
          </div>
          <dl className="release-requirements">
            <div><dt>Minecraft</dt><dd>{SITE_META.mcVersion}</dd></div>
            <div><dt>NeoForge</dt><dd>{SITE_META.neoVersion}+</dd></div>
            <div><dt>Java</dt><dd>{SITE_META.javaVersion}</dd></div>
          </dl>
        </div>
      </header>

      <section className="container dependency-setup" data-route-loading={loading || undefined} aria-labelledby="download-dependency-title">
        <div>
          <h2 id="download-dependency-title">{isZh ? "接入项目" : "Add as a dependency"}</h2>
          <p>{isZh ? "在构建文件中添加 KyCraft Nightly 仓库和 Lattice 依赖，然后重新加载项目。"
            : "Add the KyCraft Nightly repository and Lattice dependency to your build file, then reload the project."}</p>
          <Link className="text-link" to={docsBase + "getting-started/minimal-example"}>
            {isZh ? "查看最小示例" : "View minimal example"} <Icon name="arrow" />
          </Link>
        </div>
        {build ? <CodeTabs
          items={mavenSetupTabs(version)}
          queryKey="build-tool"
          ariaLabel={isZh ? "依赖配置示例" : "Dependency configuration examples"}
          isZh={isZh}
        /> : (
          <div className="dependency-placeholder" aria-busy={loading}>
            {loading ? <span>{isZh ? "正在准备依赖配置…" : "Preparing dependency examples…"}</span>
              : <Link className="text-link" to={docsBase + "getting-started/dependencies"}>
                {isZh ? "查看依赖与运行环境" : "Read dependency requirements"} <Icon name="arrow" />
              </Link>}
          </div>
        )}
      </section>
    </section>
  );
}
