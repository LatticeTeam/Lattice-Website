import { useEffect, useMemo } from "react";
import { ArchitectureFlow } from "../components/ArchitectureFlow.jsx";
import { DemoGallery } from "../components/DemoGallery.jsx";
import { CodeTabs } from "../components/CodeTabs.jsx";
import { ModStarter } from "../components/ModStarter.jsx";
import { ShowcaseBackground } from "../components/ShowcaseBackground.jsx";
import { ModuleExplorer } from "../components/ModuleExplorer.jsx";
import { HERO_CODE_TABS, PILLARS, SITE_META } from "../data/site-content.mjs";
import navData from "../generated/nav-data.json";
import { Link } from "react-router-dom";
import { useSectionReveal } from "../hooks/useSectionReveal.js";
import { Icon } from "../components/Icon.jsx";

export function HomePage({ lang }) {
  const isZh = lang === "zh";
  useSectionReveal();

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

  return (
    <>
      <section className="hero" data-ink aria-labelledby="hero-heading">
        <ShowcaseBackground lang={lang}>
          <div className="container hero-content">
            <h1 id="hero-heading">
              <picture>
                <source media="(prefers-reduced-motion: reduce)" srcSet="/lattice.svg" width="690" height="160" />
                <img src="/lattice-humanist-reveal.svg" width="718" height="188" alt="Lattice" fetchPriority="high" />
              </picture>
            </h1>
            <p className="hero-lead">
              {isZh ? `面向 Minecraft ${SITE_META.mcVersion} 的 NeoForge 模组开发库。`
                : `A modding library for Minecraft ${SITE_META.mcVersion} on NeoForge.`}
              <span>{isZh ? "从方块注册到骨骼动画、实时光照与物理模拟。" : "Register blocks, animate models and bring scenes to life with real-time lighting and physics."}</span>
            </p>
            <div className="hero-cta-group">
              <Link className="btn btn-primary" to={docsBase + "/getting-started/minimal-example"}>
                {isZh ? "快速开始" : "Get started"} <Icon name="arrow" />
              </Link>
              <Link className="btn btn-secondary" to={docsBase + "/README"}>
                <Icon name="book" /> {isZh ? "阅读文档" : "Read docs"}
              </Link>
              <Link className="btn btn-download" to={downloadsPath}>
                <Icon name="download" /> {isZh ? "下载" : "Download"}
              </Link>
            </div>
          </div>
        </ShowcaseBackground>
      </section>

      <DemoGallery lang={lang} />

      <section className="home-section home-code" aria-labelledby="code-heading">
        <div className="container">
          <header className="section-head" data-reveal>
            <h2 id="code-heading">{isZh ? "代码示例" : "Code examples"}</h2>
            <p className="section-sub">{isZh
              ? "注册信号灯、移动场景光源，或用 JavaScript 编写全屏着色器。"
              : "Register a signal lamp, move a light in a scene, or write a fullscreen shader in JavaScript."}</p>
            <Link className="text-link" to="#starter">{isZh ? "生成项目配置" : "Configure your mod"} <Icon name="arrow" /></Link>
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
          <header className="section-head" data-reveal>
            <h2 id="pillars-heading">{isZh ? "能用它做什么" : "What you can build"}</h2>
          </header>

          <div className="pillars-grid">
            {pillars.map(p => (
              <article key={p.id} className="pillar-card" data-reveal>
                <Icon name={p.icon} size={26} />
                <h3>
                  <Link to={docsBase + "/" + p.docSlug}>
                    {p.title} <Icon name="arrow" />
                  </Link>
                </h3>
                <p>{p.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section" aria-labelledby="arch-heading">
        <div className="container">
          <header className="section-head" data-reveal>
            <h2 id="arch-heading">{isZh ? "一帧是如何渲染的" : "How a frame is drawn"}</h2>
          </header>

          <ArchitectureFlow lang={lang} />
        </div>
      </section>

      <section id="starter" className="home-section" tabIndex={-1} aria-labelledby="starter-heading">
        <div className="container">
          <header className="section-head" data-reveal>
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

      <section className="home-section module-section" id="modules" aria-labelledby="ecosystem-heading">
        <div className="container">
          <header className="section-head" data-reveal>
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
          <img data-reveal src="/docs-data/assets/guides/images/world-lights/train-on.jpg" alt={isZh ? "开启场景光源的列车车厢" : "A train carriage with world-space lights"}
            width="1120" height="630" loading="lazy" />
          <div className="consumer-card" data-reveal>
            <h2 id="evidence-heading">{isZh ? "跨越 KuaYue" : "KuaYue"}</h2>
            <p>{isZh
              ? "跨越用 Lattice 注册方块和网络消息，通过 Create 接入轨道与转向架。开发者可以热重载资源包里的轨道配置，也可以根据模型和方块尺寸预览蓝图。"
              : "KuaYue registers blocks and network messages with Lattice, then adds tracks and bogeys through Create. Developers can reload track definitions from resource packs and preview blueprints using model and block dimensions."}</p>
            <Link className="text-link" to={docsBase + "/meta/users"}>
              {isZh ? "看跨越怎么接入" : "See how KuaYue uses Lattice"} <Icon name="arrow" />
            </Link>
          </div>
        </div>
      </section>

      <section className="home-section docs-portal" aria-labelledby="docs-portal-heading">
        <div className="container">
          <header className="section-head" data-reveal>
            <h2 id="docs-portal-heading">{isZh ? "文档" : "Docs"}</h2>
            <p className="section-sub">
              {isZh
                ? `${docStats.total} 篇，中英双语。按 / 搜索，或在同一篇文档里切换语言。`
                : `${docStats.total} pages in Chinese and English. Press / to search, or switch languages on any page.`}
            </p>
          </header>

          <div className="docs-entry-grid">
            {docsEntries.map(entry => (
              <Link key={entry.slug} data-reveal className="docs-entry-card" to={docsBase + "/" + entry.slug}>
                <h3>{entry.title}</h3>
                <span className="docs-entry-count">{entry.count || "API"}</span>
                <p>{entry.desc}</p>
                <Icon name="arrow" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
