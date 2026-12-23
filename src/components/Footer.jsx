import { Link } from "react-router-dom";
import { SITE_META } from "../data/site-content.mjs";
import { useViewNavigate } from "../hooks/useViewNavigate.js";

export function Footer({ lang }) {
  const isZh = lang === "zh";
  const viewNavigate = useViewNavigate();
  const docsBase = isZh ? "/docs" : "/en/docs";
  const modulesPath = isZh ? "/modules" : "/en/modules";

  const onNav = (e, to) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    viewNavigate(to);
  };

  return (
    <footer id="app-footer" className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col">
            <h2><img className="wordmark" src="/lattice.svg" alt="Lattice" width="104" height="24" /></h2>
            <p>
              {isZh
                ? `面向 Minecraft ${SITE_META.mcVersion} / NeoForge 的渲染、骨骼动画、物理、数据驱动与 Create 集成基础库。`
                : `Rendering, skeletal animation, physics, data-driven content, and Create 6 integration for Minecraft ${SITE_META.mcVersion} on NeoForge.`}
            </p>
          </div>

          <div className="footer-col">
            <h2>{isZh ? "文档中心" : "Documentation"}</h2>
            <ul>
              <li>
                <a href={`${docsBase}/getting-started/README`} onClick={(e) => onNav(e, `${docsBase}/getting-started/README`)}>
                  {isZh ? "快速入门" : "Getting Started"}
                </a>
              </li>
              <li>
                <a href={`${docsBase}/guides/README`} onClick={(e) => onNav(e, `${docsBase}/guides/README`)}>
                  {isZh ? "任务指南" : "Guides"}
                </a>
              </li>
              <li>
                <a href={`${docsBase}/reference/README`} onClick={(e) => onNav(e, `${docsBase}/reference/README`)}>
                  Javadoc
                </a>
              </li>
              <li>
                <a href={`${docsBase}/explanation/README`} onClick={(e) => onNav(e, `${docsBase}/explanation/README`)}>
                  {isZh ? "原理与设计" : "Explanations"}
                </a>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h2>{isZh ? "核心生态" : "Ecosystem"}</h2>
            <ul>
              <li><Link to={isZh ? "/showcase" : "/en/showcase"}>{isZh ? "能力展示" : "Showcase"}</Link></li>
              <li>
                <a href={modulesPath} onClick={(e) => onNav(e, modulesPath)}>
                  {isZh ? "18+ 模块架构" : "18+ Module Stack"}
                </a>
              </li>
              <li>
                <a href={`${docsBase}/guides/nebula-demo`} onClick={(e) => onNav(e, `${docsBase}/guides/nebula-demo`)}>
                  {isZh ? "Nebula 4K60 演示" : "Nebula 4K60 Demo"}
                </a>
              </li>
              <li>
                <a href={`${docsBase}/guides/world-lights`} onClick={(e) => onNav(e, `${docsBase}/guides/world-lights`)}>
                  {isZh ? "世界空间光源" : "World-Space Lights"}
                </a>
              </li>
              <li>
                <a href={`${docsBase}/meta/users`} onClick={(e) => onNav(e, `${docsBase}/meta/users`)}>
                  {isZh ? "使用方（KuaYue）" : "Consumers (KuaYue)"}
                </a>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h2>{isZh ? "仓库与授权" : "Project & Legal"}</h2>
            <ul>
              <li>
                <a href={SITE_META.repoUrl} target="_blank" rel="noopener noreferrer">
                  Lattice on GitHub <span aria-hidden="true">↗</span>
                  <span className="visually-hidden">{isZh ? "（在新标签页打开）" : "(opens in a new tab)"}</span>
                </a>
              </li>
              <li>
                <a href={SITE_META.docsRepoUrl} target="_blank" rel="noopener noreferrer">
                  {isZh ? "GitHub 上的文档" : "Documentation on GitHub"} <span aria-hidden="true">↗</span>
                  <span className="visually-hidden">{isZh ? "（在新标签页打开）" : "(opens in a new tab)"}</span>
                </a>
              </li>
              <li>
                <Link to={`${docsBase}/meta/migration`}>{isZh ? "迁移到 Lattice" : "Migrate to Lattice"}</Link>
              </li>
              <li>
                <a href={`${docsBase}/meta/compatibility`} onClick={(e) => onNav(e, `${docsBase}/meta/compatibility`)}>
                  {isZh ? "版本兼容矩阵" : "Compatibility Matrix"}
                </a>
              </li>
              <li>
                <a href={`${docsBase}/meta/licensing`} onClick={(e) => onNav(e, `${docsBase}/meta/licensing`)}>
                  {isZh ? "许可证与再分发" : "Licensing & Redistribution"}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            {isZh
              ? "Lattice 与 JNI 桥接代码采用 MIT 许可。Box3D 和 Caliko 各自保留独立的 MIT 许可。"
              : "Lattice and its JNI bridge use the MIT License. Box3D and Caliko retain their own MIT licenses."}
          </span>
        </div>
      </div>
    </footer>
  );
}
