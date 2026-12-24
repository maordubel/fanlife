"""THE ALBUM — painted portraits for men with no free photograph (owner, 22.11.2026).

The structure is ours: the drawn figure (his measured traits — skin, hair colour and length, curls, beard, moustache —
or his era's usual look, and his club's measured shirt of his years) is rendered and handed to an open image model
(RealVisXL (SDXL), OpenRAIL++-M, commercial use allowed; SDXL-Lightning for 8 steps; a face pass; CPU, free in GitHub
Actions) as the starting picture. The model paints it in the album's style; the club's real shirt is laid back over
it, and the same paint filter as the photographs finishes it. Seeded by his person id: the same man, the same face,
every run. The face is NOT his likeness — the back of the sticker says so.

Usage: python3 scripts/album/faces.py [--club <id>] [--ids club:slot,...] [--limit N] [--redo] [--sheet out.png]
"""
import argparse, base64, hashlib, io, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import stickers as S  # noqa: E402
import paint as PNT  # noqa: E402

ROOT = S.ROOT
OUT = S.FACES_DIR
MODEL = 'SG161222/RealVisXL_V5.0'  # a realism-tuned SDXL (owner 23.11: the base model's faces were ugly); OpenRAIL++-M, commercial use allowed
LIGHTNING = ('ByteDance/SDXL-Lightning', 'sdxl_lightning_8step_lora.safetensors')  # 8 good steps on a CPU; OpenRAIL++-M
SIDE = 768
SKIN_WORDS = ['very fair', 'fair', 'light olive', 'olive', 'tanned', 'brown', 'dark brown']
HAIR_WORDS = {'black': 'black', 'dark': 'dark brown', 'brown': 'brown', 'light': 'light brown', 'blond': 'blond', 'red': 'ginger', 'grey': 'grey', 'white': 'white'}
STYLE = ('detailed realistic portrait painting, natural skin texture, sharp eyes, oil paint brushwork, bold black ink contour, '
         'warm saturated colours, head and shoulders, front view, plain light background')
NEG = ('cartoon, chibi, anime, flat vector, simple face, photo, blurry, deformed face, asymmetric eyes, extra eyes, text, letters, '
       'watermark, logo, border, frame, oval frame, vignette, close-up, cropped head, hat, cap, headband, glasses, woman, child')
HEAD = 0.66  # the painted crop: this share of the window's width around the face — the face a third of the model's canvas


COLOURS = {'red': (200, 30, 40), 'dark red': (140, 20, 30), 'green': (20, 130, 60), 'white': (240, 240, 240), 'black': (20, 20, 20),
           'blue': (30, 70, 170), 'navy blue': (20, 30, 80), 'sky blue': (110, 170, 220), 'yellow': (240, 200, 30),
           'gold': (200, 160, 60), 'brown': (110, 60, 30), 'orange': (240, 120, 30), 'maroon': (110, 20, 40), 'grey': (130, 130, 130)}


def colour_name(hex_):
    r, g, b = int(hex_[1:3], 16), int(hex_[3:5], 16), int(hex_[5:7], 16)
    return min(COLOURS, key=lambda k: sum((u - v) ** 2 for u, v in zip(COLOURS[k], (r, g, b))))


# a stranger must still look like ONE man, not the album's stock face: features drawn from his person id (the same man every
# run), hair cut to his decade. Never his likeness — the back of the sticker says so — but never a clone of the next slot.
FACE = ['oval face', 'square jaw', 'long narrow face', 'round face', 'high cheekbones and an angular face', 'broad face', 'heart-shaped face', 'strong chin']
NOSE = ['straight nose', 'aquiline nose', 'broad nose', 'small nose', 'crooked boxer nose', 'long nose', 'snub nose']
EYES = ['deep-set eyes', 'wide-set eyes', 'hooded eyes', 'narrow eyes', 'large eyes', 'heavy-lidded eyes', 'almond eyes']
BROWS = ['thick eyebrows', 'thin eyebrows', 'arched eyebrows', 'heavy straight eyebrows', 'bushy eyebrows']
MARK = ['', 'cleft chin', 'prominent ears', 'light freckles', 'weathered skin', 'dimpled chin', 'a small scar on the eyebrow', 'thin lips', 'full lips', 'a heavy brow']
LOOK = ['serious expression', 'slight smile', 'confident half smile', 'determined look', 'calm look', 'proud look']
DECADE = {1880: ['centre-parted short hair', 'short slicked hair'], 1900: ['centre-parted short hair', 'short back and sides with a side parting'],
          1910: ['centre-parted slicked hair', 'short back and sides'], 1920: ['slicked-back hair', 'side-parted brilliantined hair'],
          1930: ['slicked-back side parting', 'short wavy side-parted hair'], 1940: ['side-parted combed hair', 'wavy combed-back hair'],
          1950: ['short side parting', 'a small quiff', 'short wavy hair'], 1960: ['short combed fringe', 'neat side parting', 'mod haircut'],
          1970: ['long shaggy hair with sideburns', 'curly permed hair', 'collar-length hair with a centre parting'],
          1980: ['a mullet', 'permed curly hair', 'short sides and long back', 'feathered hair'],
          1990: ['curtains with a centre parting', 'short cropped hair', 'a buzz cut', 'slicked-back hair'],
          2000: ['spiky gelled hair', 'a buzz cut', 'short textured hair', 'a faux hawk'],
          2010: ['a skin fade with a quiff', 'an undercut', 'short textured crop', 'a man bun'], 2020: ['a skin fade', 'a textured crop', 'a slick back fade']}


NATION = {'hapoel-tel-aviv': 'Israeli', 'hapoel-petah-tikva': 'Israeli', 'maccabi-haifa': 'Israeli', 'aek-athens': 'Greek',
          'olympiacos': 'Greek', 'panathinaikos': 'Greek', 'celtic': 'Scottish', 'atalanta': 'Italian', 'st-pauli': 'German',
          'al-ahly': 'Egyptian', 'raja-casablanca': 'Moroccan', 'wydad-casablanca': 'Moroccan', 'zrinjski-mostar': 'Herzegovinian'}
BUILD = ['lean face', 'fleshy face', 'bony face', 'full cheeks', 'hollow cheeks', 'thick neck', 'narrow jaw', 'wide jaw']
HAIRLINE = ['', '', 'receding hairline', 'widow\'s peak', 'high forehead', 'low hairline']
# a name only the model hears: the cheapest way to make a diffusion model draw a different person each time
GIVEN = ['Avi', 'Nikos', 'Hamish', 'Marco', 'Jens', 'Karim', 'Ivan', 'Yossi', 'Stelios', 'Callum', 'Paolo', 'Uwe', 'Omar',
         'Ante', 'Moshe', 'Dimitris', 'Fraser', 'Luca', 'Holger', 'Youssef', 'Mario', 'Eli', 'Thanos', 'Ross']
FAMILY = ['Peretz', 'Pappas', 'MacLeod', 'Rossi', 'Bauer', 'Haddad', 'Kovac', 'Levi', 'Nikolaou', 'Grant', 'Bianchi', 'Krause',
          'Mansour', 'Maric', 'Biton', 'Georgiou', 'Reid', 'Conti', 'Vogel', 'Benali', 'Juric', 'Mizrahi', 'Vlachos', 'Boyle']


def pick(pool, seed, k):
    return pool[(seed >> (k * 4)) % len(pool)]


def prompt_of(st, t, shirt='#C81E28', person='', club=''):
    seed = seed_of(person or st.get('person_id', '') or st.get('name', ''))
    si = S.SRC.SKIN.index(t['skin']) if t.get('skin') in S.SRC.SKIN else 3
    told = st.get('tone') is not None   # a reviewer said what his skin is (content/manual/album-life-looks.json): no guess on top
    if not t.get('measured') and not told:   # an era's default tone, not his: a step lighter or darker so the page is not one face
        si = max(0, min(len(SKIN_WORDS) - 1, si + seed % 3 - 1))
    skin = SKIN_WORDS[min(si, len(SKIN_WORDS) - 1)]
    hair = HAIR_WORDS.get(t.get('hairName'), 'dark brown')
    yr = st.get('from') or st.get('to')
    dec = max(1880, min(2020, (yr or 1990) // 10 * 10))
    ln = t.get('length', 'short')
    cut = pick(DECADE[max(k for k in DECADE if k <= dec)], seed, 0)
    hair_txt = 'bald head' if ln == 'bald' else (f"{'curly ' if t.get('curly') else ''}{ln} {hair} hair" if t.get('measured') else f'{hair} hair, {cut}')
    if t.get('beard'):
        face = ', full beard'
    elif t.get('moustache'):
        face = ', moustache'
    elif not t.get('measured') and dec >= 2000 and seed % 3 == 0:
        face = ', short stubble'
    else:
        face = ', clean shaven'
    feats = ', '.join(x for x in (pick(FACE, seed, 1), pick(NOSE, seed, 2), pick(EYES, seed, 3), pick(BROWS, seed, 4), pick(MARK, seed, 5), pick(LOOK, seed, 6)) if x)
    age = 20 + (seed >> 27) % 15
    h2 = int(hashlib.sha256(('b' + str(seed)).encode()).hexdigest()[:12], 16)
    feats += ', ' + pick(BUILD, h2, 0) + (', ' + pick(HAIRLINE, h2, 1) if age > 26 and pick(HAIRLINE, h2, 1) else '')
    who = f"{pick(GIVEN, h2, 2)} {pick(FAMILY, h2, 3)}"
    nat = st.get('nation') or NATION.get(club, '')
    era = f', {dec}s photograph look' if yr else ''
    if told:   # the model hears the first words best (the prompt is longer than it reads): his country and his skin come first
        skin = {5: 'brown', 6: 'very dark brown'}.get(si, skin)
        man = f"Black {nat} man" if si >= 5 else f'{nat} man'
        return f'portrait of a {man} with {skin} skin, {age} years old, footballer, {feats}, {hair_txt}{face}{era}, plain {colour_name(shirt)} football shirt, {STYLE}'
    return f'portrait of {who}, a {age} year old {nat} footballer, {feats}, {hair_txt}{face}, {skin} skin{era}, plain {colour_name(shirt)} football shirt, {STYLE}'


def render(pg, st, t, head_on=True, crop=False):
    """the drawn figure (or its shirt only) as a square RGBA picture: the window and its margin, or the head crop"""
    from PIL import Image
    x, y, w, h = S.WIN
    pad = S.FIG_PAD
    g = S.drawn_figure(st, x, y, w, h, t, head_on=head_on).replace('style="filter:drop-shadow(5px 4px 0 rgb(0 0 0 / .28))"', '')
    vx, vy, side = box(crop)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{SIDE}" height="{SIDE}" viewBox="{vx} {vy} {side} {side}">{g}</svg>'
    pg.set_viewport_size({'width': SIDE, 'height': SIDE})
    pg.set_content(f'<html><style>body{{margin:0;background:transparent}} svg{{display:block}}</style><body>{svg}</body></html>')
    pg.wait_for_timeout(120)
    return Image.open(io.BytesIO(pg.locator('body > svg').screenshot(omit_background=True))).convert('RGBA')


def box(crop):
    """(x, y, side) of the square in sticker units: the whole window with its margin, or the head crop"""
    x, y, w, h = S.WIN
    if crop:
        side = w * HEAD
        return x + w / 2 - side / 2, y + h * S.EYE_Y - side * .46, side
    side = max(w, h) + 2 * S.FIG_PAD
    return x + w / 2 - side / 2, y + h / 2 - side / 2, side


def face_pass(refine, img, f, prompt, seed, steps):
    """paint the face again at full size (eyes, skin, hair), then blend it back with a soft edge"""
    import torch
    from PIL import Image, ImageDraw, ImageFilter
    x, y, w, h = f
    cx, cy, side = x + w / 2, y + h / 2, int(w * 2.0)
    box = (int(max(0, cx - side / 2)), int(max(0, cy - side / 2)), int(min(SIDE, cx + side / 2)), int(min(SIDE, cy + side / 2)))
    crop = img.crop(box).resize((SIDE, SIDE), Image.LANCZOS)
    g = torch.Generator().manual_seed(seed + 99)
    done = refine(prompt=prompt, image=crop, strength=0.35, num_inference_steps=steps, guidance_scale=0, generator=g).images[0]
    done = done.resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS)
    m = Image.new('L', done.size, 0)
    ImageDraw.Draw(m).ellipse((done.width * .08, done.height * .05, done.width * .92, done.height * .97), fill=255)
    out = img.copy()
    out.paste(done, box[:2], m.filter(ImageFilter.GaussianBlur(done.width * .06)))
    return out


def painter():
    """the open painter (RealVisXL + Lightning) and its closer second pass, on the CPU"""
    import torch
    from diffusers import StableDiffusionXLPipeline, StableDiffusionXLImg2ImgPipeline, EulerDiscreteScheduler
    from huggingface_hub import hf_hub_download
    pipe = StableDiffusionXLPipeline.from_pretrained(MODEL, torch_dtype=torch.float32, use_safetensors=True)
    pipe.scheduler = EulerDiscreteScheduler.from_config(pipe.scheduler.config, timestep_spacing='trailing')
    pipe.load_lora_weights(hf_hub_download(*LIGHTNING))
    pipe.fuse_lora()
    pipe.set_progress_bar_config(disable=True)
    pipe.enable_attention_slicing()
    pipe.vae.enable_slicing()
    refine = StableDiffusionXLImg2ImgPipeline(**pipe.components)  # the face pass: the same painter, closer
    refine.set_progress_bar_config(disable=True)
    torch.set_num_threads(max(1, torch.get_num_threads()))
    return pipe, refine


def portrait_of(pipe, refine, st, t, shirt, club, steps=8, sid='', first=0):
    """one man's painted portrait, or None when no try gave a clear face. Seeded by his person id (`first` moves the
    seed on when a reviewer sent the last one back)"""
    import gc
    import torch
    prompt = prompt_of(st, t, shirt, st['person_id'], club)
    fig = best = None
    for k in range(first, first + 6):  # a painting the press cannot use (no clear face, a close-up, a crowd) is painted again
        g = torch.Generator().manual_seed(seed_of(st['person_id']) + k)
        cand = pipe(prompt=prompt, width=SIDE, height=SIDE, num_inference_steps=steps, guidance_scale=0, generator=g).images[0]
        f = S.face_of(cand)
        if f and 0.12 * SIDE <= f[2] <= 0.5 * SIDE and f[1] + f[3] < 0.86 * SIDE:  # a clear face, head and shoulders
            fig = cand
            break
        if f and best is None and f[2] >= 0.08 * SIDE:
            best = cand
        print(sid, 'repaint', k + 1, flush=True)
    fig = fig or best
    if fig is None or S.face_of(fig) is None:
        return None
    fig = face_pass(refine, fig, S.face_of(fig), prompt, seed_of(st['person_id']), steps)
    gc.collect()
    return fig


def seed_of(person_id):
    return int(hashlib.sha256(person_id.encode()).hexdigest()[:8], 16)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--club')
    ap.add_argument('--ids')
    ap.add_argument('--limit', type=int, default=999)
    ap.add_argument('--redo', action='store_true')
    ap.add_argument('--strength', type=float, default=0.78)
    ap.add_argument('--steps', type=int, default=8)
    ap.add_argument('--sheet')
    a = ap.parse_args()
    from PIL import Image
    from playwright.sync_api import sync_playwright

    edition = json.loads((ROOT / 'content/generated/album-edition-1.json').read_text())
    clubs = json.loads((ROOT / 'content/generated/album-clubs.json').read_text())
    ledger = json.loads(S.LEDGER.read_text())['stickers']
    pipe, refine = painter()
    want = set(a.ids.split(',')) if a.ids else None
    made, sheet = 0, []
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        pg = br.new_page(viewport={'width': SIDE, 'height': SIDE})
        for club, rows in edition['wings'].items():
            if a.club and club != a.club:
                continue
            for st in rows:
                sid = f'{club}:{st["slot"]}'
                if want and sid not in want:
                    continue
                if made >= a.limit:
                    break
                led = ledger.get(sid) or {}
                if led.get('status') == 'photo':
                    continue  # he has his own photograph: never a painted stranger
                out = OUT / club / f'{st["slot"]}.webp'
                if out.exists() and not a.redo:
                    continue
                t = led.get('traits') or S.SRC.era_default(st.get('from'))
                fig = portrait_of(pipe, refine, st, t, clubs[club]['primary'], club, a.steps, sid)
                if fig is None:
                    continue
                out.parent.mkdir(parents=True, exist_ok=True)
                fig.save(out, 'WEBP', quality=88, method=6)
                made += 1
                sheet.append(fig.convert('RGBA'))
                print(sid, 'painted', st['name'], flush=True)
        br.close()
    if a.sheet and sheet:
        cols = min(6, len(sheet))
        rows_ = (len(sheet) + cols - 1) // cols
        W = Image.new('RGBA', (cols * SIDE, rows_ * SIDE), (40, 40, 40, 255))
        for i, f in enumerate(sheet):
            W.alpha_composite(f, ((i % cols) * SIDE, (i // cols) * SIDE))
        W.convert('RGB').save(a.sheet, quality=90)
    print(f'album:faces — {made} painted now')


if __name__ == '__main__':
    main()
