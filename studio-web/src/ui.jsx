import { useEffect, useRef, useState } from 'preact/hooks';
import home from './home.json';
import { build } from './render.js';
import { dataUrl } from './svg.js';
import { light } from './measure.js';
import { parseHex } from './color.js';
import { begin, live, end, style, set } from './store.js';

export const Icon = ({ n, s = 20 }) => <svg class="i" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: home.ui[n] || '' }} />;
export const Mark = ({ s = 28 }) => <svg width={s} height={s} viewBox="0 0 32 32" aria-hidden="true"><path d="M11 3h10c6 0 8 2 8 8v10c0 6-2 8-8 8H11c-6 0-8-2-8-8V11c0-6 2-8 8-8Z" fill="currentColor" /><path d="M11 20.500a9.500 9.500 0 0 1 9.500-9.500" fill="none" stroke="var(--panel)" stroke-width="2.600" stroke-linecap="round" /><circle cx="21" cy="11" r="3.400" fill="var(--panel)" /><circle cx="11" cy="21" r="2" fill="var(--panel)" /></svg>;
export const Btn = ({ i, label, small, children, class: c = '', ...p }) => <button type="button" class={`b ${c}`} aria-label={children ? undefined : label} title={small || !children ? label : undefined} {...p}>{i && <Icon n={i} />}{children && <span>{children}</span>}</button>;

// Renders an icon as a picture. `px` is how large it is drawn; the picture itself is always vector.
export function Tile({ it, px = 128, frame = 'flat', alt = '', class: c, clear, ...o }) {
  const [, again] = useState(0); const src = dataUrl(build(px > 256 ? it : light(it, () => again((n) => n + 1)), { size: px, frame, ...o }));
  return <img class={c} data-clear={clear ? '' : undefined} src={src} alt={alt} width={px} height={px} draggable={false} decoding="async" />;
}
export const Seg = ({ value, options, onChange, label }) => <div class="seg" role="group" aria-label={label}>{options.map(([v, t, i]) => <button type="button" key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{i && <Icon n={i} s={18} />}<span>{t}</span></button>)}</div>;

// A choice shown on the person's own icon.
export function Choice({ it, label, on, patch, onPick, bare }) {
  return <button type="button" class="choice" aria-pressed={!!on} onClick={onPick || (() => style(patch))}><Tile it={{ ...it, style: { ...it.style, ...patch } }} px={112} glyphOnly={bare} clear={(patch.bgType || it.style.bgType) === 'transparent'} /><span>{label}</span></button>;
}
export function Slider({ k, label, min, max, step = 1, unit = '', value, zero, show, to = (v) => ({ [k]: v }) }) {
  const at = ((value - min) / (max - min)) * 100, z = zero == null ? 0 : ((zero - min) / (max - min)) * 100, id = 'r-' + k;
  const read = show ? show(value) : `${Math.round(value * 100) / 100}${unit}`;
  return <div class="slider"><label for={id}>{label}</label><output for={id}>{read}</output>
    <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={read} style={`--from:${Math.min(at, z)}%;--to:${Math.max(at, z)}%`} onPointerDown={begin} onInput={(e) => live(() => to(+e.target.value))} onChange={end} onDblClick={() => zero != null && style(to(zero))} /></div>;
}
export function Colour({ k, value, label }) {
  const [text, setText] = useState(value); useEffect(() => setText(value), [value]);
  const ok = parseHex(text);
  return <div class="colour"><label class="well" style={`background:${value}`}><input type="color" value={value} aria-label={label} onInput={(e) => live(() => ({ [k]: e.target.value }))} onChange={end} /></label>
    <label class="hex"><span>{label}</span><input type="text" value={text} spellcheck={false} maxLength={7} aria-invalid={!ok} onInput={(e) => { setText(e.target.value); const h = parseHex(e.target.value); if (h && e.target.value.replace('#', '').length === 6) live(() => ({ [k]: h })); }} onBlur={() => { end(); if (ok) { if (ok !== value) style({ [k]: ok }); setText(ok); } else setText(value); }} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} /></label></div>;
}
export const Switch = ({ on, label, onChange }) => <button type="button" class="switch" role="switch" aria-checked={!!on} onClick={() => onChange(!on)}><span>{label}</span><i /></button>;

export function Modal({ title, children, wide, bare }) {
  const ref = useRef(); const close = () => set({ modal: null });
  useEffect(() => { const back = document.activeElement, d = ref.current; d.showModal(); d.querySelector('[data-first]')?.focus(); return () => { back?.isConnected && back.focus?.({ preventScroll: true }); }; }, []);
  return <dialog ref={ref} class={`modal ${wide ? 'wide' : ''} ${bare ? 'bare' : ''}`} aria-label={title} onCancel={(e) => { e.preventDefault(); close(); }} onPointerDown={(e) => e.target === ref.current && close()}>
    <div class="modal-in">{!bare && <header><h2>{title}</h2><Btn i="close" label="Close" onClick={close} /></header>}{children}</div></dialog>;
}
export const media = (q) => { const [m, s] = useState(() => matchMedia(q).matches); useEffect(() => { const x = matchMedia(q), f = () => s(x.matches); x.addEventListener('change', f); return () => x.removeEventListener('change', f); }, []); return m; };
export function useLater(v, ms = 140) { const [s, t] = useState(v); useEffect(() => { const x = setTimeout(() => t(v), ms); return () => clearTimeout(x); }, [v]); return s; }
