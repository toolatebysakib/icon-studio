import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import home from './home.json';
import { S, useStore, set, item, undo, redo, restore, flush, patch, pref, say, style, end, setTheme } from './store.js';
import { COMMANDS, create, doShuffle, duplicate, remove, styleSelected, goHome, goEdit, openFiles, pickFiles, nudge, grow, recentre, refit, START } from './actions.js';
import { ink, fit } from './measure.js';
import { lib, loadLibrary, suggest, drawing, remember, title } from './library.js';
import { sanitize, isColourful } from './svg.js';
import { safeName, uniqueNames, slug } from './style.js';
import { LOOKS, forIcon, shuffle } from './looks.js';
import { mix, readable, contrast } from './color.js';
import { Library, openSearch } from './library.jsx';
import { Canvas, Scene } from './stage.jsx';
import { Background, Light, Looks, Shape, Symbol } from './panels.jsx';
import { Export, Keys, Palette, Rename, SaveLook, Settings } from './dialogs.jsx';
import { Btn, Icon, Mark, Seg, Tile, media, useLater } from './ui.jsx';

remember(Object.fromEntries(Object.entries(home.icons).map(([k, v]) => [k, sanitize(v)])));
const byId = Object.fromEntries(LOOKS.map((l) => [l.id, l.style])), PHONE = '(max-width: 859px)';
const Saved = () => { const s = S.saved; return <span class={`saved ${s}`} role="status">{s === 'saved' ? <><Icon n="check" s={16} />Saved</> : s === 'saving' ? 'Saving…' : <><Icon n="alert" s={16} />Not saved</>}</span>; };

function Home() {
  const s = useStore(), [q, setQ] = useState(''), [list, setList] = useState(() => home.examples.map(([id, l]) => ({ id, svg: null, style: byId[l] }))), [busy, setBusy] = useState(false), [note, setNote] = useState(''), [round, setRound] = useState(0), last = useRef('');
  const dress = async (items, styles) => Promise.all(items.map(async (x, i) => { const svg = x.svg || await drawing(x.id, x.chunk), c = isColourful(svg); return { ...x, svg, style: { ...forIcon(styles[i], c), ...fit(await ink({ svg, style: {} })) } }; }));
  useEffect(() => { dress(list, list.map((x) => x.style)).then(setList); const t = setTimeout(() => loadLibrary().catch(() => {}), 1200); return () => clearTimeout(t); }, []);
  const order = (seed) => LOOKS.map((l, i) => [((i * 7919 + seed * 104729) % 977), l.style]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const run = async (text, n = 0) => {
    last.current = text; setBusy(true); setNote('');
    try { const r = await suggest(text); if (last.current !== text) return; if (!r.items.length) { setNote(`Nothing fits "${text}" yet. Try one simple word, such as "food" or "map".`); setBusy(false); return; } const st = order(n + text.length); const got = await Promise.allSettled(r.items.map((x, i) => dress([{ id: `${x[0]}:${x[1]}`, chunk: x[2] }], [st[i]]))); if (last.current !== text) return; setList(got.filter((x) => x.status === 'fulfilled').map((x) => x.value[0])); if (r.fixed) setNote(`Showing "${r.fixed[1]}"`); } catch { setNote('The library did not load. Check your connection and try again.'); }
    setBusy(false);
  };
  useEffect(() => { if (!q.trim()) return; const t = setTimeout(() => run(q.trim()), 350); return () => clearTimeout(t); }, [q]);
  const again = () => { const n = round + 1; setRound(n); const st = n % 2 ? list.map((x) => shuffle(isColourful(x.svg || ''))) : order(n * 31); dress(list, st).then(setList); };
  const take = async (x) => create({ svg: x.svg, source: x.id, name: slug(title(x.id)) }, x.style, await ink({ svg: x.svg, style: {} }));
  return <div class="home">
    <header class="top"><a class="brand" href="#home"><Mark /><b>Icon Studio</b></a><nav><Btn i="search" label="Search (Ctrl K)" onClick={() => set({ modal: 'palette' })} /><Btn i={s.theme === 'dark' ? 'sun' : 'moon'} label={s.theme === 'dark' ? 'Light appearance' : 'Dark appearance'} onClick={() => setTheme(s.theme === 'dark' ? 'light' : 'dark')} /><Btn i="settings" label="Settings and downloads" onClick={() => set({ modal: 'settings' })} /></nav></header>
    <main>
      <div class="ask"><h1>What is your app about?</h1>
        <form onSubmit={(e) => { e.preventDefault(); q.trim() && run(q.trim()); document.activeElement?.blur?.(); }}><label class="field huge"><Icon n="search" s={24} /><input type="search" value={q} onInput={(e) => setQ(e.target.value)} placeholder="coffee, prayer times, budget…" aria-label="What is your app about?" autocomplete="off" enterkeyhint="search" /></label></form>
        <div class="chips row" role="group" aria-label="Examples">{['Food', 'Travel', 'Music', 'Fitness', 'Money', 'Weather', 'Kids', 'News'].map((t) => <button type="button" class="chip" aria-pressed={q === t} onClick={() => setQ(t)}>{t}</button>)}</div></div>
      {s.items.length > 0 && <section class="resume"><button type="button" onClick={goEdit}><span class="stack">{s.items.slice(0, 5).map((it) => <Tile it={it} px={48} />)}</span><span><b>Continue your project</b><small>{s.items.length} {s.items.length === 1 ? 'icon' : 'icons'}, saved in this browser</small></span></button></section>}
      <section class={`wall ${busy ? 'dim' : ''}`} aria-label="Finished icons to start from" aria-busy={busy}>{list.map((x, i) => <button type="button" key={x.id + i} disabled={!x.svg} style={`--i:${i}`} onClick={() => take(x)} aria-label={`Start from ${title(x.id)}`}>{x.svg ? <Tile it={{ ...x, name: '' }} px={168} frame="auto" /> : <i class="ghost" />}</button>)}</section>
      <div class="under"><p role="status">{note || 'Tap one to make it yours.'}</p><div><Btn class="line" i="shuffle" onClick={again}>Other looks</Btn><Btn class="line" i="upload" onClick={() => pickFiles()}>Use my own image</Btn></div></div>
    </main>
    <footer><p>{lib.count.toLocaleString('en')} open-source icons. Free, no account. Your work stays in this browser.</p><p><a href="https://github.com/toolatebysakib/icon-studio/releases/latest/download/IconStudio-Setup.exe">Windows app</a><a href="https://github.com/toolatebysakib/icon-studio/releases/download/v4.0.1/icon-studio-resolve.zip">DaVinci Resolve script</a><a href="library/LICENSES.txt">Licences</a></p></footer>
  </div>;
}

function Film() {
  const s = useStore(), box = useRef(), n = s.selected.size;
  useEffect(() => { box.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [s.active, s.items.length]);
  const pick = (e, i, it) => { if (e.ctrlKey || e.metaKey || s.picking) { const x = new Set(s.selected); x.has(it.id) ? x.delete(it.id) : x.add(it.id); set({ selected: x }); } else if (e.shiftKey) { const [a, b] = [Math.min(i, s.active), Math.max(i, s.active)]; set({ selected: new Set(s.items.slice(a, b + 1).map((x) => x.id)) }); } else set({ active: i }); };
  return <div class="film"><div class="frames" ref={box} role="list" aria-label="Icons in this project">{s.items.map((it, i) => <Frame key={it.id} it={it} on={i === s.active} sel={s.selected.has(it.id)} onClick={(e) => pick(e, i, it)} />)}<button type="button" class="new" aria-label="Add another icon" title="Add another icon" onClick={() => { pref({ tap: 'add' }); openSearch(''); say('Choose an icon to add it to the strip'); }}><Icon n="plus" /></button></div>
    {s.items.length > 1 && <div class="acts"><Btn class={s.picking ? 'on' : ''} i="check" label={s.picking ? 'Stop selecting' : 'Select several icons'} onClick={() => set({ picking: !s.picking, selected: new Set() })} />{(s.picking || n > 0) && <><Btn onClick={() => set({ selected: n === s.items.length ? new Set() : new Set(s.items.map((i) => i.id)) })}>{n === s.items.length ? 'None' : 'All'}</Btn>{n > 0 && <><Btn onClick={styleSelected}>Copy this look to {n}</Btn><Btn i="rename" label="Rename selected" onClick={() => set({ modal: 'rename' })} /></>}</>}</div>}
    <div class="acts end"><Btn i="copy" label="Duplicate (D)" onClick={duplicate} /><Btn i="trash" label="Delete" onClick={remove} /></div></div>;
}
function Frame({ it, on, sel, onClick }) { const v = useLater(it, 200); return <div role="listitem"><button type="button" class="frame" aria-current={on ? 'true' : undefined} data-sel={sel || undefined} aria-label={`${it.name}${sel ? ', selected' : ''}`} title={it.name} onClick={onClick}><Tile it={v} px={48} />{sel && <Icon n="check" s={14} />}</button></div>; }
const SCENES = [['canvas', 'Canvas', 'canvas'], ['phone', 'Phone', 'phone'], ['dock', 'Dock', 'dock'], ['browser', 'Browser', 'browser'], ['sizes', 'Sizes', 'sizes']];
function Name() { const it = item(), [v, setV] = useState(it.name); useEffect(() => setV(it.name), [it.name]); return <input class="name" value={v} aria-label="Icon name" spellcheck={false} onInput={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') { setV(it.name); } }} onBlur={() => { const n = uniqueNames([safeName(v)], S.items.filter((x) => x !== it).map((x) => x.name))[0]; if (n !== it.name) patch({ name: n }); setV(n); }} />; }

const GROUPS = [['background', 'Background', Background], ['symbol', 'Symbol', Symbol], ['shape', 'Shape', Shape], ['light', 'Light', Light]];
function Editor() {
  const s = useStore(), phone = media(PHONE), it = item();
  const Tools = GROUPS.find((g) => g[0] === s.group)?.[2] || Background;
  const top = <header class="top"><button type="button" class="brand" onClick={goHome} aria-label="Icon Studio, start page"><Mark />{!phone && <b>Icon Studio</b>}</button>
    {!phone && <div class="doc"><Name /><Saved /></div>}
    <nav><Btn i="undo" label="Undo (Ctrl Z)" disabled={!s.past.length} onClick={undo} /><Btn i="redo" label="Redo (Ctrl Shift Z)" disabled={!s.future.length} onClick={redo} />{phone ? <Btn i="settings" label="Settings" onClick={() => set({ modal: 'settings' })} /> : <><Btn i="search" class="line find-btn" onClick={() => set({ modal: 'palette' })}>Search <kbd>Ctrl K</kbd></Btn><Btn i="settings" label="Settings and downloads" onClick={() => set({ modal: 'settings' })} /></>}<Btn i="download" class="main" onClick={() => { end(); set({ modal: 'export' }); }}>Export</Btn></nav></header>;
  const stage = <main class="stage" aria-label="Your icon">{s.scene === 'canvas' ? <Canvas key="c" phone={phone} /> : <Scene name={s.scene} />}<div class="scenes"><Seg label="Where to see it" value={s.scene} options={SCENES.map(([a, b, c]) => [a, b, c])} onChange={(v) => set({ scene: v })} /></div>{s.busy && <div class="busy" role="status">{s.busy}…</div>}</main>;
  if (phone) { const t = s.tool, B = { icons: Library, looks: Looks, background: Background, symbol: Symbol, shape: () => <><Shape /><Light /></> }[t] || Library; return <div class="edit phone-edit">{top}{stage}<div class={`sheet s-${t}`} key={t === 'icons' ? 'icons' + (s.libKey || 0) : t}><B />{t === 'icons' ? null : t === 'looks' ? <Film /> : null}</div><nav class="thumb" aria-label="Tools">{[['icons', 'Icons', 'grid'], ['looks', 'Looks', 'layers'], ['background', 'Colour', 'palette'], ['symbol', 'Symbol', 'similar'], ['shape', 'Shape', 'shape']].map(([k, l, i]) => <button type="button" aria-pressed={t === k} onClick={() => set({ tool: k })}><Icon n={i} s={22} /><span>{l}</span></button>)}</nav></div>; }
  return <div class="edit">{top}<aside class="left"><Seg label="Left panel" value={s.left} options={[['icons', 'Icons', 'grid'], ['looks', 'Looks', 'layers']]} onChange={(v) => set({ left: v })} />{s.left === 'icons' ? <Library key={s.libKey || 0} /> : <Looks />}</aside>{stage}<Film />
    <aside class="right"><Seg label="Style groups" value={s.group} options={GROUPS.map(([a, b]) => [a, b])} onChange={(v) => set({ group: v })} /><div class="scroll" key={s.group}><Tools /></div></aside></div>;
}

const DIALOG = { export: Export, palette: Palette, settings: Settings, rename: Rename, keys: Keys, savelook: SaveLook };
function App() {
  const s = useStore(), it = item(), D = s.modal && DIALOG[s.modal], [drop, setDrop] = useState(false);
  useEffect(() => { restore(); }, []);
  const st = it?.style, dark = s.theme === 'dark', panel = dark ? '#191d1f' : '#ffffff', edit = s.view === 'edit' && it;
  const a = edit ? (st.bgType === 'transparent' ? st.iconColor1 : st.bgColor1) : '#f0672d', b = edit ? (st.bgType === 'transparent' || st.bgType === 'solid' ? a : st.bgColor2) : '#f0672d', acc = readable(mix(a, b, 0.5), panel, 4.6);
  useEffect(() => { const r = document.documentElement; r.dataset.theme = s.theme; for (const [k, v] of Object.entries({ '--a1': a, '--a2': b, '--acc': acc, '--on': contrast(acc, '#ffffff') > 4 ? '#ffffff' : '#101415' })) r.style.setProperty(k, v); document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#121516' : '#f3f5f5'); }, [s.theme, a, b, acc]);
  useEffect(() => {
    const typing = (e) => e.target.closest?.('input:not([type=range]):not([type=color]),textarea,select,[contenteditable]');
    const key = (e) => {
      const k = e.code === 'Space' ? 'space' : e.key.toLowerCase(), c = S.shortcut, mod = e.ctrlKey || e.metaKey;
      if (!e.repeat && (c.code ? c.code === e.code : c.key === k) && !!c.shift === e.shiftKey && !!c.ctrl === e.ctrlKey && !!c.alt === e.altKey && !!c.meta === e.metaKey && !(typing(e) && k === 'space' && !e.ctrlKey && !e.altKey && !e.metaKey)) { e.preventDefault(); return set({ modal: 'palette' }); }
      if (mod && k === 'k') { e.preventDefault(); return set({ modal: S.modal === 'palette' ? null : 'palette' }); }
      if (S.modal || typing(e)) return;
      if (mod) { if (k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (k === 'y') { e.preventDefault(); redo(); } else if (k === 's') { e.preventDefault(); if (item()) set({ modal: 'export' }); } return; }
      if (e.altKey || S.view !== 'edit' || !item()) return;
      const big = e.shiftKey ? 5 : 1, inRange = e.target.type === 'range';
      const m = { s: doShuffle, e: () => set({ modal: 'export' }), c: recentre, f: refit, d: duplicate, delete: remove, backspace: remove, '?': () => set({ modal: 'keys' }), '/': () => { openSearch(''); setTimeout(() => document.getElementById('find')?.focus(), 30); }, '[': () => grow(1 / 1.04), ']': () => grow(1.04), ',': () => style((o) => ({ iconRotation: o.iconRotation - 5 })), '.': () => style((o) => ({ iconRotation: o.iconRotation + 5 })), ...(inRange ? {} : { arrowleft: () => nudge(-big, 0), arrowright: () => nudge(big, 0), arrowup: () => nudge(0, -big), arrowdown: () => nudge(0, big) }) }[k];
      if (m) { e.preventDefault(); m(); } else if (/^[1-5]$/.test(k)) set({ scene: SCENES[k - 1][0] });
    };
    const paste = (e) => { const f = [...(e.clipboardData?.files || [])]; if (f.length) { e.preventDefault(); openFiles(f); return; } const t = e.clipboardData?.getData('text/plain')?.trim(); if (t && !typing(e) && /^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(t)) { e.preventDefault(); openFiles([new File([t], 'pasted.svg', { type: 'image/svg+xml' })]); } };
    const over = (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); setDrop(true); } }, out = (e) => { if (!e.relatedTarget) setDrop(false); }, dropped = (e) => { setDrop(false); if (e.dataTransfer?.files.length) { e.preventDefault(); openFiles(e.dataTransfer.files); } };
    const hash = () => { const h = location.hash; if (h === '#edit' && S.items.length) set({ view: 'edit', modal: null }); else set({ view: 'home', modal: null }); }, hide = () => { end(); flush(); };
    const L = [['keydown', key], ['paste', paste], ['dragover', over], ['dragleave', out], ['drop', dropped], ['popstate', hash], ['pagehide', hide]]; L.forEach(([n, f]) => window.addEventListener(n, f)); const vis = () => document.hidden && hide(); document.addEventListener('visibilitychange', vis);
    return () => { L.forEach(([n, f]) => window.removeEventListener(n, f)); document.removeEventListener('visibilitychange', vis); };
  }, []);
  if (!s.loaded && !s.locked) return null;
  return <>{edit ? <Editor /> : <Home />}{D && <D key={s.modal} />}{drop && <div class="dropping">Drop to add it</div>}{s.toast && <div class="toast" role="status"><span>{s.toast.text}</span>{s.toast.action && <button type="button" onClick={() => { s.toast.action[1](); set({ toast: null }); }}>{s.toast.action[0]}</button>}</div>}</>;
}
render(<App />, document.getElementById('app'));
if (new URLSearchParams(location.search).has('test')) { window.__studio = { S }; window.__set = set; }
