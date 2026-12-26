import { useEffect } from "react";
import { ModuleExplorer } from "../components/ModuleExplorer.jsx";

export function ModulesPage({ lang }) {
  const isZh = lang === "zh";

  useEffect(() => {
    document.title = isZh ? "模块生态 — Lattice" : "Modules & Ecosystem — Lattice";
  }, [isZh]);

  return (
    <section className="modules-page" aria-labelledby="modules-page-title">
      <div className="container">
        <header className="page-heading">
          <h1 id="modules-page-title">
            {isZh ? "Lattice 模块" : "Lattice modules"}
          </h1>
          <p className="section-sub">
            {isZh
              ? "按名称或功能查找模块，查看运行环境与接入文档。"
              : "Find modules by name or feature and check their runtime and integration guides."}
          </p>
        </header>

        <ModuleExplorer lang={lang} />
      </div>
    </section>
  );
}
