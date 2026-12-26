import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SHOWCASE_DEMOS } from "../data/showcase.mjs";
import { useMediaQuery } from "../hooks/useMediaQuery.js";
import { Icon } from "./Icon.jsx";

const mediaBase = import.meta.env.BASE_URL + "media/";

export function ShowcaseBackground({ lang, children }) {
  const isZh = lang === "zh";
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const videoRef = useRef(null);
  const barsRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [chapter, setChapter] = useState(0);
  const [failed, setFailed] = useState(false);
  const poster = mediaBase + "showcase-reel.jpg";
  const wantsPlayback = useRef(!reduced && !navigator.connection?.saveData);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let visible = false;
    if (reduced) wantsPlayback.current = false;

    function syncPlayback() {
      if (!visible || document.hidden || !wantsPlayback.current) video.pause();
      else video.play().catch(() => setPlaying(false));
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(video);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      video.pause();
    };
  }, [reduced, failed]);

  function play(index) {
    const video = videoRef.current;
    if (index !== undefined || video.ended) video.currentTime = SHOWCASE_DEMOS[index ?? 0].reelStart;
    wantsPlayback.current = true;
    video.play().catch(() => setPlaying(false));
  }

  function togglePlayback() {
    if (videoRef.current.paused) return play();
    wantsPlayback.current = false;
    videoRef.current.pause();
  }

  function updateProgress(event) {
    const { currentTime, duration } = event.currentTarget;
    if (!duration || !barsRef.current) return;
    const current = SHOWCASE_DEMOS.findLastIndex(demo => demo.reelStart <= currentTime);
    setChapter(current);
    const start = SHOWCASE_DEMOS[current].reelStart;
    const end = SHOWCASE_DEMOS[current + 1]?.reelStart ?? duration;
    barsRef.current.style.setProperty("--progress", (currentTime - start) / (end - start));
  }

  const playLabel = playing ? (isZh ? "暂停演示" : "Pause reel")
    : ended ? (isZh ? "重播演示" : "Replay reel") : (isZh ? "播放演示" : "Play reel");

  return (
    <div className="showcase-feature">
      <div className="showcase-backdrop" aria-hidden="true">
        {failed ? <img src={poster} alt="" width="1280" height="720" /> : (
          <video ref={videoRef} src={mediaBase + "showcase-reel.mp4"} poster={poster}
            width="960" height="540" preload="none" muted playsInline disablePictureInPicture
            onTimeUpdate={updateProgress} onPlaying={() => { setPlaying(true); setEnded(false); }}
            onPause={() => setPlaying(false)}
            onEnded={() => { wantsPlayback.current = false; setPlaying(false); setEnded(true); }}
            onError={() => setFailed(true)} />
        )}
      </div>
      {children}
      <div className="container showcase-caption">
        {!failed && (
          <div ref={barsRef} className="reel-controls" role="group" aria-label={isZh ? "演示片段" : "Demo chapters"}>
            <button type="button" className="reel-toggle icon-button" aria-label={playLabel}
              title={playLabel} onClick={togglePlayback}>
              <Icon name={playing ? "pause" : ended ? "replay" : "play"} size={20} />
            </button>
            {SHOWCASE_DEMOS.map((demo, index) => (
              <button key={demo.id} className="reel-chapter" type="button"
                aria-label={String(index + 1).padStart(2, "0") + " " + demo[lang].title}
                aria-current={index === chapter ? "true" : undefined} data-complete={index < chapter}
                onClick={() => play(index)}>
                <span className="reel-number">{String(index + 1).padStart(2, "0")}</span>{" "}
                <span className="reel-title">{demo[lang].title}</span>
              </button>
            ))}
          </div>
        )}
        <Link className="reel-link text-link" to={(isZh ? "" : "/en") + "/showcase"}>
          {isZh ? "全部演示" : "All demos"} <Icon name="arrow" />
        </Link>
      </div>
    </div>
  );
}
