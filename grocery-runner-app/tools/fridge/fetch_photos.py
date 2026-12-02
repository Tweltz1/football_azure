"""Downloads free (Wikimedia Commons) photos of open fridges and pantry shelves for the fridge-scan check.
Writes photos/NN.jpg and photos/sources.tsv (file, title, license, url)."""
import json, os, sys, urllib.parse, urllib.request

QUERIES = [
    'refrigerator contents', 'inside fridge vegetables', 'open refrigerator food inside', 'vegetables in refrigerator',
    'fruit and vegetables kitchen counter', 'fridge shelves food', 'pantry shelves food cans', 'kitchen pantry',
    'groceries on kitchen table', 'vegetable crisper drawer',
]
# Not kitchens: patents, rail cars, space station racks, magazine pages.
SKIP = ('patent', ' pat', 'railroad', 'refrigerator car', 'sts-', 'science fiction', 'locomotive', 'truck', 'museum')
UA = {'User-Agent': 'ShopStrideFridgeCheck/1.0 (github actions; contact via repo)'}
N = int(os.environ.get('PHOTOS', '40'))

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()

os.makedirs('photos', exist_ok=True)
seen, rows = set(), []
for q in QUERIES:
    api = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'generator': 'search', 'gsrsearch': f'filetype:bitmap {q}',
        'gsrnamespace': 6, 'gsrlimit': 10, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size', 'iiurlwidth': 1024})
    pages = json.loads(get(api)).get('query', {}).get('pages', {})
    per_q = 0
    for p in sorted(pages.values(), key=lambda p: p.get('index', 0)):
        if per_q >= 6: break
        info = (p.get('imageinfo') or [{}])[0]
        if (p['title'] in seen or info.get('width', 0) < 600 or not info.get('thumburl')
                or any(w in p['title'].lower() for w in SKIP)):
            continue
        lic = info.get('extmetadata', {}).get('LicenseShortName', {}).get('value', '?')
        seen.add(p['title'])
        name = f'{len(rows):02d}.jpg'
        try:
            open(f'photos/{name}', 'wb').write(get(info['thumburl']))
        except Exception as e:
            print('skip', p['title'], e, file=sys.stderr); continue
        rows.append((name, p['title'], lic, info.get('descriptionurl', '')))
        per_q += 1
        if len(rows) >= N: break
    if len(rows) >= N: break
with open('photos/sources.tsv', 'w') as f:
    for r in rows: f.write('\t'.join(r) + '\n')
print(f'{len(rows)} photos')
for r in rows: print(*r, sep='\t')
