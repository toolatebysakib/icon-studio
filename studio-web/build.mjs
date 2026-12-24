// node build.mjs: bundles the editor into dist/. The library files (art/, library/, models/ …) are added by tools/.
import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), dist = path.join(root, 'dist'), src = path.join(root, 'src'); fs.mkdirSync(dist + '/app-assets', { recursive: true });
const hash = (b) => createHash('sha256').update(b).digest('hex').slice(0, 10), out = dist + '/app-assets/';
const js = async (f, o = {}) => (await build({ entryPoints: [path.join(src, f)], bundle: true, minify: true, write: false, format: 'iife', target: ['es2021', 'safari15'], jsx: 'automatic', jsxImportSource: 'preact', charset: 'utf8', legalComments: 'none', ...o })).outputFiles[0].contents;
const keep = new Set(), put = (n, ext, b) => { const f = `${n}-${hash(b)}.${ext}`; fs.writeFileSync(out + f, b); keep.add(f); return f; };
const font = fs.readFileSync(root + '/node_modules/@fontsource-variable/familjen-grotesk/files/familjen-grotesk-latin-wght-normal.woff2'), ff = put('familjen', 'woff2', font);
const worker = put('search', 'js', await js('search.worker.js')), app = put('studio', 'js', await js('app.jsx'));
const css = put('studio', 'css', (await build({ stdin: { contents: fs.readFileSync(src + '/app.css', 'utf8').replace('%FONT%', ff), loader: 'css' }, minify: true, write: false })).outputFiles[0].contents);
for (const f of fs.readdirSync(out)) if (!keep.has(f) && !process.argv.includes('--keep')) fs.unlinkSync(out + f);
fs.writeFileSync(dist + '/index.html', fs.readFileSync(src + '/index.html', 'utf8').replaceAll('%APP%', 'app-assets/' + app).replaceAll('%CSS%', 'app-assets/' + css).replaceAll('%FONT%', 'app-assets/' + ff).replaceAll('%WORKER%', 'app-assets/' + worker));
if (fs.existsSync(root + '/public')) fs.cpSync(root + '/public', dist, { recursive: true });
console.log('app', fs.statSync(out + app).size >> 10, 'KB  worker', fs.statSync(out + worker).size >> 10, 'KB  css', fs.statSync(out + css).size >> 10, 'KB');
