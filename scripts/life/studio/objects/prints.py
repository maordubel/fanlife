"""LIFE · studio: the printed faces of the kiosk's goods, one sheet a language: papers, magazines, packets, bags, labels.
  python3 prints.py <out folder> [fonts folder]   -> prints-he.png, prints-el.png, prints.json (name -> [x0, y0, x1, y1] in the sheet, 0..1, y up)
Plain words for what a thing is (news, sport, water, corn snack, olives), never a maker's name; body text is grey lines."""
import json, math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
OUT = sys.argv[1]; F = sys.argv[2] if len(sys.argv) > 2 else 'lib/og/fonts'; S = 2048
font = lambda l, w, s: ImageFont.truetype(f'{F}/{FONT[l]}' if l == 'he' else FONT[l], s, layout_engine=ImageFont.Layout.BASIC)
FONT = {'he': 'heebo-hebrew-800.ttf', 'el': os.environ.get('GREEK_FONT', 'DejaVuSans-Bold.ttf')}
W = {'he': {'news': 'חדשות', 'sport': 'ספורט', 'evening': 'ערב', 'morning': 'בוקר', 'week': 'השבוע', 'cinema': 'קולנוע', 'youth': 'נוער', 'home': 'הבית', 'radio': 'רדיו', 'cars': 'מכוניות', 'cig': 'סיגריות', 'corn': 'חטיף תירס', 'nuts': 'בוטנים', 'chips': 'צ׳יפס', 'seeds': 'גרעינים', 'wafer': 'ופלים', 'water': 'מים', 'orange': 'מיץ תפוזים', 'soda': 'סודה', 'lemon': 'לימונדה', 'olives': 'זיתים', 'tomato': 'עגבניות', 'coffee': 'קפה', 'line': ['המחזור נפתח בשבת', 'גשם ראשון בעיר', 'הדרבי בשישי', 'הקו החדש יוצא לדרך']},
     'el': {'news': 'ΕΙΔΗΣΕΙΣ', 'sport': 'ΑΘΛΗΤΙΚΑ', 'evening': 'ΒΡΑΔΥ', 'morning': 'ΠΡΩΙ', 'week': 'ΕΒΔΟΜΑΔΑ', 'cinema': 'ΣΙΝΕΜΑ', 'youth': 'ΝΕΟΙ', 'home': 'ΣΠΙΤΙ', 'radio': 'ΡΑΔΙΟ', 'cars': 'ΑΥΤΟΚΙΝΗΤΟ', 'cig': 'ΤΣΙΓΑΡΑ', 'corn': 'ΓΑΡΙΔΑΚΙΑ', 'nuts': 'ΦΙΣΤΙΚΙΑ', 'chips': 'ΠΑΤΑΤΑΚΙΑ', 'seeds': 'ΣΠΟΡΙΑ', 'wafer': 'ΓΚΟΦΡΕΤΑ', 'water': 'ΝΕΡΟ', 'orange': 'ΠΟΡΤΟΚΑΛΑΔΑ', 'soda': 'ΣΟΔΑ', 'lemon': 'ΛΕΜΟΝΑΔΑ', 'olives': 'ΕΛΙΕΣ', 'tomato': 'ΝΤΟΜΑΤΕΣ', 'coffee': 'ΚΑΦΕΣ', 'line': ['Η ΑΓΩΝΙΣΤΙΚΗ ΑΡΧΙΖΕΙ ΤΟ ΣΑΒΒΑΤΟ', 'ΠΡΩΤΗ ΒΡΟΧΗ ΣΤΗΝ ΠΟΛΗ', 'ΤΟ ΝΤΕΡΜΠΙ ΤΗΝ ΚΥΡΙΑΚΗ', 'Η ΝΕΑ ΓΡΑΜΜΗ ΞΕΚΙΝΑ']}}


def sheet(lang):
    im = Image.new('RGB', (S, S), '#d8d2c4'); g = ImageDraw.Draw(im); rnd = random.Random(5); R = {}; w = W[lang]
    say = lambda s: s[::-1] if lang == 'he' else s

    def text(x, y, s, size, fill, wide=None, anchor='mm', d=g):
        f = font(lang, 800, size); s = say(s)
        while wide and f.getlength(s) > wide and size > 8: size -= 1; f = font(lang, 800, size)
        d.text((x, y), s, font=f, fill=fill, anchor=anchor)

    def put(name, x, y, a, b): R[name] = [round(x / S, 5), round(1 - (y + b) / S, 5), round((x + a) / S, 5), round(1 - y / S, 5)]

    def photo(x, y, a, b, k):
        """a press photograph seen from a step away: a pitch and men on it, a street, a crowd; soft, with grain"""
        p = Image.new('RGB', (a, b)); q = ImageDraw.Draw(p); sky, ground, dark = [('#b9c0c2', '#6f7f5f', '#2c2b2a'), ('#c9b99c', '#7d7467', '#33302c'), ('#8d99a5', '#55605a', '#22252a')][k % 3]
        q.rectangle((0, 0, a, b), fill=sky); q.rectangle((0, int(b * .45), a, b), fill=ground)
        for i in range(60): cx, cy = rnd.random() * a, b * (.24 + rnd.random() * .2); q.ellipse((cx - a * .02, cy - a * .025, cx + a * .02, cy + a * .025), fill=rnd.choice(['#5a5148', '#8b7c6d', '#3a3b40', '#a79a88', dark]))
        for i in range(2 + k % 3):
            cx, cy, h = a * (.2 + .28 * i + rnd.random() * .06), b * (.58 + rnd.random() * .1), b * (.34 + rnd.random() * .1); c = rnd.choice(['#d8d4ca', '#7a3a34', '#38424e'])
            q.ellipse((cx - h * .09, cy - h * .62, cx + h * .09, cy - h * .42), fill='#8a6a52'); q.polygon([(cx - h * .17, cy - h * .4), (cx + h * .17, cy - h * .4), (cx + h * .12, cy + h * .05), (cx - h * .12, cy + h * .05)], fill=c)
            q.line([(cx - h * .06, cy), (cx - h * .22, cy + h * .5)], fill=dark, width=max(2, int(h * .1))); q.line([(cx + h * .06, cy), (cx + h * .14, cy + h * .52)], fill=dark, width=max(2, int(h * .1))); q.line([(cx - h * .15, cy - h * .36), (cx - h * .34, cy - h * .08)], fill=c, width=max(2, int(h * .08))); q.line([(cx + h * .15, cy - h * .36), (cx + h * .36, cy - h * .2)], fill=c, width=max(2, int(h * .08)))
        p = p.filter(ImageFilter.GaussianBlur(max(1, a / 160))); n = Image.effect_noise((a, b), 38).convert('RGB'); p = Image.blend(p, n, .14); im.paste(p, (int(x), int(y)))

    def lines(x, y, a, b, c='#6d6961', step=9):
        yy = y
        while yy < y + b: g.rectangle((x, yy, x + a * (1 if rnd.random() > .15 else .3 + rnd.random() * .5), yy + step * .42), fill=c); yy += step

    # papers: 4 fronts of 400 x 560
    for i, (t, bar) in enumerate((('news', '#8f1f1c'), ('sport', '#1d3f6e'), ('evening', '#24211e'), ('sport', '#2f5a3a'))):
        x, y, a, b = i * 410, 0, 400, 560; g.rectangle((x, y, x + a, y + b), fill=['#ded8c8', '#dcd3c0', '#e0dbcf', '#d9d0c0'][i]); g.rectangle((x + 14, y + 14, x + a - 14, y + 92), fill=bar if i % 2 else None); text(x + a / 2, y + 54, w[t], 78, '#efe9da' if i % 2 else bar, a - 50)
        g.rectangle((x + 14, y + 100, x + a - 14, y + 103), fill='#3a3733'); text(x + a / 2, y + 134, w['line'][i], 40, '#26231f', a - 40); photo(x + 14, y + 166, 240, 170, i); lines(x + 266, y + 168, 118, 170); g.rectangle((x + 14, y + 350, x + a - 14, y + 352), fill='#8a857b'); text(x + a / 2, y + 376, w['line'][(i + 1) % 4], 26, '#2c2925', a - 60)
        for c in range(3): lines(x + 14 + c * 126, y + 400, 116, 146)
        put(f'paper{i}', x, y, a, b)
    # magazines: 6 covers of 270 x 370
    for i, (t, c1, c2) in enumerate((('week', '#8f2f2a', '#e6dcc6'), ('cinema', '#22303f', '#d9b48a'), ('youth', '#2f7d86', '#f0e4cf'), ('home', '#7d8b5e', '#f3ead7'), ('sport', '#a5442f', '#efe6d4'), ('cars', '#4a5568', '#dcd6c9'))):
        x, y, a, b = i * 280, 580, 270, 370; g.rectangle((x, y, x + a, y + b), fill=c1); photo(x + 10, y + 86, a - 20, b - 140, i); text(x + a / 2, y + 46, w[t], 64, c2, a - 30); text(x + a / 2, y + b - 28, w['line'][i % 4], 22, c2, a - 24); put(f'mag{i}', x, y, a, b)
    # cigarette packets: 6 fronts of 160 x 250 and 6 sides
    for i, (c, k) in enumerate((('#e9e3d5', '#7f2d2a'), ('#2d4a63', '#e2dccd'), ('#7a2b28', '#e9e0cf'), ('#d8cfb9', '#3d5a45'), ('#3a3d42', '#cbb892'), ('#e6e0d4', '#39618a'))):
        x, y, a, b = i * 170, 970, 160, 250; g.rectangle((x, y, x + a, y + b), fill=c); g.rectangle((x, y + 62, x + a, y + 66), fill=k); g.polygon([(x, y + 150), (x + a / 2, y + 92), (x + a, y + 150), (x + a, y + 178), (x + a / 2, y + 120), (x, y + 178)] if i % 2 == 0 else [(x + 14, y + 90), (x + a - 14, y + 90), (x + a - 14, y + 176), (x + 14, y + 176)], outline=k, fill=k if i % 2 == 0 else None, width=5)
        text(x + a / 2, y + 205 if i % 2 == 0 else y + 133, w['cig'], 36, k, a - 24); put(f'pack{i}', x, y, a, b)
    # bags of snacks: 6 of 250 x 330
    for i, (t, c, k) in enumerate((('corn', '#b8412f', '#f4e6c8'), ('chips', '#2f6aa0', '#f3efe4'), ('nuts', '#8a5a34', '#f2e3c4'), ('seeds', '#4b4f54', '#eadfca'), ('wafer', '#7d3b52', '#f4e4d2'), ('chips', '#3f7a4c', '#f3efe4'))):
        x, y, a, b = i * 260, 1240, 250, 330; g.rectangle((x, y, x + a, y + b), fill=c); g.ellipse((x + 18, y + 60, x + a - 18, y + 170), fill=k); text(x + a / 2, y + 114, w[t], 56, c, a - 60)
        for j in range(26): cx, cy, r = x + 30 + rnd.random() * (a - 60), y + 205 + rnd.random() * 90, 10 + rnd.random() * 9; g.ellipse((cx - r, cy - r * .7, cx + r, cy + r * .7), fill=rnd.choice(['#c98d4c', '#d8a565', '#b57a3f']), outline='#8f5f30')
        put(f'bag{i}', x, y, a, b)
    # labels that go round: cans 330 x 190, bottles 330 x 120, tins 330 x 230
    for i, (t, c, k) in enumerate((('orange', '#c8602a', '#f5ead6'), ('soda', '#d9dcdc', '#2e5b8c'), ('lemon', '#5e8a4a', '#f3f0dc'), ('water', '#2f6ea8', '#eef2f2'), ('coffee', '#4a2f22', '#e6d3b4'))):
        x, y, a, b = i * 340, 1590, 330, 190; g.rectangle((x, y, x + a, y + b), fill=c); g.rectangle((x, y + 14, x + a, y + 22), fill=k); g.rectangle((x, y + b - 22, x + a, y + b - 14), fill=k)
        for q in (.25, .75): text(x + a * q, y + b / 2, w[t], 44, k, a * .44)
        put(f'can{i}', x, y, a, b)
    for i, (t, c, k) in enumerate((('olives', '#4f6a3c', '#ece2c6'), ('tomato', '#a8392c', '#f1e6cf'), ('coffee', '#6b4128', '#ecdcbc'), ('olives', '#d6cbb0', '#3e5a38'))):
        x, y, a, b = i * 340, 1800, 330, 230; g.rectangle((x, y, x + a, y + b), fill=c); g.rectangle((x, y + 10, x + a, y + 16), fill=k); g.rectangle((x, y + b - 16, x + a, y + b - 10), fill=k)
        for q in (.25, .75):
            text(x + a * q, y + 62, w[t], 44, k, a * .42)
            for j in range(9): cx, cy = x + a * q + (j % 3 - 1) * 26, y + 118 + j // 3 * 30; g.ellipse((cx - 13, cy - 12, cx + 13, cy + 12), fill=['#7d8c3c', '#c4452f', '#3f2618', '#5f6e2c'][i], outline='#2d2a20')
        put(f'tin{i}', x, y, a, b)
    for i, c in enumerate(('#c9c2b2', '#b9b3a6', '#e8e4da', '#2c2a27')): g.rectangle((1700 + i * 80, 0, 1770 + i * 80, 560), fill=c); put(f'flat{i}', 1705 + i * 80, 5, 60, 550)
    lines(1700, 5, 70, 550, '#8d877b', 7); put('edge', 1700, 5, 70, 550)
    im.save(f'{OUT}/prints-{lang}.png'); return R


for l in ('he', 'el'): R = sheet(l)
json.dump(R, open(f'{OUT}/prints.json', 'w')); print('prints', len(R))
