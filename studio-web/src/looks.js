// Finished looks, designed by hand. Each is a complete style; where the symbol sits is never part of a look.
import { clean } from './style.js';
import { oklch, contrast, mix, toOklch } from './color.js';
const base = { shape: 'squircle', borderRadius: 22.5, enableInnerLight: true, enableShadow: true, shadowStrength: 26 };
const L = (name, s) => ({ id: 'l-' + name.toLowerCase().replace(/\W+/g, '-'), name, style: clean({ ...base, ...s }) });
const solid = (c) => ({ iconColorMode: 'solid', iconColor1: c });
export const LOOKS = [
  L('Tangerine', { bgColor1: '#ffa23c', bgColor2: '#f0471d', bgAngle: 170, material: 'raised', depth: 55, enableAmbientLight: true }),
  L('Frost', { bgType: 'mesh', bgColor1: '#2f7de0', bgColor2: '#7fe0e8', bgColor3: '#143f9e', meshSeed: 4, material: 'glass', depth: 70 }),
  L('Letterpress', { bgType: 'solid', bgColor1: '#e9e4da', material: 'inset', depth: 55, enableGrain: true, grainAmount: 7, ...solid('#c2402a') }),
  L('Blueprint', { bgType: 'solid', bgColor1: '#1b4fa8', pattern: 'grid', patternStrength: 34, ...solid('#eaf2ff'), enableVignette: true }),
  L('Clay', { bgColor1: '#ffd9c7', bgColor2: '#f7a98b', bgAngle: 160, material: 'clay', depth: 80, ...solid('#e8553a') }),
  L('Midnight brass', { bgType: 'radial', bgColor1: '#2c3a40', bgColor2: '#0c1316', material: 'metal', depth: 75, ...solid('#d9a441') }),
  L('Meadow', { bgColor1: '#b6e35b', bgColor2: '#2f9e4f', bgAngle: 165, pattern: 'horizon', patternStrength: 24, material: 'raised', depth: 50 }),
  L('Sunburst', { bgType: 'radial', bgColor1: '#ffe066', bgColor2: '#fbb01b', pattern: 'rays', patternStrength: 42, ...solid('#5a2a06'), material: 'raised', depth: 30 }),
  L('Ink', { bgType: 'solid', bgColor1: '#14181a', ...solid('#f4f3ee') }),
  L('Paper', { bgColor1: '#ffffff', bgColor2: '#e8ebec', bgAngle: 180, ...solid('#14181a'), material: 'raised', depth: 20 }),
  L('Lagoon', { bgType: 'mesh', bgColor1: '#0c8f94', bgColor2: '#46e0b8', bgColor3: '#0a4f78', meshSeed: 9, material: 'raised', depth: 60 }),
  L('Cherry gloss', { bgColor1: '#ff5a5f', bgColor2: '#b80f2e', bgAngle: 175, enableClassicSweep: true, enableBevel: true, material: 'raised', depth: 60 }),
  L('Slate glass', { bgColor1: '#7d8f99', bgColor2: '#2b363d', bgAngle: 160, pattern: 'horizon', patternStrength: 40, material: 'glass', depth: 60 }),
  L('Riso', { bgType: 'solid', bgColor1: '#ffe9d6', pattern: 'dots', patternStrength: -16, ...solid('#0a62b8'), enableOutline: true, outlineWidth: 10, effectColor: '#ff6b57', enableGrain: true, grainAmount: 12, enableInnerLight: false }),
  L('Steel', { bgColor1: '#eef2f4', bgColor2: '#a9b6bd', bgAngle: 175, material: 'metal', depth: 80, ...solid('#5c6b74'), enableBevel: true }),
  L('Deep sea', { bgColor1: '#1fb6d9', bgColor2: '#073b5c', bgAngle: 180, pattern: 'waves', patternStrength: 22, material: 'raised', depth: 55 }),
  L('Terrazzo', { bgType: 'mesh', bgColor1: '#f3efe6', bgColor2: '#f4b5a0', bgColor3: '#a8cfc2', meshSeed: 21, ...solid('#1f4a43'), material: 'clay', depth: 45 }),
  L('Signal', { bgType: 'solid', bgColor1: '#ffd400', pattern: 'split', patternStrength: 26, ...solid('#111111') }),
  L('Night market', { bgType: 'mesh', bgColor1: '#251335', bgColor2: '#ff5d4a', bgColor3: '#f7a531', meshSeed: 12, material: 'glass', depth: 50 }),
  L('Pine', { bgColor1: '#2d6a4f', bgColor2: '#10352a', bgAngle: 170, material: 'inset', depth: 60, ...solid('#ecd9a0') }),
  L('Porcelain', { bgColor1: '#fdfdfb', bgColor2: '#dfe6e8', bgAngle: 170, material: 'clay', depth: 60, ...solid('#2a6fdb') }),
  L('Target', { bgType: 'solid', bgColor1: '#e23b2e', pattern: 'rings', patternStrength: 24, material: 'raised', depth: 45 }),
  L('Sorbet', { bgColor1: '#ffc2d4', bgColor2: '#ff7a6b', bgAngle: 145, material: 'glass', depth: 35, ...solid('#ffffff'), enableAmbientLight: true }),
  L('Workshop', { bgType: 'solid', bgColor1: '#f26a1b', pattern: 'stripes', patternStrength: -14, ...solid('#1d1712') }),
];

// Pairs that sit well together: [background light, background dark, symbol on it].
const PAIRS = [['#ffb703', '#f3722c', '#ffffff'], ['#48cae4', '#0077b6', '#ffffff'], ['#95d5b2', '#2d6a4f', '#ffffff'], ['#ff8fa3', '#c9184a', '#ffffff'], ['#f1ede4', '#d8cfbd', '#26332f'], ['#334e68', '#102a43', '#ffd166'], ['#ffd6a5', '#ff9b54', '#7a1f0e'], ['#c7f0d8', '#5fc9a0', '#0b3d2e'], ['#fefae0', '#e9d8a6', '#bc3908'], ['#4d4d52', '#17181a', '#ffffff'], ['#5ec5ff', '#2350d8', '#ffffff'], ['#e4f0f2', '#a7c4cb', '#143642'], ['#d9ed92', '#76a832', '#ffffff'], ['#ff7b54', '#b22727', '#fff1d6'], ['#3a5a40', '#1b2e20', '#dad7cd'], ['#ffe5ec', '#ffb3c6', '#a4133c'], ['#00b4a6', '#035e5b', '#ffffff'], ['#f8f9fa', '#cfd8dc', '#d7263d']];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
let last = '';
// Shuffle never picks at random from everything. It takes a good pair, a finish that suits it, and at most one extra.
export function shuffle(colourful = false) {
  let pair, material, key;
  do { pair = pick(PAIRS); material = pick(['flat', 'raised', 'raised', 'clay', 'glass', 'glass', 'inset', 'metal']); key = pair[0] + material; } while (key === last);
  last = key;
  const dh = (Math.random() - 0.5) * 24, turn = (h) => { const [l, c, a] = toOklch(h); return oklch(l, c, a + dh); };
  let [a, b, ink] = pair.map(turn); const light = contrast(mix(a, b, 0.5), '#ffffff') < 2.1;
  if (light && material === 'glass') material = 'clay';
  if (material === 'metal' && ink === '#ffffff') ink = light ? '#5c6b74' : '#e3b04b';
  const type = pick(['gradient', 'gradient', 'solid', 'radial', 'mesh', 'mesh']), extra = pick(['none', 'none', 'none', 'rays', 'rings', 'horizon', 'waves', 'split', 'grid']);
  const s = { ...base, bgType: type, bgColor1: a, bgColor2: b, bgColor3: turn(oklch(toOklch(a)[0], toOklch(a)[1], toOklch(a)[2] + pick([-50, 45, 60]))), bgAngle: pick([145, 160, 175, 180]), meshSeed: 1 + Math.floor(Math.random() * 400), material, depth: 45 + Math.round(Math.random() * 35), pattern: type === 'mesh' ? 'none' : extra, patternStrength: light ? -10 : 18 + Math.round(Math.random() * 14), iconColorMode: 'solid', iconColor1: ink, enableAmbientLight: !light && Math.random() < 0.3 };
  const back = type === 'solid' ? a : mix(a, b, 0.5);
  if (material !== 'glass' && contrast(back, ink) < 2.6) s.iconColor1 = contrast(back, '#ffffff') > 2.6 ? '#ffffff' : '#1a1f22';
  if (colourful) { s.iconColorMode = 'original'; if (['metal', 'inset'].includes(material)) s.material = 'raised'; }
  return clean(s);
}
// Multicoloured symbols keep their own colours when a look is applied, unless the person recolours them on purpose.
export function forIcon(look, colourful) {
  if (!colourful) return look;
  const s = { ...look, iconColorMode: 'original' };
  if (['metal', 'inset'].includes(s.material)) s.material = 'raised';
  return s;
}
export const PALETTES = [['Tangerine', '#ffa23c', '#f0471d'], ['Honey', '#ffe066', '#fbb01b'], ['Lime', '#b6e35b', '#2f9e4f'], ['Mint', '#6ce0bd', '#20a17b'], ['Lagoon', '#46e0b8', '#0a4f78'], ['Sky', '#64c9f8', '#1976e7'], ['Cobalt', '#5b8cff', '#1b3fb3'], ['Iris', '#a897f5', '#6664df'], ['Orchid', '#f09ad8', '#a13a9c'], ['Cherry', '#ff5a5f', '#b80f2e'], ['Peach', '#ffd9c7', '#f7a98b'], ['Sand', '#f1ede4', '#d8cfbd'], ['Paper', '#ffffff', '#e8ebec'], ['Steel', '#c9d3d8', '#7d8f99'], ['Graphite', '#555c60', '#22272a'], ['Ink', '#2a3033', '#0c1012']];
