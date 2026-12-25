"""Turns the fonts on the Showdown champion gear into plain outlines the site worker can draw with.
    python3 scripts/gear-font.py slab=AlfaSlabOne-Regular.ttf cond=BarlowCondensed-ExtraBold.ttf \\
        wide=Archivo-ExpandedBlack.ttf black=PirataOne-Regular.ttf tall=Anton-Regular.ttf jersey=Graduate-Regular.ttf
All from github.com/google/fonts (SIL Open Font License); the wide one is Archivo set to width 125, weight 900 with
fontTools.varLib.instancer. Writes weltzcraft-site/gear-font.mjs. slab and cond keep every European letter; the others
keep Western European ones, and gear-art.mjs borrows a missing letter from cond."""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen

CHARS = [c for c in map(chr, [*range(0x20, 0x7F), *range(0xA1, 0x180), 0x2018, 0x2019, 0x201C, 0x201D, 0x2013, 0x2014, 0x2026])]


class Pen(BasePen):
    def __init__(self, gs, k):
        super().__init__(gs); self.k = k; self.out = []
    def add(self, c, *pts): self.out.append(c + ' '.join(str(round(v * self.k)) for p in pts for v in p))
    def _moveTo(self, p): self.add('M', p)
    def _lineTo(self, p): self.add('L', p)
    def _qCurveToOne(self, a, b): self.add('Q', a, b)
    def _curveToOne(self, a, b, c): self.add('C', a, b, c)
    def _closePath(self): self.out.append('Z')


def pairs(font, names):
    """Kerning from the font's GPOS pair tables, for the characters we keep."""
    out = {}
    if 'GPOS' not in font: return out
    t = font['GPOS'].table
    kern = {i for f in t.FeatureList.FeatureRecord if f.FeatureTag == 'kern' for i in f.Feature.LookupListIndex}
    for i in sorted(kern):
        seen = set()
        for st in t.LookupList.Lookup[i].SubTable:
            st = getattr(st, 'ExtSubTable', st)
            if st.LookupType != 2: continue
            cov = set(st.Coverage.glyphs)
            for a in names:
                if a not in cov: continue
                if st.Format == 1:
                    for r in st.PairSet[st.Coverage.glyphs.index(a)].PairValueRecord:
                        if r.SecondGlyph in names and (a, r.SecondGlyph) not in seen:
                            seen.add((a, r.SecondGlyph)); out[(a, r.SecondGlyph)] = (r.Value1.XAdvance if r.Value1 and hasattr(r.Value1, 'XAdvance') else 0)
                else:
                    c1 = st.ClassDef1.classDefs.get(a, 0)
                    for b in names:
                        if (a, b) in seen: continue
                        v = st.Class1Record[c1].Class2Record[st.ClassDef2.classDefs.get(b, 0)].Value1
                        seen.add((a, b)); out[(a, b)] = getattr(v, 'XAdvance', 0) if v else 0
    return out


def load(path, full):
    f = TTFont(path); gs = f.getGlyphSet(); cmap = f.getBestCmap(); k = 1000 / f['head'].unitsPerEm
    glyphs, name = {}, {}
    for c in CHARS:
        if not full and 0x100 <= ord(c) < 0x180: continue
        g = cmap.get(ord(c))
        if not g: continue
        p = Pen(gs, k); gs[g].draw(p)
        glyphs[c] = [round(gs[g].width * k), ''.join(p.out)]; name.setdefault(g, c)
    # Kerning only between plain ASCII characters keeps the file small.
    ascii_names = {cmap[ord(c)]: c for c in CHARS if ord(c) < 0x7F and ord(c) in cmap}
    kern = {ascii_names[a] + ascii_names[b]: round(v * k) for (a, b), v in pairs(f, set(ascii_names)).items() if abs(v * k) >= 5}
    return {'cap': round(f['OS/2'].sCapHeight * k) if getattr(f['OS/2'], 'sCapHeight', 0) else 700, 'g': glyphs, 'k': kern}


out = {k: load(path, k in ('slab', 'cond')) for k, path in (a.split('=', 1) for a in sys.argv[1:])}
with open('weltzcraft-site/gear-font.mjs', 'w') as fh:
    fh.write('// Made by scripts/gear-font.py from Alfa Slab One, Barlow Condensed, Archivo, Pirata One, Anton and Graduate (SIL Open Font License).\nexport default ')
    json.dump(out, fh, ensure_ascii=False, separators=(',', ':')); fh.write(';\n')
print({k: (v['cap'], len(v['g']), len(v['k'])) for k, v in out.items()})
