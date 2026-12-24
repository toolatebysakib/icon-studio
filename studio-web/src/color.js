// Colour maths: OKLCH for pleasant palettes, WCAG contrast for readability.
export const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const rgb2hex = (c) => '#' + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
export function toOklch(hex) {
  const [r, g, b] = hex2rgb(hex).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
function raw(L, C, H) {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
// Lowers chroma until the colour exists on a screen, so hue and lightness stay as asked.
export function oklch(L, C, H) {
  L = Math.min(1, Math.max(0, L));
  let c = C, v = raw(L, c, H);
  for (let i = 0; i < 24 && v.some((x) => x < -0.002 || x > 1.002); i++) v = raw(L, (c *= 0.9), H);
  return rgb2hex(v.map((x) => gam(Math.max(0, x))));
}
export const shift = (hex, dl = 0, kc = 1, dh = 0) => { const [l, c, h] = toOklch(hex); return oklch(l + dl, c * kc, h + dh + 360); };
export const mix = (a, b, t) => { const x = hex2rgb(a), y = hex2rgb(b); return rgb2hex(x.map((v, i) => v + (y[i] - v) * t)); };
export const lum = (hex) => { const [r, g, b] = hex2rgb(hex).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// The nearest version of a colour that is readable on `on`.
export function readable(hex, on, min = 3.2) {
  const dir = lum(on) > 0.35 ? -0.02 : 0.02;
  let c = hex;
  for (let i = 0; i < 45 && contrast(c, on) < min; i++) c = shift(c, dir);
  return c;
}
export const validHex = (s) => /^#[0-9a-f]{6}$/i.test(s);
export function parseHex(s) {
  s = String(s).trim().replace(/^#?/, '#');
  if (/^#[0-9a-f]{3}$/i.test(s)) s = '#' + [...s.slice(1)].map((c) => c + c).join('');
  return validHex(s) ? s.toLowerCase() : null;
}
