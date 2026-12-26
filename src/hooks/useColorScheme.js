import { useEffect, useLayoutEffect, useState } from "react";

const STORAGE_KEY = "color-scheme";
const SYSTEM_QUERY = "(prefers-color-scheme: dark)";

function readStoredMode() {
  try {
    const mode = localStorage.getItem(STORAGE_KEY);
    return mode === "system" || mode === "dark" ? mode : "light";
  } catch {
    return "light";
  }
}

export function useColorScheme() {
  const [mode, setModeState] = useState(readStoredMode);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(SYSTEM_QUERY).matches);
  const resolvedDark = mode === "dark" || (mode === "system" && systemDark);

  function setMode(nextMode) {
    try {
      localStorage.setItem(STORAGE_KEY, nextMode);
    } catch {
      // Storage can be unavailable. The current tab can still switch themes.
    }
    setModeState(nextMode);
  }

  useLayoutEffect(() => {
    const theme = resolvedDark ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="color-scheme"]').content = theme;
  }, [resolvedDark]);

  useEffect(() => {
    const media = window.matchMedia(SYSTEM_QUERY);
    const onMediaChange = (event) => setSystemDark(event.matches);
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) setModeState(readStoredMode());
    };
    media.addEventListener("change", onMediaChange);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", onMediaChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return { mode, setMode, resolvedDark };
}
