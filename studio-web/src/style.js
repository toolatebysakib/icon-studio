// The style format. Every key the earlier editor used keeps its name, range and default, so saved projects open unchanged.
// The keys under `added` are new; the desktop editor ignores keys it does not know.
import { validHex } from './color.js';
const old = { bgType: 'gradient', bgColor1: '#a897f5', bgColor2: '#6664df', bgAngle: 145, borderRadius: 22.5, iconScale: 0.48, iconRotation: 0, offsetX: 0, offsetY: 0, enableShadow: true, enableInnerLight: true, enableBevel: false, enableClassicSweep: false, enableGlyphShadow: false, enableGlow: false, enableOutline: false, enableGrain: false, enableVignette: false, enableAmbientLight: false, enableMonochrome: false, effectColor: '#ffffff', outlineWidth: 8, glowStrength: 30, grainAmount: 8, shadowStrength: 22, glyphOpacity: 100, iconColorMode: 'original', iconColor1: '#ffffff', iconColor2: '#a6c8ff', iconAngle: 135, removeBg: false, bgTolerance: 40, bgRemoveMode: 'smart', bgRemoveColor: '#ffffff', edgeOnly: true };
const added = { shape: 'rounded', bgColor3: '#ffffff', meshSeed: 1, pattern: 'none', patternStrength: 30, material: 'flat', depth: 60, lineWeight: 1 };
export const defaults = { ...old, ...added };
const ranges = { iconScale: [0.05, 1.5], borderRadius: [0, 50], glyphOpacity: [0, 100], bgTolerance: [0, 255], offsetX: [-100, 100], offsetY: [-100, 100], iconRotation: [-360, 360], glowStrength: [0, 100], outlineWidth: [0, 50], grainAmount: [0, 100], shadowStrength: [0, 100], bgAngle: [-360, 720], iconAngle: [-360, 720], patternStrength: [-100, 100], depth: [0, 100], lineWeight: [0.3, 3], meshSeed: [0, 9999] };
const choices = {
  bgType: ['solid', 'gradient', 'radial', 'mesh', 'transparent'], iconColorMode: ['original', 'solid', 'gradient'], bgRemoveMode: ['smart', 'auto', 'white', 'black', 'custom'],
  shape: ['rounded', 'squircle', 'scallop', 'hexagon'], pattern: ['none', 'rays', 'rings', 'dots', 'grid', 'stripes', 'waves', 'horizon', 'split'], material: ['flat', 'raised', 'clay', 'glass', 'inset', 'metal'],
};
export function clean(v = {}) {
  const r = { ...defaults };
  for (const k in defaults) {
    const x = v?.[k];
    if (typeof x !== typeof defaults[k]) continue;
    if (/color/i.test(k) && k !== 'iconColorMode' && !validHex(x)) continue;
    if (choices[k] && !choices[k].includes(x)) continue;
    if (typeof x === 'number') { if (!Number.isFinite(x)) continue; const [a, b] = ranges[k]; r[k] = Math.min(b, Math.max(a, x)); continue; }
    r[k] = x;
  }
  return r;
}
export const REMOVAL = ['removeBg', 'bgTolerance', 'bgRemoveMode', 'bgRemoveColor', 'edgeOnly'];
export const PLACE = ['iconScale', 'iconRotation', 'offsetX', 'offsetY'];
// A look is everything except where the symbol sits and how its photo background was removed.
export const lookOf = (style) => { const s = clean(style); for (const k of REMOVAL) delete s[k]; return s; };
export function applyLook(style, look) {
  const next = clean(look);
  for (const k of [...REMOVAL, ...PLACE]) next[k] = style[k];
  return next;
}
export function safeName(s) {
  let n = String(s ?? '').normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f]/g, '-').slice(0, 120).trim().replace(/[. ]+$/, '') || 'untitled';
  return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(n) ? '_' + n : n;
}
export function uniqueNames(names, taken = []) {
  const used = new Set(taken.map((n) => n.toLowerCase()));
  return names.map((n) => { const base = safeName(n); let name = base; for (let i = 2; used.has(name.toLowerCase()); i++) name = `${base}-${i}`; used.add(name.toLowerCase()); return name; });
}
export function rename(items, selected, rule, date) {
  const re = rule.regex && rule.find ? new RegExp(rule.find, rule.caseSensitive ? 'g' : 'gi') : null;
  const chosen = items.filter((i) => selected.has(i.id));
  const cap = (w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : '');
  const names = chosen.map((it, k) => {
    let n = !rule.find ? it.name : re ? it.name.replace(re, rule.replace) : it.name.split(rule.find).join(rule.replace);
    const w = n.split(/[ _-]+/).filter(Boolean);
    n = { lower: () => n.toLowerCase(), upper: () => n.toUpperCase(), snake: () => w.join('_').toLowerCase(), kebab: () => w.join('-').toLowerCase(), title: () => w.map(cap).join(' '), camel: () => w.map((x, i) => (i ? cap(x) : x.toLowerCase())).join('') }[rule.case]?.() ?? n;
    const c = String((+rule.start || 0) + k).padStart(Math.min(12, +rule.padding || 0), '0');
    return rule.prefix + (rule.template || '{name}').replace(/\{(name|original|n|index|date)\}/g, (_, t) => ({ name: n, original: it.originalName || it.name, date }[t] ?? c)) + rule.suffix;
  });
  const u = uniqueNames(names, items.filter((i) => !selected.has(i.id)).map((i) => i.name));
  return chosen.map((it, i) => [it.id, u[i]]);
}

// "coffee-bold" reads better as "Coffee" when it stands for an app.
export const nice = (n) => { const t = n.replace(/[-_]+/g, ' ').replace(/ (bold|fill|filled|outline|outlined|line|linear|solid|regular|light|thin|duotone|rounded|sharp|twotone|\d+)\b/gi, '').trim() || n; return t[0].toUpperCase() + t.slice(1); };
export const slug = (n) => nice(n).toLowerCase().replace(/ /g, '-');
