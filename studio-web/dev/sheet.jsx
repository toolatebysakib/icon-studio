import { build } from '../src/render.js'; import { LOOKS, shuffle } from '../src/looks.js'; import { sanitize, dataUrl } from '../src/svg.js'; import { clean } from '../src/style.js';
const q = new URLSearchParams(location.search), size = +(q.get('s') || 200);
(async () => {
  const get = async (set, n) => { const s = await (await fetch('/art/sets.json')).json(); const c = s.collections.find((x) => x.id === set); for (let i = 0; i < c.starts.length; i++) { const r = await fetch(`/art/${set}/${i}.json.gz`); const d = JSON.parse(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text()); if (d[n]) return sanitize(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${d[n][3] || 0} ${d[n][4] || 0} ${d[n][1]} ${d[n][2]}">${d[n][0]}</svg>`); } };
  const g = [await get('ph', 'coffee-fill'), await get('ph', 'camera-fill'), await get('solar', 'music-note-bold'), await get('lucide', 'leaf'), await get('fluent-emoji-flat', 'rocket'), await get('mingcute', 'heart-fill')];
  let h = '';
  const add = (svg, style, name) => { h += `<figure style="margin:0;text-align:center;font:12px sans-serif"><img width=${size} src="${dataUrl(build({ svg, style: { iconScale: .6, ...style, iconScale: .6 } }, { size: 1024 }))}"><br>${name}</figure>`; };
  if (q.get('m') === 'shuffle') for (let i = 0; i < 24; i++) add(g[i % 6], shuffle(i % 6 === 4), i);
  else if (q.get('m') === 'mat') for (const m of ['flat', 'raised', 'clay', 'glass', 'inset', 'metal']) for (const k of [0, 3, 4, 5]) add(g[k], clean({ ...LOOKS[1].style, material: m, iconColorMode: k === 5 ? 'gradient' : 'original', iconColor1: '#ffe066', iconColor2: '#f0471d' }), m);
  else LOOKS.forEach((l, i) => add(g[i % 6], l.style, l.name));
  document.body.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:6px;background:#e9ecec">${h}</div>`; await Promise.all([...document.images].map((i) => i.decode())); document.title = 'ok';
})();
