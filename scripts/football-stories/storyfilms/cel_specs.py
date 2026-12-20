import sys, json
sys.path.insert(0, '/home/claude/bi')
import gen
from spec_kit import setup, P as _P, crest, T, K, TW

OUT = '/home/claude/bi/cel'
A = setup(OUT)
P = lambda src, i=None: _P(A, src, i)
CEL = crest(A, 'celtic-fc'); ABD = crest(A, 'aberdeen-fc')
_m9 = json.load(open('/home/claude/bi/m9/credits.json'))
H = lambda n: P('m9', next(k for k, x in enumerate(_m9) if x['file'].endswith(n)))
HAM = H('Hampden_Park_September_2023_01.jpg'); HAMA = H('Hampden_Park_Glasgow_aerial_view_cropped.jpg')
WIN = P('file:/mnt/user-data/uploads/FANLIFE_Celtic_Invincibles/3d041f1d93d8d17ba5d532998a64a046.jpg', 'Celtic, Scottish Cup winners, Hampden, 27.5.2017 · FanLife file')
LIS = P('m10', 38); CP = P('m10', 25); TIER = P('m10', 13); ROG = P('m10', 1); ARM = P('m10', 14); ROD = P('m10', 15)
BRO = P('m10', 2); HAY = P('m10', 53); CUP = P('m10', 50)
CR = lambda f, s=260: f'<img class="cr" src="assets/{f}" style="width:{s}px;height:{s}px;object-fit:contain;margin:0 40px;filter:drop-shadow(0 8px 0 rgba(0,0,0,.6))">'
G = '#018749'; ARED = '#C8102E'


def ph(img, **k):
    d = {'type': 'photo', 'img': img[0], 'credit': img[1]}; d.update(k); return d


def SC(score, line=-1, sub='', img=HAM, **k):
    d = {'type': 'score', 'img': img[0], 'kicker': 'SCOTTISH CUP FINAL · HAMPDEN PARK · 27.05.2017', 'a': 'CELTIC', 'b': 'ABERDEEN', 'ca': CEL, 'cb': ABD, 'score': score, 'sub': sub, 'line': line, 'credit': img[1]}
    d.update(k); return d


S = {
 'open_clock': {'type': 'clock', 'vals': ["90'", "87'", "88'", "89'", "90'"], 'kicker': 'HAMPDEN PARK · 27 MAY 2017 · THE CLOCK', 'stamp': '1–1 · EXTRA TIME?', 'img': HAM[0], 'imgop': .38, 'stopat': .04, 'credit': HAM[1]},
 'open_stop': SC('1–1', 0, 'A SEASON NOBODY IN SCOTLAND HAD EVER FINISHED', img=HAMA),
 'open_q': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '210px 60px', 'rows': [(K('THE QUESTION', 'var(--gold)'), 0, ''), (T('UNBEATEN ALL SEASON —<br>WITH 90 MINUTES LEFT?', 125), 0, ''), (T('05 · 04 · 03 · 02 · ?', 150, 'var(--gold)'), 1, 'margin-top:50px')]},
 'title': {'type': 'paper', 'dark': True, 'img': CP[0], 'imgop': .33, 'align': 'center', 'pad': '230px 100px', 'rows': [(K('FANLIFE · FOOTBALL STORIES · CUP FINALS', 'var(--gold)'), 0, ''), (T('90 MINUTES FROM<br>IMMORTALITY', 200), 0, ''), (TW('The Invincibles · Scottish Cup final · 27 May 2017', 38), 0, 'color:#ccc')], 'credit': CP[1]},
 'ch5': {'type': 'chapter', 'n': '05', 'title': 'THE RECORD', 'local': 'GLASGOW · MAY 2017', 'img': LIS[0], 'credit': LIS[1]},
 'lisbon': ph(LIS, kb='in', title='LISBON 1967', kicker='50 YEARS AFTER THE LIONS', size=200, stamp='LEAGUE ✓ · LEAGUE CUP ✓', stamp_line=1, stamppos='right:110px;bottom:250px'),
 'unbeaten': {'type': 'paper', 'img': ROD[0], 'imgop': .16, 'rows': [(K("BRENDAN RODGERS' CELTIC · 2016–17", 'var(--red)'), 0, ''), (T('0 DOMESTIC<br>DEFEATS', 230, 'var(--ink)'), 0, ''), (T('ONE GAME LEFT · 48,713', 110, 'var(--red)'), 1, 'margin-top:20px')], 'credit': ROD[1]},
 'ch4': {'type': 'chapter', 'n': '04', 'title': 'THE CORNER', 'local': "9'", 'img': HAY[0], 'credit': HAY[1]},
 'hayes': {'type': 'pitch', 'kicker': 'ABERDEEN · A CORNER', 'title': "9'<br>HAYES", 'size': 150, 'focus': (-6, 4), 'zoom': 1.12, 'steps': [
   {'kind': 'path', 'pts': [(-33.6, 0.4), (-14, -2), (1.6, 5.6)], 'curve': True, 'col': '#141414', 'at': 0, 'off': 1.4, 'dur': 1.3},
   {'kind': 'dot', 'p': (2.2, 6.6), 'label': 'HAYES', 'col': '#141414', 'at': 0, 'off': 2.6},
   {'kind': 'path', 'pts': [(1.6, 5.6), (-1.8, -0.5)], 'col': '#141414', 'at': 0, 'off': 3.2, 'dur': 0.45},
   {'kind': 'net', 'col': '#141414', 'at': 1, 'off': 0.0},
   {'kind': 'tag', 'p': (6, 12), 'text': 'ABERDEEN LEAD', 'col': '#141414', 'at': 1, 'off': 0.3}]},
 'ch3': {'type': 'chapter', 'n': '03', 'title': 'THE ANSWER', 'local': "11'", 'img': ARM[0], 'credit': ARM[1]},
 'armstrong': SC('1–1', 0, "11' · STUART ARMSTRONG · LOW, LEFT FOOT", img=ARM),
 'ch2': {'type': 'chapter', 'n': '02', 'title': 'THE SWAP', 'local': 'TIERNEY OFF · ROGIC ON', 'img': TIER[0], 'credit': TIER[1]},
 'tierney': {'type': 'paper', 'dark': True, 'img': TIER[0], 'imgop': .25, 'align': 'center', 'pad': '220px 60px', 'rows': [(K('FIRST HALF · FACIAL INJURY', 'var(--gold)'), 0, ''), (T('TIERNEY OFF', 170), 0, ''), (T('ROGIC ON', 220, 'var(--gold)'), 1, 'margin-top:10px')], 'credit': TIER[1]},
 'gordon': {'type': 'paper', 'rows': [(K('ABERDEEN KEEP COMING', 'var(--red)'), 0, ''), (T('CRAIG GORDON', 200, 'var(--ink)'), 0, ''), (TW('keeps Celtic alive.', 46), 0, 'color:var(--ink)')]},
 'halfway': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '260px 60px', 'rows': [(K('COUNTDOWN · TWO STEPS LEFT', 'var(--gold)'), 0, ''), (T('05 · 04 · 03 · <span style="color:var(--gold)">02 · ?</span>', 160), 0, ''), (T('THE CLOCK IS ON ABERDEEN’S SIDE', 90), 0, 'margin-top:40px')]},
 'chances': {'type': 'paper', 'img': HAM[0], 'imgop': .16, 'rows': [(K('SECOND HALF · STILL 1–1'), 0, ''), (T('McLEAN · MISSES', 150, ARED), 0, ''), (T('ROBERTS · THE POST', 150, 'var(--red)'), 1, 'margin-top:20px')], 'credit': HAM[1]},
 'clock': {'type': 'clock', 'vals': ["70'", "80'", "90'", "90'"], 'kicker': 'EXTRA TIME IS COMING', 'stamp': 'EVERYONE CAN FEEL IT', 'img': HAMA[0], 'imgop': .32, 'stopat': .06, 'credit': HAMA[1], 'fs': 480},
 'ch1': {'type': 'chapter', 'n': '01', 'title': 'THE GAP', 'local': "90+2'", 'img': ROG[0], 'credit': ROG[1]},
 'run': {'type': 'pitch', 'kicker': 'STOPPAGE TIME', 'title': 'ROGIC', 'size': 150, 'focus': (5, 14), 'zoom': 1.15, 'steps': [
   {'kind': 'dot', 'p': (9, 25), 'label': 'ROGIC', 'at': 0, 'off': 0.6},
   {'kind': 'dot', 'p': (6.2, 19.6), 'col': '#141414', 'r': 22, 'at': 1, 'off': 0.0},
   {'kind': 'dot', 'p': (7.6, 14.2), 'col': '#141414', 'r': 22, 'at': 1, 'off': 0.0},
   {'kind': 'path', 'pts': [(9, 25), (4.6, 21.5), (8.8, 17.4), (5.0, 12.6), (5.6, 9.8)], 'at': 1, 'off': 0.2, 'dur': 2.6, 'w': 10}]},
 'strike': {'type': 'pitch', 'kicker': 'THE NEAR POST · RIGHT FOOT', 'title': 'THE GAP', 'size': 150, 'focus': (3, 4), 'zoom': 1.25, 'steps': [
   {'kind': 'dot', 'p': (6.4, 10.4), 'label': 'ROGIC'},
   {'kind': 'dot', 'p': (1.2, 0.9), 'col': '#141414', 'r': 22},
   {'kind': 'path', 'pts': [(5.6, 9.8), (3.3, -0.5)], 'at': 0, 'off': 1.6, 'dur': 0.45},
   {'kind': 'net', 'col': '#018749', 'at': 0, 'off': 2.0},
   {'kind': 'tag', 'p': (-16, 11), 'text': "90+2'", 'at': 1, 'off': 0.0}]},
 'goal': SC('2–1', 0, "90+2' · TOM ROGIC", img=WIN, scfs=360),
 'treble': ph(WIN, kb='in', title='THE INVINCIBLE<br>TREBLE', kicker='LEAGUE · LEAGUE CUP · SCOTTISH CUP · 0 DOMESTIC DEFEATS', size=170, stamp='SCOTT BROWN LIFTS IT', stamp_line=1, stamppos='right:110px;bottom:250px'),
 'respect': {'type': 'paper', 'rows': [(K('AND ABERDEEN?', ARED), 0, ''), (T('TO THE VERY<br>LAST MINUTE', 220, 'var(--ink)'), 0, ''), (TW('That’s part of the story too.', 46), 0, 'color:var(--ink)')]},
 'bookend': {'type': 'paper', 'dark': True, 'img': LIS[0], 'imgop': .2, 'align': 'center', 'pad': '230px 60px', 'rows': [(T('1967 · 2017', 220), 0, ''), (T('05 · 04 · 03 · 02 · <span style="color:var(--gold)">01</span>', 140), 0, 'margin-top:20px'), (TW('When everything was on the line, they found a way.', 44), 1, 'color:#ddd;margin-top:30px')], 'credit': LIS[1]},
 'cta': {'type': 'paper', 'dark': True, 'img': WIN[0], 'imgop': .2, 'align': 'center', 'pad': '220px 60px', 'rows': [(K('FANLIFE · FOOTBALL STORIES', 'var(--gold)'), 0, ''), (T('SUBSCRIBE', 200), 0, ''), (T('YOUR CLUB’S LATEST<br>EVER WINNER?', 90, 'var(--gold)'), 0, 'margin-top:30px')], 'credit': WIN[1]},
}

META = {'series_tag': 'CUP FINALS · HAMPDEN 2017', 'accent': G, 'gold': '#F2C14E',
 'root': ':root{--paper:#F4ECD8;--ink:#141414;--red:#018749;',
 'bug': {'a': 'CEL', 'b': 'ABD', 'events': [('hayes', 1, '0–1', "9'"), ('armstrong', 0, '1–1', "11'"), ('goal', 0, '2–1', "90+2'")]},
 'countdown': {'label': '5 STEPS TO THE TREBLE', 'at': {5: 'ch5', 4: 'ch4', 3: 'ch3', 2: 'ch2', 1: 'ch1'}},
 'overlays': [
  {'at': 'unbeaten', 'kind': 'sub', 'offset': 5.0, 'dur': 7, 'text': 'FanLife · Football Stories · the nights a club never forgets'},
  {'at': 'respect', 'kind': 'link', 'offset': 1.0, 'dur': 7, 'kicker': 'FANLIFE.DUBELTEAM.COM', 'title': 'CELTIC ARCHIVE', 'text': 'Every final · every kit · every legend.'},
 ]}

if __name__ == '__main__':
    print(gen.build('/home/claude/bi/cel_cues.json', S, OUT, '/home/claude/bi/vo_cel.wav', '/home/claude/bi/hf/assets/music.mp3', META))
