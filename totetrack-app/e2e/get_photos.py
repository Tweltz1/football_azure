"""Downloads a few everyday-item photos from Wikimedia Commons for the Snap to add check.
Usage: python3 get_photos.py <folder>. Each search's first photo is saved as <name>.jpg (800 px wide)."""
import json
import os
import sys
import urllib.parse
import urllib.request

SEARCHES = {
    'hammer': 'claw hammer',
    'flashlight': 'LED flashlight',
    'mug': 'coffee mug',
    'scissors': 'scissors isolated',
    'tape-measure': 'tape measure',
    'ornaments': 'christmas ornaments',
    'extension-cord': 'extension cord',
    'teddy-bear': 'teddy bear',
}
UA = {'User-Agent': 'ToteTrackE2E/1.0 (GitHub Actions test run)'}
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
for name, q in SEARCHES.items():
    params = {
        'action': 'query', 'format': 'json', 'generator': 'search', 'gsrnamespace': 6, 'gsrlimit': 5,
        'gsrsearch': f'{q} filetype:bitmap', 'prop': 'imageinfo', 'iiprop': 'url|mime', 'iiurlwidth': 800,
    }
    try:
        req = urllib.request.Request('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(params), headers=UA)
        pages = sorted(json.load(urllib.request.urlopen(req, timeout=30)).get('query', {}).get('pages', {}).values(), key=lambda p: p.get('index', 0))
        page = next(p for p in pages if p.get('imageinfo') and p['imageinfo'][0]['mime'] in ('image/jpeg', 'image/png'))
        url = page['imageinfo'][0]['thumburl']
        data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        with open(os.path.join(out, f'{name}.jpg'), 'wb') as f:
            f.write(data)
        print(f'{name}: {page["title"]}')
    except Exception as e:  # a missing photo only shrinks the check
        print(f'{name}: skipped ({e})')
