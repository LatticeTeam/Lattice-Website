import { useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigationType, useSearchParams } from "react-router-dom";
import { Icon } from "./Icon.jsx";

export function FilterSearch({ label, placeholder }) {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const { key } = useLocation();
  const action = useNavigationType();
  const [draft, setDraft] = useState(query);
  const pending = useRef(null);

  // Router transitions may finish after the next keystroke. Keep the caret and
  // draft local while the list catches up, but follow Back, Forward and Reset.
  useLayoutEffect(() => {
    if (action === "REPLACE" && pending.current !== null && pending.current !== query) return;
    pending.current = null;
    setDraft(query);
  }, [key, action, query]);

  function update(value, composing) {
    setDraft(value);
    if (composing || value === (pending.current ?? query)) return;
    pending.current = value;
    const next = new URLSearchParams(window.location.search);
    next.delete("page");
    if (value) next.set("q", value);
    else next.delete("q");
    setParams(next, { replace: true });
  }

  return (
    <span className="filter-search">
      <Icon name="search" />
      <input className="inline-input" name="q" type="search" autoComplete="off" spellCheck={false}
        aria-label={label} placeholder={placeholder} value={draft}
        onChange={event => update(event.target.value, event.nativeEvent.isComposing)}
        onCompositionEnd={event => update(event.target.value, false)} />
    </span>
  );
}
