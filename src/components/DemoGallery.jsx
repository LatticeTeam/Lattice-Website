import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SHOWCASE_DEMOS } from "../data/showcase.mjs";

function slideStep(list) {
  const [first, second] = list.children;
  if (!first || !second) return 0;
  return second.offsetLeft - first.offsetLeft;
}

export function DemoGallery({ lang }) {
  const track = useRef(null);
  const isZh = lang === "zh";
  const [activeIndex, setActiveIndex] = useState(0);
  const total = SHOWCASE_DEMOS.length;

  function move(direction) {
    const list = track.current;
    if (!list) return;
    const step = slideStep(list);
    if (!step) return;
    const last = list.children.length - 1;
    const index = Math.min(last, Math.max(0, Math.round(list.scrollLeft / step)));
    const next = (index + direction + last + 1) % (last + 1);
    list.scrollTo({ left: next * step });
  }

  useEffect(() => {
    const list = track.current;
    if (!list) return;
    let frame = 0;
    const sync = () => {
      frame = 0;
      const step = slideStep(list);
      if (!step) return;
      const last = list.children.length - 1;
      const index = Math.min(last, Math.max(0, Math.round(list.scrollLeft / step)));
      setActiveIndex(index);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };
    list.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      list.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  function onTrackKeyDown(event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      move(1);
    }
  }

  return (
    <section
      className="demo-gallery"
      aria-labelledby="demo-heading"
      aria-roledescription={isZh ? "轮播" : "carousel"}
    >
      <h2 id="demo-heading">
        {isZh ? <>让光穿过薄雾，让方块挣脱重力。<br />在 Minecraft 里构建动态场景。</> :
          <>Let light cut through fog and blocks defy gravity.<br />Build dynamic scenes in Minecraft.</>}
      </h2>
      <div
        className="demo-track"
        ref={track}
        id="demo-track"
        tabIndex={0}
        role="group"
        aria-label={isZh ? "演示列表，可用左右方向键切换" : "Demo list, use left and right arrow keys"}
        onKeyDown={onTrackKeyDown}
      >
        {SHOWCASE_DEMOS.map((demo, index) => (
          <Link
            className="demo-slide"
            key={demo.id}
            to={`${isZh ? "" : "/en"}/docs/${demo.guide}`}
            aria-current={index === activeIndex ? "true" : undefined}
          >
            <img src={`/media/${demo.id}.jpg`} width={demo.width} height={demo.height} alt="" loading="lazy" />
            <h3>
              <span className="visually-hidden">{`${index + 1} / ${total}：`}</span>
              {demo[lang].title}
            </h3>
            <p>{demo[lang].description}</p>
            <span>{demo[lang].link} <span aria-hidden="true">↗</span></span>
          </Link>
        ))}
      </div>
      <p className="visually-hidden" role="status">
        {isZh
          ? `第 ${activeIndex + 1} 张，共 ${total} 张：${SHOWCASE_DEMOS[activeIndex][lang].title}`
          : `Slide ${activeIndex + 1} of ${total}: ${SHOWCASE_DEMOS[activeIndex][lang].title}`}
      </p>
      <div className="demo-navigation">
        <button type="button" aria-controls="demo-track" aria-label={isZh ? "上一个演示" : "Previous demo"} onClick={() => move(-1)}>←</button>
        <button type="button" aria-controls="demo-track" aria-label={isZh ? "下一个演示" : "Next demo"} onClick={() => move(1)}>→</button>
      </div>
    </section>
  );
}
