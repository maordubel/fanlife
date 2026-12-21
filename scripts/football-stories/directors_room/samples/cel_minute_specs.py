import sys, json
sys.path.insert(0, '/home/claude/fl-st/scripts/football-stories/ultras')
import gen
from spec_kit import setup, P as _P, T, K

OUT = '/home/claude/bi/cel_minute'
A = setup(OUT)
P = lambda src, i=None: _P(A, src, i)
_m9 = json.load(open('/home/claude/bi/m9/credits.json'))
H = lambda n: P('m9', next(k for k, x in enumerate(_m9) if x['file'].endswith(n)))
HAM = H('Hampden_Park_September_2023_01.jpg')
WIN = P('file:/mnt/user-data/uploads/FANLIFE_Celtic_Invincibles/3d041f1d93d8d17ba5d532998a64a046.jpg', 'Celtic, Scottish Cup winners, Hampden, 27.5.2017 · FanLife file')
ROG = P('m10', 1); ARM = P('m10', 14); HAY = P('m10', 53)
G = '#018749'

S = {
 'm0': {'type': 'number', 'value': 1, 'from': 0, 'prefix': "90+", 'suffix': "'", 'line': 0, 'run': 1.0, 'kicker': 'HAMPDEN · 27.05.2017 · SCOTTISH CUP FINAL', 'label': 'CELTIC 1–1 ABERDEEN', 'fs': 420},
 'd1': {'type': 'number', 'value': 48713, 'from': 0, 'line': 0, 'run': 2.2, 'flood': True, 'kicker': 'DOOR 1 · THE CROWD', 'label': '0 DOMESTIC DEFEATS · 1 GAME LEFT', 'fs': 340},
 'rw': {'type': 'rewind', 'from': 91, 'to': 9, 'label': 'REWIND · HAMPDEN', 'title': 'DOOR 2 · THE FIRST ELEVEN MINUTES', 'img': HAM[0], 'run': 1.2, 'credit': HAM[1]},
 'd2': {'type': 'split', 'a': {'img': HAY[0], 'year': "9'", 'label': 'HAYES · ABERDEEN'}, 'b': {'img': ARM[0], 'year': "11'", 'label': 'ARMSTRONG · CELTIC'}, 'at_b': 1},
 'd3': {'type': 'photo', 'img': ROG[0], 'credit': ROG[1], 'kb': 'right', 'title': 'ROGIC', 'kicker': 'DOOR 3 · ON FOR TIERNEY, FIRST HALF', 'size': 230},
 'hit': {'type': 'pitch', 'kicker': "90+2' · STOPPAGE TIME", 'title': 'NOW.', 'size': 170, 'focus': (4, 10), 'zoom': 1.2, 'steps': [
   {'kind': 'dot', 'p': (9, 25), 'label': 'ROGIC', 'at': 0, 'off': 0.3},
   {'kind': 'dot', 'p': (6.2, 19.6), 'col': '#141414', 'r': 22, 'at': 0, 'off': 0.9},
   {'kind': 'dot', 'p': (7.6, 14.2), 'col': '#141414', 'r': 22, 'at': 0, 'off': 1.3},
   {'kind': 'path', 'pts': [(9, 25), (4.6, 21.5), (8.8, 17.4), (5.0, 12.6), (5.6, 9.8)], 'at': 0, 'off': 0.8, 'dur': 2.0, 'w': 10, 'ball': False},
   {'kind': 'path', 'pts': [(5.6, 9.8), (3.3, -0.5)], 'at': 1, 'off': 0.9, 'dur': 0.45},
   {'kind': 'net', 'col': G, 'at': 1, 'off': 1.4},
   {'kind': 'tag', 'p': (-16, 11), 'text': '2–1', 'col': G, 'at': 1, 'off': 1.6}]},
 'out': {'type': 'photo', 'img': WIN[0], 'credit': WIN[1], 'kb': 'out', 'title': 'INVINCIBLE', 'kicker': 'LEAGUE · LEAGUE CUP · SCOTTISH CUP', 'size': 220, 'stamp': 'NO DOMESTIC DEFEAT', 'stamp_line': 1},
 'cta': {'type': 'paper', 'align': 'center', 'pad': '250px 120px', 'rows': [(K('SAME NIGHT · A DIFFERENT FILM'), 0, ''), (T('WHICH MINUTE<br>OF YOUR CLUB<br>WOULD YOU STRETCH?', 120, 'var(--ink)'), 0, '')]},
}

META = {'series_tag': "DIRECTORS' ROOM · ONE MINUTE, STRETCHED", 'accent': G, 'gold': '#F2C14E', 'look': 'poster',
        'root': ':root{--paper:#F2EEE3;--ink:#111111;--red:' + G + ';'}

if __name__ == '__main__':
    print(gen.build('/home/claude/bi/cel_minute_cues.json', S, OUT, '/home/claude/bi/vo_cel_minute.wav', '/home/claude/bi/hf/assets/music.mp3', META))
