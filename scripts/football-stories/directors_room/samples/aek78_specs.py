import sys, json
sys.path.insert(0, '/home/claude/fl-st/scripts/football-stories/ultras')
sys.path.insert(0, '/home/claude/bi')
import gen
from spec_kit import setup, P as _P, crest, T, K

OUT = '/home/claude/bi/aek/film'
A = setup(OUT)
P = lambda src, i=None: _P(A, src, i)
AEK = crest(A, 'aek-athens'); FCP = crest(A, 'fc-porto')
import shutil; shutil.copy('/home/claude/bi/aek/kit7879.png', A / 'kit7879.png')
FANS = P('m11', 0); FANS2 = P('m11', 3); PUSK = P('m11', 14); CUP56 = P('m11', 37); ANTAS = P('m11', 23); NF = P('m11', 31); NF2 = P('m11', 28)
Y = '#F2C200'


def ph(img, **k):
    d = {'type': 'photo', 'img': img[0], 'credit': img[1]}; d.update(k); return d


def NUM(v, fr, label, flood, kicker='AEK – PORTO · 13.09.1978', **k):
    d = {'type': 'number', 'value': v, 'from': fr, 'line': 0, 'run': 0.7, 'flood': flood, 'kicker': kicker, 'label': label, 'fs': 560}
    d.update(k); return d


def SC(score, a='AEK', b='PORTO', kicker='EUROPEAN CUP · FIRST ROUND · NEA FILADELFEIA', sub='', img=NF, line=-1):
    return {'type': 'score', 'img': img[0], 'credit': img[1], 'kicker': kicker, 'a': a, 'b': b, 'ca': AEK, 'cb': FCP, 'score': score, 'sub': sub, 'line': line}


S = {
 'n0': NUM(6, 0, 'GOALS v THE CHAMPIONS OF PORTUGAL', True, kicker='EUROPEAN CUP · 1978', run=1.0, fs=640),
 'title': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '250px 80px', 'rows': [(K('FANLIFE · FOOTBALL STORIES · EUROPEAN NIGHTS'), 0, ''), (T('THE NIGHT<br>OF SIX', 250), 0, '')]},
 'wrong': {'type': 'verdict', 'title': 'WHAT SIX SOUNDS LIKE', 'for_label': 'YOU WOULD GUESS', 'for': [('A FRIENDLY', 0), ('A TEAM FROM A LOWER LEAGUE', 0), ('A NIGHT WITH NOTHING ON IT', 0)],
           'against_label': 'IT WAS', 'against': [('THE EUROPEAN CUP', 1), ('THE CHAMPIONS OF PORTUGAL', 1)], 'stamp': 'NONE OF THOSE', 'stamp_line': 1},
 'stakes': ph(CUP56, kb='in', title='THE EUROPEAN<br>CUP', kicker='FIRST ROUND · TWO LEGS · ONE GOES HOME', size=170, stamp='NO SECOND CHANCES', stamp_line=1),
 'bench': ph(PUSK, kb='left', title='PUSKÁS', kicker="ON AEK'S BENCH · PICTURED AS A PLAYER", size=230),
 'squad': {'type': 'object', 'img': 'kit7879.png', 'label': 'BAJEVIĆ · MAVROS · DOMAZOS', 'lab_line': 0, 'bg': FANS[0], 'credit': 'AEK home shirt 1978/79 · FanLife kit archive', 'rot': -4, 'rot2': -2},
 'ground': ph(NF, kb='up', title='NEA<br>FILADELFEIA', kicker='ATHENS · 13.09.1978 · 30,000+', size=190),
 'g1': NUM(1, 0, 'BAJEVIĆ · INSIDE 5 MINUTES', True),
 'g2': NUM(2, 1, 'ARDIZOGLOU', False),
 'g3': NUM(3, 2, 'BAJEVIĆ · 3 IN 20 MINUTES', True),
 'g4': SC('4–0', sub='HALF-TIME · KONSTANTINOU MAKES IT FOUR', line=1),
 'porto_one': {'type': 'paper', 'rows': [(K('PORTO GET ONE'), 0, ''), (T('OLIVEIRA', 260, 'var(--ink)'), 0, ''), (T('WHEN? THE SOURCES DIFFER.', 90, 'var(--ink)', 'background:var(--red);display:inline-block;padding:6px 20px'), 1, 'margin-top:20px')]},
 'g5': NUM(5, 4, 'NIKOLAOU', True),
 'six': NUM(6, 5, 'MAVROS · 6–1', False, fs=640),
 'porto': {'type': 'chapter', 'n': '2', 'title': 'THE TWIST', 'local': 'PORTO · 27.09.1978', 'img': ANTAS[0], 'credit': ANTAS[1]},
 'porto2': {'type': 'split', 'a': {'img': NF2[0], 'year': '6–1', 'label': 'ATHENS · 13.09'}, 'b': {'img': ANTAS[0], 'year': '1–4', 'label': 'PORTO · 27.09'}, 'at_b': 1},
 'porto3': SC('7–5', kicker='AGGREGATE · EUROPEAN CUP · FIRST ROUND', sub='TAKE THREE OF THE SIX AWAY — AND AEK ARE OUT', img=ANTAS, line=0),
 'now': ph(FANS, kb='out', title='STILL SIX', kicker='NEA FILADELFEIA · TODAY', size=230, stamp="AEK'S BIGGEST EUROPEAN CUP WIN", stamp_line=1),
 'bookend': {'type': 'paper', 'dark': True, 'img': FANS2[0], 'imgop': .25, 'align': 'center', 'pad': '230px 80px', 'rows': [(T('SIX GOALS.<br>ONE SEPTEMBER NIGHT.', 170), 0, ''), (T('FOOTBALL IS 90 MINUTES.<br>BEING A SUPPORTER IS A LIFETIME.', 70, 'var(--red)'), 1, 'margin-top:40px')]},
 'cta': {'type': 'paper', 'align': 'center', 'pad': '230px 100px', 'rows': [(K('SHARE · COMMENT · SUBSCRIBE'), 0, ''), (T('SEND IT TO THE ONE<br>WHO STILL ARGUES<br>ABOUT THE NIGHT OF SIX', 120, 'var(--ink)'), 0, ''), (T('BIGGEST WIN YOU EVER SAW? 👇', 70, 'var(--red)'), 1, 'margin-top:30px')]},
}

META = {'series_tag': 'EUROPEAN NIGHTS · ATHENS 1978', 'accent': Y, 'gold': Y, 'look': 'poster',
        'root': ':root{--paper:#F2EEE3;--ink:#111111;--red:' + Y + ';',
        'bug': {'a': 'AEK', 'b': 'POR', 'events': [('g1', 0, '1–0', ''), ('g2', 0, '2–0', ''), ('g3', 0, '3–0', ''), ('g4', 0, '4–0', 'HT'), ('porto_one', 0, '4–1', ''), ('g5', 0, '5–1', ''), ('six', 0, '6–1', 'FT')]},
        'overlays': [
          {'at': 'ground', 'kind': 'sub', 'offset': 1.0, 'dur': 5.5, 'text': 'FanLife · Football Stories · a new night every week'},
          {'at': 'now', 'kind': 'share', 'offset': 0.6, 'dur': 7, 'kicker': 'SEND IT TO', 'title': 'THE MATE WHO WAS THERE', 'text': 'One tap · they will thank you'},
          {'at': 'porto_one', 'kind': 'link', 'offset': 0.8, 'dur': 6.0, 'kicker': 'FANLIFE.DUBELTEAM.COM', 'title': 'AEK ARCHIVE', 'text': 'Every final · every kit · every legend.'}]}

if __name__ == '__main__':
    print(gen.build('/home/claude/bi/aek/aek78_cues.json', S, OUT, '/home/claude/bi/aek/vo_aek78.wav', '/home/claude/bi/hf/assets/music.mp3', META))
