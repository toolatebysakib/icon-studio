// Turns icons into files, then opens each file again and compares it with the preview.
import { zipSync, zlibSync, strToU8 } from 'fflate';
import { build } from './render.js';
import { dataUrl } from './svg.js';
import { image, canvas, pixelLum } from './measure.js';
import { mix } from './color.js';
import { clean } from './style.js';

export async function draw(it, size, opts = {}) {
  const c = canvas(size), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.drawImage(await image(dataUrl(build(it, { size, ...opts }))), 0, 0, size, size); return c;
}
const blobOf = (c) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(Error('This browser could not make the PNG'))), 'image/png'));
const bytes = async (b) => new Uint8Array(await b.arrayBuffer());
export const png = async (it, size, opts) => blobOf(await draw(it, size, opts));
export function save(data, name, type) { const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); }

// Share of the picture that differs visibly between a finished file and the preview's own drawing.
export async function verify(blob, it, size, opts) {
  const u = URL.createObjectURL(blob);
  try {
    const im = await image(u), N = Math.min(256, size), a = canvas(N), b = canvas(N), ax = a.getContext('2d', { willReadFrequently: true }), bx = b.getContext('2d', { willReadFrequently: true });
    ax.imageSmoothingQuality = bx.imageSmoothingQuality = 'high'; ax.drawImage(im, 0, 0, N, N); bx.drawImage(await image(dataUrl(build(it, { size: 1024, ...opts }))), 0, 0, N, N);
    const p = ax.getImageData(0, 0, N, N).data, q = bx.getImageData(0, 0, N, N).data; let bad = 0;
    for (let i = 0; i < p.length; i += 4) { const e = p[i + 3] / 255, f = q[i + 3] / 255; if (Math.max(Math.abs(p[i] * e - q[i] * f), Math.abs(p[i + 1] * e - q[i + 1] * f), Math.abs(p[i + 2] * e - q[i + 2] * f), Math.abs(p[i + 3] - q[i + 3])) > 56) bad++; }
    const share = bad / (N * N); return { ok: im.width === size && im.height === size && share < 0.03, width: im.width, height: im.height, share };
  } finally { URL.revokeObjectURL(u); }
}
// Can the symbol still be told from its tile at 32 pixels?
export async function legible(it) {
  const N = 32, on = (await draw(it, N, { frame: 'flat' })).getContext('2d').getImageData(0, 0, N, N).data, off = (await draw({ ...it, style: { ...it.style, glyphOpacity: 0 } }, N, { frame: 'flat' })).getContext('2d').getImageData(0, 0, N, N).data;
  const list = []; for (let i = 0; i < on.length; i += 4) { const d = Math.abs(on[i] - off[i]) + Math.abs(on[i + 1] - off[i + 1]) + Math.abs(on[i + 2] - off[i + 2]) + Math.abs(on[i + 3] - off[i + 3]); if (d < 24) continue; const over = (a, j) => [0, 1, 2].map((k) => (a[j + k] * a[j + 3] + 255 * (255 - a[j + 3])) / 255), L1 = pixelLum(...over(on, i)), L2 = pixelLum(...over(off, i)); list.push((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)); }
  if (list.length < 12) return { ratio: 1, share: list.length / 1024 };
  list.sort((a, b) => b - a); return { ratio: list[Math.floor(list.length * 0.3)], share: list.length / 1024 };
}

function ico(list) { // list: [size, png bytes]
  const head = 6 + list.length * 16, out = new Uint8Array(head + list.reduce((n, [, b]) => n + b.length, 0)), v = new DataView(out.buffer); v.setUint16(2, 1, true); v.setUint16(4, list.length, true); let at = head;
  list.forEach(([s, b], i) => { const o = 6 + i * 16; out[o] = out[o + 1] = s >= 256 ? 0 : s; v.setUint16(o + 4, 1, true); v.setUint16(o + 6, 32, true); v.setUint32(o + 8, b.length, true); v.setUint32(o + 12, at, true); out.set(b, at); at += b.length; }); return out;
}
function icns(list) { // list: [type, png bytes]
  const out = new Uint8Array(8 + list.reduce((n, [, b]) => n + 8 + b.length, 0)), v = new DataView(out.buffer); out.set(strToU8('icns')); v.setUint32(4, out.length); let at = 8;
  for (const [t, b] of list) { out.set(strToU8(t), at); v.setUint32(at + 4, b.length + 8); out.set(b, at + 8); at += 8 + b.length; } return out;
}
const flat = { frame: 'flat' }, square = { frame: 'square' };
// Phones cut the corners themselves and do not accept see-through icons.
const opaque = (it) => (clean(it.style).bgType === 'transparent' ? { ...it, style: { ...it.style, bgType: 'solid', bgColor1: '#ffffff', enableShadow: false } } : it);
const inset = (it, k) => ({ ...it, style: { ...it.style, iconScale: it.style.iconScale * k, offsetX: it.style.offsetX * k, offsetY: it.style.offsetY * k } });
const P = async (it, s, o) => bytes(await png(it, s, o));
const themeOf = (it) => { const s = clean(it.style); return s.bgType === 'transparent' ? '#ffffff' : s.bgType === 'solid' ? s.bgColor1 : mix(s.bgColor1, s.bgColor2, 0.5); };

export const PACKS = {
  web: { name: 'Website', detail: 'favicon.ico, icon.svg, touch icon, web app icons and the lines to paste', files: async (it) => {
    const o = opaque(it), f = {};
    f['favicon.ico'] = ico(await Promise.all([16, 32, 48].map(async (s) => [s, await P(it, s, flat)])));
    f['icon.svg'] = strToU8(build(it, { size: 512, ...flat })); f['apple-touch-icon.png'] = await P(o, 180, square);
    f['icon-192.png'] = await P(it, 192, flat); f['icon-512.png'] = await P(it, 512, flat); f['icon-maskable-512.png'] = await P(inset(o, 0.82), 512, square);
    f['site.webmanifest'] = strToU8(JSON.stringify({ name: it.name, short_name: it.name.slice(0, 12), icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }], theme_color: themeOf(it), background_color: '#ffffff', display: 'standalone' }, null, 2));
    f['put-in-head.html'] = strToU8(`<link rel="icon" href="/favicon.ico" sizes="32x32">\n<link rel="icon" href="/icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">\n<meta name="theme-color" content="${themeOf(it)}">\n`); return f; } },
  ios: { name: 'iPhone and iPad', detail: 'AppIcon.appiconset for Xcode, 1024 px, square and opaque', files: async (it) => ({ 'AppIcon.appiconset/AppIcon.png': await opaquePng(opaque(it), 1024), 'AppIcon.appiconset/Contents.json': strToU8(JSON.stringify({ images: [{ filename: 'AppIcon.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }], info: { author: 'xcode', version: 1 } }, null, 2)) }) },
  android: { name: 'Android', detail: 'Launcher icons, adaptive layers and the 512 px Play Store image', files: async (it) => {
    const o = opaque(it), f = {};
    for (const [d, s, l] of [['mdpi', 48, 108], ['hdpi', 72, 162], ['xhdpi', 96, 216], ['xxhdpi', 144, 324], ['xxxhdpi', 192, 432]]) {
      f[`res/mipmap-${d}/ic_launcher.png`] = await P(it, s, flat); f[`res/mipmap-${d}/ic_launcher_round.png`] = await P({ ...o, style: { ...o.style, shape: 'rounded', borderRadius: 50 } }, s, flat);
      const c = canvas(l), q = Math.round((l * 72) / 108), a = Math.round((l - q) / 2); c.getContext('2d').drawImage(await draw(o, q, { frame: 'flat', transparent: true }), a, a); f[`res/mipmap-${d}/ic_launcher_foreground.png`] = await bytes(await blobOf(c));
      f[`res/mipmap-${d}/ic_launcher_background.png`] = await P({ ...o, style: { ...o.style, glyphOpacity: 0, enableClassicSweep: false } }, l, square);
    }
    const xml = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n  <background android:drawable="@mipmap/ic_launcher_background" />\n  <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n</adaptive-icon>\n';
    f['res/mipmap-anydpi-v26/ic_launcher.xml'] = strToU8(xml); f['res/mipmap-anydpi-v26/ic_launcher_round.xml'] = strToU8(xml); f['play-store-512.png'] = await opaquePng(o, 512); return f; } },
  desktop: { name: 'Windows and Mac', detail: 'app.ico with 7 sizes and app.icns with 10', files: async (it) => {
    const mac = async (s) => { const c = canvas(s), q = Math.round(s * 0.8047), a = Math.round((s - q) / 2); c.getContext('2d').drawImage(await draw(it, q, flat), a, a); return bytes(await blobOf(c)); };
    return { 'app.ico': ico(await Promise.all([16, 24, 32, 48, 64, 128, 256].map(async (s) => [s, await P(it, s, flat)]))), 'app.icns': icns(await Promise.all([['icp4', 16], ['icp5', 32], ['ic11', 32], ['ic12', 64], ['ic07', 128], ['ic13', 256], ['ic08', 256], ['ic14', 512], ['ic09', 512], ['ic10', 1024]].map(async ([t, s]) => [t, await mac(s)]))) }; } },
};
async function opaquePng(it, s) { const c = canvas(s), x = c.getContext('2d'); x.fillStyle = themeOf(it); x.fillRect(0, 0, s, s); x.drawImage(await draw(it, s, square), 0, 0); return rgbPng(x.getImageData(0, 0, s, s).data, s); }
export const zip = (f) => zipSync(f, { level: 0 });
// The pictures inside an .ico or .icns file, so they are checked too.
function inside(k, b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length), l = [];
  if (k.endsWith('.ico')) for (let i = 0; i < v.getUint16(4, true); i++) { const at = v.getUint32(18 + i * 16, true); l.push([k, b.slice(at, at + v.getUint32(14 + i * 16, true))]); }
  if (k.endsWith('.icns')) for (let at = 8; at < b.length; at += v.getUint32(at + 4)) l.push([k, b.slice(at + 8, at + v.getUint32(at + 4))]);
  return k.endsWith('.png') ? [[k, b]] : l;
}
export async function checkFiles(files) { let n = 0; for (const [k, b] of Object.entries(files).flatMap(([k, b]) => inside(k, b))) { const u = URL.createObjectURL(new Blob([b])); try { const i = await image(u); if (!i.width) throw 0; n++; } catch { throw Error(`${k} did not open after it was made`); } finally { URL.revokeObjectURL(u); } } return n; }
export { build };

// The App Store refuses a PNG that has an alpha channel at all, and canvases always write one.
const CRC = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
function rgbPng(d, s) {
  const raw = new Uint8Array(s * (s * 3 + 1)); let o = 0;
  for (let y = 0; y < s; y++) { raw[o++] = 1; for (let x = 0; x < s; x++) for (let k = 0; k < 3; k++) { const i = (y * s + x) * 4 + k; raw[o++] = d[i] - (x ? d[i - 4] : 0); } }
  const chunk = (t, b) => { const c = new Uint8Array(b.length + 12), v = new DataView(c.buffer); v.setUint32(0, b.length); c.set(strToU8(t), 4); c.set(b, 8); let r = ~0; for (let i = 4; i < b.length + 8; i++) r = CRC[(r ^ c[i]) & 255] ^ (r >>> 8); v.setUint32(b.length + 8, ~r); return c; };
  const head = new Uint8Array(13), v = new DataView(head.buffer); v.setUint32(0, s); v.setUint32(4, s); head[8] = 8; head[9] = 2;
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('sRGB', new Uint8Array(1)), chunk('IDAT', zlibSync(raw, { level: 8 })), chunk('IEND', new Uint8Array(0))];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
}
