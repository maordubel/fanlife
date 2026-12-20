import sys
sys.path.insert(0, '/home/claude/bi')
import gen
from spec_kit import setup, P as _P, crest, T, K, TW

OUT = '/home/claude/bi/pao'
A = setup(OUT)
P = lambda src, i=None: _P(A, src, i)
PAO = crest(A, 'panathinaikos-fc'); OLY = crest(A, 'olympiacos-piraeus')
ACT = P('url:pao_A01'); CUP = P('url:pao_A02')
def C(slot, name):
    import json
    cr = json.load(open('/home/claude/bi/m9/credits.json'))
    i = next(k for k, x in enumerate(cr) if x['file'].endswith(name))
    return P('m9', i)
OAKA = P('m10', 63); OAKA2 = P('m10', 64); OLD = C('pao', '_-_1935.jpg'); G7 = C('pao', 'Gate7_against_panathinaikos.jpg')
CR = lambda f, s=260: f'<img class="cr" src="assets/{f}" style="width:{s}px;height:{s}px;object-fit:contain;margin:0 40px;filter:drop-shadow(0 8px 0 rgba(0,0,0,.6))">'
G = '#0B7A3B'


def ph(img, **k):
    d = {'type': 'photo', 'img': img[0], 'credit': img[1]}; d.update(k); return d


def SC(n, line=-1, sub='', **k):
    d = {'type': 'score', 'img': ACT[0], 'kicker': 'GREEK CUP FINAL · OLYMPIC STADIUM · 28.05.1986', 'a': 'PANATHINAIKOS', 'b': 'OLYMPIACOS', 'ca': PAO, 'cb': OLY, 'score': f'{n}–0', 'sub': sub, 'line': line, 'credit': ACT[1]}
    d.update(k); return d


S = {
 'open_clock': {'type': 'clock', 'vals': ['GOALS', '4', '3', '2'], 'kicker': 'ATHENS · 28 MAY 1986 · GOALS, COUNTED DOWN', 'stamp': 'PENALTY SAVED', 'img': ACT[0], 'imgop': .38, 'stopat': .25, 'credit': ACT[1]},
 'open_stop': ph(ACT, kb='in', title='SAVED.', kicker='THE GOAL THAT SHOULD NEVER HAVE HAPPENED', size=260, stamp='ATHENS STILL TALKS ABOUT IT', stamp_line=1, stamppos='right:90px;bottom:250px'),
 'open_q': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '210px 60px', 'rows': [(K('THE QUESTION', 'var(--gold)'), 0, ''), (T('A WHOLE CITY’S JOY<br>IN FOUR NUMBERS?', 130), 0, ''), (T('04 · 03 · 02 · ?', 150, 'var(--gold)'), 1, 'margin-top:50px')]},
 'title': {'type': 'paper', 'dark': True, 'img': OAKA[0], 'imgop': .35, 'align': 'center', 'pad': '230px 100px', 'rows': [(K('FANLIFE · FOOTBALL STORIES · CUP FINALS', 'var(--gold)'), 0, ''), (T('THE DAY ATHENS<br>TURNED GREEN', 200), 0, ''), (TW('Greek Cup final · 28 May 1986', 38), 0, 'color:#ccc')], 'credit': OAKA[1]},
 'date': ph(OAKA, kb='left', bw=True, title='28.05.1986', kicker='A WEDNESDAY · OLYMPIC STADIUM · ATHENS', size=220, stamp='GREEK CUP FINAL', stamp_line=0, stamppos='right:110px;bottom:250px'),
 'rivals': {'type': 'paper', 'dark': True, 'img': OLD[0], 'imgop': .25, 'align': 'center', 'pad': '160px 60px', 'rows': [(K('ATHENS v PIRAEUS · GREEN v RED', 'var(--gold)'), 0, ''), (f'<div style="display:flex;justify-content:center;align-items:center">{CR(PAO)}<span class="stencil" style="font-size:120px">v</span>{CR(OLY)}</div>', 0, 'margin:30px 0'), (T('THE ETERNAL ENEMIES', 150), 1, '')], 'credit': OLD[1] + ' · the two clubs in 1935'},
 'double': {'type': 'paper', 'rows': [(K('1985–86 · ALREADY CHAMPIONS', 'var(--red)'), 0, ''), (T('THE DOUBLE?', 230, 'var(--ink)'), 0, ''), (T('SEMI: AEK 3–4 PAO', 120, 'var(--red)'), 1, 'margin-top:20px'), (TW('Saravakos scores the goal that sends them through.', 40), 1, 'color:var(--ink)')]},
 'crowd': ph(ACT, kb='up', pos='50% 0%', title='72,948', kicker='HOME GROUND OF BOTH CLUBS THAT SEASON', size=280, stamp='NOBODY IS NEUTRAL', stamp_line=1, stamppos='right:110px;bottom:250px'),
 'ch4': {'type': 'chapter', 'n': '04', 'title': 'VLACHOS', 'local': "24'", 'img': ACT[0], 'credit': ACT[1]},
 'g1': SC(1, 0, "24' · VANGELIS VLACHOS"),
 'ht': {'type': 'paper', 'dark': True, 'img': OAKA2[0], 'imgop': .22, 'align': 'center', 'pad': '230px 60px', 'rows': [(K('HALF-TIME', 'var(--gold)'), 0, ''), (T('1–0', 300), 0, ''), (TW('So close you can touch it. So far you can’t.', 44), 1, 'color:#ddd')], 'credit': OAKA2[1]},
 'ch3': {'type': 'chapter', 'n': '03', 'title': 'DIMOPOULOS', 'local': '7 MINUTES AFTER THE RESTART', 'img': ACT[0], 'credit': ACT[1]},
 'g2': SC(2, 0, 'CHRISTOS DIMOPOULOS'),
 'halfway': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '260px 60px', 'rows': [(K('COUNTDOWN · TWO LEFT', 'var(--gold)'), 0, ''), (T('04 · 03 · <span style="color:var(--gold)">02 · ?</span>', 170), 0, ''), (T('THE MAN OF THE NIGHT IS COMING', 90), 1, 'margin-top:40px')]},
 'ch2': {'type': 'chapter', 'n': '02', 'title': 'SARAVAKOS', 'local': '5 MINUTES LATER', 'img': ACT[0], 'credit': ACT[1]},
 'g3': SC(3, 0, 'DIMITRIS SARAVAKOS · THE LITTLE GIANT'),
 'ch1': {'type': 'chapter', 'n': '01', 'title': 'THE REBOUND', 'local': 'THE ONE ATHENS REMEMBERS', 'img': ACT[0], 'credit': ACT[1]},
 'pen': {'type': 'paper', 'rows': [(K('PENALTY · PANATHINAIKOS'), 0, ''), (T('SARAVAKOS<br>STEPS UP', 200, 'var(--ink)'), 0, ''), (T('SAVED.', 260, 'var(--red)'), 1, 'margin-top:10px')]},
 'rebound': ph(ACT, kb='in', bw=True, title='THE REBOUND', kicker='FOR ONE SECOND, IT’S GONE', size=200, stamp='HE GETS THERE FIRST', stamp_line=1, stamppos='right:110px;bottom:250px'),
 'four': SC(4, 1, 'THE BIGGEST CUP-FINAL WIN BETWEEN THE ETERNAL ENEMIES', scfs=360),
 'ninth': ph(CUP, kb='in', title='CUP No.9', kicker='LEAGUE + CUP · THE DOUBLE', size=230, stamp='1985–86', stamp_line=1, stamppos='right:110px;bottom:250px', pos='50% 25%'),
 'remains': {'type': 'paper', 'img': OAKA2[0], 'imgop': .16, 'rows': [(K('WHAT REMAINS'), 0, ''), (T('THE STADIUM EMPTIES.', 130, 'var(--ink)'), 0, ''), (T('THE PAPERS GO YELLOW.', 130, 'var(--ink)'), 0, ''), (T('THE WALK HOME STAYS.', 130, 'var(--red)'), 1, '')], 'credit': OAKA2[1]},
 'bookend': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '230px 60px', 'rows': [(T('04 · 03 · 02 · <span style="color:var(--gold)">01</span>', 200), 0, ''), (TW('Football is ninety minutes. Being a supporter is a lifetime.', 46), 1, 'color:#ddd;margin-top:30px')]},
 'cta': {'type': 'paper', 'dark': True, 'img': CUP[0], 'imgop': .2, 'align': 'center', 'pad': '220px 60px', 'rows': [(K('FANLIFE · FOOTBALL STORIES', 'var(--gold)'), 0, ''), (T('SUBSCRIBE', 200), 0, ''), (T('WHICH FINAL DOES YOUR<br>FAMILY STILL TALK ABOUT?', 90, 'var(--gold)'), 0, 'margin-top:30px')], 'credit': CUP[1]},
}

META = {'series_tag': 'CUP FINALS · ATHENS 1986', 'accent': G, 'gold': '#9FE0B8',
 'root': ':root{--paper:#F4ECD8;--ink:#141414;--red:#0B7A3B;',
 'countdown': {'label': '4 GOALS, COUNTED DOWN', 'n': 4, 'at': {4: 'ch4', 3: 'ch3', 2: 'ch2', 1: 'ch1'}},
 'overlays': [
  {'at': 'g1', 'kind': 'sub', 'offset': 4.5, 'dur': 7, 'text': 'FanLife · Football Stories · the nights a city never forgets'},
  {'at': 'remains', 'kind': 'link', 'offset': 1.0, 'dur': 8, 'kicker': 'FANLIFE.DUBELTEAM.COM', 'title': 'PANATHINAIKOS ARCHIVE', 'text': 'Every final · every kit · every legend.'},
 ]}

if __name__ == '__main__':
    print(gen.build('/home/claude/bi/pao_cues.json', S, OUT, '/home/claude/bi/vo_pao.wav', '/home/claude/bi/hf/assets/music.mp3', META))
