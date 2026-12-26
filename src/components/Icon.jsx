const paths = {
  arrow: "M4 12h16m-7-7 7 7-7 7",
  back: "M20 12H4m7-7-7 7 7 7",
  up: "M12 20V4m-7 7 7-7 7 7",
  external: "M5 19 19 5M6 5h13v13",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  book: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  copy: "M9 9h11v12H9zM15 6V3H4v12h2",
  check: "m4 12 5 5L20 6",
  search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5",
  close: "m6 6 12 12M18 6 6 18",
  menu: "M3 8h18M3 16h18",
  list: "M4 6h16M4 12h10M4 18h16",
  down: "m6 9 6 6 6-6",
  enter: "M20 5v10H4m5-5-5 5 5 5",
  system: "M3 4h18v13H3zM9 21h6m-3-4v4",
  light: "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 2v2m0 16v2M5 5l1.4 1.4m11.2 11.2L19 19M2 12h2m16 0h2M5 19l1.4-1.4M17.6 6.4 19 5",
  dark: "M20.8 14.1A9 9 0 0 1 9.9 3.2 9 9 0 1 0 20.8 14.1Z",
  play: "M7 4.5 19 12 7 19.5Z",
  pause: "M6.5 5h3v14h-3zM14.5 5h3v14h-3z",
  replay: "M4 10a8 8 0 1 1 .5 6M4 4v6h6",
  tree: "M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM6 16v-4h12v4m-6-4V8",
  prism: "M12 3 2 20h20zM2 20l13-9",
  cube: "M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10",
  layers: "m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5",
  viewport: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6m4-7h10v8H7z",
  rail: "M8 3 4 21M16 3l4 18M6 6h12M5 12h14M3 18h18",
  file: "M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4"
};

export function Icon({ name, size = 18 }) {
  const solid = name === "play" || name === "pause";
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
      fill={solid ? "currentColor" : "none"} stroke="currentColor" strokeWidth={solid ? 1 : 1.7}
      strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
