"""LIFE · the city kit's two atlases: what lies where. Pure Python; atlas.py paints them, geo.py's UVs read them."""
import random

SIZE = 8.0      # metres across the trim atlas: 256 px a metre at 2048, 512 at 4096
LEAF = 4.6      # metres across the leaf atlas (cut-outs)
GAP = 0.035

# name: (width, height) in metres
TRIM = {
    'shop1': (2.0, 1.8), 'shop2': (2.0, 1.8), 'shop3': (2.0, 1.8),
    'rollg': (1.4, 2.2), 'gdoor': (1.3, 2.3), 'wdoor': (0.95, 2.1), 'glassD': (1.2, 2.15), 'leafD': (0.6, 2.1),
    'solar': (0.8, 1.5), 'conc': (1.2, 1.2), 'stone': (1.2, 1.1), 'rollw': (1.3, 1.45), 'leafA': (0.6, 1.4), 'leafB': (0.6, 1.4),
    'glassA': (1.2, 1.4), 'glassB': (1.2, 1.4), 'glassC': (0.7, 0.9), 'panelP': (1.4, 1.2), 'marble': (1.0, 1.0), 'awnR': (1.0, 1.2), 'awnG': (1.0, 1.2), 
    'stair': (0.9, 1.55), 'floor': (0.6, 0.6), 'wood': (0.6, 0.6), 'woodP': (0.6, 0.6), 'cloth0': (0.6, 0.6), 'cloth1': (0.6, 0.6), 'cloth2': (0.6, 0.6), 'cloth3': (0.6, 0.6), 'cloth4': (0.6, 0.6),
    'ac': (0.85, 0.6), 'acs': (0.3, 0.6), 'meter': (0.6, 0.8), 'terra': (0.4, 0.4), 'white': (0.4, 0.4), 'metalD': (0.4, 0.4), 'metalG': (0.4, 0.4), 'rust': (0.4, 0.4), 'dark': (0.3, 0.3), 'soil': (0.3, 0.3), 'bell': (0.18, 0.36), 'lamp': (0.25, 0.25),
    'num0': (0.2, 0.2), 'num1': (0.2, 0.2), 'num2': (0.2, 0.2), 'num3': (0.2, 0.2), 'num4': (0.2, 0.2), 'num5': (0.2, 0.2),
    'poster0': (0.6, 0.85), 'poster1': (0.6, 0.85), 'poster2': (0.6, 0.85), 'poster3': (0.6, 0.85),
    'sign0': (2.0, 0.35), 'sign1': (2.0, 0.35), 'sign2': (2.0, 0.35), 'sign3': (2.0, 0.35), 'sign4': (2.0, 0.35), 'sign5': (2.0, 0.35), 'sign6': (2.0, 0.35), 'sign7': (2.0, 0.35),
}
# real words only: Hebrew for Tel Aviv, Greek for Athens (text, ground, ink)
SIGNS = [('תקליטים', '#e9e2d2', '#a3272c'), ('קפה', '#7c2730', '#efe6d4'), ('מכולת', '#e6e3da', '#244a7c'), ('מספרה', '#2f4d47', '#ece5d3'),
         ('ΚΑΦΕΝΕΙΟ', '#e8e1d0', '#23436b'), ('ΦΟΥΡΝΟΣ', '#7a4a2c', '#f0e8d6'), ('ΒΙΒΛΙΟΠΩΛΕΙΟ', '#e9e4d8', '#3a3a3a'), ('ΠΑΝΤΟΠΩΛΕΙΟ', '#2f5146', '#ece5d3')]
# bills pasted on the walls: cinema and a concert in Hebrew, cinema and theatre in Greek (word, ground, ink, second ink)
POSTERS = [('קולנוע', '#d8cdb2', '#7c2a2a', '#26394f'), ('הופעה', '#2c4a55', '#e6dcc4', '#b2553a'), ('ΣΙΝΕΜΑ', '#cfc3a6', '#24405c', '#8a3a2c'), ('ΘΕΑΤΡΟ', '#6d2b2f', '#e8dfca', '#1f2326')]
NUMBERS = ['96', '14', '7', '31', '22', '58']

CUT = {  # the leaf atlas, all with alpha but the bark
    'ficusA': (1.0, 1.0), 'ficusB': (1.0, 1.0), 'shrubA': (0.9, 0.9), 'shrubB': (0.9, 0.9), 'bougA': (1.0, 1.0), 'bougB': (0.8, 1.2), 'vine': (0.7, 1.4), 'gerA': (0.7, 0.6), 'gerB': (0.7, 0.6),
    'frond': (0.6, 1.9), 'cypress': (0.7, 1.2), 'rail': (1.0, 1.0), 'aerial': (1.3, 1.0), 'grille': (0.9, 0.9), 'fernA': (0.8, 0.6), 'bark': (0.6, 1.2),
}


def lay(order, size):
    """in this order, each at the lowest free place (skyline): {name: (x, y, w, h)} in metres from the bottom left"""
    out, sky = {}, [(0.0, GAP)]   # the skyline: (from x, height), left to right
    for n, (w, h) in order:
        best = None
        for i, (x0, _) in enumerate(sky):
            x = x0 + (GAP if i == 0 else 0)
            if x + w + GAP > size: break
            y = max(t for j, (sx, t) in enumerate(sky) if sx < x + w + GAP and (j + 1 == len(sky) or sky[j + 1][0] > x))
            if y + h <= size and (best is None or y < best[1] - 1e-9): best = (x, y)
        if best is None: return None
        x, y = best; out[n] = (x, y, w, h); a, b, top = x - (GAP if x <= GAP else 0), x + w + GAP, y + h + GAP
        after = [t for sx, t in sky if sx <= b][-1]
        sky = [k for k in sky if k[0] < a] + [(a, top), (b, after)] + [k for k in sky if k[0] > b]
    return out


def pack(items, size, tries=4000):
    """the first of some fixed shuffles of tallest-first that fits (the same every run)"""
    r = random.Random(7)
    for t in range(tries):
        out = lay(sorted(items.items(), key=lambda k: (-k[1][1] - r.random() * (0.5 if t else 0), -k[1][0], k[0])), size)
        if out: return out
    raise SystemExit('atlas full')


RT, RL = pack(TRIM, SIZE), pack(CUT, LEAF)
if __name__ == '__main__':
    print(max(y + h for x, y, w, h in RT.values()), max(y + h for x, y, w, h in RL.values()))
