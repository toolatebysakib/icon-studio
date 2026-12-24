// Background removal for photos, the same methods as the earlier editor: a small on-device model, or removing a plain colour.
import { image, canvas } from './measure.js';
import { dataUrl } from './svg.js';
let runtime, session;
async function mask(src) {
  const base = new URL('./', location.href).href;
  runtime ||= await import(base + 'ai-runtime/ort.wasm.min.mjs');
  runtime.env.wasm.numThreads = 1; runtime.env.wasm.wasmPaths = base + 'ai-runtime/';
  session ||= await runtime.InferenceSession.create(base + 'models/u2netp.onnx', { executionProviders: ['wasm'] });
  const c = canvas(320), x = c.getContext('2d'); x.drawImage(src, 0, 0, 320, 320);
  const d = x.getImageData(0, 0, 320, 320).data, input = new Float32Array(3 * 102400), mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 102400; i++) input[k * 102400 + i] = (d[i * 4 + k] / 255 - mean[k]) / std[k];
  const t = new runtime.Tensor('float32', input, [1, 3, 320, 320]);
  try { const out = await session.run({ [session.inputNames[0]]: t }), r = Float32Array.from(out[session.outputNames[0]].data); for (const o of Object.values(out)) o.dispose(); return r; } finally { t.dispose(); }
}
export async function removeBackground(it) {
  const s = it.style, src = await image(it.svg ? dataUrl(it.svg) : it.image), k = Math.min(1, 2048 / Math.max(src.width, src.height)), w = Math.round(src.width * k), h = Math.round(src.height * k);
  const c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, w, h);
  const data = x.getImageData(0, 0, w, h), p = data.data;
  if (s.bgRemoveMode === 'smart' && !it.svg) {
    const m = await mask(src); let lo = Infinity, hi = -Infinity; for (const v of m) { if (v < lo) lo = v; if (v > hi) hi = v; }
    if (hi - lo < 1e-6) throw Error('No clear subject was found. Try "Plain background".');
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (i * 319) / Math.max(1, w - 1), b = (j * 319) / Math.max(1, h - 1), q = Math.floor(a), r = Math.floor(b), u = a - q, v = b - r, at = (X, Y) => m[Math.min(319, Y) * 320 + Math.min(319, X)], z = at(q, r) * (1 - u) * (1 - v) + at(q + 1, r) * u * (1 - v) + at(q, r + 1) * (1 - u) * v + at(q + 1, r + 1) * u * v; p[(j * w + i) * 4 + 3] *= Math.min(1, Math.max(0, (z - lo) / (hi - lo))); }
  } else {
    let col = s.bgRemoveMode === 'black' ? [0, 0, 0] : [255, 255, 255];
    if (s.bgRemoveMode === 'custom') col = [1, 3, 5].map((i) => parseInt(s.bgRemoveColor.slice(i, i + 2), 16));
    if (s.bgRemoveMode === 'auto' || s.bgRemoveMode === 'smart') { const n = new Map(), see = (i, j) => { const o = (j * w + i) * 4; if (p[o + 3] > 127) { const key = `${p[o] >> 4},${p[o + 1] >> 4},${p[o + 2] >> 4}`, e = n.get(key) || [0, 0, 0, 0]; e[0]++; for (let q = 0; q < 3; q++) e[q + 1] += p[o + q]; n.set(key, e); } }; for (let j = 0; j < h; j += 3) { see(0, j); see(w - 1, j); } for (let i = 0; i < w; i += 3) { see(i, 0); see(i, h - 1); } const best = [...n.values()].sort((a, b) => b[0] - a[0])[0]; if (best) col = best.slice(1).map((v) => v / best[0]); }
    const tol = s.bgTolerance, seen = new Uint8Array(w * h), queue = new Int32Array(w * h); let head = 0, tail = 0;
    const visit = (i) => { if (seen[i]) return; seen[i] = 1; const o = i * 4, d = Math.hypot(p[o] - col[0], p[o + 1] - col[1], p[o + 2] - col[2]); if (p[o + 3] < 10 || d <= tol + 18) { queue[tail++] = i; p[o + 3] = d <= tol ? 0 : (p[o + 3] * (d - tol)) / 18; } };
    if (s.edgeOnly) { for (let i = 0; i < w; i++) { visit(i); visit((h - 1) * w + i); } for (let j = 0; j < h; j++) { visit(j * w); visit(j * w + w - 1); } while (head < tail) { const i = queue[head++], X = i % w; if (X) visit(i - 1); if (X < w - 1) visit(i + 1); if (i >= w) visit(i - w); if (i < w * (h - 1)) visit(i + w); } } else for (let i = 0; i < w * h; i++) visit(i);
  }
  x.putImageData(data, 0, 0); return c.toDataURL('image/png');
}
