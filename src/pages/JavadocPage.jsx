import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";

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
      .then(data => setSnapshot({ file, data }))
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

function Signature({ text, types }) {
  return (
    <code translate="no">
      {text.split(/(\b[a-z_$][\w$]*(?:\.[\w$]+)+)/g).map((part, index) => {
        const type = types.get(part);
        if (type) {
          return <Link key={index} to={"?type=" + encodeURIComponent(part)} title={part}>{type.name}</Link>;
        }
        return part.replace(/^java\.lang\.(?=[A-Z])/, "");
      })}
    </code>
  );
}

function DocBody({ html }) {
  if (!html) return null;
  return <div className="api-doc" dangerouslySetInnerHTML={{ __html: html }} />;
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
                {item.target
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
            <p key={index} dangerouslySetInnerHTML={{ __html: item }} />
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

function TypeDetail({ type, types, zh, packageOverview }) {
  const snapshot = useSnapshot(type.module + "/" + type.pkg);
  const entry = snapshot?.data?.find(item => item.name === type.name);
  const { hash } = useLocation();
  const packageDoc = packageOverview.find(item => item.module === type.module && item.pkg === type.pkg);

  useEffect(() => {
    if (!entry) return;
    const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (target) {
      target.focus({ preventScroll: true });
      target.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }, [entry, hash]);

  if (!snapshot) return <p className="api-message" role="status">{zh ? "加载类型…" : "Loading type…"}</p>;
  if (!entry) return <LoadError zh={zh} retry={snapshot.retry} />;

  const occurrences = new Map();
  const sections = groups.map(([kind, labelZh, labelEn]) => ({
    kind,
    label: zh ? labelZh : labelEn,
    members: entry.members.filter(member => member.kind === kind).map(member => {
      const count = (occurrences.get(member.name) || 0) + 1;
      occurrences.set(member.name, count);
      const id = "member-" + member.name + (count > 1 ? "-" + count : "");
      return { ...member, id };
    })
  })).filter(section => section.members.length);

  return (
    <>
      <nav className="api-path" aria-label={zh ? "当前位置" : "Breadcrumb"}>
        <Link to="?">Javadoc</Link>
        <Link to={"?module=" + encodeURIComponent(type.module)}>{type.module}</Link>
        <Link to={"?module=" + encodeURIComponent(type.module) + "&pkg=" + encodeURIComponent(type.pkg)}>{type.pkg}</Link>
      </nav>
      <h1 translate="no">{type.name}</h1>
      <div className="api-declaration"><Signature text={entry.signature} types={types} /></div>
      <DocBody html={entry.doc} />
      <Tags tags={entry.tags} zh={zh} />
      {packageDoc && (
        <aside className="api-package-note" aria-label={zh ? "所属包说明" : "Package note"}>
          <DocBody html={packageDoc.doc} />
        </aside>
      )}
      {sections.length > 0 && (
        <nav className="api-sections" aria-label={zh ? "成员分类" : "Member groups"}>
          {sections.map(section => (
            <a key={section.kind} href={"#" + section.kind}>
              {section.label} ({section.members.length})
            </a>
          ))}
        </nav>
      )}
      {sections.map(({ kind, label, members }) => (
        <section key={kind}>
          <h2 id={kind} tabIndex={-1}>{label}</h2>
          {members.map(member => (
            <article className="api-member" key={member.id} data-current={hash === "#" + encodeURIComponent(member.id)}>
              <h3 id={member.id} tabIndex={-1}>
                <a translate="no" href={"#" + encodeURIComponent(member.id)}>{member.name}</a>
              </h3>
              <div className="api-signature"><Signature text={member.signature} types={types} /></div>
              <DocBody html={member.doc} />
              <Tags tags={member.tags} zh={zh} headingLevel={4} />
            </article>
          ))}
        </section>
      ))}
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

function TypeList({ entries, zh, lang, packageOverview }) {
  const [params, setParams] = useSearchParams();
  const resultsRef = useRef(null);
  const module = params.get("module") || "";
  const pkg = params.get("pkg") || "";
  const query = params.get("q") || "";
  const modules = [...new Set(entries.map(type => type.module))].sort();
  const scoped = entries.filter(type => !module || type.module === module);
  const packages = [...new Set(scoped.map(type => type.pkg))].sort();
  const [typeQuery, memberQuery] = query.toLowerCase().split("#").map(part => part.trim());
  const terms = typeQuery.split(/\s+/).filter(Boolean);
  const results = scoped.filter(type => {
    if (pkg && type.pkg !== pkg) return false;
    if (memberQuery && !type.names.some(name => name.toLowerCase().includes(memberQuery))) return false;
    if (!terms.length) return true;
    const text = (className(type) + " " + type.names.join(" ")).toLowerCase();
    return terms.every(term => text.includes(term));
  });
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const page = Math.max(1, Math.min(pages, Number.parseInt(params.get("page"), 10) || 1));
  const memberTerms = memberQuery ? [memberQuery] : terms;
  const offset = (page - 1) * PAGE_SIZE;
  const selectedPackage = pkg
    ? packageOverview.find(item => item.pkg === pkg && (!module || item.module === module))
    : null;

  function change(name, value) {
    const next = new URLSearchParams(params);
    next.delete("page");
    if (name === "module") next.delete("pkg");
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: name === "q" });
    if (name === "page") {
      window.scrollTo(0, 0);
      requestAnimationFrame(() => resultsRef.current?.focus({ preventScroll: true }));
    }
  }

  return (
    <>
      <h1>Lattice Javadoc</h1>
      <p className="api-page-lead">
        {zh
          ? "按模块、包和名称查阅 Java 类型、构造器、字段与方法。说明直接取自 Java 源码注释。"
          : "Browse Java types, constructors, fields and methods by module, package and name. Every description comes from the Java source comments."}
      </p>
      <div className="api-filters">
        <label>{zh ? "查询类型或成员" : "Find a type or member"}
          <input name="q" type="search" autoComplete="off" spellCheck={false} value={query}
            placeholder="WorldLights#spawn…" onChange={e => change("q", e.target.value)} />
        </label>
        <label>{zh ? "模块" : "Module"}
          <select name="module" value={module} onChange={e => change("module", e.target.value)}>
            <option value="">{zh ? "全部模块" : "All modules"}</option>
            {modules.map(item => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>{zh ? "包" : "Package"}
          <select name="pkg" value={pkg} onChange={e => change("pkg", e.target.value)}>
            <option value="">{zh ? "全部包" : "All packages"}</option>
            {packages.map(item => <option key={item}>{item}</option>)}
          </select>
        </label>
      </div>
      <div className="api-summary">
        <p role="status">
          {zh
            ? `共 ${results.length.toLocaleString(lang)} 个类型${pages > 1 ? `，第 ${page} / ${pages} 页` : ""}`
            : `${results.length.toLocaleString(lang)} types${pages > 1 ? `, page ${page} of ${pages}` : ""}`}
        </p>
        <Link to="?">{zh ? "清除筛选" : "Clear filters"}</Link>
      </div>
      {selectedPackage && (
        <aside className="api-package-note" aria-label={zh ? "包说明" : "Package note"}>
          <DocBody html={selectedPackage.doc} />
        </aside>
      )}
      {!results.length && (
        <p className="api-message">
          {zh ? "没有匹配的类型，请尝试其他名称或清除筛选。" : "No matching types. Try another name or clear filters."}
        </p>
      )}
      <div className="api-results" ref={resultsRef} tabIndex={-1}>
        {results.slice(offset, offset + PAGE_SIZE).map(type => {
          const matched = memberTerms.length
            ? type.names.filter(name => memberTerms.some(term => name.toLowerCase().includes(term)))
            : [];
          const member = matched.find(name => name.toLowerCase() === memberQuery);
          const hash = member ? "#member-" + encodeURIComponent(member) : "";
          const secondary = matched.length
            ? matched.slice(0, 6).join(", ")
            : (type.summary || "");
          return (
            <Link className="api-row" key={className(type)} to={"?type=" + encodeURIComponent(className(type)) + hash}>
              <span>{kinds[type.kind] || type.kind.toLowerCase()}</span>
              <strong translate="no">{type.name}</strong>
              <span translate="no">{type.module}</span>
              <span translate="no">{type.pkg}</span>
              {secondary && <small>{secondary}</small>}
            </Link>
          );
        })}
      </div>
      {pages > 1 && (
        <nav className="api-pages" aria-label={zh ? "分页" : "Pagination"}>
          <button type="button" disabled={page === 1} onClick={() => change("page", page - 1)}>{zh ? "上一页" : "Previous"}</button>
          <span>{page} / {pages}</span>
          <button type="button" disabled={page === pages} onClick={() => change("page", page + 1)}>{zh ? "下一页" : "Next"}</button>
        </nav>
      )}
    </>
  );
}

export function JavadocPage({ lang }) {
  const zh = lang === "zh";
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

  return (
    <section className="container api-page">
      {snapshot?.error ? <LoadError zh={zh} retry={snapshot.retry} /> :
        !snapshot ? <p className="api-message" role="status">{zh ? "加载 Javadoc…" : "Loading Javadoc…"}</p> :
        type ? <TypeDetail type={type} types={types} zh={zh} packageOverview={packageOverview} /> :
        name ? (
          <div className="api-message">
            <h1>{zh ? "找不到类型" : "Type not found"}</h1>
            <p>
              <Link to="?">{zh ? "返回 Javadoc 索引" : "Return to the Javadoc index"}</Link>
            </p>
          </div>
        ) :
        <TypeList entries={snapshot.data} lang={lang} zh={zh} packageOverview={packageOverview} />}
    </section>
  );
}
