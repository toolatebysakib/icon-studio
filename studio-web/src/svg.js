// Reads any SVG into a safe, self-contained one: no scripts, no links out, no animation. Styles become plain attributes.
const DROP = new Set(['script', 'style', 'set', 'animate', 'animateTransform', 'animateMotion', 'foreignObject', 'iframe', 'object', 'embed', 'audio', 'video', 'a', 'title', 'desc', 'metadata', 'sodipodi:namedview']);
const PROPS = new Set(['fill', 'fill-opacity', 'fill-rule', 'clip-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity', 'opacity', 'color', 'stop-color', 'stop-opacity', 'mix-blend-mode', 'display', 'visibility', 'mask-type', 'transform']);
const IMAGE = /^data:image\/(png|jpeg|webp|gif|avif);base64,/;
export const validImage = (s) => typeof s === 'string' && IMAGE.test(s);
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const declarations = (css) => css.split(';').map((d) => { const i = d.indexOf(':'); return [d.slice(0, i).trim().toLowerCase(), d.slice(i + 1).replace(/!important/, '').trim()]; }).filter(([k, v]) => PROPS.has(k) && v);

export function sanitize(text) {
  if (text.length > 5e6) throw Error('This SVG is larger than 5 MB');
  text = text.replace(/<!DOCTYPE[\s\S]*?(\[[\s\S]*?\]\s*)?>/i, '').replace(/^\uFEFF/, '');
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const root = doc.documentElement;
  if (doc.querySelector('parsererror') || root.localName !== 'svg') throw Error('This file is not a readable SVG');
  // Drawing apps often put colours in a <style> block with simple class names. Move them onto the shapes.
  const rules = [];
  for (const st of root.querySelectorAll('style')) for (const m of st.textContent.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) for (const sel of m[1].split(',')) if (/^[\w\s.#-]+$/.test(sel.trim())) rules.push([sel.trim(), declarations(m[2])]);
  for (const [sel, d] of rules) { try { for (const el of root.querySelectorAll(sel)) for (const [k, v] of d) el.setAttribute(k, v); } catch { /* a selector we do not support */ } }
  const visit = (n, top) => {
    if (n.nodeType === 3) return esc(n.data);
    if (n.nodeType !== 1 || DROP.has(n.localName) || n.prefix) return '';
    const attrs = new Map();
    for (const a of n.attributes) {
      const key = a.localName, low = a.value.toLowerCase();
      if (/^on/i.test(key) || ['base', 'style', 'class'].includes(key) || a.name.startsWith('xmlns') || (a.prefix && a.prefix !== 'xlink')) continue;
      if (top && ['x', 'y', 'width', 'height'].includes(key)) continue;
      if (key === 'href' && !a.value.startsWith('#') && !validImage(a.value)) continue;
      if (low.includes('javascript:') || low.includes('@import') || (low.includes('url(') && /url\(\s*["']?(?!#)/.test(low.replace(/&quot;/g, '"')))) continue;
      attrs.set(key, a.value);
    }
    for (const [k, v] of declarations(n.getAttribute('style') || '')) if (!/url\(\s*["']?(?!#)/i.test(v)) attrs.set(k, v);
    if (top) {
      if (!attrs.has('viewBox')) attrs.set('viewBox', `0 0 ${parseFloat(n.getAttribute('width')) || 24} ${parseFloat(n.getAttribute('height')) || 24}`);
      if (!attrs.has('color')) attrs.set('color', '#ffffff');
      if (!attrs.has('fill') && !attrs.has('stroke')) attrs.set('fill', 'currentColor');
    }
    let out = '<' + n.localName + (top ? ' xmlns="http://www.w3.org/2000/svg"' : '');
    for (const [k, v] of attrs) out += ` ${k}="${esc(v)}"`;
    return out + '>' + [...n.childNodes].map((c) => visit(c)).join('') + `</${n.localName}>`;
  };
  return visit(root, true);
}
// True when the drawing has colours of its own that a recolour would lose.
const seen = new Map();
export function isColourful(svg) {
  if (!svg) return true;
  if (seen.has(svg)) return seen.get(svg);
  const set = new Set([...svg.matchAll(/(?:fill|stroke|stop-color)="([^"]+)"/g)].map((m) => m[1].toLowerCase()).filter((c) => !['none', 'currentcolor', 'transparent', '#fff', '#ffffff', 'white', 'inherit'].includes(c) && !c.startsWith('url(#') || c.startsWith('url(#')));
  const one = set.size === 1 && /^(#000|#000000|black)$/.test([...set][0]);
  const v = (set.size > 0 && !one) || /<image/.test(svg);
  if (seen.size > 500) seen.clear();
  seen.set(svg, v);
  return v;
}
export const isLine = (svg) => /stroke-width="/.test(svg || '');
export const dataUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
