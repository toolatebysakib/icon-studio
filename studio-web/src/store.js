// The app's state, history and saving. Storage keys and formats are the ones the earlier editor used.
import { useEffect, useState } from 'preact/hooks';
import { clean, defaults, safeName, uniqueNames, lookOf } from './style.js';
import { sanitize, validImage } from './svg.js';

const local = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window or full */ } } };
const json = (k, d) => { try { return JSON.parse(local.get(k)) ?? d; } catch { return d; } };
export const uid = () => Date.now().toString(16) + '-' + Math.random().toString(16).slice(2, 10);
const prefs = json('icon-studio-ui', {});

export const S = {
  items: [], active: 0, selected: new Set(), past: [], future: [], saved: 'saved', loaded: false,
  view: 'home', left: 'icons', tool: 'icons', scene: 'canvas', group: 'background', modal: null, toast: null, busy: null,
  tap: prefs.tap || 'swap', recent: prefs.recent || [], exportSize: prefs.exportSize || 1024, margin: prefs.margin ?? 'shadow', hinted: !!prefs.hinted,
  theme: local.get('icon-studio-theme') || 'light', looks: (json('icon-studio-looks-v1', []) || []).filter((l) => l?.style), favs: json('icon-studio-favorites', []),
  shortcut: json('icon-studio-search-shortcut', { key: 'space', code: 'Space', shift: true, ctrl: false, alt: false, meta: false }),
};
const subs = new Set(); let queued = false;
const emit = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; for (const f of subs) f(); }); };
export function useStore() { const [, t] = useState(0); useEffect(() => { const f = () => t((n) => n + 1); subs.add(f); return () => subs.delete(f); }, []); return S; }
export function set(p) { Object.assign(S, p); emit(); }
export const item = () => S.items[S.active];
export const pref = (p) => { set(p); local.set('icon-studio-ui', JSON.stringify({ tap: S.tap, recent: S.recent.slice(0, 48), exportSize: S.exportSize, margin: S.margin, hinted: S.hinted })); };
let toastT; export function say(text, action) { clearTimeout(toastT); set({ toast: { text, action } }); toastT = setTimeout(() => set({ toast: null }), action ? 7000 : 3200); }

// ---- history: `change` is one step; `begin` + `live` + `end` make one step out of a drag ----
const LIMIT = 80;
function remember(items) { S.past = [...S.past.slice(-LIMIT + 1), { items, active: S.active }]; S.future = []; }
let held = null;
export const begin = () => { held ??= S.items; };
export function live(fn) { begin(); S.items = S.items.map((it, i) => (i === S.active ? { ...it, style: clean({ ...it.style, ...fn(it.style) }) } : it)); emit(); }
export function end() { if (held && held !== S.items) { remember(held); save(); } held = null; emit(); }
export function change(fn) { end(); const next = fn(S.items); if (next === S.items) return; remember(S.items); S.items = next; S.active = Math.max(0, Math.min(S.active, next.length - 1)); S.selected = new Set([...S.selected].filter((id) => next.some((i) => i.id === id))); save(); emit(); }
export const style = (p) => change((l) => l.map((it, i) => (i === S.active ? { ...it, style: clean({ ...it.style, ...(typeof p === 'function' ? p(it.style) : p) }) } : it)));
export const patch = (p) => change((l) => l.map((it, i) => (i === S.active ? { ...it, ...p } : it)));
function step(from, to) { end(); const s = S[from].at(-1); if (!s) return; S[to] = [...S[to], { items: S.items, active: S.active }]; S[from] = S[from].slice(0, -1); S.items = s.items; S.active = Math.min(s.active, s.items.length - 1); save(); emit(); }
export const undo = () => step('past', 'future'); export const redo = () => step('future', 'past');

// ---- saving ----
const db = (mode, fn) => new Promise((ok, no) => { const q = indexedDB.open('icon-studio', 1); q.onupgradeneeded = () => q.result.createObjectStore('workspace'); q.onerror = () => no(q.error); q.onsuccess = () => { const d = q.result, t = d.transaction('workspace', mode), r = fn(t.objectStore('workspace')); t.oncomplete = () => { ok(r.result); d.close(); }; t.onerror = t.onabort = () => { no(t.error); d.close(); }; }; });
let timer, dirty = false;
export const plain = () => ({ version: 2, items: S.items });
export function save() { dirty = true; S.saved = S.locked ? 'error' : 'saving'; clearTimeout(timer); timer = setTimeout(flush, 350); }
export async function flush() { if (!dirty || !S.loaded) return; dirty = false; clearTimeout(timer); try { await db('readwrite', (s) => s.put(plain(), 'current')); if (!dirty) set({ saved: 'saved' }); } catch { set({ saved: 'error' }); } }
export function readProject(v) {
  if (v?.version !== 2 || !Array.isArray(v.items) || v.items.length > 200) throw Error('This is not an Icon Studio project');
  const ids = new Set();
  return v.items.map((it) => {
    const svg = it.svg ? sanitize(it.svg) : '', image = it.image || '', processedImage = validImage(it.processedImage) ? it.processedImage : '';
    if (!svg && !validImage(image)) throw Error('This project has an icon without a drawing');
    let id = it.id; if (!id || ids.has(id)) id = uid(); ids.add(id);
    const name = safeName(it.name); return { id, name, originalName: it.originalName || name, svg, image, source: it.source || 'Imported', style: clean(it.style), processedImage };
  });
}
export async function restore() {
  try { const v = await db('readonly', (s) => s.get('current')); if (v?.items?.length) S.items = readProject(v); } catch (e) { console.error(e); say('Your saved icons could not be opened. They were left as they are.'); S.locked = true; }
  // The old editor saved an untouched sample on first visit; that is not somebody's work.
  if (S.items.length === 1 && S.items[0].name === 'photos' && JSON.stringify(S.items[0].style) === JSON.stringify(clean(defaults))) S.items = [];
  S.loaded = !S.locked; const edit = S.items.length && !/^#(home)?$/.test(location.hash || 'x'); set({ view: edit ? 'edit' : 'home' });
}
export function setTheme(t) { local.set('icon-studio-theme', t); set({ theme: t }); }
export function setLooks(l) { local.set('icon-studio-looks-v1', JSON.stringify(l)); set({ looks: l }); }
export function setShortcut(s) { local.set('icon-studio-search-shortcut', JSON.stringify(s)); set({ shortcut: s }); }
export function favourite(id) { const f = S.favs.includes(id) ? S.favs.filter((x) => x !== id) : [...S.favs, id]; local.set('icon-studio-favorites', JSON.stringify(f)); set({ favs: f }); }
export const newLook = (name, st) => ({ id: uid(), name: safeName(name), style: lookOf(st) });

export function make(p, st) { const name = uniqueNames([p.name], S.items.map((i) => i.name))[0]; return { id: uid(), originalName: name, svg: '', image: '', source: 'Imported', processedImage: '', ...p, name, style: clean(st) }; }
export function add(p, st) {
  if (S.items.length >= 200) { say('A project holds up to 200 icons'); return false; }
  const it = make(p, st); change((l) => [...l, it]); set({ active: S.items.length - 1 }); return true;
}
