/** Turn a snake_case data key into a display label, e.g. `emerging_affluent` → `Emerging Affluent`. */
export function humanizeKey(key: string): string {
  if (key.toLowerCase() === "hnw") return "HNW";
  return key
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}
