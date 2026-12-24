// Finds icons (in a worker) and fetches their drawings in small pieces.
import { sanitize } from './svg.js';
import { gunzip } from './gzip.js';
const base = new URL('./', location.href.split('#')[0].split('?')[0]).href;
let worker, n = 0; const waiting = new Map();
const call = (op, arg) => new Promise((ok, no) => {
  if (!worker) { worker = new Worker(new URL(window.__WORKER, base)); worker.onmessage = ({ data }) => { const w = waiting.get(data.id); waiting.delete(data.id); data.e ? w[1](Error(data.e)) : w[0](data.r); }; worker.onerror = () => { for (const w of waiting.values()) w[1](Error('Search stopped working')); waiting.clear(); worker = null; }; }
  waiting.set(++n, [ok, no]); worker.postMessage({ id: n, op, arg });
});
export const lib = { count: 382085, sets: [], ready: false, failed: false, byId: {} };
let loading;
export function loadLibrary() {
  return (loading ||= call('load', base).then((r) => { Object.assign(lib, r, { ready: true, failed: false }); for (const s of r.sets) lib.byId[s.id] = s; return lib; }).catch((e) => { loading = null; lib.failed = true; throw e; }));
}
const ready = (op) => async (arg) => { await loadLibrary(); return call(op, arg); };
export const search = ready('search'), suggest = ready('suggest'), similar = ready('similar'), locate = ready('locate'), random = ready('random');

const drawn = new Map(), pieces = new Map(); let builtIn;
export const remember = (o) => { for (const k in o) drawn.set(k, o[k]); };
const extra = () => (builtIn ||= fetch(base + 'starter.json').then((r) => r.json()).then((a) => { for (const i of a) if (!drawn.has(i.fullName)) drawn.set(i.fullName, sanitize(i.svg)); }).catch((e) => { builtIn = null; throw e; }));
let active = 0; const queue = [];
const slot = () => new Promise((ok) => { const go = () => { active++; ok(); }; active < 10 ? go() : queue.push(go); });
const done = () => { active--; queue.shift()?.(); };
function piece(set, chunk) {
  const key = `${set}/${chunk}`;
  if (!pieces.has(key)) {
    const p = (async () => { await slot(); try { const r = await fetch(`${base}art/${key}.json.gz`); if (!r.ok) throw Error('This icon did not load'); return JSON.parse(await gunzip(await r.arrayBuffer())); } finally { done(); } })();
    p.catch(() => pieces.delete(key)); pieces.set(key, p);
    if (pieces.size > 90) pieces.delete(pieces.keys().next().value);
  }
  return pieces.get(key);
}
export const peek = (id) => drawn.get(id);
export async function drawing(id, chunk) {
  if (drawn.has(id)) return drawn.get(id);
  const at = id.indexOf(':'), set = id.slice(0, at), nm = id.slice(at + 1);
  if (['apple', 'brands', 'ui'].includes(set)) { await extra(); if (drawn.has(id)) return drawn.get(id); }
  if (chunk == null) { const [l] = await locate([id]); if (!l) { await extra(); if (drawn.has(id)) return drawn.get(id); throw Error('This icon is no longer in the library'); } chunk = l[2]; }
  const row = (await piece(set, chunk))[nm]; if (!row) throw Error('This icon did not load');
  const svg = sanitize(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${row[3] || 0} ${row[4] || 0} ${row[1]} ${row[2]}">${row[0]}</svg>`);
  if (drawn.size > 3000) for (const k of [...drawn.keys()].slice(0, 800)) drawn.delete(k);
  drawn.set(id, svg); return svg;
}
export const title = (id) => id.slice(id.indexOf(':') + 1).replace(/[-_]/g, ' ');
