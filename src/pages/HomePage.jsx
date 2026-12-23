import { useEffect, useMemo } from "react";
import { ArchitectureFlow } from "../components/ArchitectureFlow.jsx";
import { DemoGallery } from "../components/DemoGallery.jsx";
import { CodeTabs } from "../components/CodeTabs.jsx";
import { ModStarter } from "../components/ModStarter.jsx";
import { ShowcaseBackground } from "../components/ShowcaseBackground.jsx";
import { ModuleExplorer } from "../components/ModuleExplorer.jsx";
import { HERO_CODE_TABS, PILLARS } from "../data/site-content.mjs";
import navData from "../generated/nav-data.json";
import { useViewNavigate } from "../hooks/useViewNavigate.js";

export function HomePage({ lang }) {
  const isZh = lang === "zh";
  const viewNavigate = useViewNavigate();

  useEffect(() => {
    document.title = isZh
      ? "Lattice | Minecraft 1.21.1 NeoForge 模组开发库"
      : "Lattice | Modding library for Minecraft 1.21.1 NeoForge";
  }, [isZh]);

  const downloadsPath = isZh ? "/downloads" : "/en/downloads";
  const docsBase = isZh ? "/docs" : "/en/docs";
  const docStats = navData.stats;
  const pillars = PILLARS[lang];

  const heroTabItems = useMemo(
    () =>
      HERO_CODE_TABS.map((t) => ({
        id: t.id,
        label: t.label[lang],
        lang: t.lang,
        filename: t.filename,
        code: t.code
      })),
    [lang]
  );

  const docsEntries = isZh
    ? [
        { title: "入门", count: `${docStats.gettingStarted} 篇`, desc: "准备开发环境，用 Gradle 接入 Lattice，跑起来一个最小模组。", slug: "getting-started/README" },
        { title: "使用指南", count: `${docStats.guides} 篇`, desc: "跟着示例加光源、显示蓝图、接入 Proxy 或制作 Create 车厢。也可以试试 Nebula 4K60 演示。", slug: "guides/README" },
        { title: "Javadoc", desc: "按模块和包浏览 Java 类型，查询构造器、字段、方法签名和源码注释。", slug: "reference/README" },
        { title: "实现原理", count: `${docStats.explanation} 篇`, desc: "看游戏线程、动画和渲染怎么配合，以及 Proxy 如何接入模型。", slug: "explanation/README" },
        { title: "项目说明", count: `${docStats.meta} 篇`, desc: "查版本兼容性、许可证、已知限制、测试结果和 KuaYue 的接入方式。", slug: "meta/README" }
      ]
    : [
        { title: "Getting started", count: `${docStats.gettingStarted} pages`, desc: "Set up your tools, add Lattice in Gradle, and run a minimal mod.", slug: "getting-started/README" },
        { title: "Guides", count: `${docStats.guides} pages`, desc: "Add lights, display blueprints, use Proxy, or build a Create carriage. You can also try the Nebula 4K60 demo.", slug: "guides/README" },
        { title: "Javadoc", desc: "Browse Java types by module and package. Look up constructors, fields, methods and source comments.", slug: "reference/README" },
        { title: "How it works", count: `${docStats.explanation} pages`, desc: "See how the game thread, animation, and rendering work together, and how Proxy connects models to the game.", slug: "explanation/README" },
        { title: "Project notes", count: `${docStats.meta} pages`, desc: "Check compatible versions, licenses, known limits, test results, and how KuaYue uses the library.", slug: "meta/README" }
      ];

  const onNavClick = (event, to) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    viewNavigate(to);
  };

  return (
    <>
      <section className="hero" aria-labelledby="hero-heading">
        <ShowcaseBackground lang={lang}>
          <div className="container hero-content">
            <h1 id="hero-heading">
              <picture>
                <source media="(prefers-reduced-motion: reduce)" srcSet="/lattice.svg" width="690" height="160" />
                <img src="/lattice-humanist-reveal.svg" width="718" height="188" alt="Lattice" fetchPriority="high" />
              </picture>
            </h1>
            <p className="hero-lead">
              {isZh ? "面向 Minecraft 1.21.1 的 NeoForge 模组开发库。" : "A modding library for Minecraft 1.21.1 on NeoForge."}
              <span>{isZh ? "从方块注册到骨骼动画、实时光照与物理模拟。" : "Register blocks, animate models and build scenes with real-time lighting and physics."}</span>
            </p>
            <div className="hero-cta-group">
              <a
                className="btn btn-primary"
                href={`${docsBase}/getting-started/minimal-example`}
                onClick={(e) => onNavClick(e, `${docsBase}/getting-started/minimal-example`)}
              >
                {isZh ? "快速开始" : "Get started"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7" /></svg>
              </a>
              <a className="btn btn-secondary" href={`${docsBase}/README`} onClick={(e) => onNavClick(e, `${docsBase}/README`)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14" /></svg>
                {isZh ? "阅读文档" : "Read the docs"}
              </a>
              <a className="btn gradle-link" href={downloadsPath} onClick={(e) => onNavClick(e, downloadsPath)}>{isZh ? "下载" : "Download"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3v17m-7-7 7 7 7-7" /></svg></a>
            </div>
          </div>
        </ShowcaseBackground>
      </section>

      <DemoGallery lang={lang} />

      <section className="home-section home-code" aria-labelledby="code-heading">
        <div className="container">
          <header className="section-head">
            <h2 id="code-heading">{isZh ? "代码示例" : "Code examples"}</h2>
          </header>
          <CodeTabs
            queryKey="example"
            items={heroTabItems}
            ariaLabel={isZh ? "Lattice 代码示例切换" : "Lattice code examples"}
            isZh={isZh}
          />
        </div>
      </section>

      <section className="home-section capabilities" aria-labelledby="pillars-heading">
        <div className="container">
          <header className="section-head">
            <h2 id="pillars-heading">{isZh ? "能用它做什么" : "What you can build"}</h2>
          </header>

          <div className="pillars-grid">
            {pillars.map((p) => {
              const href = `${docsBase}/${p.docSlug}`;
              return (
                <article key={p.id} className="pillar-card">
                  <h3>{p.title}</h3>
                  <p className="muted">{p.body}</p>
                  <a
                    className="pillar-link"
                    href={href}
                    aria-label={isZh ? `${p.linkText}：${p.title}` : `${p.linkText}: ${p.title}`}
                    onClick={(e) => onNavClick(e, href)}
                  >
                    {p.linkText} <span aria-hidden="true">→</span>
                  </a>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="home-section" aria-labelledby="arch-heading">
        <div className="container">
          <header className="section-head">
            <h2 id="arch-heading">{isZh ? "一帧是如何渲染的" : "How a frame is drawn"}</h2>
          </header>

          <ArchitectureFlow lang={lang} />
        </div>
      </section>

      <section id="starter" className="home-section" tabIndex={-1} aria-labelledby="starter-heading">
        <div className="container">
          <header className="section-head">
            <h2 id="starter-heading">{isZh ? "快速接入" : "Get started"}</h2>
            <p className="section-sub">
              {isZh
                ? "填写模组信息，选择接入方式和功能，实时预览 Gradle 配置与 Java 入口类。"
                : "Choose how to add Lattice and preview the Gradle files and Java entry point as you edit."}
            </p>
          </header>

          <ModStarter lang={lang} />
        </div>
      </section>

      <section className="home-section module-section" aria-labelledby="ecosystem-heading">
        <div className="container">
          <header className="section-head">
            <h2 id="ecosystem-heading">{isZh ? "模块" : "Modules"}</h2>
            <p className="section-sub">
              {isZh
                ? "按功能查找模块和接入文档。纯 Java 模块可独立测试，发布时合并到同一个 JAR。"
                : "Browse modules by function. Pure Java modules can be tested separately and ship in a single JAR."}
            </p>
          </header>

          <ModuleExplorer lang={lang} embedded />
        </div>
      </section>

      <section className="home-section case-study" aria-labelledby="evidence-heading">
        <div className="container">
          <header className="section-head">
            <h2 id="evidence-heading">{isZh ? "使用案例" : "In the wild"}</h2>
          </header>

          <article className="consumer-card">
            <h3>KuaYue（跨越）</h3>
            <ul className="arch-inspector-list">
              <li>{isZh ? "注册方块和网络消息，分别加载客户端和服务端组件。" : "Registers blocks and network messages and loads client and server components separately."}</li>
              <li>{isZh ? "从资源包读取轨道配置，支持热重载。" : "Loads track definitions from resource packs with hot reload support."}</li>
              <li>{isZh ? "通过 Create 铁路接口添加轨道和转向架。" : "Adds tracks and bogeys through Create’s railway APIs."}</li>
              <li>{isZh ? "用模型和方块尺寸数据绘制蓝图预览。" : "Uses model and block dimensions to draw blueprint previews."}</li>
            </ul>
            <p style={{ marginBlockStart: "1.15rem" }}>
              <a className="pillar-link" href={`${docsBase}/meta/users`} onClick={(e) => onNavClick(e, `${docsBase}/meta/users`)}>
                {isZh ? "看跨越怎么接入" : "See how KuaYue uses it"} <span aria-hidden="true">→</span>
              </a>
            </p>
          </article>
        </div>
      </section>

      <section className="home-section" aria-labelledby="docs-portal-heading">
        <div className="container">
          <header className="section-head">
            <h2 id="docs-portal-heading">{isZh ? "文档" : "Docs"}</h2>
            <p className="section-sub">
              {isZh
                ? `${docStats.total} 篇，中英双语。按 / 搜索，或在同一篇文档里切换语言。`
                : `${docStats.total} pages in Chinese and English. Press / to search, or switch languages on any page.`}
            </p>
          </header>

          <div className="docs-entry-grid">
            {docsEntries.map((d) => {
              const href = `${docsBase}/${d.slug}`;
              return (
                <a key={d.slug} className="docs-entry-card" href={href} onClick={(e) => onNavClick(e, href)}>
                  <h3>{d.title}</h3>
                  {d.count && <span className="docs-entry-count">{d.count}</span>}
                  <p className="muted" style={{ fontSize: "0.9rem" }}>
                    {d.desc}
                  </p>
                </a>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
