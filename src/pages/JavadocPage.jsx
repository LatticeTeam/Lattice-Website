import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { FilterSearch } from "../components/FilterSearch.jsx";
import { Icon } from "../components/Icon.jsx";
import { PageOutline } from "../components/PageOutline.jsx";
import { useMediaQuery } from "../hooks/useMediaQuery.js";
import { screenQuery } from "../styles/breakpoints.mjs";

const TypeIndex = createContext(null);

const PAGE_SIZE = 40;
const kinds = {
  CLASS: "class",
  RECORD: "record",
  INTERFACE: "interface",
  ENUM: "enum",
  ANNOTATION_TYPE: "@interface"
};
const groups = [
  ["RECORD_COMPONENT", "记录组件", "Record Components"],
  ["ENUM_CONSTANT", "枚举常量", "Enum Constants"],
  ["FIELD", "字段", "Fields"],
  ["CONSTRUCTOR", "构造器", "Constructors"],
  ["METHOD", "方法", "Methods"]
];
const noteLabels = {
  apiNote: ["API 说明", "API Note"],
  implSpec: ["实现要求", "Implementation Requirements"],
  implNote: ["实现说明", "Implementation Notes"]
};

function useSnapshot(file) {
  const [snapshot, setSnapshot] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!file) return;
    setSnapshot(null);
    const controller = new AbortController();
    fetch(import.meta.env.BASE_URL + "javadoc/" + file + ".json", { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error(response.statusText);
        return response.json();
      })
      .then(data => {
        if (!Array.isArray(data)) throw new Error("Invalid Javadoc data");
        if (!controller.signal.aborted) setSnapshot({ file, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setSnapshot({ file, error: true, retry: () => setAttempt(n => n + 1) });
        }
      });
    return () => controller.abort();
  }, [file, attempt]);
  return snapshot?.file === file ? snapshot : null;
}

function className(type) {
  return type.pkg + "." + type.name;
}

// Prefer package and parameter boundaries when a Java name needs two lines.
function wrapJava(text) {
  return text.split(/(?<=[.(,<])/).flatMap((part, index) => index ? [<wbr key={index} />, part] : [part]);
}

function Signature({ text }) {
  const types = useContext(TypeIndex);
  return (
    <code translate="no">
      {text.split(/(\b[a-z_$][\w$]*(?:\.[\w$]+)+)/g).map((part, index) => {
        const type = types.get(part);
        if (type) {
          return <Link key={index} to={"?type=" + encodeURIComponent(part)} title={part}>{wrapJava(type.name)}</Link>;
        }
        return wrapJava(part.replace(/^java\.lang\.(?=[A-Z])/, ""));
      })}
    </code>
  );
}

function DocBody({ html }) {
  const types = useContext(TypeIndex);
  const body = useRef(null);
  const content = useMemo(() => ({ __html: html }), [html]);
  useLayoutEffect(() => {
    if (!body.current) return;
    // The doclet also emits links to external names that have no local page.
    for (const link of body.current.querySelectorAll('a[href^="?type="]')) {
      const type = types.get(new URL(link.href).searchParams.get("type"));
      if (!type) link.replaceWith(...link.childNodes);
    }
    for (const block of body.current.querySelectorAll("pre, .api-table-wrap")) block.tabIndex = 0;
  }, [content, types]);
  if (!html) return null;
  return <div ref={body} className="api-doc docs-prose" dangerouslySetInnerHTML={content} />;
}

function ParamList({ items }) {
  return (
    <dl className="api-tag-list">
      {items.map(item => (
        <div className="api-tag-row" key={item.name}>
          <dt translate="no">{item.name}</dt>
          <dd><DocBody html={item.doc} /></dd>
        </div>
      ))}
    </dl>
  );
}

function Tags({ tags, zh, headingLevel = 2 }) {
  const types = useContext(TypeIndex);
  if (!tags || !Object.keys(tags).length) return null;
  const Heading = `h${headingLevel}`;
  const sections = [];

  if (tags.deprecated) {
    sections.push(
      <section className="api-tag-section api-tag-deprecated" key="deprecated">
        <Heading>{zh ? "已弃用" : "Deprecated"}</Heading>
        <DocBody html={tags.deprecated} />
      </section>
    );
  }
  if (tags.typeParams?.length) {
    sections.push(
      <section className="api-tag-section" key="typeParams">
        <Heading>{zh ? "类型参数" : "Type Parameters"}</Heading>
        <ParamList items={tags.typeParams} />
      </section>
    );
  }
  if (tags.params?.length) {
    sections.push(
      <section className="api-tag-section" key="params">
        <Heading>{zh ? "参数" : "Parameters"}</Heading>
        <ParamList items={tags.params} />
      </section>
    );
  }
  if (tags.returns) {
    sections.push(
      <section className="api-tag-section" key="returns">
        <Heading>{zh ? "返回值" : "Returns"}</Heading>
        <DocBody html={tags.returns} />
      </section>
    );
  }
  if (tags.throws?.length) {
    sections.push(
      <section className="api-tag-section" key="throws">
        <Heading>{zh ? "异常" : "Throws"}</Heading>
        <dl className="api-tag-list">
          {tags.throws.map((item, index) => (
            <div className="api-tag-row" key={item.name + "-" + index}>
              <dt translate="no">
                {types.has(item.target)
                  ? <Link to={"?type=" + encodeURIComponent(item.target)}>{item.name}</Link>
                  : item.name}
              </dt>
              <dd><DocBody html={item.doc} /></dd>
            </div>
          ))}
        </dl>
      </section>
    );
  }
  if (tags.see?.length) {
    sections.push(
      <section className="api-tag-section" key="see">
        <Heading>{zh ? "另见" : "See Also"}</Heading>
        <div className="api-see-list">
          {tags.see.map((item, index) => (
            <DocBody key={index} html={item} />
          ))}
        </div>
      </section>
    );
  }
  if (tags.since) {
    sections.push(
      <section className="api-tag-section" key="since">
        <Heading>{zh ? "自版本" : "Since"}</Heading>
        <DocBody html={tags.since} />
      </section>
    );
  }
  for (const [index, note] of (tags.notes || []).entries()) {
    const labels = noteLabels[note.tag];
    if (!labels) continue;
    sections.push(
      <section className="api-tag-section" key={note.tag + "-" + index}>
        <Heading>{zh ? labels[0] : labels[1]}</Heading>
        <DocBody html={note.doc} />
      </section>
    );
  }

  return sections.length ? <div className="api-tags">{sections}</div> : null;
}

function memberSections(entry, zh) {
  if (!entry) return [];
  const occurrences = new Map();
  return groups.map(([kind, labelZh, labelEn]) => ({
    kind,
    label: zh ? labelZh : labelEn,
    members: entry.members.filter(member => member.kind === kind).map(member => {
      const count = (occurrences.get(member.name) || 0) + 1;
      occurrences.set(member.name, count);
      const suffix = count > 1 ? "-" + count : "";
      return { ...member, id: "member-" + member.name + suffix, count };
    })
  })).filter(section => section.members.length);
}

function TypeDetail({ type, zh, packageOverview }) {
  const snapshot = useSnapshot(type.module + "/" + type.pkg);
  const entry = snapshot?.data?.find(item => item.name === type.name);
  const { hash, search, state } = useLocation();
  const article = useRef(null);
  const wide = useMediaQuery(screenQuery("lg"));
  const packageDoc = packageOverview.find(item => item.module === type.module && item.pkg === type.pkg);
  const sections = useMemo(() => memberSections(entry, zh), [entry, zh]);
  const toc = useMemo(() => sections.flatMap(({ kind, label, members }) => [
    { id: kind, text: label + " (" + members.length + ")", depth: 2 },
    ...members.map(({ id, name, count }) => ({ id, text: count > 1 ? name + " · " + count : name, depth: 3 }))
  ]), [sections]);
  if (!snapshot) return <p className="api-loading" data-route-loading role="status">{zh ? "加载类型…" : "Loading type…"}</p>;
  if (!entry) return <LoadError zh={zh} retry={snapshot.retry} />;

  const label = zh ? "成员目录" : "Members";
  return (
    <>
      {!wide && toc.length > 0 && (
        <div className="docs-toolbar api-toolbar">
          <Link to={state?.indexSearch || "?"} className="text-link">
            <Icon name="back" size={16} />{zh ? "类型索引" : "Type index"}
          </Link>
          <button type="button" className="outline-trigger" popoverTarget="docs-toc-pane" aria-controls="docs-toc-pane">
            {label}<Icon name="down" size={16} />
          </button>
        </div>
      )}
      <div className="api-detail" key={className(type)}>
        <div ref={article} className="api-content">
          <nav className="docs-breadcrumbs api-path" aria-label={zh ? "当前位置" : "Breadcrumb"}>
            {(wide || !toc.length) && (
              <span><Link to={state?.indexSearch || "?"}>Javadoc</Link><span aria-hidden="true">/</span></span>
            )}
            <span>
              <Link to={"?module=" + encodeURIComponent(type.module)}>{type.module}</Link><span aria-hidden="true">/</span>
            </span>
            <span>
              <Link to={"?module=" + encodeURIComponent(type.module) + "&pkg=" + encodeURIComponent(type.pkg)}>{wrapJava(type.pkg)}</Link>
            </span>
          </nav>
          <h1 translate="no">{type.name}</h1>
          <div className="api-declaration" data-ink><Signature text={entry.signature} /></div>
          <DocBody html={entry.doc} />
          <Tags tags={entry.tags} zh={zh} />
          {packageDoc && (
            <details className="api-package-note">
              <summary>{zh ? "所属包说明" : "Package description"}</summary>
              <DocBody html={packageDoc.doc} />
            </details>
          )}
          {sections.map(({ kind, label, members }) => (
            <section key={kind} className="api-group">
              <h2 id={kind} tabIndex={-1}>{label}</h2>
              {members.map(member => {
                const anchor = "#" + encodeURIComponent(member.id);
                return (
                  <article className="api-member" key={member.id} data-current={hash === anchor}>
                    <h3 id={member.id} tabIndex={-1}>
                      <Link translate="no" to={{ search, hash: anchor }} state={state}>{member.name}</Link>
                    </h3>
                    <div className="api-signature"><Signature text={member.signature} /></div>
                    <DocBody html={member.doc} />
                    <Tags tags={member.tags} zh={zh} headingLevel={4} />
                  </article>
                );
              })}
            </section>
          ))}
        </div>
        {toc.length > 0 && <PageOutline toc={toc} article={article} wide={wide} label={label} isZh={zh} />}
      </div>
      <Link to={{ search, hash: "#main-content" }} state={state} className="back-to-top icon-button"
        aria-label={zh ? "返回页面顶部" : "Back to top"}><Icon name="up" /></Link>
    </>
  );
}

function LoadError({ zh, retry }) {
  return (
    <div role="alert" className="api-message">
      <p>{zh ? "无法加载 Javadoc，请检查网络连接。" : "Could not load Javadoc. Check your connection."}</p>
      {retry && <button type="button" className="btn btn-primary" onClick={retry}>{zh ? "重新加载" : "Retry"}</button>}
      <Link to="?">{zh ? "返回索引" : "Return to index"}</Link>
    </div>
  );
}

function Pager({ page, pages, zh, onChange }) {
  if (pages <= 1) return null;
  return (
    <nav className="api-pages" aria-label={zh ? "分页" : "Pagination"}>
      <button type="button" className="icon-button" disabled={page === 1} onClick={() => onChange("page", page - 1)}
        aria-label={zh ? "上一页" : "Previous page"}><Icon name="back" /></button>
      <span>{page} / {pages}</span>
      <button type="button" className="icon-button" disabled={page === pages} onClick={() => onChange("page", page + 1)}
        aria-label={zh ? "下一页" : "Next page"}><Icon name="arrow" /></button>
    </nav>
  );
}

function selectTypes(entries, pkg, query) {
  const [name, member = ""] = query.toLowerCase().split("#").map(part => part.trim());
  const terms = name.split(/\s+/).filter(Boolean);
  const exact = [];
  const matches = [];
  for (const entry of entries) {
    if (pkg && entry.type.pkg !== pkg) continue;
    if (member && !entry.members.some(name => name.includes(member))) continue;
    if (!terms.every(term => entry.text.includes(term))) continue;
    if (name === entry.name || name === entry.qualifiedName) exact.push(entry.type);
    else matches.push(entry.type);
  }
  return { results: exact.concat(matches), member, terms: member ? [member] : terms };
}

function TypeList({ entries, zh, lang, packageOverview }) {
  const [params, setParams] = useSearchParams();
  const { search } = useLocation();
  const resultsRef = useRef(null);
  const module = params.get("module") || "";
  const pkg = params.get("pkg") || "";
  const query = params.get("q") || "";
  const modules = useMemo(() => [...new Set(entries.map(type => type.module))].sort(), [entries]);
  const index = useMemo(() => entries.map(type => {
    const members = type.names.map(name => name.toLowerCase());
    const qualifiedName = className(type).toLowerCase();
    return { type, name: type.name.toLowerCase(), members, qualifiedName, text: qualifiedName + " " + members.join(" ") };
  }), [entries]);
  const scoped = useMemo(() => module ? index.filter(entry => entry.type.module === module) : index, [index, module]);
  const packages = useMemo(() => [...new Set(scoped.map(entry => entry.type.pkg))].sort(), [scoped]);
  const { results, member, terms } = useMemo(() => selectTypes(scoped, pkg, query), [scoped, pkg, query]);
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const page = Math.max(1, Math.min(pages, Number.parseInt(params.get("page"), 10) || 1));
  const offset = (page - 1) * PAGE_SIZE;
  const selectedPackage = pkg
    ? packageOverview.find(item => item.pkg === pkg && (!module || item.module === module))
    : null;

  function change(name, value) {
    const next = new URLSearchParams(window.location.search);
    next.delete("page");
    if (name === "module") next.delete("pkg");
    if (value && !(name === "page" && value === 1)) next.set(name, value);
    else next.delete(name);
    setParams(next);
    if (name === "page") {
      const box = resultsRef.current;
      box.focus({ preventScroll: true });
      if (box.getBoundingClientRect().top < 0) box.scrollIntoView();
    }
  }

  const pager = <Pager page={page} pages={pages} zh={zh} onChange={change} />;
  const count = results.length.toLocaleString(lang);
  return (
    <>
      <header className="page-heading">
        <h1>Lattice Javadoc</h1>
        <p>{zh ? "按模块或包查阅 Java 类型、构造器、字段和方法。说明来自源码注释。"
          : "Find Java types, constructors, fields and methods by module or package. Descriptions come from source comments."}</p>
      </header>
      <div className="api-filters" role="search" aria-label="Javadoc">
        <label>{zh ? "类型或成员" : "Type or member"}
          <FilterSearch placeholder="WorldLights#spawn" />
        </label>
        <label>{zh ? "模块" : "Module"}
          <select className="select-control" name="module" value={module} onChange={event => change("module", event.target.value)}>
            <option value="">{zh ? "全部模块" : "All modules"}</option>
            {module && !modules.includes(module) && <option>{module}</option>}
            {modules.map(item => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>{zh ? "包" : "Package"}
          <select className="select-control" name="pkg" value={pkg} title={pkg} onChange={event => change("pkg", event.target.value)}>
            <option value="">{zh ? "全部包" : "All packages"}</option>
            {pkg && !packages.includes(pkg) && <option>{pkg}</option>}
            {packages.map(item => <option key={item}>{item}</option>)}
          </select>
        </label>
      </div>
      {selectedPackage && (
        <aside className="api-package-note" aria-label={zh ? "包说明" : "Package description"}>
          <DocBody html={selectedPackage.doc} />
        </aside>
      )}
      <div className="api-results" ref={resultsRef} tabIndex={-1}>
        <div className="api-summary">
          <p role="status">
            {zh ? `共 ${count} 个类型` : count + (results.length === 1 ? " type" : " types")}
            {pages > 1 && <span className="visually-hidden">{zh ? `，第 ${page} / ${pages} 页` : `, page ${page} of ${pages}`}</span>}
          </p>
          {(module || pkg || query) && <Link className="text-link" to="?">{zh ? "清除筛选" : "Clear filters"}</Link>}
          {pager}
        </div>
        {!results.length && (
          <p className="api-message">{zh ? "没有匹配的类型。请尝试其他名称或清除筛选。" : "No matching types. Try another name or clear filters."}</p>
        )}
        {results.slice(offset, offset + PAGE_SIZE).map(type => {
          const matched = terms.length
            ? type.names.filter(name => terms.some(term => name.toLowerCase().includes(term)))
            : [];
          const target = matched.find(name => name.toLowerCase() === member);
          const hash = target ? "#member-" + encodeURIComponent(target) : "";
          const secondary = matched.length ? matched.slice(0, 6).join(", ") : type.summary;
          return (
            <Link className="api-row" key={className(type)} state={{ indexSearch: search }}
              to={"?type=" + encodeURIComponent(className(type)) + hash}>
              <strong translate="no">{type.name}</strong>
              <span className="api-kind" translate="no">{kinds[type.kind] || type.kind.toLowerCase()}</span>
              <span className="api-module" translate="no">{type.module}</span>
              <span className="api-pkg" translate="no">{wrapJava(type.pkg)}</span>
              {secondary && <small>{secondary}</small>}
              <Icon name="arrow" />
            </Link>
          );
        })}
      </div>
      {pager}
    </>
  );
}

export function JavadocPage({ lang }) {
  const zh = lang === "zh";
  const navigate = useNavigate();
  const snapshot = useSnapshot("index");
  const packageSnapshot = useSnapshot("packages");
  const [params] = useSearchParams();
  const name = params.get("type");
  const types = useMemo(() => new Map(snapshot?.data?.map(type => [className(type), type])), [snapshot]);
  const packageOverview = Array.isArray(packageSnapshot?.data) ? packageSnapshot.data : [];
  const type = types.get(name);

  useEffect(() => {
    document.title = type ? type.name + " — Lattice Javadoc" : "Lattice Javadoc";
  }, [type]);

  function followReference(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('.api-doc a[href^="?type="]');
    if (!link) return;
    event.preventDefault();
    navigate(link.search + link.hash);
  }

  return (
    <TypeIndex.Provider value={types}>
      <section className={type ? "container api-page" : "container api-page api-index"} onClick={followReference}>
        {snapshot?.error ? <LoadError zh={zh} retry={snapshot.retry} /> :
          !snapshot ? <p className="api-loading" role="status" data-route-loading>{zh ? "加载 Javadoc…" : "Loading Javadoc…"}</p> :
          type ? <TypeDetail type={type} zh={zh} packageOverview={packageOverview} /> :
          name ? (
            <div className="api-message">
              <h1>{zh ? "找不到类型" : "Type not found"}</h1>
              <p translate="no">{name}</p>
              <Link className="text-link" to="?">
                <Icon name="back" />{zh ? "返回 Javadoc 索引" : "Return to the Javadoc index"}
              </Link>
            </div>
          ) :
          <TypeList entries={snapshot.data} lang={lang} zh={zh} packageOverview={packageOverview} />}
      </section>
    </TypeIndex.Provider>
  );
}
