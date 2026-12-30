// Black & white theme sheet (owner 2026-12-31): any accent colour coming
// from the DB/admin is rendered as its grayscale twin, so the whole site
// stays in the logo's black/white world without touching stored data.
export function mono(color: string | undefined | null): string {
  if (!color) return '#0a0a0a';
  const m = color.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return color;
  const n = parseInt(m[1], 16);
  const y = Math.round(0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255));
  const h = y.toString(16).padStart(2, '0');
  return `#${h}${h}${h}`;
}
