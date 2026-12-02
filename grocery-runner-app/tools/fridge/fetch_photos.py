"""Downloads free (Wikimedia Commons) photos of open fridges and pantry shelves for the fridge-scan check.
Writes photos/NN.jpg and photos/sources.tsv (file, title, license, url)."""
import json, os, sys, urllib.parse, urllib.request

QUERIES = [
    'open refrigerator food inside', 'refrigerator contents', 'inside fridge vegetables',
    'fridge shelves food', 'pantry shelves food cans', 'kitchen pantry jars', 'open fridge door milk',
]
UA = {'User-Agent': 'ShopStrideFridgeCheck/1.0 (github actions; contact via repo)'}
N = int(os.environ.get('PHOTOS', '24'))

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()

os.makedirs('photos', exist_ok=True)
seen, rows = set(), []
for q in QUERIES:
    api = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'generator': 'search', 'gsrsearch': f'filetype:bitmap {q}',
        'gsrnamespace': 6, 'gsrlimit': 12, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size', 'iiurlwidth': 1024})
    pages = json.loads(get(api)).get('query', {}).get('pages', {})
    for p in sorted(pages.values(), key=lambda p: p.get('index', 0)):
        info = (p.get('imageinfo') or [{}])[0]
        if p['title'] in seen or info.get('width', 0) < 600 or not info.get('thumburl'):
            continue
        lic = info.get('extmetadata', {}).get('LicenseShortName', {}).get('value', '?')
        seen.add(p['title'])
        name = f'{len(rows):02d}.jpg'
        try:
            open(f'photos/{name}', 'wb').write(get(info['thumburl']))
        except Exception as e:
            print('skip', p['title'], e, file=sys.stderr); continue
        rows.append((name, p['title'], lic, info.get('descriptionurl', '')))
        if len(rows) >= N: break
    if len(rows) >= N: break
with open('photos/sources.tsv', 'w') as f:
    for r in rows: f.write('\t'.join(r) + '\n')
print(f'{len(rows)} photos')
for r in rows: print(*r, sep='\t')
