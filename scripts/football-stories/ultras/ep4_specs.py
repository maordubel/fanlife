import sys
sys.path.insert(0, '/home/claude/bi')
import gen
from spec_kit import setup, P as _P, crest, T, K, TW, CD

OUT = '/home/claude/bi/ep4'
A = setup(OUT)
P = lambda src, i=None: _P(A, src, i)
BJK = crest(A, 'besiktas-jk'); FB = crest(A, 'fenerbahce'); GS = crest(A, 'galatasaray')


def ph(src, i=None, **k):
    n, cr = P(src, i); d = {'type': 'photo', 'img': n, 'credit': cr}; d.update(k); return d


CR = lambda f, s=230: f'<img src="assets/{f}" style="width:{s}px;height:{s}px;object-fit:contain;margin:0 26px;filter:drop-shadow(0 8px 0 rgba(0,0,0,.6))">'

S = {
 'open_clock': {'type': 'clock', 'vals': [18, 17, 16, 13, 11, 10], 'kicker': 'TAHRIR SQUARE · CAIRO · 2011 · DAYS TO GO', 'stamp': 'DAY 9 · STILL 10 TO GO', 'img': P('m5', 3)[0], 'imgop': .4, 'stopat': .55, 'credit': P('m5', 3)[1]},
 'open_stop': ph('m5', 1, kb='in', title='2 FEB 2011', kicker='TAHRIR SQUARE · CAIRO', size=200, stamp='CAMELS. HORSES. AND THE CURVE.', stamp_line=1, stamppos='right:90px;bottom:250px'),
 'open_q': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '210px 60px', 'rows': [(K('THE QUESTION', 'var(--gold)'), 0, ''), (T('HOW DID THE CURVE END UP<br>ON THE BARRICADES?', 120), 0, ''), (CD(0, size=110), 1, 'margin-top:50px')]},
 'title': {'type': 'paper', 'dark': True, 'img': P('m4', 37)[0], 'imgop': .35, 'align': 'center', 'pad': '230px 100px', 'rows': [(K('THE FANLIFE GAZETTE · ULTRAS · EP. 04', 'var(--gold)'), 0, ''), (T('THE BARRICADES', 230), 0, ''), (TW('Cairo 2011 · Istanbul 2013', 38), 0, 'color:#ccc')]},
 'ch5': {'type': 'chapter', 'n': '05', 'title': 'THE SCHOOL', 'local': 'CAIRO · 2007', 'img': P('m4', 30)[0], 'credit': P('m4', 30)[1]},
 'school': {'type': 'paper', 'dark': True, 'img': P('m4', 34)[0], 'imgop': .3, 'align': 'center', 'pad': '220px 60px', 'rows': [(K('CAIRO · 2007 · TWO GROUPS ARE BORN', 'var(--gold)'), 0, ''), (T('ULTRAS AHLAWY', 150, 'var(--red)'), 0, ''), (TW('AL AHLY', 40), 0, 'color:#ddd'), (T('ULTRAS WHITE KNIGHTS', 140), 0, 'margin-top:20px'), (TW('ZAMALEK · rivals for life', 40), 1, 'color:#ddd')]},
 'police_school': ph('m4', 28, kb='left', title='EVERY MATCH.<br>SAME ENEMY.', kicker='RIOT POLICE · GATES · STANDS', size=150, stamp='4 YEARS OF TRAINING', stamp_line=1, stamppos='right:120px;bottom:250px'),
 'ch4': {'type': 'chapter', 'n': '04', 'title': 'THE SQUARE', 'local': 'MIDAN EL-TAHRIR', 'img': P('m5', 2)[0], 'credit': P('m5', 2)[1]},
 'jan25': ph('m5', 3, kb='in', bw=True, title='FRIDAY OF ANGER', kicker='28 JANUARY 2011', size=170, stamp='THEY FACE THE POLICE EVERY WEEKEND', stamp_line=1, stamppos='left:90px;bottom:250px'),
 'camels': {'type': 'paper', 'img': P('m5', 0)[0], 'imgop': .22, 'rows': [(K('DAY 9 · 2 FEBRUARY 2011'), 0, ''), (T('THE BATTLE<br>OF THE CAMEL', 180, 'var(--ink)'), 0, ''), (T('AHLY + ZAMALEK · SAME SIDE', 100, 'var(--red)'), 1, 'margin-top:20px')]},
 'feb11': ph('m5', 7, kb='in', title='DAY 18', kicker='11 FEBRUARY 2011 · MUBARAK RESIGNS', size=260, stamp='THE CURVE SINGS LOUDEST', stamp_line=1, stamppos='right:120px;bottom:250px'),
 'ch3': {'type': 'chapter', 'n': '03', 'title': 'THE PRICE', 'local': 'PORT SAID · 2012', 'img': P('m8', 11)[0], 'credit': P('m8', 11)[1]},
 'portsaid': {'type': 'paper', 'dark': True, 'img': P('m8', 19)[0], 'imgop': .22, 'align': 'center', 'pad': '210px 60px', 'rows': [(K('1 FEBRUARY 2012 · PORT SAID · AL MASRY – AL AHLY', 'var(--gold)'), 0, ''), (T('74', 420, 'var(--paper)'), 1, ''), (TW('people killed after the final whistle.', 44), 1, 'color:#ddd')]},
 'portsaid2': ph('m5', 13, kb='in', bw=True, title='“THE POLICE<br>STOOD BY”', kicker='THE AHLY ULTRAS · CAIRO, 4 FEB 2012', size=150, stamp='EMPTY STANDS FOR YEARS', stamp_line=1, stamppos='right:110px;bottom:250px'),
 'halfway': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '260px 60px', 'rows': [(K('COUNTDOWN · CAIRO → ISTANBUL', 'var(--gold)'), 0, ''), (CD(2, size=140), 0, ''), (T('TWO STEPS LEFT', 150), 0, 'margin-top:40px')]},
 'ch2': {'type': 'chapter', 'n': '02', 'title': 'THE PARK', 'local': 'GEZİ · TAKSİM · 2013', 'img': P('m4', 41)[0], 'credit': P('m4', 41)[1]},
 'gezi': ph('m4', 37, kb='in', title='GEZI PARK', kicker='ISTANBUL · MAY–JUNE 2013', size=210, stamp='A FEW TENTS → A COUNTRY', stamp_line=1, stamppos='right:110px;bottom:250px'),
 'united': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '170px 60px', 'rows': [(K('SOMETHING ISTANBUL NEVER THOUGHT IT WOULD SEE', 'var(--gold)'), 0, ''), (f'<div style="display:flex;justify-content:center;align-items:center">{CR(BJK)}{CR(FB)}{CR(GS)}</div>', 1, 'margin:30px 0'), (T('ISTANBUL UNITED', 190), 1, '')]},
 'carsi': {'type': 'paper', 'rows': [(K('BEŞİKTAŞ · SINCE 1982'), 0, ''), (T('ÇARŞI', 300, 'var(--ink)'), 0, ''), (TW('Left-wing. Funny. At the front.', 44), 0, 'color:var(--ink);margin-top:50px'), (T('“AGAINST EVERYTHING.”', 130, 'var(--red)'), 0, 'margin-top:20px')]},
 'ch1': {'type': 'chapter', 'n': '01', 'title': 'THE TRIAL', 'local': 'İSTANBUL · 2014–2024', 'img': P('m4', 38)[0], 'credit': P('m4', 38)[1]},
 'trial': {'type': 'paper', 'dark': True, 'img': P('m4', 39)[0], 'imgop': .25, 'rows': [(K('DECEMBER 2014 · 35 ÇARŞI MEMBERS IN COURT', 'var(--gold)'), 0, ''), (T('THE CHARGE:', 140), 1, ''), (T('A COUP.', 300, 'var(--red)'), 1, ''), (TW('Football fans.', 46), 1, 'color:#ddd')]},
 'verdict': {'type': 'paper', 'rows': [(K('THE VERDICTS'), 0, ''), (T('2015 · ACQUITTED', 150, 'var(--ink)'), 0, ''), (T('2021 · OVERTURNED', 150, 'var(--red)'), 1, '')]},
 'final': {'type': 'paper', 'rows': [(K('THE VERDICTS'), 0, ''), (T('2015 · ACQUITTED', 150, 'var(--ink)'), None, 'opacity:.4'), (T('2021 · OVERTURNED', 150, 'var(--red)'), None, 'opacity:.4'), (T('2024 · ACQUITTED', 150, 'var(--ink)'), 0, ''), (T('11 YEARS', 220, 'var(--red)'), 1, 'margin-top:10px')]},
 'close': {'type': 'grid', 'tiles': [{'img': P('m5', 8)[0], 'label': 'CAIRO', 'fs': 120}, {'img': P('m4', 42)[0], 'label': 'ISTANBUL', 'fs': 120}, {'img': P('m4', 32)[0], 'label': 'THE STAND', 'fs': 120, 'line': 1}, {'img': P('m4', 43)[0], 'label': 'THE STREET', 'fs': 120, 'line': 1}], 'credit': 'Photos: Wikimedia Commons (see description)'},
 'bookend': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '230px 60px', 'rows': [(T('18 DAYS · CAIRO', 170), 0, ''), (T('11 YEARS · ISTANBUL', 170, 'var(--gold)'), 0, ''), (TW('Some countdowns never really end.', 46), 1, 'color:#ddd;margin-top:30px')]},
 'cta': {'type': 'paper', 'dark': True, 'img': P('m4', 33)[0], 'imgop': .2, 'align': 'center', 'pad': '200px 60px', 'rows': [(K('NEXT MONDAY · ULTRAS EP.05 · 21:00 ATHENS', 'var(--gold)'), 0, ''), (T('AGAINST<br>MODERN FOOTBALL', 170), 0, ''), (TW('Ticket prices · fan ID cards · a pitch full of tennis balls', 40), 0, 'color:#ddd;margin-top:24px'), (T('HAS YOUR CURVE EVER WALKED OUT?', 80, 'var(--red)'), 1, 'margin-top:30px')], 'credit': P('m4', 33)[1]},
}

META = {'series_tag': 'ULTRAS EP.04',
 'countdown': {'label': '5 STEPS TO THE BARRICADES', 'at': {5: 'ch5', 4: 'ch4', 3: 'ch3', 2: 'ch2', 1: 'ch1'}},
 'overlays': [
  {'at': 'police_school', 'kind': 'link', 'offset': 1.0, 'dur': 7, 'kicker': 'LAST WEEK ▶ ULTRAS EP.03', 'title': 'MAKSIMIR 1990', 'text': 'The match that never kicked off. Watch it on the channel.'},
  {'at': 'camels', 'kind': 'sub', 'offset': 1.5, 'dur': 7, 'text': 'ULTRAS · new episode every Monday · 21:00 Athens'},
  {'at': 'carsi', 'kind': 'link', 'offset': 1.5, 'dur': 8, 'kicker': 'FANLIFE.DUBELTEAM.COM', 'title': 'YOUR CLUB’S ARCHIVE', 'text': 'Every match · every kit · every legend of your curve.'},
 ]}

if __name__ == '__main__':
    print(gen.build('/home/claude/bi/ep4_cues.json', S, OUT, '/home/claude/bi/vo_ep4.wav', '/home/claude/bi/hf/assets/music.mp3', META))
