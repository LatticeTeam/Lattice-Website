import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Icon } from "../components/Icon.jsx";
import { SHOWCASE, SHOWCASE_DEMOS } from "../data/showcase.mjs";

const mediaBase = import.meta.env.BASE_URL + "media/";

function Player({ demo, lang }) {
  const video = useRef(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const { title } = demo[lang];
  const source = mediaBase + demo.id + ".mp4";
  const isZh = lang === "zh";

  function play() {
    const player = video.current;
    if (failed) player.load();
    setFailed(false);
    setStarted(true);
    player.play().then(() => player.focus({ preventScroll: true })).catch(error => {
      if (error.name !== "AbortError") setFailed(true);
    });
  }

  return (
    <div className="film-player">
      <video ref={video} src={source} poster={mediaBase + demo.id + ".jpg"} width={demo.width} height={demo.height}
        controls={started && !failed} tabIndex={started ? 0 : -1} playsInline preload="none"
        onError={() => setFailed(true)} onEnded={() => setStarted(false)}
        aria-label={title} aria-describedby="film-description" />
      {failed ? (
        <div className="film-error" role="alert">
          <p>{isZh ? "视频加载失败" : "Could not load this video"}</p>
          <button type="button" className="btn btn-primary" onClick={play}>
            <Icon name="replay" />{isZh ? "重试" : "Retry"}
          </button>
        </div>
      ) : !started && (
        <button className="film-play" type="button" onClick={play}
          aria-label={(isZh ? "播放" : "Play ") + title}>
          <Icon name="play" size={28} />
        </button>
      )}
    </div>
  );
}

export function ShowcasePage({ lang }) {
  const copy = SHOWCASE[lang];
  const isZh = lang === "zh";
  const docsBase = isZh ? "/docs" : "/en/docs";
  const { search, hash } = useLocation();
  const selected = new URLSearchParams(search).get("demo") || hash.slice(1);
  const demo = SHOWCASE_DEMOS.find(item => item.id === selected) || SHOWCASE_DEMOS[0];
  const details = demo[lang];

  useEffect(() => {
    document.title = copy.pageTitle;
  }, [copy]);

  return (
    <section className="showcase-page" data-ink aria-labelledby="showcase-heading">
      <div className="container">
        <header className="page-heading">
          <h1 id="showcase-heading">{copy.title}</h1>
          <p>{copy.description}</p>
        </header>
        <div className="showcase-grid">
          <Player key={demo.id} demo={demo} lang={lang} />
          <nav className="film-list" aria-label={isZh ? "选择演示" : "Choose a demo"}>
            {SHOWCASE_DEMOS.map(item => (
              <Link key={item.id} to={"?demo=" + item.id} className="film-option"
                aria-current={item.id === demo.id ? "true" : undefined} replace>
                <img src={mediaBase + item.id + ".jpg"} width={item.width} height={item.height} alt="" />
                <span>{item[lang].title}<small>{item.duration}</small></span>
              </Link>
            ))}
          </nav>
          <article className="showcase-details" key={"description-" + demo.id} aria-live="polite">
            <h2>{details.title}</h2>
            <p className="showcase-topics">{details.topics}</p>
            <p id="film-description">{details.description}</p>
            <Link className="text-link" to={docsBase + "/" + demo.guide}>
              {details.link} <Icon name="arrow" />
            </Link>
          </article>
        </div>
      </div>
    </section>
  );
}
