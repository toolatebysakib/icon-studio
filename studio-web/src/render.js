// One renderer for the stage, the thumbnails and every exported file. It returns plain SVG.
// Units: the tile is 1024 wide. `pad` is the empty space around it that a shadow needs.
import { clean } from './style.js';
import { esc, isColourful } from './svg.js';
import { oklch, toOklch, mix, lum } from './color.js';

const n2 = (v) => +v.toFixed(2);
function grad(id, stops, angle, extra = '') {
  const a = ((angle - 90) * Math.PI) / 180, dx = Math.cos(a) / 2, dy = Math.sin(a) / 2;
  return `<linearGradient id="${id}" ${extra}x1="${n2(0.5 - dx)}" y1="${n2(0.5 - dy)}" x2="${n2(0.5 + dx)}" y2="${n2(0.5 + dy)}">${stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('')}</linearGradient>`;
}
function gradBox(id, stops, angle, half) {
  const a = ((angle - 90) * Math.PI) / 180, dx = Math.cos(a) * half, dy = Math.sin(a) * half;
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n2(-dx)}" y1="${n2(-dy)}" x2="${n2(dx)}" y2="${n2(dy)}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
}

// ---- tile outlines -------------------------------------------------------------------------------------------------
function squircle(p0, r) {
  const S = 1024; let k = 0.6, p = (1 + k) * r;
  if (r < 1) return `M${p0} ${p0}h${S}v${S}h${-S}Z`;
  if (p > S / 2) { k = Math.min(k, S / 2 / r - 1); p = S / 2; }
  const rad = Math.PI / 180, arc = 90 * (1 - k), len = Math.sin((arc / 2) * rad) * r * Math.SQRT2, al = (90 - arc) / 2, be = 45 * k;
  const c = r * Math.tan((al / 2) * rad) * Math.cos(be * rad), d = c * Math.tan(be * rad), b = (p - len - c - d) / 3, a = 2 * b;
  const f = n2, x = p0, y = p0;
  return `M${f(x + S - p)} ${y}c${f(a)} 0 ${f(a + b)} 0 ${f(a + b + c)} ${f(d)}a${f(r)} ${f(r)} 0 0 1 ${f(len)} ${f(len)}c${f(d)} ${f(c)} ${f(d)} ${f(b + c)} ${f(d)} ${f(a + b + c)}`
    + `L${x + S} ${f(y + S - p)}c0 ${f(a)} 0 ${f(a + b)} ${f(-d)} ${f(a + b + c)}a${f(r)} ${f(r)} 0 0 1 ${f(-len)} ${f(len)}c${f(-c)} ${f(d)} ${f(-(b + c))} ${f(d)} ${f(-(a + b + c))} ${f(d)}`
    + `L${f(x + p)} ${y + S}c${f(-a)} 0 ${f(-(a + b))} 0 ${f(-(a + b + c))} ${f(-d)}a${f(r)} ${f(r)} 0 0 1 ${f(-len)} ${f(-len)}c${f(-d)} ${f(-c)} ${f(-d)} ${f(-(b + c))} ${f(-d)} ${f(-(a + b + c))}`
    + `L${x} ${f(y + p)}c0 ${f(-a)} 0 ${f(-(a + b))} ${f(d)} ${f(-(a + b + c))}a${f(r)} ${f(r)} 0 0 1 ${f(len)} ${f(-len)}c${f(c)} ${f(-d)} ${f(b + c)} ${f(-d)} ${f(a + b + c)} ${f(-d)}Z`;
}
function scallop(p0, r) {
  const c = p0 + 512, amp = 14 + (r / 512) * 34; let d = '';
  for (let i = 0; i < 288; i++) { const t = (i / 288) * Math.PI * 2, q = 512 - amp + amp * Math.cos(t * 12); d += `${i ? 'L' : 'M'}${n2(c + Math.sin(t) * q)} ${n2(c - Math.cos(t) * q)}`; }
  return d + 'Z';
}
function hexagon(p0, r) {
  const c = p0 + 512, pts = [...Array(6)].map((_, i) => { const t = (i * Math.PI) / 3; return [c + Math.sin(t) * 512 * 0.98, c - Math.cos(t) * 512]; }), cut = Math.max(2, Math.min(230, r)); let d = '';
  pts.forEach((p, i) => { const q = pts[(i + 5) % 6], s = pts[(i + 1) % 6], L = Math.hypot(p[0] - q[0], p[1] - q[1]), at = (e) => [p[0] + ((e[0] - p[0]) * cut) / L, p[1] + ((e[1] - p[1]) * cut) / L], [a, b] = [at(q), at(s)]; d += `${i ? 'L' : 'M'}${n2(a[0])} ${n2(a[1])}Q${n2(p[0])} ${n2(p[1])} ${n2(b[0])} ${n2(b[1])}`; });
  return d + 'Z';
}
function outline(s, p0, frame) {
  if (frame === 'square') return `<rect x="${p0}" y="${p0}" width="1024" height="1024"`;
  const r = s.borderRadius * 10.24;
  if (s.shape === 'rounded') return `<rect x="${p0}" y="${p0}" width="1024" height="1024" rx="${n2(r)}"`;
  return `<path d="${{ squircle, scallop, hexagon }[s.shape](p0, r)}"`;
}

// ---- tile artwork, unclipped so frosted glass can reuse it -----------------------------------------------------------
function pattern(s, p0) {
  if (s.pattern === 'none' || !s.patternStrength) return ['', ''];
  const c = p0 + 512, ink = s.patternStrength > 0 ? '#fff' : '#000', o = n2(Math.abs(s.patternStrength) / 100 * (ink === '#fff' ? 0.62 : 0.5));
  const wrap = (body, extra = '') => `<g opacity="${o}"${extra}>${body}</g>`;
  let defs = '', body = '';
  switch (s.pattern) {
    case 'rays': for (let i = 0; i < 18; i++) { const a = (i * Math.PI) / 9, b = a + Math.PI / 18; body += `M${c} ${c}L${n2(c + Math.cos(a) * 900)} ${n2(c + Math.sin(a) * 900)}L${n2(c + Math.cos(b) * 900)} ${n2(c + Math.sin(b) * 900)}Z`; } body = `<path fill="${ink}" d="${body}"/>`; break;
    case 'rings': for (let i = 1; i < 8; i++) body += `<circle cx="${c}" cy="${c}" r="${i * 104}" fill="none" stroke="${ink}" stroke-width="${26 - i * 2}"/>`; break;
    case 'dots': defs = `<pattern id="is-pt" x="${p0 + 16}" y="${p0 + 16}" width="62" height="62" patternUnits="userSpaceOnUse"><circle cx="31" cy="31" r="9" fill="${ink}"/></pattern>`; body = `<rect x="${p0}" y="${p0}" width="1024" height="1024" fill="url(#is-pt)"/>`; break;
    case 'grid': for (let i = 1; i < 16; i++) { const q = p0 + i * 64, w = i % 4 ? 2.5 : 6; body += `<path d="M${q} ${p0}V${p0 + 1024}M${p0} ${q}H${p0 + 1024}" stroke="${ink}" stroke-width="${w}"/>`; } break;
    case 'stripes': for (let i = -9; i < 10; i++) body += `M${c + i * 120 - 512} ${p0 + 1024}l1024 -1024h60l-1024 1024Z`; body = `<path fill="${ink}" d="${body}"/>`; break;
    case 'waves': for (let i = 0; i < 4; i++) { const y = p0 + 420 + i * 165, h = 74 - i * 6, x = p0 - 260 + (i % 2) * 190; body += `<path fill="${ink}" opacity=".45" d="M${x} ${y}q160 ${-h * 2} 320 0t320 0t320 0t320 0t320 0V${p0 + 1100}H${x}Z"/>`; } break;
    case 'horizon': body = `<circle cx="${c}" cy="${p0 + 1130}" r="640" fill="${ink}"/>`; break;
    case 'split': body = `<path fill="${ink}" d="M${p0} ${p0 + 1024}L${p0 + 1024} ${p0}V${p0 + 1024}Z"/>`; break;
  }
  return [defs, wrap(body)];
}
function rng(seed) { let a = seed * 7919 + 13; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function tileArt(s, p0) {
  let defs = '', out = '';
  const box = `x="${p0}" y="${p0}" width="1024" height="1024"`, fill = (v, extra = '') => `<rect ${box} fill="${v}"${extra}/>`;
  if (s.bgType === 'solid') out += fill(s.bgColor1);
  if (s.bgType === 'gradient') { defs += grad('is-bg', [[0, s.bgColor1], [1, s.bgColor2]], s.bgAngle); out += fill('url(#is-bg)'); }
  if (s.bgType === 'radial') { defs += `<radialGradient id="is-bg" cx=".5" cy=".28" r=".85"><stop stop-color="${s.bgColor1}"/><stop offset="1" stop-color="${s.bgColor2}"/></radialGradient>`; out += fill('url(#is-bg)'); }
  if (s.bgType === 'mesh') {
    const r = rng(s.meshSeed), blob = (col, i) => { const id = `is-m${i}`; defs += `<radialGradient id="${id}"><stop stop-color="${col}"/><stop offset=".35" stop-color="${col}" stop-opacity=".82"/><stop offset=".7" stop-color="${col}" stop-opacity=".25"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`; const a = (i * 2.4 + r() * 1.6), d = 330 + r() * 240; return `<ellipse cx="${n2(p0 + 512 + Math.cos(a) * d)}" cy="${n2(p0 + 512 + Math.sin(a) * d)}" rx="${n2(520 + r() * 260)}" ry="${n2(460 + r() * 240)}" fill="url(#${id})"/>`; };
    out += fill(s.bgColor1) + [s.bgColor2, s.bgColor3, s.bgColor2, s.bgColor3].map(blob).join('');
  }
  const [pd, pb] = pattern(s, p0); defs += pd; out += pb;
  if (s.enableAmbientLight) { defs += '<radialGradient id="is-am" cx=".3" cy=".1" r=".9"><stop stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'; out += fill('url(#is-am)'); }
  if (s.enableVignette) { defs += '<radialGradient id="is-vi" r=".7"><stop offset=".25" stop-opacity="0"/><stop offset="1" stop-opacity=".42"/></radialGradient>'; out += fill('url(#is-vi)'); }
  if (s.enableGrain) { defs += '<filter id="is-gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>'; out += fill('#fff', ` filter="url(#is-gr)" opacity="${n2(s.grainAmount / 100)}"`); }
  return [defs, out];
}

// ---- symbol materials ------------------------------------------------------------------------------------------------
// `edge` makes a soft strip of light or shade along the side the outline is moved away from.
function edge(id, dx, dy, blur, col, op, inside = 'a') {
  return `<feGaussianBlur in="a" stdDeviation="${n2(blur)}"/><feOffset dx="${n2(dx)}" dy="${n2(dy)}" result="${id}o"/><feComposite in="${inside}" in2="${id}o" operator="out" result="${id}e"/><feFlood flood-color="${col}" flood-opacity="${n2(op)}"/><feComposite in2="${id}e" operator="in" result="${id}"/>`;
}
const shade = (id, dy, blur, col, op) => `<feGaussianBlur in="a" stdDeviation="${n2(blur)}"/><feOffset dy="${n2(dy)}"/><feComposite in2="a" operator="out" result="${id}b"/><feFlood flood-color="${col}" flood-opacity="${n2(op)}"/><feComposite in2="${id}b" operator="in" result="${id}"/>`;
const merge = (...ids) => `<feMerge>${ids.map((i) => `<feMergeNode in="${i}"/>`).join('')}</feMerge>`;
function materialFilter(m, d, dim, deep, keepSource) {
  const open = `<filter id="is-mat" filterUnits="userSpaceOnUse" x="0" y="0" width="${dim}" height="${dim}" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="a"/>`, close = '</filter>';
  const k = 0.35 + d * 0.65, src = 'SourceGraphic';
  if (m === 'raised') return open + shade('s1', 26 * k, 24 * k, deep, 0.5 * k) + shade('s2', 6 * k, 5 * k, deep, 0.4 * k) + edge('lo', 0, -9 * k, 5 * k, deep, 0.42 * k) + edge('hi', 0, 6 * k, 2.4 * k, '#fff', 0.95) + merge('s1', 's2', src, 'lo', 'hi') + close;
  if (m === 'clay') return open + shade('s1', 40 * k, 34 * k, deep, 0.55 * k) + edge('lo', -20 * k, -30 * k, 24 * k, deep, 0.75 * k) + edge('hi', 16 * k, 24 * k, 17 * k, '#fff', 0.95) + edge('rim', 0, -5, 4, '#fff', 0.35 * k) + merge('s1', src, 'lo', 'hi', 'rim') + close;
  if (m === 'metal') return open + shade('s1', 22 * k, 18 * k, deep, 0.6 * k) + edge('lo', 0, -8 * k, 3, '#000', 0.45 * k) + edge('hi', 3 * k, 6 * k, 1.5, '#fff', 0.95) + merge('s1', src, 'lo', 'hi') + close;
  if (m === 'glass') return open + shade('s1', 30 * k, 26 * k, deep, 0.42 * k) + `<feComponentTransfer in="SourceGraphic" result="t"><feFuncA type="linear" slope="${n2(keepSource ? 0.86 : 0.52 - 0.34 * d)}"/></feComponentTransfer>` + edge('soft', 0, 0, 20, '#fff', 0.5) + edge('lo', 0, -5, 2.5, '#fff', 0.55) + edge('hi', 2, 5, 1.6, '#fff', 0.95) + merge('s1', 't', 'soft', 'lo', 'hi') + close;
  // inset: cut into the tile
  return open + `<feFlood flood-color="${deep}" flood-opacity="${n2(0.3 + 0.4 * d)}"/><feComposite in2="a" operator="in" result="pit"/>` + edge('sh', 6 * k, 20 * k, 13 * k, '#000', 0.6 * k) + edge('sh2', 0, 5 * k, 2.5, '#000', 0.5 * k) + shade('lip', 5 * k, 1.5, '#fff', 0.5) + merge('lip', ...(keepSource ? [src] : ['pit']), 'sh', 'sh2') + close;
}

const LIGHTFREE = { flat: 1 };
export function build(item, { size = 1024, glyphOnly = false, frame = 'auto', transparent = false } = {}) {
  const s = clean(item.style), shadow = s.enableShadow && !glyphOnly && s.bgType !== 'transparent' && frame !== 'flat' && frame !== 'square';
  const pad = frame === 'stage' ? 150 : frame === 'auto' && s.enableShadow && !glyphOnly ? 85 : 0, dim = 1024 + pad * 2, c = pad + 512;
  const shape = outline(s, pad, frame), tile = !glyphOnly && s.bgType !== 'transparent' && !transparent;
  const removed = s.removeBg && item.processedImage, isSvg = item.svg && !removed;
  const at = 'x="-512" y="-512" width="1024" height="1024"';
  const raw = isSvg ? item.svg : '', colourful = !isSvg || isColourful(raw), m = s.material;
  let art = isSvg ? raw.replace(/^<svg/, `<svg ${at}`) : `<image href="${esc(removed || item.image || '')}" ${at} preserveAspectRatio="xMidYMid meet"/>`;
  if (isSvg && s.lineWeight !== 1) art = art.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${n2(w * s.lineWeight)}"`);

  let defs = `<clipPath id="is-clip">${shape}/></clipPath>`, body;
  const place = `translate(${n2(c + s.offsetX * 10.24)} ${n2(c + s.offsetY * 10.24)}) rotate(${n2(s.iconRotation)}) scale(${+s.iconScale.toFixed(4)})`;
  const white = `<filter id="is-white" ${at} filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter>`;
  const paint = s.iconColorMode === 'original' ? (m === 'metal' && !colourful ? '#e9ecef' : null) : s.iconColor1;
  let symbol = art;
  if (paint) {
    // One fill across the whole symbol. Painting each path separately broke gradients on icons made of several strokes.
    let fill = paint;
    if (m === 'metal') { const [L, C, H] = toOklch(paint), l = Math.min(0.86, Math.max(0.5, L)); defs += gradBox('is-fg', [[0, oklch(l + 0.14, C * 0.7, H)], [0.28, oklch(l, C, H)], [0.46, oklch(l - 0.17, C, H)], [0.56, oklch(l + 0.12, C * 0.6, H)], [0.76, oklch(l - 0.02, C, H)], [1, oklch(l - 0.22, C, H)]], 172, 430); fill = 'url(#is-fg)'; }
    else if (s.iconColorMode === 'gradient') { defs += gradBox('is-fg', [[0, s.iconColor1], [1, s.iconColor2]], s.iconAngle, 440); fill = 'url(#is-fg)'; }
    defs += white + `<mask id="is-mask" maskUnits="userSpaceOnUse" ${at}><g filter="url(#is-white)">${art}</g></mask>`;
    symbol = `<rect ${at} fill="${fill}" mask="url(#is-mask)"/>`;
  }
  if (s.enableGlyphShadow || s.enableGlow || s.enableOutline || s.enableMonochrome) {
    let f = `<filter id="is-fx" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="saturate" values="${s.enableMonochrome ? 0 : 1}" result="base"/>`; const list = [];
    if (s.enableGlyphShadow) { f += '<feGaussianBlur in="SourceAlpha" stdDeviation="14"/><feOffset dy="18"/><feComponentTransfer result="sh"><feFuncA type="linear" slope=".35"/></feComponentTransfer>'; list.push('sh'); }
    if (s.enableGlow) { f += `<feGaussianBlur in="SourceAlpha" stdDeviation="${s.glowStrength}" result="gb"/><feFlood flood-color="${s.effectColor}"/><feComposite in2="gb" operator="in" result="gl"/>`; list.push('gl'); }
    if (s.enableOutline) { f += `<feMorphology in="SourceAlpha" operator="dilate" radius="${s.outlineWidth}" result="wide"/><feFlood flood-color="${s.effectColor}"/><feComposite in2="wide" operator="in" result="ol"/>`; list.push('ol'); }
    defs += f + merge(...list, 'base') + '</filter>';
    symbol = `<g filter="url(#is-fx)">${symbol}</g>`;
  }
  const [td, ta] = tile ? tileArt(s, pad) : ['', ''];
  defs += td;
  const glyph = `<g transform="${place}">${symbol}</g>`;
  if (LIGHTFREE[m]) body = glyph;
  else {
    const base = tile ? (s.bgType === 'solid' ? s.bgColor1 : mix(s.bgColor1, s.bgColor2, 0.6)) : '#20262b', [L, C, H] = toOklch(base), deep = oklch(Math.min(0.3, L * 0.42), Math.min(C, 0.1), H);
    const tinted = s.iconColorMode !== 'original' || colourful;
    defs += materialFilter(m, s.depth / 100, dim, deep, tinted);
    body = `<g filter="url(#is-mat)">${glyph}</g>`;
    if (m === 'glass' && tile) {
      if (!defs.includes('id="is-white"')) defs += white;
      const lift = lum(base) > 0.7 ? 0.35 : 0.16;
      defs += `<mask id="is-gm" maskUnits="userSpaceOnUse" x="0" y="0" width="${dim}" height="${dim}"><g transform="${place}"><g filter="url(#is-white)">${art}</g></g></mask><filter id="is-frost" filterUnits="userSpaceOnUse" x="0" y="0" width="${dim}" height="${dim}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="24"/><feColorMatrix type="saturate" values="1.35"/></filter>${grad('is-sheen', [[0, '#fff', 0.42], [0.5, '#fff', lift], [1, '#fff', lift * 0.6]], 180)}`;
      body = `<g mask="url(#is-gm)"><g filter="url(#is-frost)"><g transform="translate(${c} ${c}) scale(-1.12 1.12) translate(${-c} ${-c})">${ta}</g></g><rect x="${pad}" y="${pad}" width="1024" height="1024" fill="url(#is-sheen)"/></g>` + body;
    }
  }
  body = `<g opacity="${n2(s.glyphOpacity / 100)}">${body}</g>`;
  let out = '';
  if (shadow) { defs += `<filter id="is-sd" x="-25%" y="-25%" width="150%" height="160%" color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="24" stdDeviation="24" flood-opacity="${n2(s.shadowStrength / 100)}"/></filter>`; out += `${shape} fill="${s.bgColor1}" filter="url(#is-sd)"/>`; }
  out += (glyphOnly || transparent ? '<g>' : '<g clip-path="url(#is-clip)">') + ta + body;
  if (!glyphOnly && !transparent && frame !== 'square') {
    if (s.enableBevel || s.enableInnerLight) defs += '<linearGradient id="is-edge" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".65"/><stop offset=".35" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-opacity=".25"/></linearGradient>';
    if (s.enableBevel) out += `${shape} fill="none" stroke="url(#is-edge)" stroke-width="14"/>`;
    if (s.enableInnerLight) out += `${shape} fill="none" stroke="url(#is-edge)" stroke-width="5"/>`;
  }
  if (!glyphOnly && !transparent && s.enableClassicSweep) { defs += '<linearGradient id="is-gloss" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'; out += `<path d="M${pad} ${pad}H${pad + 1024}V${pad + 450}Q${c} ${pad + 580} ${pad} ${pad + 480}Z" fill="url(#is-gloss)"/>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${dim} ${dim}"><defs>${defs}</defs>${out}</g></svg>`;
}
