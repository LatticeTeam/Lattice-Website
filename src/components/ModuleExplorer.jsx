import { useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQueryChoice } from "../hooks/useQueryChoice.js";
import { MODULES_CATALOG } from "../data/site-content.mjs";
import { FilterSearch } from "./FilterSearch.jsx";
import { Icon } from "./Icon.jsx";

const categories = [
  { id: "core", zh: "核心与 DI", en: "Core & DI" },
  { id: "rendering", zh: "渲染与 Shader", en: "Rendering & shaders" },
  { id: "modelling", zh: "模型与物理", en: "Modelling & physics" },
  { id: "data", zh: "数据驱动与脚本", en: "Data & scripting" },
  { id: "ecosystem", zh: "Create / UI / 光影兼容", en: "Create / UI / Iris" },
  { id: "tooling", zh: "Gradle 与代码生成", en: "Tooling & codegen" }
];
const all = { id: "all", zh: "全部模块", en: "All modules" };

export function ModuleExplorer({ lang, embedded = false }) {
  const isZh = lang === "zh";
  const directoryRef = useRef(null);
  const Heading = embedded ? "h3" : "h2";
  const prefix = isZh ? "" : "/en";
  const [params, setParams] = useSearchParams();
  const query = embedded ? "" : params.get("q") || "";
  const filters = embedded ? categories : [all, ...categories];
  const [filter, setFilter] = useQueryChoice("category", filters.map(category => category.id));
  const term = query.trim().toLowerCase();
  const matches = MODULES_CATALOG.filter(item =>
    !term || [item.coord, item.side, item.zh, item.en].some(text => text.toLowerCase().includes(term))
  );
  const groups = categories.filter(category => filter === "all" || category.id === filter).map(category => ({
    ...category,
    modules: matches.filter(item => filter === "all" ? item.categories[0] === category.id : item.categories.includes(category.id))
  })).filter(group => group.modules.length);
  const filterLabel = isZh ? "按功能筛选模块" : "Filter modules by function";

  function count(category) {
    if (category.id === "all") return matches.length;
    return matches.filter(item => item.categories.includes(category.id)).length;
  }

  function chooseCategory(id) {
    const directory = directoryRef.current;
    if (directory.getBoundingClientRect().top < 0) directory.scrollIntoView({ block: "start" });
    setFilter(id);
  }

  const total = count({ id: filter });
  return (
    <div className="module-directory" ref={directoryRef}>
      <div className="module-filters">
        {!embedded && (
          <FilterSearch label={isZh ? "搜索模块" : "Search modules"}
            placeholder={isZh ? "搜索模块…" : "Search modules…"} />
        )}
        <div className="filter-bar" role="group" aria-label={filterLabel}>
          {filters.map(category => (
            <button key={category.id} type="button" className="filter-pill"
              aria-pressed={filter === category.id} onClick={() => chooseCategory(category.id)}>
              {category[lang]} <span>{count(category)}</span>
            </button>
          ))}
        </div>
        <select className="select-control" aria-label={filterLabel} name="category" value={filter}
          onChange={event => chooseCategory(event.target.value)}>
          {filters.map(category => (
            <option key={category.id} value={category.id}>{category[lang]} ({count(category)})</option>
          ))}
        </select>
        <p className="visually-hidden" role="status">
          {isZh ? `显示 ${total} 个模块` : `Showing ${total} modules`}
        </p>
      </div>
      <div className="module-groups">
        {!groups.length && (
          <div className="module-empty">
            <Heading>{isZh ? "没有符合条件的模块" : "No matching modules"}</Heading>
            <button type="button" className="text-link" onClick={() => setParams({}, { replace: true })}>
              <Icon name="replay" />{isZh ? "清除筛选" : "Clear filters"}
            </button>
          </div>
        )}
        {groups.map(group => (
          <section key={group.id} aria-labelledby={`modules-${group.id}`}>
            <Heading id={`modules-${group.id}`}>{group[lang]} <span>{group.modules.length}</span></Heading>
            <div className="modules-grid">
              {group.modules.map(item => (
                <Link key={item.coord} className="module-card" to={prefix + "/docs/" + item.docSlug}>
                  <strong translate="no" className="module-coord">{item.coord}</strong>
                  <span className="module-side-badge" translate="no">{item.side}</span>
                  <p className="module-desc">{item[lang]}</p>
                  <Icon name="arrow" />
                </Link>
              ))}
            </div>
          </section>
        ))}
        {embedded && <Link className="text-link" to={prefix + "/modules"}>
          {isZh ? `查看全部 ${MODULES_CATALOG.length} 个模块` : `Explore all ${MODULES_CATALOG.length} modules`}
          <Icon name="arrow" />
        </Link>}
      </div>
    </div>
  );
}
