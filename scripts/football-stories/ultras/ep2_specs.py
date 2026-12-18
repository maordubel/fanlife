import json, shutil, sys
from pathlib import Path
from PIL import Image
sys.path.insert(0, '/home/claude/bi')
import gen

M = Path('/home/claude/bi/m2'); C = json.load(open(M / 'credits.json'))
OUT = Path('/home/claude/bi/ep2'); A = OUT / 'assets'; (A / 'fonts').mkdir(parents=True, exist_ok=True)
F = Path('/home/claude/fanlife/public/fonts')
for f in ['anton-latin-400-normal.woff2', 'fira-sans-extra-condensed-greek-900-normal.woff2', 'courier-prime-latin-700-normal.woff2', 'archivo-latin-800-normal.woff2']:
    shutil.copy(F / f, A / 'fonts' / f)
shutil.copy('/home/claude/bi/hf/assets/gsap.min.js', A); shutil.copy('/home/claude/fanlife/public/brand/fanlife/logo-192.png', A / 'logo.png')
for c in []:
    shutil.copy(f'/home/claude/fanlife/public/universe-crests/{c}.png', A / f'{c}.png')


def P(i):
    x = C[i]; name = f'p{i}.jpg'
    im = Image.open(M / x['file']).convert('RGB'); im.thumbnail((2300, 2300)); im.save(A / name, quality=87)
    lic = x['license']; au = x['author'].split('\n')[0].replace('Unknown authorUnknown author', 'Unknown author')[:40]
    yr = x['date'][:4] if x['date'][:4].isdigit() else ''
    return name, f'Photo: {au}{" · " + yr if yr else ""} · {lic} · Wikimedia Commons'


def ph(i, **k):
    n, cr = P(i); d = {'type': 'photo', 'img': n, 'credit': cr}; d.update(k); return d


T = lambda s, size=150, col='inherit', extra='': (f'<div class="stencil" style="font-size:{size}px;color:{col};{extra}">{s}</div>')
K = lambda s, col='var(--red)': f'<div class="kick" style="color:{col}">{s}</div>'
TW = lambda s, size=40: f'<div style="font-family:Courier;font-size:{size}px;line-height:1.3">{s}</div>'
cam = lambda city, z, dx=0, dy=0: (gen.MAP['cities'][city][0] + dx, gen.MAP['cities'][city][1] + dy, z)


S = {
 'open_date': {'type': 'paper', 'align': 'center', 'pad': '250px 100px', 'rows': [(K('MILANO · CURVA SUD'), 0, ''), (T('17 · 11 · 2005', 330, 'var(--ink)'), 0, ''), (T('37 YEARS. GONE.', 100, 'var(--red)'), 1, '')]},
 'open_why': ph(7, kb='in', bw=True, title='NO RAID.<br>NO CLUB.', kicker='SO WHAT KILLED THE FOSSA?', size=160, stamp='A BANNER', stamp_line=1, stamppos='right:140px;bottom:260px'),
 'open_code': ph(3, kb='left', title='THE CODE', kicker='UNWRITTEN · KNOWN BY ALL', size=220),
 'title': {'type': 'paper', 'dark': True, 'img': P(6)[0], 'imgop': .35, 'align': 'center', 'pad': '230px 100px', 'rows': [(K('THE FANLIFE GAZETTE · ULTRAS · EP. 02', 'var(--gold)'), 0, ''), (T('THE CODE', 260), 0, ''), (TW('Rules nobody prints. Everybody knows.', 36), 0, 'color:#ccc')]},
 'ch1': {'type': 'chapter', 'n': '01', 'title': 'THE BANNER', 'local': 'LO STRISCIONE', 'img': P(15)[0], 'credit': P(15)[1]},
 'banner_is': ph(19, kb='in', title='THE FLAG OF<br>A SMALL NATION', kicker='ON THE FENCE BEFORE KICK-OFF', size=140),
 'banner_lose': ph(22, kb='right', title='DEFEND IT', kicker='RULE NO. 1', size=200, stamp='THEY TAKE IT = THEY TAKE YOUR NAME', stamp_line=1, stamppos='left:120px;bottom:250px'),
 'trophy': {'type': 'paper', 'dark': True, 'img': P(35)[0], 'imgop': .3, 'align': 'center', 'pad': '230px 80px', 'rows': [(K('STOLEN BANNERS ARE NEVER BURNED IN PRIVATE', 'var(--gold)'), 0, ''), (T('UPSIDE DOWN', 230, 'var(--paper)', 'display:inline-block;transform:rotate(180deg)'), 1, ''), (TW('Hung in the rival end. Sometimes years later.', 38), 1, 'color:#ddd')]},
 'milan05': ph(17, kb='in', title='MILAN – JUVENTUS', kicker='29 OCTOBER 2005 · SAN SIRO', size=150, stamp='2 BANNERS TAKEN', stamp_line=1, stamppos='right:120px;bottom:260px'),
 'digos': ph(59, kb='in', bw=True, title='DIGOS', kicker='THE ACCUSATION', size=230, gr='ASKING THE POLICE FOR THE BANNERS BACK'),
 'rule2': {'type': 'paper', 'rows': [(K('THE LINE YOU NEVER CROSS'), 0, ''), (T('LOSE A FIGHT. OK.', 130, 'var(--ink)'), 1, ''), (T('LOSE A BANNER. OK.', 130, 'var(--ink)'), 1, ''), (T('CALL THE POLICE. NEVER.', 130, 'var(--red)'), 2, '')]},
 'end05': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '240px 80px', 'rows': [(K('CURVA SUD · MILANO', 'var(--gold)'), 0, ''), (T('FOSSA DEI LEONI', 190, 'var(--paper)', 'background:repeating-linear-gradient(90deg,#C8102E 0 120px,#141414 120px 240px);padding:20px 40px;display:inline-block'), 0, ''), (T('1968 – 2005', 150, 'var(--paper)'), 1, 'margin-top:20px')]},
 'after05': ph(2, kb='left', title='GROUPS END.<br>THE CURVE DOESN’T.', kicker='SIX WEEKS LATER · NEW NAME · SAME CONCRETE', size=140),
 'ch2': {'type': 'chapter', 'n': '02', 'title': 'NOT HOOLIGANS', 'local': 'ULTRAS ≠ CASUALS', 'img': P(60)[0], 'credit': P(60)[1]},
 'casuals': ph(62, kb='in', bw=True, title='CASUALS', kicker='ENGLAND · THE 1980s', size=200, gr='NO SCARVES · NO COLOURS · DRESSED FOR THE STREET'),
 'ultras_are': ph(28, kb='right', title='COLOURS ON', kicker='ULTRAS · 90 MINUTES · WIN OR LOSE', size=200),
 'violence': ph(60, kb='in', bw=True, title='WE WON’T<br>PRETEND', kicker='SOMETIMES IT GETS VIOLENT', size=150, stamp='THE MAIN EVENT = THE 90', stamp_line=1, stamppos='right:120px;bottom:250px'),
 'ch3': {'type': 'chapter', 'n': '03', 'title': 'THE MACHINE', 'local': 'LA MENTALITÀ', 'img': P(24)[0], 'credit': P(24)[1]},
 'cost': ph(30, kb='in', title='WEEKS OF WORK', kicker='PAINT · SHEETS · FLAGS · SLEEPLESS NIGHTS', size=170, stamp='€10,000s', stamp_line=1, stamppos='right:120px;bottom:250px'),
 'money': {'type': 'paper', 'img': P(27)[0], 'imgop': .2, 'rows': [(K('NEVER THE CLUB’S MONEY'), 0, ''), (T('SCARVES', 130, 'var(--ink)'), 1, ''), (T('STICKERS', 130, 'var(--red)'), 1, ''), (T('FANZINES', 130, 'var(--ink)'), 1, ''), (T('A BUCKET AT THE GATE', 110, 'var(--red)'), 1, '')]},
 'capo': ph(36, kb='left', title='THE CAPO', kicker='BACK TO THE PITCH · 90 MINUTES', size=210, gr='HE CONDUCTS FIVE THOUSAND PEOPLE'),
 'mentalita': {'type': 'paper', 'dark': True, 'rows': [(K('MENTALITÀ', 'var(--gold)'), 0, ''), (T('1 · SUPPORT FOR 90', 110), 1, ''), (T('2 · INDEPENDENCE', 110), 1, ''), (T('3 · DEFEND THE BANNER', 110, 'var(--gold)'), 1, ''), (T('4 · EVERY AWAY DAY', 110), 1, '')]},
 'ch4': {'type': 'chapter', 'n': '04', 'title': 'THE SHADOW', 'local': 'DOPPIA CURVA', 'img': P(13)[0], 'credit': P(13)[1]},
 'shadow': ph(12, kb='in', bw=True, title='LET’S KEEP<br>IT REAL', kicker='LOYAL PEOPLE · UNCOUNTED CASH', size=150),
 'doppia': ph(14, kb='in', title='DOPPIA CURVA', kicker='MILANO · 30 SEPTEMBER 2024', size=170, stamp='19 ARRESTED', stamp_line=1, stamppos='right:120px;bottom:250px'),
 'charges': {'type': 'paper', 'img': P(16)[0], 'imgop': .2, 'rows': [(K('THE CHARGES · SAN SIRO'), 0, ''), (T('EXTORTION', 130, 'var(--red)'), 0, ''), (T('ASSAULTS', 130, 'var(--ink)'), 0, ''), (T('TICKETS · PARKING', 120, 'var(--ink)'), 0, ''), (TW('Curva Nord and Curva Sud — accused of splitting the business.', 38), 1, '')]},
 'line': ph(16, kb='right', title='PRIDE<br>OR BUSINESS?', kicker='THE LINE IS THIN', size=170),
 'close': ph(4, kb='in', title='THE CODE', kicker='90 MINUTES · OWN MONEY · OWN BANNER', size=220),
 'never': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '300px 80px', 'rows': [(T('NEVER CALL THE POLICE<br>ON YOUR OWN WAR', 130), 0, ''), (TW('The Fossa broke it once. It cost them 37 years.', 40), 1, 'color:var(--gold);margin-top:30px')]},
 'cta': {'type': 'grid', 'tiles': [{'img': P(6)[0], 'label': 'CURVA SUD', 'fs': 90}, {'img': P(13)[0], 'label': 'CURVA NORD', 'fs': 90}, {'img': P(30)[0], 'label': 'VIRAGE NORD', 'fs': 90}, {'img': P(24)[0], 'label': 'YOUR CURVE?', 'fs': 90}], 'credit': 'Photos: Wikimedia Commons (see description)'},
}

META = {'series_tag': 'ULTRAS EP.02', 'overlays': [
  {'at': 'end05', 'kind': 'link', 'offset': 3.0, 'dur': 7, 'kicker': 'MISSED EP.01? ▶ ON THE CHANNEL', 'title': 'ULTRAS EP.01 · SPLIT 1950', 'text': 'The first ultras weren’t Italian. Watch where it started.'},
  {'at': 'ultras_are', 'kind': 'sub', 'offset': 2.0, 'dur': 7, 'text': 'ULTRAS · new episode every night 21:00 Athens'},
  {'at': 'mentalita', 'kind': 'link', 'offset': 2.0, 'dur': 8, 'kicker': 'FANLIFE.DUBELTEAM.COM', 'title': 'YOUR CLUB’S ARCHIVE', 'text': 'Every match · every kit · every legend of your curve.'},
  {'at': 'cta', 'kind': 'link', 'offset': 1.0, 'dur': 10, 'kicker': 'FROM OUR FILES ▶ WATCH NOW', 'title': 'CLASSIFIED 02 · MAKSIMIR 1990', 'text': 'The match that never kicked off. Our full film is on the channel.'},
]}

if __name__ == '__main__':
    total = gen.build('/home/claude/bi/ep2_cues.json', S, OUT, '/home/claude/bi/vo_ep2.wav', '/home/claude/bi/hf/assets/music.mp3', META)
    print(total)
