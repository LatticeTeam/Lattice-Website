import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useViewNavigate } from "../hooks/useViewNavigate.js";

export function NotFoundPage({ lang }) {
  const isZh = lang === "zh";
  const viewNavigate = useViewNavigate();
  const homePath = isZh ? "/" : "/en";
  const docsPath = isZh ? "/docs/README" : "/en/docs/README";

  useEffect(() => {
    document.title = isZh ? "页面未找到 — Lattice" : "Page Not Found — Lattice";
  }, [isZh]);

  const onNav = (event, to) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    viewNavigate(to);
  };

  return (
    <section className="container not-found-page" aria-labelledby="not-found-title">
      <h1 id="not-found-title">{isZh ? "页面未找到" : "Page not found"}</h1>
      <p>
        {isZh
          ? "这个地址没有对应的页面。可以回到首页，或从文档目录继续浏览。"
          : "There is no page at this address. Return to the overview or browse the documentation."}
      </p>
      <div className="hero-cta-group" style={{ justifyContent: "flex-start", marginBlockStart: "1.5rem" }}>
        <a className="btn btn-primary" href={homePath} onClick={(event) => onNav(event, homePath)}>
          {isZh ? "返回首页" : "Go to overview"}
        </a>
        <a className="btn btn-secondary" href={docsPath} onClick={(event) => onNav(event, docsPath)}>
          {isZh ? "阅读文档" : "Read the docs"}
        </a>
      </div>
    </section>
  );
}
