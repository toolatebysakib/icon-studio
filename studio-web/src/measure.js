// Finds where the ink really is, so symbols from different sets are fitted, centred and snapped by eye rather than by their box.
import { dataUrl } from './svg.js';
import { lum } from './color.js';
export async function image(src) { const i = new Image(); i.src = src; await i.decode(); return i; }
export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const known = new Map(); const FULL = { x: 0, y: 0, w: 1, h: 1, cx: 0.5, cy: 0.5, ok: false };
const keyOf = (it) => (it.style?.removeBg && it.processedImage) || it.svg || it.image;
export const inkNow = (it) => known.get(keyOf(it)) || FULL;
export async function ink(it) {
  const key = keyOf(it); if (known.has(key)) return known.get(key);
  let r = FULL;
  try {
    const N = 160, c = canvas(N), x = c.getContext('2d', { willReadFrequently: true });
    if (key === it.svg) x.drawImage(await image(dataUrl(it.svg.replace(/^<svg/, '<svg width="160" height="160"'))), 0, 0, N, N);
    else { const i = await image(key), k = N / Math.max(i.width, i.height); x.drawImage(i, (N - i.width * k) / 2, (N - i.height * k) / 2, i.width * k, i.height * k); }
    const d = x.getImageData(0, 0, N, N).data; let a = N, b = N, e = -1, f = -1, sx = 0, sy = 0, m = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = d[(j * N + i) * 4 + 3]; if (v > 24) { if (i < a) a = i; if (i > e) e = i; if (j < b) b = j; if (j > f) f = j; sx += i * v; sy += j * v; m += v; } }
    if (e >= 0) r = { x: a / N, y: b / N, w: (e - a + 1) / N, h: (f - b + 1) / N, cx: (sx / m + 0.5) / N, cy: (sy / m + 0.5) / N, ok: true };
  } catch { /* keep the full box */ }
  if (known.size > 600) known.clear(); known.set(key, r); return r;
}
// Size and position that make the ink fill `size` of the tile, balanced between its middle and its weight.
export function fit(k, size = 0.56) {
  const long = Math.max(k.w, k.h), area = k.w * k.h / (long * long), scale = (size * (1 + (1 - area) * 0.12)) / long, mx = (k.x + k.w / 2) * 0.65 + k.cx * 0.35, my = (k.y + k.h / 2) * 0.65 + k.cy * 0.35;
  return { iconScale: Math.min(1.5, scale), offsetX: -(mx - 0.5) * scale * 100, offsetY: -(my - 0.5) * scale * 100, iconRotation: 0 };
}
// Small stand-ins keep dozens of live thumbnails quick when the symbol is a photo or a very detailed drawing.
const small = new Map();
export function light(it, ready, px = 192) {
  const key = keyOf(it); if (!key || key.length < 24000) return it;
  const k = px + key.slice(-80) + key.length, v = small.get(k);
  if (v && v !== 1) return { ...it, svg: '', image: v, processedImage: it.style.removeBg && it.processedImage ? v : '', colourful: true };
  if (!v) { small.set(k, 1); (async () => { try { const i = await image(key === it.svg ? dataUrl(it.svg.replace(/^<svg/, `<svg width="${px}" height="${px}"`)) : key), z = Math.min(1, px / Math.max(i.width, i.height)), c = canvas(Math.max(1, Math.round(i.width * z)), Math.max(1, Math.round(i.height * z))); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); small.set(k, c.toDataURL('image/png')); ready?.(); } catch { small.delete(k); } })(); }
  return it;
}
export const pixelLum = (r, g, b) => lum('#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''));
