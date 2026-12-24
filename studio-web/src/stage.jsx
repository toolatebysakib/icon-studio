import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore, item, begin, live, end, style, pref, S } from './store.js';
import { doShuffle, recentre } from './actions.js';
import { ink, inkNow } from './measure.js';
import { build } from './render.js';
import { dataUrl } from './svg.js';
import { Btn, Icon, Tile, useLater } from './ui.jsx';
import { mix } from './color.js';
import { nice } from './style.js';

const near = (v, t, d) => Math.abs(v - t) < d;
export function Canvas({ phone }) {
  const s = useStore(), it = item(), room = useRef(), img = useRef(), [T, setT] = useState(320), [guide, setGuide] = useState({}), [on, setOn] = useState(false), [, bump] = useState(0), ptr = useRef(new Map()), g = useRef(null);
  useEffect(() => { const f = () => { const r = room.current.getBoundingClientRect(); setT(Math.round(Math.max(130, Math.min(r.width * (phone ? 0.62 : 0.6), r.height * (phone ? 0.74 : 0.62), 520)))); }; f(); const o = new ResizeObserver(f); o.observe(room.current); return () => o.disconnect(); }, []);
  useEffect(() => { let a = true; ink(it).then(() => a && bump((n) => n + 1)); return () => { a = false; }; }, [it.svg, it.image, it.processedImage, it.style.removeBg]);
  const st = it.style, k = inkNow(it), P = T / 100, box = st.iconScale * T, w = k.w * box, h = k.h * box;
  // middle of the ink, measured from the middle of the tile, turned with the symbol
  const a = (st.iconRotation * Math.PI) / 180, lx = (k.x + k.w / 2 - 0.5) * box, ly = (k.y + k.h / 2 - 0.5) * box;
  const mx = st.offsetX * P + lx * Math.cos(a) - ly * Math.sin(a), my = st.offsetY * P + lx * Math.sin(a) + ly * Math.cos(a);
  const centre = () => { const r = img.current.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const down = (e, mode) => {
    if (e.button) return; e.preventDefault(); e.stopPropagation(); room.current.setPointerCapture?.(e.pointerId); ptr.current.set(e.pointerId, [e.clientX, e.clientY]); begin(); setOn(true); document.activeElement?.blur?.();
    const o = item().style, c = centre(), n = [c[0] + mx, c[1] + my];
    if (ptr.current.size === 2) { const [p, q] = [...ptr.current.values()]; g.current = { mode: 'pinch', o, d: Math.hypot(p[0] - q[0], p[1] - q[1]), t: Math.atan2(q[1] - p[1], q[0] - p[0]), m: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] }; } else g.current = { mode, o, x: e.clientX, y: e.clientY, n, d: Math.hypot(e.clientX - n[0], e.clientY - n[1]), t: Math.atan2(e.clientY - n[1], e.clientX - n[0]), mx: mx - o.offsetX * P, my: my - o.offsetY * P };
  };
  const move = (e) => {
    if (!ptr.current.has(e.pointerId) || !g.current) return; ptr.current.set(e.pointerId, [e.clientX, e.clientY]); const G = g.current, o = G.o, free = e.altKey; let hint = {};
    const turn = (r) => { r = ((r + 540) % 360) - 180; const q = Math.round(r / 45) * 45; if (!free && near(r, q, 4)) { hint.turn = true; return q; } return Math.round(r); };
    const around = (scale, rot, x, y) => ({ iconScale: scale, iconRotation: rot, offsetX: x, offsetY: y });
    live(() => {
      if (G.mode === 'pinch' && ptr.current.size > 1) { const [p, q] = [...ptr.current.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return around(Math.min(1.5, Math.max(0.05, (o.iconScale * d) / G.d)), turn(o.iconRotation + ((Math.atan2(q[1] - p[1], q[0] - p[0]) - G.t) * 180) / Math.PI), o.offsetX + (m[0] - G.m[0]) / P, o.offsetY + (m[1] - G.m[1]) / P); }
      if (G.mode === 'move') { let X = o.offsetX + (e.clientX - G.x) / P, Y = o.offsetY + (e.clientY - G.y) / P; if (e.shiftKey) Math.abs(e.clientX - G.x) > Math.abs(e.clientY - G.y) ? (Y = o.offsetY) : (X = o.offsetX); if (!free) { if (near(X * P + G.mx, 0, 6)) { X = -G.mx / P; hint.v = true; } if (near(Y * P + G.my, 0, 6)) { Y = -G.my / P; hint.h = true; } } return { offsetX: X, offsetY: Y }; }
      if (G.mode === 'turn') { const r = turn(o.iconRotation + ((Math.atan2(e.clientY - G.n[1], e.clientX - G.n[0]) - G.t) * 180) / Math.PI); return pivot(o, o.iconScale, r, G); }
      let z = (o.iconScale * Math.hypot(e.clientX - G.n[0], e.clientY - G.n[1])) / Math.max(8, G.d); const long = Math.max(k.w, k.h); for (const t of [0.5, 0.625, 0.75, 1]) if (!free && near(z * long, t, 0.012)) { z = t / long; hint.size = t; } return pivot(o, Math.min(1.5, Math.max(0.05, z)), o.iconRotation, G);
    });
    setGuide(hint);
  };
  // keeps the middle of the ink still while it grows or turns
  const pivot = (o, z, r, G) => { const q = (r * Math.PI) / 180, X = (k.x + k.w / 2 - 0.5) * z * 100, Y = (k.y + k.h / 2 - 0.5) * z * 100; return { iconScale: z, iconRotation: r, offsetX: (G.mx + o.offsetX * P) / P - (X * Math.cos(q) - Y * Math.sin(q)), offsetY: (G.my + o.offsetY * P) / P - (X * Math.sin(q) + Y * Math.cos(q)) }; };
  const up = (e) => { if (!ptr.current.delete(e.pointerId)) return; if (ptr.current.size) { g.current = null; return; } g.current = null; setGuide({}); end(); if (!s.hinted) pref({ hinted: true }); };
  const wheel = useRef(); 
  useEffect(() => { const f = (e) => { e.preventDefault(); live((o) => ({ iconScale: o.iconScale * Math.exp(-e.deltaY * (e.ctrlKey ? 0.008 : 0.0012)) })); clearTimeout(wheel.current); wheel.current = setTimeout(end, 350); }; const el = room.current; el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f); }, []);
  const src = dataUrl(build(it, { size: Math.min(1400, Math.round(T * 1.3 * Math.min(2, devicePixelRatio || 1))), frame: 'stage' }));
  return <div class={`canvas ${on ? 'on' : ''}`} ref={room} onPointerDown={(e) => { if (e.target.closest('button')) return; const r = img.current.getBoundingClientRect(), inside = e.clientX > r.x && e.clientX < r.right && e.clientY > r.y && e.clientY < r.bottom; if (inside || ptr.current.size) down(e, 'move'); else setOn(false); }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
    <div class="tile" key={s.spin || 0} data-spin={s.spin ? '' : undefined} style={{ width: T, height: T }}>
      <img ref={img} class="art" src={src} alt={`${it.name} icon`} draggable={false} style={{ width: T * 1.29297, height: T * 1.29297, margin: -T * 0.146484 }} />
      <div class="lines" data-v={guide.v} data-h={guide.h}><i /><i />{guide.size && <b style={{ inset: `${(1 - guide.size) * 50}%` }} />}</div>
      <div class="hold" style={{ width: w, height: h, transform: `translate(${T / 2 + mx - w / 2}px,${T / 2 + my - h / 2}px) rotate(${st.iconRotation}deg)` }}>
        {['nw', 'ne', 'se', 'sw'].map((c) => <span class={`grip ${c}`} onPointerDown={(e) => down(e, 'size')} />)}<span class="grip turn" onPointerDown={(e) => down(e, 'turn')} />
      </div>
    </div>
    {!s.hinted && <p class="hint">{phone ? 'Drag the symbol. Pinch to scale and turn.' : 'Drag the symbol, pull a corner to scale, or scroll.'}</p>}
    <div class="float"><Btn i="center" label="Centre the symbol (C)" class="round" onClick={recentre} /><Btn i="shuffle" class="round go" label="Shuffle the look (S)" onClick={doShuffle}>Shuffle</Btn></div>
  </div>;
}

// Neutral stand-ins for the icons around yours. Plain shapes, not real apps.
const Others = ({ n, px, from = 0 }) => <>{[...Array(n)].map((_, i) => <span class="other" data-k={(i + from) % 5} style={`width:${px}px;height:${px}px`} />)}</>;
export function Scene({ name }) {
  useStore(); const it = useLater(item(), 60) || item(), s = it.style, label = nice(it.name);
  if (name === 'phone') { const [bg] = [`linear-gradient(170deg, ${mix(s.bgColor1, '#dfe7ea', 0.72)}, ${mix(s.bgColor2, '#52656e', 0.7)})`];
    return <div class="scene"><div class="phone" style={{ background: bg }}><div class="status"><span>10:24</span><i /></div><div class="apps">{[...Array(12)].map((_, i) => <div class="app">{i === 5 ? <Tile it={it} px={56} /> : <Others n={1} px={56} from={i * 3} />}<span>{i === 5 ? label.slice(0, 12) : ''}</span></div>)}</div><div class="shelf"><Others n={1} px={56} /><Tile it={it} px={56} /><Others n={2} px={56} from={3} /></div></div>
      <div class="notes"><div class="notice"><Tile it={it} px={40} /><div><b>{label}</b><p>This is how a notification looks.</p></div><small>now</small></div><div class="notice row2"><Tile it={it} px={28} /><p>Settings list, 28 px</p></div></div></div>; }
  if (name === 'dock') return <div class="scene col">{[['light', '#e8edef'], ['dark', '#22282b']].map(([k, c]) => <div class={`desk ${k}`} style={{ background: `linear-gradient(160deg, ${mix(c, s.bgColor1, 0.22)}, ${mix(c, s.bgColor2, 0.12)})` }}><div class="dock"><Others n={2} px={54} /><Tile it={it} px={54} /><Others n={3} px={54} from={2} /></div></div>)}</div>;
  if (name === 'browser') return <div class="scene col">{['light', 'dark'].map((k) => <div class={`win ${k}`}><div class="tabs"><div class="tab"><Tile it={it} px={16} /><span>{label}</span><Icon n="close" s={14} /></div><div class="tab off"><i /><span>New tab</span></div></div><div class="bar"><i /><span>{label.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'yoursite'}.example</span></div><div class="page"><Tile it={it} px={32} /><div><b>{label}</b><small>Bookmark and search result, 32 px</small></div></div></div>)}</div>;
  return <div class="scene sizes">{[256, 128, 64, 48, 32, 16].map((n) => <figure><Tile it={it} px={n} /><figcaption>{n}</figcaption></figure>)}</div>;
}
