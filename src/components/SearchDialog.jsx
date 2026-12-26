import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "./Icon.jsx";

const quickLinks = [
  "getting-started/minimal-example", "getting-started/dependencies",
  "reference/README", "guides/world-lights", "guides/shader-dsl", "explanation/physics"
];

function renderHighlighted(text, terms) {
  if (!terms.length) return text;
  const escaped = terms.filter(Boolean).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!escaped.length) return text;
  const re = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = String(text).split(re);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? <mark key={idx}>{part}</mark> : part
  );
}

export function SearchDialog({ lang, isOpen, onClose }) {
  const isZh = lang === "zh";
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [index, setIndex] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [loadedLang, setLoadedLang] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const [attempt, setAttempt] = useState(0);
  function close() {
    dialogRef.current.close();
    onClose();
  }

  useEffect(() => {
    if (!isOpen) return;
    dialogRef.current.showModal();
    inputRef.current.focus();
    inputRef.current.select();
  }, [isOpen]);

  // Lazy load search index for active language when opened
  useEffect(() => {
    if (!isOpen || loadedLang === lang) return;
    const controller = new AbortController();
    setLoadFailed(false);
    setIndex([]);
    setLoadedLang(null);
    const base = import.meta.env.BASE_URL || "/";
    fetch(`${base}search-index.${lang}.json`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Search index unavailable");
        return res.json();
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        setLoadedLang(lang);
        setIndex(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true);
      });
    return () => controller.abort();
  }, [isOpen, lang, loadedLang, attempt]);

  const { results, terms } = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        terms: [],
        results: quickLinks.map(slug => index.find(entry => entry.slug === slug)).filter(Boolean)
      };
    }

    const termList = q.split(/\s+/).filter(Boolean);
    const scored = [];

    for (const entry of index) {
      const titleL = entry.title.toLowerCase();
      const headingsL = (entry.headings || []).join(" ").toLowerCase();
      const bodyL = (entry.summary || "").toLowerCase();
      const sectionL = (entry.section || "").toLowerCase();
      const urlL = entry.url.toLowerCase();

      let score = 0;
      let allMatched = true;
      for (const term of termList) {
        let hit = false;
        if (titleL.includes(term)) {
          score += titleL.startsWith(term) ? 14 : 9;
          hit = true;
        }
        if (headingsL.includes(term)) {
          score += 5;
          hit = true;
        }
        if (sectionL.includes(term) || urlL.includes(term)) {
          score += 3;
          hit = true;
        }
        if (bodyL.includes(term)) {
          score += 2;
          hit = true;
        }
        if (!hit) {
          allMatched = false;
          break;
        }
      }

      if (allMatched && score > 0) {
        let snippet = entry.summary || "";
        const firstIdx = bodyL.indexOf(termList[0]);
        if (firstIdx > 30) {
          snippet = "…" + snippet.slice(Math.max(0, firstIdx - 28), firstIdx + 135) + "…";
        } else {
          snippet = snippet.slice(0, 160);
        }
        scored.push({ ...entry, score, snippet });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return { terms: termList, results: scored.slice(0, 14) };
  }, [index, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, lang, isOpen]);

  useEffect(() => {
    if (isOpen) {
      dialogRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
    }
  }, [isOpen, activeIdx, results]);

  const status = loadFailed
    ? (isZh ? "搜索加载失败，请重试。" : "Search failed to load. Try again.")
    : loadedLang !== lang
      ? (isZh ? "正在加载文档索引…" : "Loading documentation index…")
      : null;

  const onInputKeyDown = (event) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (!results.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIdx((prev) => (prev + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIdx((prev) => (prev - 1 + results.length) % results.length);
    } else if (event.key === "Enter" && results[activeIdx]) {
      event.preventDefault();
      close();
      navigate(results[activeIdx].url);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      id="search-dialog"
      className="search-dialog"
      onClose={event => { if (!event.currentTarget.open) onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      aria-labelledby="search-dialog-title"
    >
      <div className="search-dialog-inner">
        <div className="search-dialog-head">
          <h2 id="search-dialog-title" className="visually-hidden">
            {isZh ? "搜索 Lattice 文档" : "Search Lattice documentation"}
          </h2>
          <search>
            <Icon name="search" size={21} />
            <input ref={inputRef} id="search-input" className="search-dialog-input" type="search"
              autoComplete="off" spellCheck={false} aria-controls="search-results"
              aria-label={isZh ? "搜索文档" : "Search docs"} value={query}
              onChange={event => setQuery(event.target.value)} onKeyDown={onInputKeyDown}
              placeholder={isZh ? "搜索文档和指南…" : "Search docs and guides…"} />
          </search>
          <button type="button" className="search-dialog-close icon-button" onClick={close}
            aria-label={isZh ? "关闭搜索" : "Close search"}><Icon name="close" /></button>
        </div>
        <div id="search-status" className="visually-hidden" aria-live="polite">
          {status || (isZh ? `找到 ${results.length} 条文档` : `${results.length} results`)}
          {results[activeIdx] && ` ${activeIdx + 1} / ${results.length} — ${results[activeIdx].title}`}
        </div>
        <div id="search-results" className="search-results">
          {status ? (
            <div className="search-empty">
              <p>{status}</p>
              {loadFailed && <button className="btn btn-secondary" onClick={() => setAttempt(n => n + 1)}>
                <Icon name="replay" />{isZh ? "重试" : "Retry"}
              </button>}
            </div>
          ) : results.length === 0 ? (
            <div className="search-empty">
              <h3>{isZh ? "没有找到相关文档" : "No matching documents"}</h3>
              <p>{isZh ? "试试 WorldLights、Box3D 或 Create。" : "Try WorldLights, Box3D or Create."}</p>
              <Link className="text-link" onClick={close}
                to={(isZh ? "" : "/en") + "/docs/reference/README?q=" + encodeURIComponent(query.trim())}>
                {isZh ? "在 Javadoc 中查找" : "Search in Javadoc"} <Icon name="arrow" />
              </Link>
            </div>
          ) : (
            <>
              <p className="search-heading">{terms.length
                ? (isZh ? "匹配文档" : "Matching documents") : (isZh ? "常用入口" : "Quick links")}</p>
              {results.map((item, i) => (
                <Link key={item.url} to={item.url} className="search-result-item" data-active={i === activeIdx}
                  onFocus={() => setActiveIdx(i)}
                  onPointerMove={event => { if (event.pointerType === "mouse") setActiveIdx(i); }}
                  onClick={event => {
                    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) close();
                  }}>
                  <Icon name={i === activeIdx ? "enter" : "file"} size={17} />
                  <span className="search-result-title">{renderHighlighted(item.title, terms)}</span>
                  <span className="search-result-section">{item.section}</span>
                  {item.snippet && (
                    <span className="search-result-snippet">{renderHighlighted(item.snippet, terms)}</span>
                  )}
                </Link>
              ))}
            </>
          )}
        </div>
        <div className="search-keyboard" aria-hidden="true">
          <kbd>↑</kbd><kbd>↓</kbd><span>{isZh ? "选择" : "Navigate"}</span>
          <kbd>Enter</kbd><span>{isZh ? "打开" : "Open"}</span>
          <kbd>Esc</kbd><span>{isZh ? "关闭" : "Close"}</span>
        </div>
      </div>
    </dialog>
  );
}
