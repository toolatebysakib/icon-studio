import { useEffect, useState } from 'preact/hooks';
import { S, useStore, item, style, set, say, undo, setLooks } from './store.js';
import { wear, setRemoval, refit, recentre, resetStyle, saveLooks, pickFiles } from './actions.js';
import { applyLook } from './style.js';
import { forIcon, LOOKS, PALETTES } from './looks.js';
import { shift } from './color.js';
import { isColourful, isLine } from './svg.js';
import { Btn, Choice, Colour, Icon, Seg, Slider, Switch, Tile, useLater } from './ui.jsx';

const Group = ({ title, children, more }) => { const [open, setOpen] = useState(false); return <section class="group"><h3>{title}</h3>{children}{more && <details open={open} onToggle={(e) => setOpen(e.target.open)}><summary>More<Icon n="chevron" s={16} /></summary>{open && more}</details>}</section>; };
const Swatches = ({ onPick, value }) => <div class="swatches" role="group" aria-label="Colour pairs">{PALETTES.map(([n, a, b]) => <button type="button" title={n} aria-label={n} aria-pressed={value === a} style={`background:linear-gradient(160deg,${a},${b})`} onClick={() => onPick(a, b)} />)}</div>;

export function Background() {
  const it = useLater(item()) || item(), s = item().style, C = (p) => ({ it, patch: p }), t = s.bgType;
  return <Group title="Background" more={<><Switch label="Grain" on={s.enableGrain} onChange={(v) => style({ enableGrain: v, grainAmount: s.grainAmount || 10 })} />{s.enableGrain && <Slider k="grainAmount" label="Grain amount" min={0} max={50} value={s.grainAmount} />}<Switch label="Dark edges" on={s.enableVignette} onChange={(v) => style({ enableVignette: v })} /></>}>
    <div class="choices">{[['solid', 'Plain'], ['gradient', 'Fade'], ['radial', 'Lamp'], ['mesh', 'Blend'], ['transparent', 'None']].map(([v, l]) => <Choice {...C(v === 'mesh' && t !== v ? { bgType: v, bgColor3: shift(s.bgColor2, -0.04, 1, 40) } : { bgType: v })} label={l} on={t === v} />)}</div>
    {t !== 'transparent' && <><Swatches value={s.bgColor1} onPick={(a, b) => style({ bgColor1: a, bgColor2: b })} />
      <div class="colours"><Colour k="bgColor1" label={t === 'solid' ? 'Colour' : 'First'} value={s.bgColor1} />{t !== 'solid' && <Colour k="bgColor2" label="Second" value={s.bgColor2} />}{t === 'mesh' && <Colour k="bgColor3" label="Third" value={s.bgColor3} />}</div>
      {t === 'gradient' && <Slider k="bgAngle" label="Direction" min={0} max={360} unit="°" zero={170} value={((s.bgAngle % 360) + 360) % 360} />}
      {t === 'mesh' && <Btn i="shuffle" class="line wide" onClick={() => style({ meshSeed: 1 + Math.floor(Math.random() * 900) })}>Mix it differently</Btn>}
      <h4>Pattern</h4><div class="choices">{[['none', 'None'], ['rays', 'Rays'], ['rings', 'Rings'], ['horizon', 'Hill'], ['waves', 'Waves'], ['split', 'Split'], ['stripes', 'Stripes'], ['grid', 'Grid'], ['dots', 'Dots']].map(([v, l]) => <Choice {...C({ pattern: v })} label={l} on={s.pattern === v} />)}</div>
      {s.pattern !== 'none' && <Slider k="patternStrength" label="Pattern light or dark" min={-100} max={100} zero={0} value={s.patternStrength} show={(v) => (v < 0 ? `dark ${-v}` : `light ${v}`)} />}</>}
  </Group>;
}
export function Shape() {
  const it = useLater(item()) || item(), s = item().style, is = (o) => Object.entries(o).every(([k, v]) => s[k] === v);
  return <Group title="Tile shape"><div class="choices">{[['Squircle', { shape: 'squircle', borderRadius: 22.5 }], ['Rounded', { shape: 'rounded', borderRadius: 18 }], ['Circle', { shape: 'rounded', borderRadius: 50 }], ['Square', { shape: 'rounded', borderRadius: 0 }], ['Seal', { shape: 'scallop', borderRadius: 22.5 }], ['Hexagon', { shape: 'hexagon', borderRadius: 14 }]].map(([l, p]) => <Choice it={it} patch={p} label={l} on={is(p)} />)}</div>
    <Slider k="borderRadius" label="Corner roundness" min={0} max={50} step={0.5} zero={22.5} value={s.borderRadius} /></Group>;
}
export function Symbol() {
  const now = item(), it = useLater(now) || now, s = now.style, col = !now.svg || isColourful(now.svg), photo = !!now.image;
  return <Group title="Symbol" more={<><Slider k="glyphOpacity" label="Opacity" min={10} max={100} unit="%" value={s.glyphOpacity} /><Switch label="Outline" on={s.enableOutline} onChange={(v) => style({ enableOutline: v })} />{s.enableOutline && <><Colour k="effectColor" label="Outline and glow" value={s.effectColor} /><Slider k="outlineWidth" label="Outline width" min={0} max={50} value={s.outlineWidth} /></>}<Switch label="Glow" on={s.enableGlow} onChange={(v) => style({ enableGlow: v })} />{s.enableGlow && <><Colour k="effectColor" label="Outline and glow" value={s.effectColor} /><Slider k="glowStrength" label="Glow size" min={0} max={100} value={s.glowStrength} /></>}<Switch label="Grey tones only" on={s.enableMonochrome} onChange={(v) => style({ enableMonochrome: v })} /></>}>
    <div class="choices">{[['flat', 'Flat'], ['raised', 'Raised'], ['clay', 'Soft clay'], ['glass', 'Glass'], ['inset', 'Pressed in'], ['metal', 'Metal']].map(([v, l]) => <Choice it={it} patch={{ material: v }} label={l} on={s.material === v} />)}</div>
    {s.material !== 'flat' && <Slider k="depth" label="Depth" min={0} max={100} zero={60} value={s.depth} />}
    <Seg label="Symbol colour" value={s.iconColorMode} options={[['original', col ? 'Its own' : 'White'], ['solid', 'One colour'], ['gradient', 'Fade']]} onChange={(v) => style({ iconColorMode: v })} />
    {s.iconColorMode !== 'original' && <><Swatches value={s.iconColor1} onPick={(a, b) => style({ iconColor1: a, iconColor2: b })} /><div class="colours"><Colour k="iconColor1" label={s.iconColorMode === 'solid' ? 'Colour' : 'First'} value={s.iconColor1} />{s.iconColorMode === 'gradient' && <Colour k="iconColor2" label="Second" value={s.iconColor2} />}</div>{s.iconColorMode === 'gradient' && <Slider k="iconAngle" label="Direction" min={0} max={360} unit="°" zero={135} value={((s.iconAngle % 360) + 360) % 360} />}</>}
    {isLine(now.svg) && <Slider k="lineWeight" label="Line weight" min={0.5} max={2} step={0.05} zero={1} value={s.lineWeight} show={(v) => `${Math.round(v * 100)}%`} />}
    <Slider k="iconScale" label="Size" min={0.05} max={1.5} step={0.01} zero={0.56} value={s.iconScale} show={(v) => `${Math.round(v * 100)}%`} /><Slider k="iconRotation" label="Turn" min={-180} max={180} zero={0} unit="°" value={((((s.iconRotation + 180) % 360) + 360) % 360) - 180} />
    <div class="pair"><Btn class="line" i="center" onClick={recentre}>Centre</Btn><Btn class="line" onClick={refit}>Fit to tile</Btn></div>
    {photo && <div class="photo"><h4>Photo background</h4><Switch label="Remove it" on={s.removeBg} onChange={(v) => setRemoval({ removeBg: v })} />{s.removeBg && <><select aria-label="How to remove it" value={s.bgRemoveMode} onChange={(e) => setRemoval({ bgRemoveMode: e.target.value })}><option value="smart">Find the subject</option><option value="auto">Plain background</option><option value="white">White</option><option value="black">Black</option><option value="custom">Chosen colour</option></select>
      {s.bgRemoveMode === 'custom' && <Colour k="bgRemoveColor" label="Colour to remove" value={s.bgRemoveColor} />}{s.bgRemoveMode !== 'smart' && <><Slider k="bgTolerance" label="How close a colour must be" min={0} max={255} value={s.bgTolerance} /><Switch label="Only from the edges" on={s.edgeOnly} onChange={(v) => setRemoval({ edgeOnly: v })} /><Btn class="line wide" onClick={() => setRemoval({ bgTolerance: s.bgTolerance })}>Remove again with these settings</Btn></>}</>}</div>}
  </Group>;
}
export function Light() {
  const it = useLater(item()) || item(), s = item().style, T = ({ k, l }) => <Choice it={it} patch={{ [k]: true }} label={l} on={s[k]} onPick={() => style({ [k]: !s[k] })} />;
  return <Group title="Light on the tile"><div class="choices"><T k="enableInnerLight" l="Bright edge" /><T k="enableBevel" l="Bevel" /><T k="enableAmbientLight" l="Window light" /><T k="enableClassicSweep" l="Gloss" /><T k="enableGlyphShadow" l="Shadow" /></div>
    <Switch label="Shadow under the tile" on={s.enableShadow} onChange={(v) => style({ enableShadow: v })} />{s.enableShadow && <Slider k="shadowStrength" label="Shadow strength" min={0} max={100} zero={26} value={s.shadowStrength} />}
    <Btn class="line wide" i="reset" onClick={resetStyle}>Reset the style</Btn></Group>;
}
export function Looks() {
  const s = useStore(), it = useLater(item()) || item(), col = !it.svg || isColourful(it.svg), W = (l) => ({ ...it, style: applyLook(it.style, forIcon(l.style, col && l.style.iconColorMode !== 'original')) });
  const Card = ({ l, mine }) => <div class="look"><button type="button" onClick={() => wear(l.style)}><Tile it={W(l)} px={120} /><span>{l.name}</span></button>{mine && <Btn i="close" class="del" label={`Delete ${l.name}`} onClick={() => { const old = s.looks; setLooks(old.filter((x) => x !== l)); say(`"${l.name}" deleted`, ['Undo', () => setLooks(old)]); }} />}</div>;
  return <section class="looks" aria-label="Looks">
    <div class="results"><div class="headrow"><h3>Yours</h3><Btn class="line" i="save" onClick={() => set({ modal: 'savelook' })}>Save this look</Btn></div>
      {s.looks.length ? <div class="lookgrid">{s.looks.map((l) => <Card key={l.id} l={l} mine />)}</div> : <p class="quiet">Save a look to use it again on other icons.</p>}
      <h3>Ready made</h3><div class="lookgrid">{LOOKS.map((l) => <Card key={l.id} l={l} />)}</div>
      <div class="pair"><Btn class="line" onClick={() => pickFiles('.iconlooks,.json')}>Open looks file</Btn>{s.looks.length > 0 && <Btn class="line" onClick={saveLooks}>Save looks file</Btn>}</div></div></section>;
}
