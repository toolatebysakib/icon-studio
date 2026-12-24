import { useEffect, useRef, useState } from 'preact/hooks';
import home from './home.json';
import { S, useStore, pref, favourite, set, item, say } from './store.js';
import { useIcon, pickFiles } from './actions.js';
import { lib, loadLibrary, search, similar, locate, drawing, peek, title } from './library.js';
import { dataUrl, isColourful } from './svg.js';
import { Icon, Btn, Seg } from './ui.jsx';

const TOPICS = [['Popular', ''], ['Food', 'food'], ['Money', 'money'], ['Travel', 'travel'], ['Music', 'music'], ['Health', 'health'], ['School', 'school'], ['Shop', 'shop'], ['Nature', 'nature'], ['Sport', 'sport'], ['Games', 'game'], ['Work', 'office'], ['Weather', 'weather'], ['Animals', 'animal'], ['Faith', 'prayer'], ['Arrows', 'arrow']];
let ink = '#14181a';
const paint = (svg) => dataUrl(isColourful(svg) ? svg : svg.replace(/^<svg([^>]*?) color="[^"]*"/, `<svg$1 color="${ink}"`).replace(/#fff(?:fff)?\b/gi, ink));
export function Cell({ id, chunk, on, onPick, fav }) {
  const [svg, setSvg] = useState(peek(id)), [bad, setBad] = useState(false), [tries, setTries] = useState(0), ref = useRef();
  useEffect(() => {
    if (peek(id)) { setSvg(peek(id)); return; } setSvg(null); let later; setBad(false); let alive = true;
    const io = new IntersectionObserver((e) => { if (!e[0].isIntersecting) return; io.disconnect(); drawing(id, chunk).then((s) => alive && setSvg(s)).catch(() => { if (!alive) return; setBad(true); if (tries < 4) later = setTimeout(() => setTries(tries + 1), 2500 * (tries + 1)); }); }, { rootMargin: '300px' });
    io.observe(ref.current); return () => { alive = false; clearTimeout(later); io.disconnect(); };
  }, [id, tries]);
  return <div class="cell" ref={ref} data-id={id}><button type="button" class="pick" aria-pressed={on} aria-label={bad ? `Load ${title(id)} again` : title(id)} title={`${title(id)}, ${lib.byId[id.split(':')[0]]?.name || id.split(':')[0]}`} onClick={() => (bad ? setTries(tries + 1) : onPick(id, chunk))}>{svg ? <img src={paint(svg)} alt="" draggable={false} /> : bad ? <Icon n="alert" /> : <i class="wait" />}</button>
    {fav != null && <button type="button" class="fav" aria-pressed={fav} aria-label={`Favourite ${title(id)}`} onClick={() => favourite(id)}><Icon n="heart" s={16} /></button>}</div>;
}
let keep = { q: '', topic: '', kind: '', set: '', shelf: 'browse' }; // survives closing the panel
export function openSimilar() { keep = { ...keep, shelf: 'similar' }; set({ left: 'icons', tool: 'icons', libKey: (S.libKey || 0) + 1 }); }
export function openSearch(q) { keep = { q, topic: '', kind: '', set: '', shelf: 'browse' }; set({ left: 'icons', tool: 'icons', libKey: (S.libKey || 0) + 1 }); }
export function Library() {
  const s = useStore(), cur = item(), [f, setF0] = useState(keep), [res, setRes] = useState({ items: home.popular.map((x) => x.split(':')), total: home.popular.length }), [state, setState] = useState(''), [shown, setShown] = useState(120), box = useRef(), end = useRef();
  const setF = (p) => setF0((o) => (keep = { ...o, ...p }));
  ink = s.theme === 'dark' ? '#eef1f1' : '#14181a';
  useEffect(() => { loadLibrary().then(() => set({})).catch(() => set({})); }, []);
  const source = cur?.source;
  useEffect(() => {
    let alive = true; const q = f.q.trim() || f.topic, plain = f.shelf === 'browse' && !q && !f.kind && !f.set;
    const put = (r) => { if (!alive) return; setRes(r); setState(''); setShown(120); if (box.current) box.current.scrollTop = 0; };
    if (plain) { put({ items: home.popular.map((x) => { const [a, ...b] = x.split(':'); return [a, b.join(':')]; }), total: home.popular.length }); return; }
    const t = setTimeout(async () => {
      const slow = setTimeout(() => alive && setState('wait'), 120);
      try {
        if (f.shelf === 'favourites' || f.shelf === 'recent') { const ids = f.shelf === 'recent' ? s.recent : s.favs, l = lib.ready ? await locate(ids) : ids.map(() => null); put({ items: ids.map((x, i) => l[i] || [x.split(':')[0], x.split(':').slice(1).join(':')]), total: ids.length }); }
        else if (f.shelf === 'similar') { if (!source?.includes(':')) put({ items: [], total: 0 }); else put(await similar(source)); }
        else put(await search({ q, kind: f.kind, set: f.set }));
      } catch { alive && setState('fail'); } finally { clearTimeout(slow); }
    }, f.q ? 90 : 0);
    return () => { alive = false; clearTimeout(t); };
  }, [f, f.shelf === 'recent' ? s.recent.length : 0, f.shelf === 'favourites' ? s.favs : 0, f.shelf === 'similar' ? source : 0]);
  useEffect(() => { const io = new IntersectionObserver((e) => e[0].isIntersecting && setShown((n) => Math.min(res.items.length, n + 120)), { root: box.current, rootMargin: '500px' }); end.current && io.observe(end.current); return () => io.disconnect(); }, [res, shown]);
  const setInfo = cur && lib.byId[cur.source?.split(':')[0]];
  const move = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 'd', ArrowUp: 'u' }[e.key]; if (!d || !e.target.matches('.pick')) return; e.preventDefault(); e.stopPropagation(); const l = [...box.current.querySelectorAll('.pick')], cols = getComputedStyle(box.current.querySelector('.cells')).gridTemplateColumns.split(' ').length; l[l.indexOf(e.target) + (d === 'd' ? cols : d === 'u' ? -cols : d)]?.focus(); };
  return <section class="library" aria-label="Icon library">
    <div class="find"><label class="field"><Icon n="search" /><input type="search" id="find" aria-label="Search icons" placeholder={`Search ${lib.count.toLocaleString('en')} icons`} value={f.q} enterkeyhint="search" autocomplete="off" onInput={(e) => setF({ q: e.target.value, topic: '', shelf: 'browse' })} />{f.q && <Btn i="close" label="Clear search" onClick={() => setF({ q: '' })} />}</label></div>
    <div class="row chips" role="group" aria-label="Shelves">{[['browse', 'Browse'], ['recent', 'Recent'], ['favourites', 'Saved'], ['similar', 'Similar']].map(([v, t]) => <button type="button" class="chip" aria-pressed={f.shelf === v} onClick={() => setF({ shelf: v })}>{t}</button>)}</div>
    {f.shelf === 'browse' && <>{!f.q && !f.set && <div class="row chips topics" role="group" aria-label="Topics">{TOPICS.map(([t, q]) => <button type="button" class="chip soft" aria-pressed={f.topic === q} onClick={() => setF({ topic: q })}>{t}</button>)}</div>}
      <div class="row filters"><select aria-label="Drawing style" value={f.kind} onChange={(e) => setF({ kind: e.target.value })}><option value="">Any style</option><option value="solid">Solid</option><option value="line">Line</option><option value="color">Full colour</option></select>
        <select aria-label="Collection" value={f.set} onChange={(e) => setF({ set: e.target.value })}><option value="">{lib.ready ? `All ${lib.sets.length} collections` : 'All collections'}</option>{lib.sets.map((x) => <option value={x.id}>{x.name} ({x.count.toLocaleString('en')})</option>)}</select></div></>}
    <div class="results" ref={box} onKeyDown={move}>
      <p class="count" role="status">{state === 'wait' ? 'Searching…' : state === 'fail' ? '' : f.q || f.topic || f.kind || f.set ? `${res.total.toLocaleString('en')} ${res.total === 1 ? 'icon' : 'icons'}${res.fixed ? ` for "${res.fixed[1]}"` : ''}` : f.shelf === 'similar' ? (cur?.source?.includes(':') ? `Like "${title(cur.source)}"` : '') : ''}</p>
      {state === 'fail' ? <div class="empty"><p>The library did not load. Check your connection.</p><Btn class="line" onClick={() => setF({})}>Try again</Btn></div>
        : !res.items.length ? <div class="empty"><p>{f.shelf === 'favourites' ? 'Tap the heart on an icon to keep it here.' : f.shelf === 'recent' ? 'Icons you use appear here.' : f.shelf === 'similar' ? 'Choose an icon from the library first, then come back for others like it.' : 'Nothing found. Try a simpler word, or upload your own drawing.'}</p>{f.shelf === 'browse' && <Btn class="line" i="upload" onClick={() => pickFiles()}>Upload</Btn>}</div>
          : <div class={`cells ${state === 'wait' ? 'dim' : ''}`}>{res.items.slice(0, shown).map(([a, b, c]) => { const id = `${a}:${b}`; return <Cell key={id} id={id} chunk={c} on={cur?.source === id} fav={s.favs.includes(id)} onPick={useIcon} />; })}</div>}
      <div ref={end} class="end" />
    </div>
    <footer class="libfoot"><Seg label="Choosing an icon" value={s.tap} options={[['swap', 'Replace'], ['add', 'Add new']]} onChange={(v) => { pref({ tap: v }); say(v === 'swap' ? 'Choosing an icon replaces the current symbol' : 'Choosing an icon adds a new one to the strip'); }} /><Btn i="upload" class="line" onClick={() => pickFiles()}>Upload</Btn></footer>
    {setInfo && <p class="credit">{setInfo.name} by {setInfo.author?.name || 'its authors'}, <a href={setInfo.license?.url} target="_blank" rel="noopener">{setInfo.license?.title}</a></p>}
  </section>;
}
