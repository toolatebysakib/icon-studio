# Collects the drawings that ship inside the page: the opening examples, the popular shelf and the interface's own symbols.
import gzip, json, os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lib = os.path.join(root, '..', 'source-rust', 'assets', 'library')
cat = {c['prefix']: c for c in json.load(open(os.path.join(lib, 'catalog.json'), encoding='utf-8'))['collections']}
cache = {}
def get(i):
    p, n = i.split(':')
    if p not in cache:
        d = {}
        for f in [k['file'] for k in cat[p].get('chunks') or []] or [cat[p]['file']]:
            j = json.load(gzip.open(os.path.join(lib, f)))
            for k, v in j['icons'].items(): d[k] = [v['body'], v.get('width', j.get('width', 16)), v.get('height', j.get('height', 16)), v.get('left', j.get('left', 0)), v.get('top', j.get('top', 0))]
        cache[p] = d
    return cache[p].get(n)
home = json.load(open(os.path.join(root, 'src', 'home-list.json')))
icons, bad = {}, []
for i in home['examples'] + home['popular']:
    i = i[0] if isinstance(i, list) else i
    r = get(i)
    if not r: bad.append(i); continue
    icons[i] = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{r[3]} {r[4]} {r[1]} {r[2]}">{r[0]}</svg>'
ui = {}
for k, n in home['ui'].items():
    r = get('lucide:' + n)
    if not r: bad.append('ui ' + n); continue
    ui[k] = r[0].replace(' stroke-width="2"', '')
json.dump({'examples': [e for e in home['examples'] if e[0] in icons], 'popular': [e for e in home['popular'] if e in icons], 'icons': icons, 'ui': ui}, open(os.path.join(root, 'src', 'home.json'), 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
print('missing', bad, os.path.getsize(os.path.join(root, 'src', 'home.json')))
