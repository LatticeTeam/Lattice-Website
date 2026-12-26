import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/Icon.jsx";

export function NotFoundPage({ lang, onOpenSearch }) {
  const isZh = lang === "zh";
  const title = isZh ? "页面未找到" : "Page not found";

  useEffect(() => {
    document.title = title + " — Lattice";
  }, [title]);

  return (
    <section className="container not-found-page" aria-labelledby="not-found-title">
      <span className="error-code" aria-hidden="true">404</span>
      <div>
        <h1 id="not-found-title"><span>404 </span>{title}</h1>
        <p>{isZh ? "这个地址没有对应的页面。试试搜索文档，或回到首页继续浏览。"
          : "There’s no page at this address. Search the docs or return to the overview."}</p>
        <div className="hero-cta-group">
          <button type="button" className="btn btn-primary" onClick={onOpenSearch}>
            <Icon name="search" />{isZh ? "搜索文档" : "Search docs"}
          </button>
          <Link className="btn btn-secondary" to={isZh ? "/" : "/en"}>
            {isZh ? "返回首页" : "Go home"}
          </Link>
        </div>
        <Link className="text-link" to={isZh ? "/docs/README" : "/en/docs/README"}>
          {isZh ? "浏览文档目录" : "Browse documentation"} <Icon name="arrow" />
        </Link>
      </div>
    </section>
  );
}
