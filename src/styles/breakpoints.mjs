// Widths in rem, shared by matchMedia, CSS and the visual checks.
export const breakpoints = { xs: 23, sm: 40, md: 48, lg: 64, xl: 70, wide: 80 };

export function screenQuery(size, direction = "from") {
  if (!Object.hasOwn(breakpoints, size)) throw new Error("Unknown breakpoint: " + size);
  return `(width ${direction === "below" ? "<" : ">="} ${breakpoints[size]}rem)`;
}
