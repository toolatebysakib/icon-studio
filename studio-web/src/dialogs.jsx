import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { S, useStore, item, set, pref, say, change, setTheme, setShortcut } from './store.js';
import { COMMANDS, chosen, copyPng, copySvg, saveLook, saveProject, pickFiles, newProject, useIcon } from './actions.js';
import { rename, uniqueNames } from './style.js';
import { lib, search, loadLibrary } from './library.js';
import { PACKS, png, save, verify, zip, checkFiles, legible, build } from './output.js';
import { Btn, Icon, Modal, Seg, Tile, Switch } from './ui.jsx';
import { Cell } from './library.jsx';

const kb = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1000)) + ' KB');
export function Export() {
  const s = useStore(), it = item(), many = chosen(), [busy, setBusy] = useState(''), [done, setDone] = useState(null), [read, setRead] = useState(null), [all, setAll] = useState(s.selected.size > 1), opts = { frame: s.margin === 'shadow' ? 'auto' : 'flat', glyphOnly: s.margin === 'glyph' };
  useEffect(() => { legible(it).then(setRead).catch(() => {}); }, [it]);
  const list = all && many.length > 1 ? many : [it];
  const run = async (what, fn) => { if (busy) return; setBusy(what); setDone(null); try { setDone(await fn()); } catch (e) { setDone({ bad: e.message || 'The file could not be made' }); } setBusy(''); };
  const one = (type) => run(type, async () => {
    const n = s.exportSize;
    if (list.length === 1) {
      if (type === 'png') { const b = await png(it, n, opts), v = await verify(b, it, n, opts); save(b, `${it.name}.png`); return { text: v.ok ? `${it.name}.png saved. ${v.width} × ${v.height}, ${kb(b.size)}, matches the preview.` : null, bad: v.ok ? null : `The PNG was saved, but ${Math.round(v.share * 100)}% of it differs from the preview. Please check it.` }; }
      const t = build(it, { size: n, ...opts }), b = new Blob([t], { type: 'image/svg+xml' }), v = await verify(b, it, n, opts); save(b, `${it.name}.svg`); return { text: v.ok ? `${it.name}.svg saved. ${kb(b.size)}, opens at ${v.width} × ${v.height}.` : null, bad: v.ok ? null : 'The SVG was saved but did not match the preview.' };
    }
    const f = {}; const names = uniqueNames(list.map((x) => x.name)); for (let i = 0; i < list.length; i++) { setBusy(`${i + 1} of ${list.length}`); f[`${names[i]}.${type}`] = type === 'png' ? new Uint8Array(await (await png(list[i], n, opts)).arrayBuffer()) : new TextEncoder().encode(build(list[i], { size: n, ...opts })); }
    await checkFiles(f); const z = zip(f); save(z, 'Icon Studio.zip', 'application/zip'); return { text: `${list.length} icons saved in one ZIP, ${kb(z.length)}. Every file was opened and checked.` };
  });
  const pack = (id) => run(id, async () => { const f = {}; const names = uniqueNames(list.map((x) => x.name)); for (let i = 0; i < list.length; i++) for (const [k, b] of Object.entries(await PACKS[id].files(list[i]))) f[list.length > 1 ? `${names[i]}/${k}` : k] = b; const n = await checkFiles(f), z = zip(f); save(z, `${list.length > 1 ? 'Icon Studio' : it.name}-${id}.zip`, 'application/zip'); return { text: `${Object.keys(f).length} files saved in one ZIP, ${kb(z.length)}. ${n === 1 ? 'The image was' : `All ${n} images were`} opened and checked.` }; });
  return <Modal title="Export" wide><div class="export">
    <div class="proof"><Tile it={it} px={600} frame={s.margin === 'shadow' ? 'auto' : 'flat'} glyphOnly={opts.glyphOnly} alt="What will be exported" /><div class="tiny">{[64, 32, 16].map((n) => <Tile it={it} px={n} />)}</div>
      {read && <p class={`read ${read.ratio < 2 ? 'low' : ''}`}><Icon n={read.ratio < 2 ? 'alert' : 'check'} s={18} />{read.ratio < 2 ? 'The symbol is hard to see at 32 px. Try a darker or lighter symbol colour.' : 'The symbol stays clear at 32 px.'}</p>}</div>
    <div class="ways">
      {many.length > 1 && <Seg label="Which icons" value={all ? 'all' : 'one'} options={[['one', 'This icon'], ['all', `${many.length} selected`]]} onChange={(v) => setAll(v === 'all')} />}
      <h3>One image</h3>
      <Seg label="What to include" value={s.margin} options={[['shadow', 'With shadow'], ['full', 'Edge to edge'], ['glyph', 'Symbol only']]} onChange={(v) => pref({ margin: v })} />
      <div class="sizes-row" role="group" aria-label="Size in pixels">{[256, 512, 1024, 2048, 4096].map((n) => <button type="button" class="chip" aria-pressed={s.exportSize === n} onClick={() => pref({ exportSize: n })}>{n}</button>)}</div>
      <div class="big"><Btn data-first i="download" class="main" disabled={!!busy} onClick={() => one('png')}>{busy === 'png' ? 'Making the PNG…' : 'Save PNG'}</Btn><Btn i="download" class="line" disabled={!!busy} onClick={() => one('svg')}>Save SVG</Btn></div>
      <div class="pair"><Btn i="copy" class="line" onClick={copyPng}>Copy PNG</Btn><Btn i="copy" class="line" onClick={copySvg}>Copy SVG code</Btn></div>
      <h3>Complete sets</h3>
      <div class="packs">{Object.entries(PACKS).map(([id, p]) => <button type="button" class="pack" disabled={!!busy} onClick={() => pack(id)}><b>{busy === id ? 'Making the files…' : p.name}</b><span>{p.detail}</span><Icon n="download" /></button>)}</div>
      <p class="result" role="status">{done?.text && <><Icon n="check" s={18} />{done.text}</>}{done?.bad && <span class="bad">{done.bad}</span>}</p>
    </div></div></Modal>;
}

export function Palette() {
  const s = useStore(), [q, setQ] = useState(''), [icons, setIcons] = useState([]), [at, setAt] = useState(0), list = useRef();
  const cmds = useMemo(() => { const w = q.toLowerCase().split(/\s+/).filter(Boolean), editing = !!item(); return COMMANDS().filter(([t]) => (editing || /upload|open|settings|keyboard|start page/i.test(t)) && w.every((x) => t.toLowerCase().includes(x))).slice(0, q ? 5 : 8); }, [q, s.items.length]);
  useEffect(() => { setAt(0); if (!q.trim()) { setIcons([]); return; } let a = true; const t = setTimeout(() => search({ q, limit: 24 }).then((r) => a && setIcons(r.items)).catch(() => {}), 80); return () => { a = false; clearTimeout(t); }; }, [q]);
  const total = cmds.length + icons.length, go = (i) => { set({ modal: null }); if (i < cmds.length) cmds[i][2](); else { const [a, b, c] = icons[i - cmds.length]; useIcon(`${a}:${b}`, c); } };
  const key = (e) => { const col = 6, inIcons = at >= cmds.length; let n = at; if (e.key === 'ArrowDown') n = inIcons ? at + col : at + 1; else if (e.key === 'ArrowUp') n = inIcons ? Math.max(cmds.length - 1, at - col) : at - 1; else if (inIcons && e.key === 'ArrowRight') n++; else if (inIcons && e.key === 'ArrowLeft') n--; else if (e.key === 'Enter' && total) { e.preventDefault(); go(at); return; } else return; e.preventDefault(); n = Math.min(total - 1, Math.max(0, n)); setAt(n); list.current.querySelector(`[data-n="${n}"]`)?.scrollIntoView({ block: 'nearest' }); };
  return <Modal title="Search" bare><div class="palette" onKeyDown={key}><label class="field big"><Icon n="search" /><input data-first type="search" autocomplete="off" placeholder="Find an icon or an action" aria-label="Find an icon or an action" value={q} onInput={(e) => setQ(e.target.value)} role="combobox" aria-expanded="true" aria-controls="pal" aria-activedescendant={`p${at}`} /><kbd>Esc</kbd></label>
    <div id="pal" class="pal" role="listbox" ref={list}>{cmds.map(([t, k], i) => <button type="button" role="option" id={`p${i}`} data-n={i} aria-selected={at === i} onClick={() => go(i)} onPointerMove={() => setAt(i)}><span>{t}</span>{k && <kbd>{k}</kbd>}</button>)}
      {icons.length > 0 && <div class="cells">{icons.map(([a, b, c], j) => { const i = j + cmds.length; return <div data-n={i} id={`p${i}`} role="option" aria-selected={at === i}><Cell id={`${a}:${b}`} chunk={c} onPick={() => go(i)} /></div>; })}</div>}
      {q && !total && <p class="quiet">Nothing found for "{q}".</p>}</div></div></Modal>;
}

export function Rename() {
  const s = useStore(), ids = new Set(chosen().map((i) => i.id)), [r, setR] = useState({ template: '{name}', prefix: '', suffix: '', find: '', replace: '', start: 1, padding: 2, case: '', regex: false, caseSensitive: false }), F = (k, l, p = {}) => <label class="f"><span>{l}</span><input value={r[k]} onInput={(e) => setR({ ...r, [k]: e.target.value })} {...p} /></label>;
  let rows = [], bad = ''; try { rows = rename(s.items, ids, r, new Date().toLocaleDateString('en-CA')); } catch { bad = 'This search pattern is not complete.'; }
  return <Modal title={`Rename ${ids.size} ${ids.size === 1 ? 'icon' : 'icons'}`}><div class="form"><div class="two">{F('find', 'Find', { 'data-first': true })}{F('replace', 'Replace with')}{F('prefix', 'Add before')}{F('suffix', 'Add after')}{F('template', 'Pattern')}<label class="f"><span>Letters</span><select value={r.case} onChange={(e) => setR({ ...r, case: e.target.value })}>{[['', 'As they are'], ['lower', 'lower case'], ['upper', 'UPPER CASE'], ['title', 'Title Case'], ['kebab', 'kebab-case'], ['snake', 'snake_case'], ['camel', 'camelCase']].map(([v, t]) => <option value={v}>{t}</option>)}</select></label>{F('start', 'First number', { type: 'number', min: 0 })}{F('padding', 'Digits', { type: 'number', min: 0, max: 12 })}</div>
    <p class="quiet">In the pattern, {'{name}'} is the name, {'{original}'} the first name, {'{n}'} the number, {'{date}'} today.</p><Switch label="Find is a regular expression" on={r.regex} onChange={(v) => setR({ ...r, regex: v })} /><Switch label="Match capital letters" on={r.caseSensitive} onChange={(v) => setR({ ...r, caseSensitive: v })} />
    <div class="names">{bad ? <p class="bad">{bad}</p> : rows.map(([id, n]) => <div><span>{s.items.find((i) => i.id === id)?.name}</span><b>{n}</b></div>)}</div>
    <Btn class="main wide" disabled={!!bad} onClick={() => { const m = new Map(rows); change((l) => l.map((i) => (m.has(i.id) ? { ...i, name: m.get(i.id) } : i))); set({ modal: null }); }}>Rename</Btn></div></Modal>;
}
export function SaveLook() { const [n, setN] = useState(''); return <Modal title="Save this look"><form class="form" onSubmit={(e) => { e.preventDefault(); if (!n.trim()) return; saveLook(n); set({ modal: null, left: 'looks' }); }}><label class="f"><span>Name</span><input data-first value={n} onInput={(e) => setN(e.target.value)} maxLength={60} /></label><p class="quiet">Colours, shape, material and light are saved. Where the symbol sits is not.</p><button class="b main wide" disabled={!n.trim()}><span>Save look</span></button></form></Modal>; }

const PRE = [[true, false, false], [false, true, false], [false, false, true], [true, true, false], [false, true, true]].map(([shift, ctrl, alt]) => ({ key: 'space', code: 'Space', shift, ctrl, alt, meta: false }));
export const keyName = (s) => [s.ctrl && 'Ctrl', s.meta && '⌘', s.alt && 'Alt', s.shift && 'Shift', s.key === 'space' ? 'Space' : (s.key || '').toUpperCase()].filter(Boolean).join(' + ');
const same = (a, b) => keyName(a) === keyName(b);
export function Settings() {
  const s = useStore(), [rec, setRec] = useState(false), [find, setFind] = useState('');
  useEffect(() => { loadLibrary().then(() => set({})).catch(() => {}); }, []);
  useEffect(() => { if (!rec) return; const f = (e) => { e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') return setRec(false); const k = e.code === 'Space' ? 'space' : e.key.toLowerCase(); if (['shift', 'control', 'alt', 'meta', 'tab', 'enter', 'dead', 'unidentified'].includes(k) || !(e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || /^f\d{1,2}$/.test(k))) return; setShortcut({ key: k, code: e.code, shift: e.shiftKey, ctrl: e.ctrlKey, alt: e.altKey, meta: e.metaKey }); setRec(false); }; window.addEventListener('keydown', f, true); return () => window.removeEventListener('keydown', f, true); }, [rec]);
  const i = PRE.findIndex((p) => same(p, s.shortcut)), gh = 'https://github.com/toolatebysakib/icon-studio/releases/';
  return <Modal title="Settings"><div class="form">
    <h3>Appearance</h3><Seg label="Appearance" value={s.theme} options={[['light', 'Light', 'sun'], ['dark', 'Dark', 'moon']]} onChange={setTheme} />
    <h3>Project</h3><div class="pair"><Btn class="line" i="save" onClick={saveProject}>Save project file</Btn><Btn class="line" i="folder" onClick={() => pickFiles('.iconstudio,.iconlooks,.json')}>Open project</Btn></div><Btn class="line wide" i="plus" onClick={newProject}>Start a new project</Btn><p class="quiet">{s.items.length} {s.items.length === 1 ? 'icon' : 'icons'}, saved in this browser. Save a file to keep a copy or move it to another computer.</p>
    <h3>Quick search shortcut</h3><div class="pair"><select aria-label="Quick search shortcut" value={i} onChange={(e) => PRE[e.target.value] && setShortcut(PRE[e.target.value])}>{PRE.map((p, k) => <option value={k}>{keyName(p)}</option>)}{i < 0 && <option value={-1}>{keyName(s.shortcut)}</option>}</select><Btn class="line" i="keyboard" onClick={() => setRec(!rec)}>{rec ? 'Press the keys…' : 'Record another'}</Btn></div>
    <h3>DaVinci Resolve and Windows</h3><a class="dl" href={gh + 'latest/download/IconStudio-Setup.exe'}><span><b>Windows app</b>Works offline and places icons in Resolve</span><Icon n="download" /></a><a class="dl" href={gh + 'download/v4.0.1/icon-studio-resolve.zip'}><span><b>Classic Resolve script</b>A panel inside DaVinci Resolve</span><Icon n="download" /></a><a class="dl" href={gh + 'download/v4.0.0/icon-library-rust.zip'}><span><b>Full icon library</b>All drawings for offline use, about 101 MB</span><Icon n="download" /></a>
    <h3>Collections and licences</h3><p class="quiet">{lib.count.toLocaleString('en')} icons in {lib.sets.length || 235} open collections. Check a collection's licence before you publish. <a href="library/LICENSES.txt" target="_blank" rel="noopener">All licences and credits</a></p>
    {lib.sets.length > 0 && <><label class="field"><Icon n="search" /><input type="search" placeholder="Find a collection" aria-label="Find a collection" value={find} onInput={(e) => setFind(e.target.value)} /></label><div class="sets">{lib.sets.filter((x) => (x.name + x.id).toLowerCase().includes(find.toLowerCase())).map((x) => <a href={x.license?.url} target="_blank" rel="noopener"><span>{x.name}</span><small>{x.count.toLocaleString('en')}, {x.license?.title}</small></a>)}</div></>}
  </div></Modal>;
}
export function Keys() { const s = S; return <Modal title="Keyboard shortcuts"><dl class="keys">{[['Search icons and actions', 'Ctrl K'], ['Quick search', keyName(s.shortcut)], ['Shuffle', 'S'], ['Export', 'E'], ['Centre, fit', 'C, F'], ['Move the symbol', 'Arrow keys, Shift for big steps'], ['Smaller, larger', '[ and ]'], ['Turn', ', and .'], ['Undo, redo', 'Ctrl Z, Ctrl Shift Z'], ['Duplicate, delete', 'D, Delete'], ['Preview places', '1 to 5'], ['Drag without snapping', 'Alt'], ['Paste an image', 'Ctrl V']].map(([a, b]) => <div><dt>{a}</dt><dd>{b}</dd></div>)}</dl></Modal>; }
