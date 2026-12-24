import { GROUPS, BANGLA, STYLE_WORDS, STOP, QUALITY, LINE_SETS, SOLID_SETS } from './words.js';
import { gunzip } from './gzip.js';
let sets = [], setAt = {}, name = [], setOf, tokens, starts = [];
const bn = Object.fromEntries(Object.entries(BANGLA).map(([k, v]) => [k.normalize('NFC'), v]));
// Misspellings that a few icons really carry in their names, so the usual correction would not start.
const SPELL = { calender: 'calendar', recieve: 'receive', seperate: 'separate', adress: 'address', calander: 'calendar' };
const related = new Map();
for (const g of GROUPS) for (const w of g) { if (!related.has(w)) related.set(w, new Map()); g.forEach((x, i) => { if (x !== w) related.get(w).set(x, Math.max(related.get(w).get(x) || 0, g[0] === w ? 0.72 - i * 0.05 : 0.5 - i * 0.04)); }); }

async function load(base) {
  const [meta, raw] = await Promise.all([fetch(base + 'art/sets.json').then((r) => r.json()), fetch(base + 'library/index.json.gz').then((r) => { if (!r.ok) throw Error('The icon list did not load'); return r.arrayBuffer(); })]);
  const index = JSON.parse(await gunzip(raw));
  sets = meta.collections; let total = 0;
  sets.forEach((s, i) => { setAt[s.id] = i; starts[i] = total; total += index[s.id].length; });
  setOf = new Uint8Array(total); tokens = new Map(); let k = 0;
  sets.forEach((s, i) => { for (const n of index[s.id]) { name.push(n); setOf[k] = i; for (const w of new Set(n.split(/[-_]/))) { if (!w) continue; let l = tokens.get(w); if (!l) tokens.set(w, (l = [])); l.push(k); } k++; } });
  return { count: meta.count, sets: sets.map(({ starts: _, ...s }) => s) };
}
const chunkOf = (id) => { const i = setOf[id], pos = id - starts[i], c = sets[i].starts; let a = 0, b = c.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (c[m] <= pos) a = m; else b = m - 1; } return a; };
const out = (id) => [sets[setOf[id]].id, name[id], chunkOf(id)];
function near(a, b, max) { // edit distance with neighbouring swaps, stops early
  if (Math.abs(a.length - b.length) > max) return 9;
  let p2, p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const c = [i]; let lo = i; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1); lo = Math.min(lo, c[j]); } if (lo > max) return 9; p2 = p; p = c; }
  return p[b.length];
}
function expand(w) {
  const m = new Map(), put = (t, s) => { if (tokens.has(t) && (m.get(t) || 0) < s) m.set(t, s); };
  const forms = [w]; if (w.length > 3 && w.endsWith('s')) forms.push(w.slice(0, -1)); else forms.push(w + 's'); if (w.length > 5 && w.endsWith('ing')) forms.push(w.slice(0, -3), w.slice(0, -3) + 'e');
  forms.forEach((f, i) => put(f, i ? 0.95 : 1));
  for (const f of forms) for (const [r, s] of related.get(f) || []) put(r, s);
  let hits = 0;
  if (w.length > 1) for (const t of tokens.keys()) { if (t === w) { hits += 3; continue; } if (t.startsWith(w)) { put(t, 0.45 + 0.4 * (w.length / t.length)); hits++; } else if (w.length > 2 && t.includes(w)) { put(t, 0.3); hits++; } }
  let fixed = null;
  if (!hits && w.length > 3) { let best = 9; const max = w.length > 6 ? 2 : 1; for (const [t, l] of tokens) { if (t.length < 3) continue; const d = near(w, t, max); if (d <= max) { const s = 0.7 - d * 0.15 + Math.min(0.1, l.length / 5000); put(t, s); if (d < best || (d === best && l.length > (tokens.get(fixed)?.length || 0))) { best = d; fixed = t; } } } if (fixed) for (const [r, s] of related.get(fixed) || []) put(r, s * 0.7); }
  return [m, fixed];
}
const kindOf = (id) => { const s = sets[setOf[id]]; if (s.color) return 'color'; const w = name[id].split('-'); if (w.some((x) => x === 'fill' || x === 'filled' || x === 'solid' || x === 'bold')) return 'solid'; if (w.some((x) => ['outline', 'outlined', 'line', 'linear', 'light', 'thin', 'stroke', 'regular', 'broken'].includes(x)) || LINE_SETS.has(s.id)) return 'line'; if (SOLID_SETS.has(s.id)) return 'solid'; return ['tabler', 'ph', 'hugeicons', 'heroicons', 'solar', 'mingcute', 'ri', 'fluent', 'boxicons', 'iconamoon', 'streamline'].includes(s.id) ? 'line' : 'solid'; };
function search({ q = '', set = '', category = '', kind = '', limit = 1200, loose = false }) {
  let fixed0 = null; const words = [...new Set(q.toLowerCase().normalize('NFC').split(/[\s\-_,.:/]+/).filter(Boolean).map((w) => bn[w] || w))], core = words.filter((w) => !STOP.has(w)), use = core.length ? core : words;
  use.forEach((w, i) => { if (SPELL[w]) { fixed0 = [w, SPELL[w]]; use[i] = SPELL[w]; } });
  const only = set ? setAt[set] : -1, pass = (id) => (only < 0 || setOf[id] === only) && (!category || sets[setOf[id]].category === category) && (!kind || kindOf(id) === kind);
  if (!use.length) { const list = []; let total = 0; if (only >= 0 && !kind) { const n = sets[only].count; for (let i = 0; i < n; i++) list.push(starts[only] + i); return { total: n, items: list.slice(0, limit).map(out) }; } for (let id = 0; id < name.length; id++) if (pass(id)) { total++; if (list.length < limit) list.push(id); } return { total, items: list.map(out) }; }
  const score = new Map(), hit = new Map(); let fixed = fixed0;
  use.forEach((w, i) => { const [m, f] = expand(w); if (f) fixed = [w, f]; const mine = new Map(); for (const [t, s] of m) for (const id of tokens.get(t)) if ((mine.get(id) || 0) < s) mine.set(id, s); for (const [id, s] of mine) { score.set(id, (score.get(id) || 0) + s); hit.set(id, (hit.get(id) || 0) + 1); } });
  let ids = [...score.keys()].filter((id) => hit.get(id) === use.length && pass(id));
  if (!ids.length || (loose && ids.length < 12)) ids = [...score.keys()].filter(pass);
  const rank = new Map();
  for (const id of ids) { const s = sets[setOf[id]], w = name[id].split('-'); let extra = 0; for (const x of w) if (!STYLE_WORDS.has(x)) extra++; if (score.get(id) / use.length < 0.75 && extra - use.length > 1) { rank.set(id, -9); continue; } rank.set(id, score.get(id) / use.length + hit.get(id) * 0.3 + (QUALITY[s.id] || 0) * 0.6 - Math.max(0, extra - use.length) * 0.09 - (w.includes('off') || w.includes('slash') ? 0.15 : 0) - (s.category.startsWith('Archive') ? 0.15 : 0)); }
  { const good = ids.filter((id) => rank.get(id) > -9); if (good.length) ids = good; }
  ids.sort((a, b) => rank.get(b) - rank.get(a) || a - b);
  if (/coffee|tea|drink|cafe/.test(use.join(' '))) ids = ids.filter((id) => !(sets[setOf[id]].id === 'solar' && /^cup/.test(name[id])) && !/trophy|award|worldcup/.test(name[id]));
  const top = ids.slice(0, 4000), seen = {}; for (const id of top) { const k = setOf[id]; seen[k] = (seen[k] || 0) + 1; rank.set(id, rank.get(id) - Math.min(0.5, seen[k] * 0.035)); } top.sort((a, b) => rank.get(b) - rank.get(a) || a - b);
  return { total: ids.length, items: top.slice(0, limit).map(out), fixed };
}
const coreName = (n) => n.split('-').filter((w) => !STYLE_WORDS.has(w)).join('-');
function suggest(q, n = 12) { // different drawings for one idea, solid shapes first because they read best at small sizes
  const r = search({ q, limit: 900, loose: true }), used = {}, sets2 = {}, list = [];
  for (const pass of [0, 1, 2]) for (const it of r.items) { if (list.length >= n) break; const [s, nm] = it, c = coreName(nm), key = s + nm; if (list.some((x) => x[0] + x[1] === key) || (used[c] || 0) > pass || (sets2[s] || 0) > 1 + pass) continue; if (!pass && !(QUALITY[s] > 0.2)) continue; const k = kindOf(posOf(s, nm)); if (!pass && k === 'line') continue; if (k === 'color' && list.filter((x) => sets[setAt[x[0]]].color).length >= 2) continue; used[c] = (used[c] || 0) + 1; sets2[s] = (sets2[s] || 0) + 1; list.push(it); }
  return { items: list, fixed: r.fixed };
}
function posOf(s, n) { const i = setAt[s]; if (i == null) return -1; let a = starts[i], b = a + sets[i].count - 1; for (const id of tokens.get(n.split(/[-_]/).find(Boolean)) || []) if (id >= a && id <= b && name[id] === n) return id; return -1; }
const ready = {}; let boot;
self.onmessage = async ({ data: { id, op, arg } }) => {
  try {
    let r;
    if (op === 'load') { boot ||= load(arg).catch((e) => { boot = null; name = []; throw e; }); r = await boot; } else { await boot; if (op === 'search') r = search(arg); if (op === 'suggest') r = suggest(arg); if (op === 'similar') { const c = coreName(arg.split(':')[1]).replace(/-/g, ' '); r = search({ q: c || arg.split(':')[1], limit: 240 }); r.items = r.items.filter(([s, n]) => `${s}:${n}` !== arg); } if (op === 'locate') r = arg.map((x) => { const [s, ...n] = x.split(':'), p = posOf(s, n.join(':')); return p < 0 ? null : out(p); }); if (op === 'random') { r = []; while (r.length < arg) { const p = Math.floor(Math.random() * name.length); if (QUALITY[sets[setOf[p]].id] > 0.25 && kindOf(p) !== 'line') r.push(out(p)); } } }
    self.postMessage({ id, r });
  } catch (e) { self.postMessage({ id, e: e.message }); }
};
