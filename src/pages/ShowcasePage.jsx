import { useEffect } from "react";
import { Link } from "react-router-dom";
import { SHOWCASE, SHOWCASE_DEMOS } from "../data/showcase.mjs";

const mediaBase = import.meta.env.BASE_URL + "media/";

export function ShowcasePage({ lang }) {
  const copy = SHOWCASE[lang];
  const docsBase = lang === "zh" ? "/docs" : "/en/docs";

  useEffect(() => {
    document.title = copy.pageTitle;
  }, [copy]);

  return (
    <section className="showcase-page container" aria-labelledby="showcase-heading">
      <header className="page-heading">
        <h1 id="showcase-heading">{copy.title}</h1>
        <p>{copy.description}</p>
      </header>
      <div className="showcase-grid">
        {SHOWCASE_DEMOS.map((demo) => {
          const { id, guide, width, height } = demo;
          const { title, description, link, topics } = demo[lang];
          return (
            <article key={id} className="showcase-demo" aria-labelledby={id}>
              <video
                src={mediaBase + id + ".mp4"}
                poster={mediaBase + id + ".jpg"}
                width={width}
                height={height}
                controls
                playsInline
                preload="none"
                aria-labelledby={id}
                aria-describedby={id + "-description"}
              />
              <div className="showcase-details">
                <h2 id={id}>{title}</h2>
                <p className="showcase-topics">{topics}</p>
                <p id={id + "-description"} className="showcase-description">{description}</p>
                <Link to={docsBase + "/" + guide}>
                  {link} <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
