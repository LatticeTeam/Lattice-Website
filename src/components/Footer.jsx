import { Link } from "react-router-dom";
import { SITE_META } from "../data/site-content.mjs";
import { Icon } from "./Icon.jsx";

export function Footer({ lang }) {
  const isZh = lang === "zh";
  const prefix = isZh ? "" : "/en";
  const groups = [
    {
      heading: isZh ? "开发文档" : "Documentation",
      links: [
        ["/docs/getting-started/README", "快速入门", "Getting started"],
        ["/docs/guides/README", "使用指南", "Guides"],
        ["/docs/reference/README", "Javadoc", "Javadoc"],
        ["/docs/explanation/README", "原理与设计", "How it works"],
        ["/docs/meta/migration", "迁移到 Lattice", "Migrate to Lattice"]
      ]
    },
    {
      heading: isZh ? "探索 Lattice" : "Explore Lattice",
      links: [
        ["/showcase", "能力展示", "Showcase"],
        ["/modules", "模块生态", "Modules"],
        ["/docs/guides/nebula-demo", "Nebula 4K60 演示", "Nebula 4K60 demo"],
        ["/docs/guides/world-lights", "世界空间光源", "World-space lights"],
        ["/docs/meta/users", "跨越 KuaYue", "KuaYue"]
      ]
    },
    {
      heading: isZh ? "项目" : "Project",
      links: [
        ["/downloads", "下载 Nightly", "Download nightly"],
        ["/docs/meta/compatibility", "版本兼容性", "Compatibility"],
        ["/docs/meta/licensing", "许可证与再分发", "Licensing"],
        [SITE_META.repoUrl, "GitHub 仓库", "GitHub repository"],
        [SITE_META.docsRepoUrl, "文档仓库", "Docs repository"]
      ]
    }
  ];

  return (
    <footer id="app-footer" className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link to={prefix || "/"}>
              <img className="wordmark" src="/lattice.svg" alt="Lattice" width="104" height="24" />
            </Link>
            <p>{isZh
              ? "为 Minecraft 模组开发提供实时渲染、骨骼动画、物理模拟与 Create 集成。"
              : "Rendering, skeletal animation, physics and Create integration for Minecraft mods."}</p>
          </div>
          {groups.map(({ heading, links }) => (
            <div className="footer-col" key={heading}>
              <h2>{heading}</h2>
              <ul>
                {links.map(([url, zh, en]) => (
                  <li key={url}>
                    {url.startsWith("/") ? <Link to={prefix + url}>{isZh ? zh : en}</Link> : (
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        {isZh ? zh : en}<Icon name="external" size={13} />
                        <span className="visually-hidden">{isZh ? "（在新标签页打开）" : " (opens in a new tab)"}</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <span>{isZh
            ? "Lattice 与 JNI 桥接代码采用 MIT 许可。Box3D 和 Caliko 各自保留独立的 MIT 许可。"
            : "Lattice and its JNI bridge use the MIT License. Box3D and Caliko retain their own MIT licenses."}</span>
          <button type="button" onClick={() => {
            document.getElementById("main-content")?.focus({ preventScroll: true });
            window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
          }}>
            {isZh ? "回到顶部" : "Back to top"}<Icon name="up" size={16} />
          </button>
        </div>
      </div>
    </footer>
  );
}
