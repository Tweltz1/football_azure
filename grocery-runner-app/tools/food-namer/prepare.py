#!/usr/bin/env python3
"""Shop Stride food namer, step 1: thousands of free, labeled food photos for "What can I make?".

Crops of each food from LVIS v1 (annotations CC BY 4.0, COCO photos) and Open Images V7 (boxes CC BY 4.0,
photos CC BY 2.0), plus "_other" crops of the non-food things a fridge or pantry photo is full of (bottles,
jars, cans, boxes, bags, bowls, shelves) so the namer can say "not a food" instead of guessing one.
Each crop goes to <out>/train/<label>/ or <out>/test/<label>/. Labels are the ingredient names the app uses.

Same recipe as Curbsy's item namer (ml/item-namer on the live branch): features.swift takes Apple's feature
print of every crop, fit.py learns softmax weights on them, and the phone does one matrix multiply.

Usage: python3 prepare.py --out crops --cache cache --per-class 400
Needs: pip install pillow ijson
"""
import argparse
import csv
import io
import json
import os
import random
import re
import shutil
import urllib.request
import zipfile
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor

import ijson
from PIL import Image

LVIS = {
    'train': 'https://dl.fbaipublicfiles.com/LVIS/lvis_v1_train.json.zip',
    'val': 'https://dl.fbaipublicfiles.com/LVIS/lvis_v1_val.json.zip',
}
OTHER = '_other'

# LVIS category name -> app ingredient name. Names that LVIS doesn't have are logged and skipped.
LVIS_FOODS = {
    'apple': 'apples', 'avocado': 'avocados', 'banana': 'bananas', 'bell_pepper': 'bell peppers', 'blueberry': 'blueberries',
    'broccoli': 'broccoli', 'cabbage': 'cabbage', 'cantaloup': 'cantaloupe', 'carrot': 'carrots', 'cauliflower': 'cauliflower',
    'celery': 'celery', 'cherry': 'cherries', 'chili_(vegetable)': 'jalapenos', 'clementine': 'oranges', 'coconut': 'coconut',
    'corn': 'corn', 'cucumber': 'cucumbers', 'eggplant': 'eggplant', 'fig_(fruit)': 'figs', 'garlic': 'garlic', 'grape': 'grapes',
    'grapefruit': 'grapefruit', 'green_bean': 'green beans', 'green_onion': 'green onions', 'kiwi_fruit': 'kiwi', 'lemon': 'lemons',
    'lettuce': 'lettuce', 'lime': 'limes', 'mandarin_orange': 'oranges', 'mango': 'mangoes', 'melon': 'cantaloupe',
    'mushroom': 'mushrooms', 'nectarine': 'peaches', 'onion': 'onions', 'orange_(fruit)': 'oranges', 'pea_(food)': 'peas',
    'peach': 'peaches', 'pear': 'pears', 'pineapple': 'pineapple', 'plum': 'plums', 'pomegranate': 'pomegranate',
    'potato': 'potatoes', 'pumpkin': 'pumpkin', 'radish': 'radishes', 'raspberry': 'raspberries', 'squash': 'squash',
    'strawberry': 'strawberries', 'sweet_potato': 'sweet potatoes', 'tomato': 'tomatoes', 'turnip': 'turnips',
    'watermelon': 'watermelon', 'zucchini': 'zucchini', 'asparagus': 'asparagus', 'artichoke': 'artichokes', 'kale': 'kale',
    'spinach': 'spinach', 'gourd': 'squash', 'papaya': 'papaya', 'butter': 'butter', 'cheese': 'cheese', 'egg': 'eggs',
    'milk': 'milk', 'yogurt': 'yogurt', 'bacon': 'bacon', 'ham': 'ham', 'sausage': 'sausage', 'hotdog': 'hot dogs',
    'steak_(food)': 'steak', 'salami': 'salami', 'pepperoni': 'pepperoni', 'bread': 'bread', 'bagel': 'bagels',
    'tortilla': 'tortillas', 'pita_(bread)': 'pita bread', 'croissant': 'croissants', 'bun': 'buns', 'english_muffin': 'english muffins',
    'ketchup': 'ketchup', 'mustard': 'mustard', 'honey': 'honey', 'peanut_butter': 'peanut butter', 'jam': 'jam',
    'shrimp': 'shrimp', 'salmon_(food)': 'salmon', 'tuna': 'tuna', 'meatball': 'meatballs', 'noodle': 'pasta', 'spaghetti': 'pasta',
    'rice': 'rice', 'cereal': 'cereal', 'cracker': 'crackers', 'orange_juice': 'orange juice', 'tofu': 'tofu',
    'chickpea': 'chickpeas', 'bean_curd': 'tofu', 'chocolate_bar': 'chocolate', 'walnut': 'walnuts', 'almond': 'almonds',
    'peanut': 'peanuts', 'pistachio': 'pistachios', 'pecan': 'pecans', 'cashew': 'cashews', 'olive': 'olives',
    'pickle': 'pickles', 'beet': 'beets', 'brussels_sprouts': 'brussels sprouts', 'ginger': 'ginger', 'herb': 'fresh herbs',
    'basil': 'basil', 'parsley': 'parsley', 'cilantro': 'cilantro', 'leek': 'leeks', 'apricot': 'apricots', 'date_(fruit)': 'dates',
    'blackberry': 'blackberries', 'cranberry': 'cranberries', 'chicken_(food)': 'chicken', 'turkey_(food)': 'turkey',
}
# LVIS things that fill fridge and pantry photos but aren't food: they teach "_other".
LVIS_OTHER = {
    'bottle', 'jar', 'can', 'carton', 'milk_can', 'water_bottle', 'beer_bottle', 'wine_bottle', 'beer_can', 'soda_can',
    'box', 'cardboard', 'plastic_bag', 'bag', 'paper_bag', 'bowl', 'plate', 'cup', 'mug', 'refrigerator', 'shelf',
    'Tupperware', 'tupperware', 'container', 'pitcher_(vessel_for_liquid)', 'jug', 'canister', 'tray', 'basket', 'packet',
    'tissue_paper', 'aluminum_foil', 'plastic_wrap', 'cooler_(for_food)', 'spice_rack', 'squeeze_bottle', 'thermos_bottle',
    'drawer', 'cabinet', 'cupboard', 'pot', 'saucepan', 'frying_pan', 'lid', 'spoon', 'fork', 'knife', 'napkin',
    'paper_towel', 'pan_(for_cooking)', 'casserole', 'crock_pot', 'wineglass', 'glass_(drink_container)', 'pill_bottle',
}
# Open Images V7 boxable class -> app ingredient name (OTHER for non-food).
OPEN_IMAGES = {
    'Apple': 'apples', 'Artichoke': 'artichokes', 'Bagel': 'bagels', 'Banana': 'bananas', 'Bell pepper': 'bell peppers',
    'Bread': 'bread', 'Broccoli': 'broccoli', 'Cabbage': 'cabbage', 'Cantaloupe': 'cantaloupe', 'Carrot': 'carrots',
    'Cheese': 'cheese', 'Coconut': 'coconut', 'Common fig': 'figs', 'Croissant': 'croissants', 'Cucumber': 'cucumbers',
    'Egg': 'eggs', 'Garden Asparagus': 'asparagus', 'Grape': 'grapes', 'Grapefruit': 'grapefruit', 'Guacamole': 'guacamole',
    'Mango': 'mangoes', 'Milk': 'milk', 'Mushroom': 'mushrooms', 'Orange (fruit)': 'oranges', 'Pasta': 'pasta',
    'Peach': 'peaches', 'Pear': 'pears', 'Pineapple': 'pineapple', 'Pomegranate': 'pomegranate', 'Potato': 'potatoes',
    'Pumpkin': 'pumpkin', 'Radish': 'radishes', 'Shrimp': 'shrimp', 'Squash (Plant)': 'squash', 'Strawberry': 'strawberries',
    'Tomato': 'tomatoes', 'Watermelon': 'watermelon', 'Winter melon': 'squash', 'Zucchini': 'zucchini', 'Hot dog': 'hot dogs',
    'Lemon (plant)': 'lemons', 'Juice': 'juice', 'Honeycomb': 'honey',
    'Bottle': OTHER, 'Tin can': OTHER, 'Box': OTHER, 'Jug': OTHER, 'Plastic bag': OTHER, 'Bowl': OTHER, 'Plate': OTHER,
    'Mixing bowl': OTHER, 'Container': OTHER, 'Shelf': OTHER, 'Refrigerator': OTHER, 'Mug': OTHER, 'Coffee cup': OTHER,
    'Pitcher (Container)': OTHER, 'Drawer': OTHER, 'Cupboard': OTHER, 'Spice rack': OTHER, 'Paper towel': OTHER,
    'Kitchen utensil': OTHER, 'Wine glass': OTHER, 'Countertop': OTHER, 'Cutting board': OTHER, 'Tableware': OTHER,
    # More of what surrounds food in a kitchen photo, so the namer learns to say "not food" there.
    'Kitchen appliance': OTHER, 'Cabinetry': OTHER, 'Sink': OTHER, 'Tap': OTHER, 'Oven': OTHER, 'Microwave oven': OTHER,
    'Kettle': OTHER, 'Human hand': OTHER, 'Saucer': OTHER, 'Drinking straw': OTHER, 'Spoon': OTHER, 'Knife': OTHER,
    'Frying pan': OTHER, 'Wok': OTHER, 'Coffeemaker': OTHER, 'Toaster': OTHER, 'Blender': OTHER, 'Picnic basket': OTHER,
    'Beer': OTHER, 'Wine': OTHER, 'Cocktail': OTHER, 'Coffee': OTHER, 'Tea': OTHER,
}
OI_BOXES = {
    'validation': 'https://storage.googleapis.com/openimages/v5/validation-annotations-bbox.csv',
    'test': 'https://storage.googleapis.com/openimages/v5/test-annotations-bbox.csv',
    'train': 'https://storage.googleapis.com/openimages/v6/oidv6-train-annotations-bbox.csv',
}
OI_CLASSES = 'https://storage.googleapis.com/openimages/v7/oidv7-class-descriptions-boxable.csv'
# Whole photos that people tagged with a food (Open Images V7 human-verified image labels, CC BY 4.0 labels,
# CC BY 2.0 photos). No box, so the whole photo is the crop: used to top up foods with few boxes, training only
# (test pictures stay boxes, so scores compare with earlier runs) unless a food has too few boxes to test at all.
OI_WHOLE_CLASSES = 'https://storage.googleapis.com/openimages/v7/oidv7-class-descriptions.csv'
OI_WHOLE_LABELS = {
    'validation': 'https://storage.googleapis.com/openimages/v7/oidv7-val-annotations-human-imagelabels.csv',
    'test': 'https://storage.googleapis.com/openimages/v7/oidv7-test-annotations-human-imagelabels.csv',
    'train': 'https://storage.googleapis.com/openimages/v7/oidv7-train-annotations-human-imagelabels.csv',
}
OI_WHOLE = {
    'Ginger': 'ginger', 'Apricot': 'apricots', 'Pita': 'pita bread', 'Fig': 'figs', 'Turnip': 'turnips',
    'Turkey meat': 'turkey', 'Yogurt': 'yogurt', 'Tortilla': 'tortillas', 'Salami': 'salami',
    'Sweet potato': 'sweet potatoes', 'Papaya': 'papaya', 'Jalapeño': 'jalapenos', 'Chickpea': 'chickpeas',
    'Chocolate': 'chocolate', 'Honey': 'honey', 'Steak': 'steak', 'Tofu': 'tofu', 'Salmon (Food)': 'salmon',
    'Cracker': 'crackers', 'Peanut butter': 'peanut butter', 'Meatball': 'meatballs', 'Butter': 'butter',
    'Garlic': 'garlic', 'Eggplant': 'eggplant', 'Kiwifruit': 'kiwi', 'Lime (Fruit)': 'limes',
    'Raspberry': 'raspberries', 'Cherry': 'cherries', 'Celery': 'celery', 'Bacon': 'bacon', 'Ham': 'ham',
    'Sausage': 'sausage', 'Spinach': 'spinach', 'Peas': 'peas', 'Avocado': 'avocados', 'Plum (Fruit)': 'plums',
    'Coconut': 'coconut', 'Breakfast cereal': 'cereal', 'Kale': 'kale', 'Leek': 'leeks', 'Beetroot': 'beets',
    'Radish': 'radishes', 'Asparagus': 'asparagus', 'Cauliflower': 'cauliflower', 'Brussels sprout': 'brussels sprouts',
    'Blueberry': 'blueberries', 'Cranberry': 'cranberries', 'Green bean': 'green beans', 'Scallion': 'green onions',
    'Basil': 'basil', 'Parsley': 'parsley', 'Coriander': 'cilantro', 'Tuna': 'tuna', 'Shrimp': 'shrimp',
    'Rice': 'rice', 'Ketchup': 'ketchup', 'Mayonnaise': 'mayonnaise', 'Olive': 'olives', 'Pickled cucumber': 'pickles',
    'Walnut': 'walnuts', 'Almond': 'almonds', 'Peanut': 'peanuts', 'Pistachio': 'pistachios', 'Cashew': 'cashews',
    'Pecan': 'pecans', 'Orange juice': 'orange juice', 'English muffin': 'english muffins', 'Chicken meat': 'chicken',
    'Cabbage': 'cabbage', 'Sweet corn': 'corn', 'Spaghetti': 'pasta', 'Noodle': 'pasta', 'Mozzarella': 'mozzarella',
    'Cheese': 'cheese', 'Milk': 'milk', 'Egg': 'eggs', 'Mushroom': 'mushrooms', 'Pomegranate': 'pomegranate',
    'Mango': 'mangoes', 'Pear': 'pears', 'Peach': 'peaches', 'Winter squash': 'squash', 'Guacamole': 'guacamole',
}
OI_MIN_BOX = 0.04
MIN_SIDE = 96


def log(*a):
    print(*a, flush=True)


def fetch(url, path):
    if not os.path.exists(path):
        log('downloading', url)
        urllib.request.urlretrieve(url, path + '.part')
        os.replace(path + '.part', path)
    return path


def lvis_json(cache, split):
    target = os.path.join(cache, f'lvis_v1_{split}.json')
    if not os.path.exists(target):
        z = fetch(LVIS[split], os.path.join(cache, f'lvis_v1_{split}.json.zip'))
        with zipfile.ZipFile(z) as zf:
            zf.extractall(cache)
        os.remove(z)
    return target


def open_images_rows(cache, keep_per_class):
    """{class name: [[split, image id, x, y, w, h]]} (boxes 0..1), cached in cache/oi_food_boxes.json since the
    training list is a 2 GB download."""
    store = os.path.join(cache, 'oi_food_boxes.json')
    sig = sorted(OPEN_IMAGES) + [str(keep_per_class)]
    data = json.load(open(store)) if os.path.exists(store) else None
    if data and data.get('sig') == sig:
        return data['rows']
    mids = {}
    with urllib.request.urlopen(OI_CLASSES, timeout=120) as r:
        for row in csv.reader(io.TextIOWrapper(r, encoding='utf-8')):
            if len(row) == 2 and row[1] in OPEN_IMAGES:
                mids[row[0]] = row[1]
    log(f'Open Images classes found: {len(mids)}; missing: {sorted(set(OPEN_IMAGES) - set(mids.values()))}')
    rows = defaultdict(list)
    for split, url in OI_BOXES.items():
        n = 0
        with urllib.request.urlopen(url, timeout=900) as r:
            reader = csv.reader(io.TextIOWrapper(r, encoding='utf-8'))
            h = next(reader)
            c = {k: h.index(k) for k in ('ImageID', 'LabelName', 'XMin', 'XMax', 'YMin', 'YMax', 'IsGroupOf', 'IsDepiction')}
            for row in reader:
                name = mids.get(row[c['LabelName']])
                if not name or row[c['IsDepiction']] == '1':
                    continue
                x0, x1, y0, y1 = (float(row[c[k]]) for k in ('XMin', 'XMax', 'YMin', 'YMax'))
                if x1 - x0 < OI_MIN_BOX or y1 - y0 < OI_MIN_BOX or len(rows[name]) >= keep_per_class:
                    continue
                # A box around a pile ("group of") is fine for food: a bowl of grapes is still grapes.
                if row[c['IsGroupOf']] == '1' and OPEN_IMAGES[name] == OTHER:
                    continue
                rows[name].append([split, row[c['ImageID']], x0, y0, x1 - x0, y1 - y0])
                n += 1
        log(f'Open Images {split}: {n} boxes kept')
    json.dump({'sig': sig, 'rows': rows}, open(store, 'w'))
    return rows


def open_images_whole(cache, keep_per_class):
    """{app label: [[split, image id]]} from human-verified positive image labels, cached (the training list is a
    2.7 GB download)."""
    store = os.path.join(cache, 'oi_whole_food.json')
    sig = [f'{k}={v}' for k, v in sorted(OI_WHOLE.items())] + [str(keep_per_class)]
    data = json.load(open(store)) if os.path.exists(store) else None
    if data and data.get('sig') == sig:
        return data['rows']
    mids = {}
    with urllib.request.urlopen(OI_WHOLE_CLASSES, timeout=120) as r:
        for row in csv.reader(io.TextIOWrapper(r, encoding='utf-8')):
            if len(row) == 2 and row[1].strip() in OI_WHOLE:
                mids[row[0]] = OI_WHOLE[row[1].strip()]
    log(f'Open Images whole-photo classes found: {len(mids)} of {len(OI_WHOLE)}')
    rows = defaultdict(list)
    for split, url in OI_WHOLE_LABELS.items():
        n = 0
        with urllib.request.urlopen(url, timeout=900) as r:
            reader = csv.reader(io.TextIOWrapper(r, encoding='utf-8'))
            h = next(reader)
            ci, cl, cc = h.index('ImageID'), h.index('LabelName'), h.index('Confidence')
            for row in reader:
                label = mids.get(row[cl])
                if label and row[cc] == '1' and len(rows[label]) < keep_per_class:
                    rows[label].append([split, row[ci]])
                    n += 1
        log(f'Open Images whole photos {split}: {n} kept')
    json.dump({'sig': sig, 'rows': rows}, open(store, 'w'))
    return rows


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--out', default='crops')
    p.add_argument('--cache', default='cache')
    p.add_argument('--per-class', type=int, default=1500)
    p.add_argument('--other', type=int, default=12000, help='crops of non-food things (bottles, jars, shelves)')
    p.add_argument('--min-class', type=int, default=30)
    p.add_argument('--size', type=int, default=299)
    p.add_argument('--extra-under', type=int, default=600,
                   help='foods with fewer training boxes than this also get a mirrored, differently framed copy of each')
    p.add_argument('--whole', type=int, default=0, help='most whole tagged photos added to a food with few boxes (2026-12-04 trial with 800: no gain, off)')
    a = p.parse_args()
    random.seed(17)
    os.makedirs(a.cache, exist_ok=True)

    boxes = defaultdict(list)  # label -> [(image key, x, y, w, h, normalized)]
    images = {}

    # LVIS
    try:
        with open(lvis_json(a.cache, 'val'), 'rb') as f:
            cats = list(ijson.items(f, 'categories.item'))
        by_id = {}
        for cat in cats:
            name = cat['name']
            if name in LVIS_FOODS:
                by_id[cat['id']] = LVIS_FOODS[name]
            elif name in LVIS_OTHER:
                by_id[cat['id']] = OTHER
        found = {c['name'] for c in cats}
        log(f'LVIS food names found: {len(set(LVIS_FOODS) & found)}; not in LVIS: {sorted(set(LVIS_FOODS) - found)}')
        log(f'LVIS other names found: {sorted(set(LVIS_OTHER) & found)}')
        cap = lambda label: a.other * 2 if label == OTHER else a.per_class * 2  # noqa: E731
        for split in ('val', 'train'):
            path = lvis_json(a.cache, split)
            with open(path, 'rb') as f:
                for ann in ijson.items(f, 'annotations.item'):
                    label = by_id.get(ann['category_id'])
                    if not label:
                        continue
                    x, y, w, h = (float(v) for v in ann['bbox'])
                    if w < 28 or h < 28 or len(boxes[label]) >= cap(label):
                        continue
                    boxes[label].append((f'lvis-{ann["image_id"]}', x, y, w, h, False))
            needed = {k for lst in boxes.values() for k, *_ in lst}
            with open(path, 'rb') as f:
                for img in ijson.items(f, 'images.item'):
                    k = f'lvis-{img["id"]}'
                    if k in needed:
                        images[k] = img['coco_url']
        log('LVIS boxes: ' + ', '.join(f'{l} {len(v)}' for l, v in sorted(boxes.items())))
    except Exception as e:  # noqa: BLE001
        log(f'::warning::LVIS skipped: {e}')

    # Open Images
    rows = open_images_rows(a.cache, max(a.per_class * 3, 5000))
    for name, lst in sorted(rows.items()):
        label = OPEN_IMAGES[name]
        cap = a.other * 2 if label == OTHER else a.per_class * 2
        for split, image, x, y, w, h in lst:
            if len(boxes[label]) >= cap:
                break
            k = f'oi-{split}-{image}'
            boxes[label].append((k, x, y, w, h, True))
            images[k] = f'https://open-images-dataset.s3.amazonaws.com/{split}/{image}.jpg'
    log('boxes per food: ' + ', '.join(f'{l} {len(v)}' for l, v in sorted(boxes.items(), key=lambda kv: len(kv[1]))))

    # Whole tagged photos for foods short of boxes (training only, see OI_WHOLE).
    whole = {}
    if a.whole > 0:
        try:
            rows = open_images_whole(a.cache, a.whole * 3)
            for label, lst in sorted(rows.items()):
                room = min(a.whole, a.per_class - len(boxes.get(label, [])))
                if room <= 0:
                    continue
                random.Random(label).shuffle(lst)
                whole[label] = lst[:room]
                for split, image in whole[label]:
                    images[f'oi-{split}-{image}'] = f'https://open-images-dataset.s3.amazonaws.com/{split}/{image}.jpg'
            log('whole photos added: ' + ', '.join(f'{l} {len(v)}' for l, v in sorted(whole.items())))
        except Exception as e:  # noqa: BLE001
            log(f'::warning::whole photos skipped: {e}')

    usable = {k: v for k, v in boxes.items() if len(v) >= a.min_class}
    log(f'foods with at least {a.min_class} boxes: {len(usable) - (OTHER in usable)} (+ {OTHER})')

    jobs = defaultdict(list)  # image -> [(split, label, n, box, normalized)]
    for label, lst in usable.items():
        random.shuffle(lst)
        lst = lst[: a.other if label == OTHER else a.per_class]
        n_test = max(3, len(lst) // 10)
        thin = label != OTHER and len(lst) < a.extra_under
        for n, (k, x, y, w, h, norm) in enumerate(lst):
            split = 'test' if n < n_test else 'train'
            jobs[k].append((split, label, n, (x, y, w, h), norm, False))
            if thin and split == 'train':
                jobs[k].append((split, label, n, (x, y, w, h), norm, True))
    for label, lst in whole.items():
        few = label not in usable  # too few boxes to test on: test on some whole photos instead
        if few and len(lst) + len(boxes.get(label, [])) < a.min_class:
            continue
        if few:
            for n, (k, x, y, w, h, norm) in enumerate(boxes.get(label, [])):
                jobs[k].append(('train', label, n, (x, y, w, h), norm, False))
        n_test = max(3, len(lst) // 10) if few else 0
        for n, (split, image) in enumerate(lst):
            jobs[f'oi-{split}-{image}'].append(('test' if n < n_test else 'train', label, 100000 + n, (0.0, 0.0, 1.0, 1.0), True, False))

    def work(item):
        k, crops = item
        try:
            with urllib.request.urlopen(images[k], timeout=30) as r:
                img = Image.open(io.BytesIO(r.read())).convert('RGB')
        except Exception:  # noqa: BLE001
            return 0
        made = 0
        W, H = img.size
        for split, label, n, (x, y, w, h), norm, extra in crops:
            if norm:
                x, y, w, h = x * W, y * H, w * W, h * H
            pad = 0.12
            if extra:  # a second look: framed looser or tighter and shifted a little, then mirrored
                rnd = random.Random(f'{k}{n}')
                pad = rnd.uniform(0.0, 0.35)
                x += rnd.uniform(-0.1, 0.1) * w
                y += rnd.uniform(-0.1, 0.1) * h
            box = (max(0, x - w * pad), max(0, y - h * pad), min(W, x + w * (1 + pad)), min(H, y + h * (1 + pad)))
            if box[2] - box[0] < 16 or box[3] - box[1] < 16:
                continue
            crop = img.crop(tuple(int(v) for v in box))
            if extra:
                crop = crop.transpose(Image.FLIP_LEFT_RIGHT)
            cw, ch = crop.size
            if cw < 16 or ch < 16:
                continue
            if min(cw, ch) < MIN_SIDE:
                s = MIN_SIDE / min(cw, ch)
                crop = crop.resize((max(MIN_SIDE, round(cw * s)), max(MIN_SIDE, round(ch * s))), Image.BICUBIC)
            crop.thumbnail((a.size, a.size))
            d = os.path.join(a.out, split, label)
            os.makedirs(d, exist_ok=True)
            crop.save(os.path.join(d, f'{k}_{n}{"m" if extra else ""}.jpg'), 'JPEG', quality=88)
            made += 1
        return made

    with ThreadPoolExecutor(64) as pool:
        total = sum(pool.map(work, jobs.items()))
    log(f'crops: {total} from {len(jobs)} photos')

    learned = sorted(d for d in os.listdir(os.path.join(a.out, 'train')) if len(os.listdir(os.path.join(a.out, 'train', d))) >= 10)
    for d in os.listdir(os.path.join(a.out, 'test')):
        if d not in learned:
            shutil.rmtree(os.path.join(a.out, 'test', d))
    out = [{'label': l, 'title': l, 'category': 'other' if l == OTHER else 'food', 'item': l != OTHER} for l in learned]
    json.dump(out, open(os.path.join(a.out, 'labels.json'), 'w'), indent=1)
    counts = {l: len(os.listdir(os.path.join(a.out, 'train', l))) for l in learned}
    log(f'{len(learned)} labels, {sum(counts.values())} training photos: ' + ', '.join(f'{l} {n}' for l, n in sorted(counts.items())))


if __name__ == '__main__':
    main()
