// What the buttons, menus, search box and keys do. Everything goes through here once.
import { S, set, say, style, change, patch, item, add, undo, redo, pref, make, readProject, setLooks, newLook, plain, uid, begin, live, end, save as persist } from './store.js';
import { applyLook, clean, defaults, safeName, uniqueNames, lookOf } from './style.js';
import { sanitize, isColourful, isLine } from './svg.js';
import { ink, inkNow, fit, image, canvas } from './measure.js';
import { shuffle, forIcon, LOOKS } from './looks.js';
import { drawing, title } from './library.js';
import { removeBackground } from './removal.js';
import { save, build } from './output.js';

const colourful = (it) => !it.svg || isColourful(it.svg);
export const START = clean({ ...LOOKS[0].style });
const LINE_START = (svg) => (isLine(svg) ? 0.6 : 0.56);
export async function useIcon(id, chunk, how = S.tap) {
  try {
    const svg = await drawing(id, chunk), k = await ink({ svg, style: {} }), cur = item(), name = title(id).replace(/ /g, '-');
    pref({ recent: [id, ...S.recent.filter((x) => x !== id)] });
    if (how === 'swap' && cur && S.view === 'edit') {
      let st = { ...cur.style, ...fit(k, LINE_START(svg)), removeBg: false };
      if (isColourful(svg) && !colourful(cur)) st = { ...st, ...forIcon(st, true) }
      const keep = cur.name !== cur.originalName; // a name the person typed stays
      const nm = keep ? cur.name : uniqueNames([name], S.items.filter((i) => i !== cur).map((i) => i.name))[0];
      patch({ svg, image: '', processedImage: '', source: id, name: nm, originalName: keep ? cur.originalName : nm, style: clean(st) });
    } else create({ svg, source: id, name }, cur ? cur.style : START, k);
  } catch (e) { say(e.message); }
}
export function create(p, look, k) {
  const c = p.svg ? isColourful(p.svg) : true, st = { ...forIcon(clean(look), c), ...(k ? fit(k, p.svg ? LINE_START(p.svg) : 0.8) : { iconScale: 0.56, offsetX: 0, offsetY: 0, iconRotation: 0 }), removeBg: false };
  if (add(p, st)) { set({ view: 'edit' }); if (location.hash !== '#edit') history.pushState(null, '', '#edit'); }
}
export const goHome = () => { set({ view: 'home', modal: null }); if (location.hash !== '#home') history.pushState(null, '', '#home'); };
export const goEdit = () => { set({ view: 'edit' }); if (location.hash !== '#edit') history.pushState(null, '', '#edit'); };

const each = (fn) => { const ids = S.selected.size ? S.selected : new Set([item()?.id]); change((l) => l.map((it) => (ids.has(it.id) ? { ...it, style: clean(fn(it)) } : it))); };
export const wear = (look) => { if (item()) each((it) => applyLook(it.style, forIcon(look, colourful(it) && look.iconColorMode !== 'original'))); };
export const doShuffle = () => { const it = item(); if (!it) return; const s = shuffle(colourful(it)); style((o) => applyLook(o, s)); set({ spin: (S.spin || 0) + 1 }); };
export const recentre = async () => { const it = item(); if (!it) return; const k = await ink(it), f = fit(k, 0.5); const s = it.style, sc = s.iconScale / f.iconScale; style({ offsetX: s.iconRotation ? 0 : f.offsetX * sc, offsetY: s.iconRotation ? 0 : f.offsetY * sc }); };
export const refit = async () => { const it = item(); if (it) style(fit(await ink(it), it.svg ? LINE_START(it.svg) : 0.8)); };
export const resetStyle = () => { style((o) => ({ ...START, ...Object.fromEntries(['iconScale', 'offsetX', 'offsetY', 'iconRotation'].map((k) => [k, o[k]])) })); say('Style reset', ['Undo', undo]); };

export const chosen = () => (S.selected.size ? S.items.filter((i) => S.selected.has(i.id)) : [item()].filter(Boolean));
export function remove() { const ids = new Set(chosen().map((i) => i.id)); if (!ids.size) return; change((l) => l.filter((i) => !ids.has(i.id))); if (!S.items.length) goHome(); say(ids.size > 1 ? `${ids.size} icons removed` : 'Icon removed', ['Undo', () => { undo(); goEdit(); }]); }
export function duplicate() { const list = chosen().slice(0, 200 - S.items.length); if (!list.length) return; change((l) => { const out = [...l]; for (const it of list) { const n = uniqueNames([it.name + ' copy'], out.map((i) => i.name))[0]; out.push({ ...it, id: uid(), name: n, originalName: n }); } return out; }); set({ active: S.items.length - 1 }); }
export function styleSelected() { const it = item(); if (!it || !S.selected.size) return; each((o) => applyLook(o.style, forIcon(lookOf(it.style), colourful(o) && it.style.iconColorMode !== 'original' && !colourful(it)))); say(`Look copied to ${S.selected.size} icons`, ['Undo', undo]); }
export function saveLook(name) { const it = item(); if (!it) return; setLooks([...S.looks, newLook(name, it.style)]); say(`"${safeName(name)}" saved to your looks`); }

export async function setRemoval(p) {
  const it = item(); style({ ...p }); const now = item(); if (!now.style.removeBg) return;
  if (it.processedImage && p.removeBg && Object.keys(p).length === 1) return;
  set({ busy: 'Removing the background' });
  try { const out = await removeBackground(now); if (item()?.id === now.id) { S.items = S.items.map((x) => (x.id === now.id ? { ...x, processedImage: out } : x)); persist(); } } catch (e) { style({ removeBg: false }); say(e.message.includes('subject') ? e.message : 'The background could not be removed. Try "Plain background".'); }
  set({ busy: null });
}

const readUrl = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
async function photo(file) {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer()), sig = String.fromCharCode(...head);
  if (!(sig.startsWith('\x89PNG') || (head[0] === 255 && head[1] === 216) || (sig.startsWith('RIFF') && sig.endsWith('WEBP')) || sig.startsWith('GIF8') || sig.slice(4, 12) === 'ftypavif')) throw Error(`${file.name}: use an SVG, PNG, JPG or WebP file`);
  const url = await readUrl(file), i = await image(url), big = Math.max(i.width, i.height);
  if (big <= 1600) return url;
  const k = 1600 / big, c = canvas(Math.round(i.width * k), Math.round(i.height * k)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  return head[0] === 255 ? c.toDataURL('image/jpeg', 0.93) : c.toDataURL('image/png');
}
export async function openFiles(files) {
  const list = [...files].slice(0, 200); let n = 0;
  for (const f of list) {
    try {
      if (f.size > 25 * 1024 * 1024) throw Error(`${f.name} is larger than 25 MB`);
      const low = f.name.toLowerCase(), name = safeName(f.name.replace(/\.[^.]+$/, ''));
      if (/\.(iconstudio|iconlooks|json)$/.test(low)) {
        let v; try { v = JSON.parse(await f.text()); } catch { throw Error(`${f.name} is not a readable project`); }
        if (v.format === 'icon-studio-looks') { const l = (v.looks || []).slice(0, 200).filter((x) => x?.style).map((x) => ({ id: uid(), name: safeName(x.name), style: lookOf(x.style) })); setLooks([...S.looks, ...l]); say(`${l.length} looks added`); set({ left: 'looks', modal: null }); }
        else { const items = readProject(v); change(() => items); set({ active: 0, modal: null }); goEdit(); say(`${items.length} icons opened`, ['Undo', undo]); }
        continue;
      }
      if (low.endsWith('.svg') || f.type === 'image/svg+xml') { const svg = sanitize(await f.text()), k = await ink({ svg, style: {} }); create({ svg, name, source: 'Imported' }, item()?.style || START, k); }
      else { const img = await photo(f), k = await ink({ image: img, style: {} }), full = k.w > 0.96 && k.h > 0.96; create({ image: img, name, source: 'Imported' }, item()?.style || START, k); if (full) style({ iconScale: 0.62, offsetX: 0, offsetY: 0 }); }
      n++;
    } catch (e) { say(e.message || 'This file could not be opened'); }
  }
  if (n > 1) say(`${n} images added`);
}
export function pickFiles(accept) { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = accept || '.svg,.png,.jpg,.jpeg,.webp,.iconstudio,.iconlooks,.json'; i.style.display = 'none'; i.onchange = () => { openFiles(i.files); i.remove(); }; document.body.append(i); i.click(); }
export const saveProject = () => { save(JSON.stringify(plain()), 'Icon Studio.iconstudio', 'application/json'); say('Project file saved'); };
export const saveLooks = () => { save(JSON.stringify({ format: 'icon-studio-looks', version: 1, looks: S.looks }), 'Icon Studio.iconlooks', 'application/json'); };
export const newProject = () => { change(() => []); set({ selected: new Set(), modal: null }); goHome(); say('New project started', ['Undo', () => { undo(); goEdit(); }]); };

export async function copySvg() { try { await navigator.clipboard.writeText(build(item(), { size: 1024, frame: S.margin === 'shadow' ? 'auto' : 'flat' })); say('SVG code copied'); } catch { say('This browser did not allow copying. Use Export instead.'); } }
export async function copyPng() { try { const { png } = await import('./output.js'); await navigator.clipboard.write([new ClipboardItem({ 'image/png': png(item(), S.exportSize, { frame: S.margin === 'shadow' ? 'auto' : 'flat' }) })]); say(`PNG copied, ${S.exportSize} px`); } catch { say('This browser did not allow copying. Use Export instead.'); } }

export const nudge = (dx, dy) => style((o) => ({ offsetX: o.offsetX + dx, offsetY: o.offsetY + dy }));
export const grow = (k) => style((o) => ({ iconScale: o.iconScale * k }));
export const COMMANDS = () => [
  ['Shuffle the look', 'S', doShuffle], ['Export', 'E', () => set({ modal: 'export' })], ['Copy PNG', '', copyPng], ['Copy SVG code', '', copySvg],
  ['Undo', 'Ctrl Z', undo], ['Redo', 'Ctrl Shift Z', redo], ['Centre the symbol', 'C', recentre], ['Fit the symbol to the tile', 'F', refit], ['Reset the style', '', resetStyle],
  ['Duplicate icon', 'D', duplicate], ['Delete icon', 'Del', remove], ['Rename many icons', '', () => set({ modal: 'rename' })], ['Save this look', '', () => set({ modal: 'savelook' })],
  ['See it on a phone', '2', () => set({ scene: 'phone' })], ['See it in a dock', '3', () => set({ scene: 'dock' })], ['See it in a browser tab', '4', () => set({ scene: 'browser' })], ['See all sizes', '5', () => set({ scene: 'sizes' })], ['Back to the canvas', '1', () => set({ scene: 'canvas' })],
  ['Upload an image', '', () => pickFiles()], ['Open a project', '', () => pickFiles('.iconstudio,.iconlooks,.json')], ['Save project file', '', saveProject], ['Start a new project', '', newProject], ['Start page', '', goHome],
  ['Settings, downloads and licences', '', () => set({ modal: 'settings' })], ['Keyboard shortcuts', '?', () => set({ modal: 'keys' })],
];

