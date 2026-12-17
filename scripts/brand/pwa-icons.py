"""The two installable apps' icons (owner, 17.12.2026: "a smart PWA for FAN LIFE and a separate one for LIFE").
Cut from the owner's own marks (rule 122): LIFE's wordmark on the ink, FAN LIFE's roundel on the sheet. The maskable
icons keep the mark inside the 80% safe circle a launcher may crop to. Colours are BRAND's (lib/brand.ts)."""
from PIL import Image
INK, SHEET = (0x15, 0x12, 0x0E), (0xF0, 0xE8, 0xD4)

def square(mark, bg, size, share):
    im = Image.new('RGB', (size, size), bg)
    m = Image.open(mark).convert('RGBA'); w = int(size * share); h = int(m.height * w / m.width)
    if h > size * share: h = int(size * share); w = int(m.width * h / m.height)
    m = m.resize((w, h), Image.LANCZOS); im.paste(m, ((size - w) // 2, (size - h) // 2), m)
    return im

L = 'public/brand/life/life-logo.png'
for s in (180, 192, 512): square(L, INK, s, 0.82).save(f'public/brand/life/app-{s}.png', optimize=False)
square(L, INK, 512, 0.62).save('public/brand/life/app-maskable-512.png')
F = 'public/brand/fanlife/logo-512.png'
square(F, SHEET, 512, 0.72).save('public/brand/fanlife/app-maskable-512.png')
print('ok')
