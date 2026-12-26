import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SHOWCASE_DEMOS } from "../data/showcase.mjs";
import { Icon } from "./Icon.jsx";

export function DemoGallery({ lang }) {
  const track = useRef(null);
  const isZh = lang === "zh";
  const [active, setActive] = useState(0);
  const prefix = isZh ? "" : "/en";

  function move(direction) {
    const list = track.current;
    const slides = Array.from(list.children);
    const focused = slides.indexOf(document.activeElement?.closest(".demo-slide"));
    if (focused >= 0) {
      const next = (focused + direction + slides.length) % slides.length;
      slides[next].querySelector("a").focus({ preventScroll: true });
      slides[next].scrollIntoView({ block: "nearest", inline: "nearest" });
      return;
    }
    // On tablets two clips share a viewport. Count scroll positions, not clips.
    const last = Math.round((list.scrollWidth - list.clientWidth) / slides[1].offsetLeft);
    const next = (active + direction + last + 1) % (last + 1);
    list.scrollTo({ left: slides[next].offsetLeft });
  }

  return (
    <section className="home-section demo-gallery" aria-labelledby="demo-heading">
      <div className="container">
        <header className="section-head" data-reveal>
          <h2 id="demo-heading">{isZh ? "实机演示" : "In-game demos"}</h2>
          <div className="demo-navigation">
            <button type="button" className="icon-button" aria-controls="demo-track"
              aria-label={isZh ? "上一个演示" : "Previous demo"} onClick={() => move(-1)}><Icon name="back" /></button>
            <button type="button" className="icon-button" aria-controls="demo-track"
              aria-label={isZh ? "下一个演示" : "Next demo"} onClick={() => move(1)}><Icon name="arrow" /></button>
          </div>
        </header>
        <div className="demo-track" ref={track} id="demo-track"
          onScroll={event => {
            const list = event.currentTarget;
            setActive(Math.min(list.children.length - 1, Math.max(0, Math.round(list.scrollLeft / list.children[1].offsetLeft))));
          }}
          onKeyDown={event => {
            if (track.current.scrollWidth <= track.current.clientWidth) return;
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }}>
          {SHOWCASE_DEMOS.map(demo => (
            <article data-reveal className="demo-slide" key={demo.id}>
              <Link className="demo-poster" to={prefix + "/showcase?demo=" + demo.id}
                aria-label={(isZh ? "观看" : "Watch ") + demo[lang].title + " · " + demo.duration}>
                <img src={`/media/${demo.id}.jpg`} width={demo.width} height={demo.height} alt="" loading="lazy" />
                <span><Icon name="play" size={16} />{demo.duration}</span>
              </Link>
              <h3>{demo[lang].title}</h3>
              <p>{demo[lang].description}</p>
              <Link className="text-link" to={prefix + "/docs/" + demo.guide}>
                {demo[lang].link} <Icon name="arrow" size={16} />
              </Link>
            </article>
          ))}
        </div>
        <p className="visually-hidden" role="status">{SHOWCASE_DEMOS[active][lang].title}</p>
      </div>
    </section>
  );
}
