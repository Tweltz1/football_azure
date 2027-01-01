"""Finds openly licensed food photos for Shop Stride's suggested recipes (Pexels when PEXELS_API_KEY is set, else Openverse and Wikimedia Commons).

Only Pexels, CC0 / public domain / CC BY / CC BY-SA photos, which allow use in a paid app. For each recipe it
saves up to 12 candidates plus candidates-N.json with creator, license and source page, so a person picks the
best one. Run by .github/workflows/stride-recipe-photos.yml ([stride-photos]).

Usage: python fetch_recipe_photos.py OUT_DIR [id=query|other%query ...]   (only those recipes, with those searches)
       python fetch_recipe_photos.py OUT_DIR picks.json   (the chosen ones in large size)
"""
import io, json, os, re, sys, time, urllib.parse, urllib.request
from PIL import Image

QUERIES = {
    'tacos': 'ground beef tacos', 'stirfry': 'stir fry chicken vegetables wok', 'spaghetti': 'spaghetti bolognese',
    'sheetpan': 'sheet pan sausage peppers', 'chili': 'beef chili bowl', 'salmon': 'salmon asparagus',
    'burgers': 'cheeseburger', 'alfredo': 'chicken alfredo pasta', 'quesadillas': 'chicken quesadilla',
    'pancakes': 'pancakes stack', 'curry': 'chicken curry rice', 'blts': 'BLT sandwich',
    'caesar': 'caesar salad', 'potroast': 'pot roast carrots potatoes', 'friedrice': 'shrimp fried rice',
    'pizza': 'pepperoni pizza', 'bowls': 'burrito bowl', 'lentilsoup': 'lentil soup',
    'tofu': 'crispy tofu vegetables', 'steakpotato': 'steak potatoes dinner', 'greekchicken': 'chicken souvlaki',
    'turkeychili': 'white bean chicken chili', 'pulledpork': 'pulled pork sandwich', 'chickentacos': 'chicken tacos',
    'shrimpzoodles': 'shrimp zucchini noodles', 'omelet': 'omelette breakfast', 'oats': 'oatmeal blueberries',
    'macncheese': 'baked macaroni and cheese', 'blackbean': 'vegetarian tacos', 'pestopasta': 'pesto pasta tomatoes',
    'veggiechili': 'vegetarian bean chili', 'quinoabowls': 'quinoa bowl roasted vegetables', 'minestrone': 'minestrone soup',
}
PART, PARTS = int(os.environ.get('PART', 0)), int(os.environ.get('PARTS', 1))  # the workflow splits the recipes
UA = {'User-Agent': 'recipe-photo-picker/1.2 python-urllib'}


def get(url, tries=3):
    for n in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            if n == tries - 1:
                raise
            time.sleep(2 + n * 3)


LICENSES = ('cc0', 'public domain', 'pd', 'cc by', 'cc-by')  # CC BY and CC BY-SA (any version) allow app use with credit
COMMONS = 'https://commons.wikimedia.org/w/api.php'


def commons_search(q):
    """Big photos for a search on Wikimedia Commons, with license and author (no API key needed)."""
    params = urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'generator': 'search', 'gsrnamespace': 6, 'gsrlimit': 40,
        'gsrsearch': f'{q} filetype:bitmap -drawing -logo -menu -map', 'prop': 'imageinfo',
        'iiprop': 'url|size|extmetadata|mime', 'iiurlwidth': 1280,
    })
    pages = json.loads(get(f'{COMMONS}?{params}')).get('query', {}).get('pages', {})
    out = []
    for pg in sorted(pages.values(), key=lambda x: x.get('index', 99)):
        ii = (pg.get('imageinfo') or [{}])[0]
        meta = ii.get('extmetadata', {})
        lic = (meta.get('LicenseShortName', {}).get('value') or '').strip()
        if ii.get('mime') != 'image/jpeg' or (ii.get('width') or 0) < 1600 or (ii.get('height') or 0) < 1000:
            continue
        if not lic.lower().startswith(LICENSES) or re.search(r'\b(nc|nd)\b', lic.lower()):
            continue
        artist = re.sub(r'<[^>]+>', '', meta.get('Artist', {}).get('value') or '').strip() or 'Unknown'
        out.append({'url': ii.get('thumburl') or ii['url'], 'title': pg.get('title'), 'creator': artist[:80], 'license': lic,
                    'source': ii.get('descriptionurl'), 'provider': 'wikimedia'})
    return out


OPENVERSE = 'https://api.openverse.org/v1/images/'


def openverse_search(q):
    """Flickr, StockSnap, rawpixel and others through Openverse (no key; it limits how often we may ask)."""
    params = urllib.parse.urlencode({'q': q, 'license': 'cc0,pdm,by,by-sa', 'page_size': 20, 'extension': 'jpg', 'category': 'photograph', 'source': 'flickr,stocksnap'})
    time.sleep(6)  # Openverse allows 20 anonymous searches a minute and 200 a day
    out = []
    for it in json.loads(get(f'{OPENVERSE}?{params}')).get('results', []):
        if it.get('source') == 'wikimedia' or (it.get('width') or 0) < 1000:
            continue
        lic = {'cc0': 'CC0', 'pdm': 'Public domain'}.get(it['license'], f"CC {it['license'].upper()} {it.get('license_version') or ''}".strip())
        out.append({'url': it['url'], 'title': it.get('title'), 'creator': (it.get('creator') or 'Unknown')[:80], 'license': lic,
                    'source': it.get('foreign_landing_url'), 'provider': it.get('source')})
    return out


def pexels_search(q):
    """Pexels (free key in PEXELS_API_KEY; free to use in apps, we still credit the photographer)."""
    params = urllib.parse.urlencode({'query': q, 'per_page': 12, 'orientation': 'landscape'})
    req = urllib.request.Request(f'https://api.pexels.com/v1/search?{params}', headers={**UA, 'Authorization': os.environ['PEXELS_API_KEY']})
    with urllib.request.urlopen(req, timeout=30) as r:
        photos = json.load(r).get('photos', [])
    return [{'url': f"{x['src']['original']}?auto=compress&cs=tinysrgb&w=2000", 'title': x.get('alt'), 'creator': x['photographer'][:80],
             'license': 'Pexels', 'source': x['url'], 'provider': 'pexels'} for x in photos]


def main(out, only=None, per=12):
    """Saves small candidates (640 px) to choose from; finish() then fetches the chosen ones in full size."""
    os.makedirs(out, exist_ok=True)
    found, limited = {}, 0
    for rid, qs in list((only or QUERIES).items())[PART::PARTS]:
        lists = []
        for q in qs.split('|'):
            for search in ((pexels_search,) if os.environ.get('PEXELS_API_KEY') else (openverse_search, commons_search)):
                if search is openverse_search and limited >= 2:
                    continue  # it told us to slow down: leave it alone for the rest of this run
                try:
                    lists.append(search(q))
                except Exception as e:  # noqa: BLE001
                    limited += search is openverse_search and '429' in str(e)
                    print(f'{rid}: {search.__name__} "{q}" failed {e}')
        # Take turns between the searches so every source gets a look.
        results, seen = [], set()
        for n in range(40):
            for got in lists:
                if n < len(got) and got[n]['source'] not in seen:
                    seen.add(got[n]['source'])
                    results.append(got[n])
        picks = []
        for res in results:
            try:
                img = Image.open(io.BytesIO(get(res['url'], 1))).convert('RGB')
            except Exception as e:  # noqa: BLE001
                print(f"  {rid}: {res['provider']} photo failed {e}")
                time.sleep(1)
                continue
            w, h = img.size
            if w < 1000 or w / h > 2.0 or h / w > 1.55:
                continue
            img.thumbnail((640, 640))
            name = f'{rid}-{len(picks) + 1}.jpg'
            img.save(os.path.join(out, name), quality=80)
            picks.append({'file': name, 'size': [w, h], **res})
            if len(picks) == per:
                break
            time.sleep(0.3)
        print(f'{rid}: {len(picks)} candidates')
        found[rid] = picks
    with open(os.path.join(out, f'candidates-{PART}.json'), 'w') as f:
        json.dump(found, f, indent=1)


def finish(out, picks_file):
    """Fetches the chosen photos (a JSON of id -> candidate) in large size."""
    os.makedirs(out, exist_ok=True)
    for rid, res in list(json.load(open(picks_file)).items())[PART::PARTS]:
        try:
            img = Image.open(io.BytesIO(get(res['url']))).convert('RGB')
            img.thumbnail((2000, 2000))
            img.save(os.path.join(out, f'{rid}.jpg'), quality=92)
            print(rid, img.size)
        except Exception as e:  # noqa: BLE001
            print(f'::warning::{rid}: {e}')
        time.sleep(0.5)


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[2].endswith('.json'):
        finish(sys.argv[1], sys.argv[2])
    else:
        main(sys.argv[1], {k: v.replace('%', ' ') for k, v in (a.split('=', 1) for a in sys.argv[2:])} or None)
