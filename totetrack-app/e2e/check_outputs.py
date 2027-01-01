"""Checks what the simulator run saved in the app's Documents/e2e folder:
- each label PDF: Letter pages, the right page count, and every label's QR code read back from where that label
  sits on the sheet, matching what the app meant to print (so a scan opens the right tote);
- the inventory PDF opens;
- what Snap to add offered for each test photo.
Usage: python3 check_outputs.py <e2e folder> [<png folder>]. Exits 1 if a label check fails."""
import json
import os
import sys

import cv2
import fitz
import numpy as np
import zxingcpp

src = sys.argv[1]
pngs = sys.argv[2] if len(sys.argv) > 2 else None
det = cv2.QRCodeDetector()
failed = []


def decode(img, x, y, w, h, dpi):
    crop = img[int(y * dpi):int((y + h) * dpi), int(x * dpi):int((x + w) * dpi)]
    for scale in (1, 2, 0.5):
        c = crop if scale == 1 else cv2.resize(crop, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        data, _, _ = det.detectAndDecode(c)
        if data:
            return data
    # OpenCV's reader misses some perfectly good codes that phones read; ask a stronger one before calling it bad.
    found = zxingcpp.read_barcodes(crop.copy())
    return found[0].text if found else ''


for name in sorted(os.listdir(src)):
    if not (name.startswith('labels-') and name.endswith('.json')):
        continue
    spec = json.load(open(os.path.join(src, name)))
    L, expected = spec['layout'], spec['expected']
    pdf = os.path.join(src, name[:-5] + '.pdf')
    if not os.path.exists(pdf):
        failed.append(f'{name}: PDF missing')
        continue
    doc = fitz.open(pdf)
    per = L['cols'] * L['rows']
    want_pages = max(1, -(-len(expected) // per))
    sizes = sorted({(round(p.rect.width), round(p.rect.height)) for p in doc})
    ok = good = 0
    notes = []
    if doc.page_count != want_pages:
        notes.append(f'{doc.page_count} pages, expected {want_pages}')
    if sizes != [(612, 792)]:
        notes.append(f'page size {sizes} (points), expected Letter 612x792')
    for dpi in (150, 200):
        good = 0
        misses = []
        rendered = {}
        for i, want in enumerate(expected):
            if want is None:
                continue
            pg = i // per
            if pg >= doc.page_count:
                misses.append((i, 'no page'))
                continue
            if pg not in rendered:
                pix = doc[pg].get_pixmap(dpi=dpi)
                rendered[pg] = np.frombuffer(pix.samples, np.uint8).reshape(pix.h, pix.w, pix.n)[:, :, :3].copy()
            k = i % per
            c, r = k % L['cols'], k // L['cols']
            x = L['left'] + c * (L['w'] + L['gapX'])
            y = L['top'] + r * (L['h'] + L['gapY'])
            got = decode(rendered[pg], x, y, L['w'], L['h'], dpi)
            if got == want:
                good += 1
            else:
                misses.append((i, got[:70] or 'unreadable'))
        if not misses:
            break
    total = sum(1 for e in expected if e)
    print(f'{L["id"]:12} {doc.page_count} page(s) {sizes}  QR right and in place: {good}/{total}  {"; ".join(notes)}')
    for m in misses[:6]:
        print('   miss', m)
    if misses or notes:
        failed.append(L['id'])
    if pngs:
        os.makedirs(pngs, exist_ok=True)
        doc[0].get_pixmap(dpi=60).save(os.path.join(pngs, f'{L["id"]}-page1.png'))

inv = os.path.join(src, 'inventory.pdf')
if os.path.exists(inv):
    d = fitz.open(inv)
    text = ''.join(p.get_text() for p in d)
    print(f'inventory.pdf: {d.page_count} page(s); mentions Camping gear: {"Camping gear" in text}, Lantern: {"Lantern" in text}')
    if pngs:
        d[0].get_pixmap(dpi=60).save(os.path.join(pngs, 'inventory-page1.png'))
else:
    print('inventory.pdf: missing')

snap = os.path.join(src, 'snap.json')
if os.path.exists(snap):
    s = json.load(open(snap))
    print(f'Snap: native module {s["native"]}, {s["photos"]} test photos')
    for photo, r in s['results'].items():
        if 'error' in r:
            print(f'  {photo}: ERROR {r["error"]}')
            continue
        offered = ', '.join(f'{x["name"]}{" (ticked)" if x["sure"] else ""}' for x in r['suggestions'][:6])
        namer = ', '.join(f'{n["name"]} {n["confidence"]:.2f}' for n in r['named'][:3])
        print(f'  {photo} ({r["ms"]} ms, namer {r["namer"]}): offered {offered or "nothing"} | namer top: {namer or "none"}')
else:
    print('snap.json: missing')

lock = os.path.join(src, 'lock.json')
if os.path.exists(lock):
    r = json.load(open(lock))
    print('Locking on the iPhone:', json.dumps(r))
    if not all(r.get(k) is True for k in ('readsNode', 'roundTrip', 'refusesOther', 'photo', 'keychain', 'keychainGone')):
        failed.append('locking')
else:
    print('lock.json: missing')

if failed:
    print('FAILED:', ', '.join(failed))
    sys.exit(1)
