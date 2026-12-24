# Cuts the icon collections into small files (up to ~100 icons or ~160 KB of drawing each) so one search result does not
# download a whole collection. Reads ../source-rust/assets/library, writes dist/art/<collection>/<n>.json(.gz served as is).
import gzip, json, os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lib = os.path.join(root, '..', 'source-rust', 'assets', 'library')
out = os.path.join(root, 'dist', 'art')
cat = json.load(open(os.path.join(lib, 'catalog.json'), encoding='utf-8'))
index = json.load(gzip.open(os.path.join(lib, 'index.json.gz')))
small, files, total = [], 0, 0
for c in cat['collections']:
    icons, meta = {}, None
    for f in [k['file'] for k in c.get('chunks') or []] or [c['file']]:
        d = json.load(gzip.open(os.path.join(lib, f)))
        meta = {k: d[k] for k in ('width', 'height', 'left', 'top') if k in d}
        for n, v in d['icons'].items(): icons[n] = {**{k: d[k] for k in ('width', 'height', 'left', 'top') if k in d}, **v}
    names = index[c['prefix']]
    folder = os.path.join(out, c['prefix']); os.makedirs(folder, exist_ok=True)
    starts, cur, size = [0], {}, 0
    def flush():
        global files, total
        p = os.path.join(folder, f'{len(starts) - 1}.json.gz')
        b = gzip.compress(json.dumps(cur, separators=(',', ':'), ensure_ascii=False).encode(), 9, mtime=0)
        open(p, 'wb').write(b); files += 1; total += len(b)
    for i, n in enumerate(names):
        v = icons.get(n)
        if v is None: print('missing', c['prefix'], n); continue
        # [body, width, height, left, top]
        row = [v['body'], v.get('width', 16), v.get('height', 16), v.get('left', 0), v.get('top', 0)]
        while len(row) > 3 and row[-1] == 0: row.pop()
        if cur and (len(cur) >= 100 or size > 160_000):
            flush(); starts.append(i); cur, size = {}, 0
        cur[n] = row; size += len(v['body'])
    flush()
    lic = c['license']
    small.append({'id': c['prefix'], 'name': c['name'], 'count': c['count'], 'color': c['color'], 'category': c['category'], 'author': c['author'], 'license': {'title': lic.get('title'), 'spdx': lic.get('spdx'), 'url': lic.get('url')}, 'bytes': c['bytes'], 'starts': starts})
json.dump({'count': cat['count'], 'collections': small}, open(os.path.join(out, 'sets.json'), 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
print(files, 'files', total // 1_000_000, 'MB', os.path.getsize(os.path.join(out, 'sets.json')))
