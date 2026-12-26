import { memo, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { highlightClientCode } from "../utils/highlightClient.js";
import { useQueryChoice } from "../hooks/useQueryChoice.js";
import { useIndicator } from "../hooks/useIndicator.js";
import { Icon } from "./Icon.jsx";

const HighlightedCode = memo(function HighlightedCode({ code, lang }) {
  return <code translate="no" className={`hljs language-${lang}`}
    dangerouslySetInnerHTML={{ __html: highlightClientCode(code, lang) }} />;
});

export function CodeTabs({ items, queryKey, ariaLabel, isZh = true }) {
  const uid = useId().replace(/:/g, "");
  const [selectedId, setSelectedId] = useQueryChoice(queryKey, items.map((item) => item.id));
  const [copyStatus, setCopyStatus] = useState(null);

  const tablistRef = useRef(null);
  const tabRefs = useRef([]);
  const panelRefs = useRef([]);
  useIndicator(tablistRef, selectedId);

  const selectTab = (id, { focus = false } = {}) => {
    setSelectedId(id);
    const idx = items.findIndex((it) => it.id === id);
    const tabEl = tabRefs.current[idx];
    if (focus) tabEl?.focus({ preventScroll: true });
  };

  useLayoutEffect(() => {
    const list = tablistRef.current;
    const tab = list.querySelector('[aria-selected="true"]');
    if (tab.offsetLeft < list.scrollLeft || tab.offsetLeft + tab.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2 });
    }
  }, [selectedId]);

  // Sync hidden="until-found" attribute cleanly on DOM panels + beforematch listener
  useLayoutEffect(() => {
    panelRefs.current.forEach((panel, idx) => {
      if (!panel) return;
      const item = items[idx];
      if (!item) return;
      if (item.id === selectedId) {
        panel.removeAttribute("hidden");
      } else {
        panel.setAttribute("hidden", "until-found");
      }
    });
  }, [selectedId, items]);

  useEffect(() => {
    const list = tablistRef.current;
    if (!list) return;

    const onBeforeMatch = (event) => {
      const panel = event.target.closest?.('[role="tabpanel"]');
      if (!panel) return;
      const labelId = panel.getAttribute("aria-labelledby");
      const matched = items.find((it) => `${uid}-tab-${it.id}` === labelId);
      if (matched) setSelectedId(matched.id);
    };

    const container = list.closest("[data-tabs]");
    container?.addEventListener("beforematch", onBeforeMatch);
    return () => container?.removeEventListener("beforematch", onBeforeMatch);
  }, [items, uid, setSelectedId]);

  const handleKeyDown = (event, idx) => {
    let nextIdx = -1;
    if (event.key === "ArrowRight") nextIdx = (idx + 1) % items.length;
    else if (event.key === "ArrowLeft") nextIdx = (idx - 1 + items.length) % items.length;
    else if (event.key === "Home") nextIdx = 0;
    else if (event.key === "End") nextIdx = items.length - 1;
    if (nextIdx >= 0) {
      event.preventDefault();
      selectTab(items[nextIdx].id, { focus: true });
    }
  };

  useEffect(() => {
    if (!copyStatus) return;
    const timer = setTimeout(() => setCopyStatus(null), 2500);
    return () => clearTimeout(timer);
  }, [copyStatus]);

  const handleCopy = async (item) => {
    try {
      await navigator.clipboard.writeText(item.code);
      setCopyStatus({ code: item.code, success: true, message: isZh ? "已复制" : "Copied" });
    } catch {
      setCopyStatus({ code: item.code, success: false, message: isZh ? "复制失败，请手动复制" : "Select and copy manually" });
    }
  };

  return (
    <div className="code-tabs" data-tabs>
      <div
        ref={tablistRef}
        className="code-tablist"
        aria-label={ariaLabel}
        role="tablist"
      >
        {items.map((item, idx) => {
          const isSelected = item.id === selectedId;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              className="code-tab"
              id={`${uid}-tab-${item.id}`}
              aria-selected={isSelected}
              role="tab"
              aria-controls={`${uid}-panel-${item.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectTab(item.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="code-panels">
        {items.map((item, idx) => {
          const isSelected = item.id === selectedId;
          return (
            <div
              key={item.id}
              ref={(el) => {
                panelRefs.current[idx] = el;
              }}
              className="code-panel"
              role="tabpanel"
              id={`${uid}-panel-${item.id}`}
              aria-labelledby={`${uid}-tab-${item.id}`}
              tabIndex={isSelected ? 0 : undefined}
              hidden={isSelected ? undefined : "until-found"}
            >
              <div className="code-panel-inner code-surface">
                <div className="code-panel-bar">
                  <span>{item.filename}</span>
                  <button type="button" className="copy-btn" aria-live="polite"
                    data-copied={copyStatus?.code === item.code && copyStatus.success || undefined} onClick={() => handleCopy(item)}>
                    <Icon name={copyStatus?.code === item.code && copyStatus.success ? "check" : "copy"} size={15} />
                    {copyStatus?.code === item.code ? copyStatus.message : isZh ? "复制" : "Copy"}
                  </button>
                </div>
                <pre role="region" aria-label={item.filename} tabIndex={0}>
                  <HighlightedCode code={item.code} lang={item.lang} />
                </pre>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
