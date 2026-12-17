import sys
sys.path.insert(0, '/home/claude/bi')
import gen
from spec_kit import setup, P as _P, crest, T, K, TW, CD

OUT = '/home/claude/bi/ep3'
A = setup(OUT)
P = lambda src, i=None: _P(A, src, i)
DZ = crest(A, 'gnk-dinamo-zagreb'); RS = crest(A, 'red-star-belgrade')


def ph(src, i=None, **k):
    n, cr = P(src, i); d = {'type': 'photo', 'img': n, 'credit': cr}; d.update(k); return d


cam = lambda city, z, dx=0, dy=0: (gen.MAP['cities'][city][0] + dx, gen.MAP['cities'][city][1] + dy, z)

S = {
 'open_clock': {'type': 'clock', 'vals': [10, 9, 8, 7, 6, 5, 4, 3], 'kicker': 'MAKSIMIR · ZAGREB · 13.05.1990 · KICK-OFF IN', 'stamp': 'NEVER REACHED ZERO', 'img': P('m8', 7)[0], 'imgop': .38, 'stopat': .3, 'credit': P('m8', 7)[1]},
 'open_stop': {'type': 'score', 'img': P('own:o03')[0], 'kicker': '13 MAY 1990 · YUGOSLAV FIRST LEAGUE', 'a': 'DINAMO ZAGREB', 'b': 'RED STAR', 'ca': DZ, 'cb': RS, 'score': '– : –', 'scfs': 240, 'sub': 'NEVER KICKED OFF', 'line': 1, 'credit': P('own:o03')[1]},
 'open_kick': ph('own:o01', kb='in', bw=True, title='ONE KICK', kicker='21 YEARS OLD · DINAMO’S CAPTAIN', size=200, stamp='“THE WAR STARTED HERE”', stamp_line=1, stamppos='right:120px;bottom:250px'),
 'open_q': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '210px 60px', 'rows': [(K('THE QUESTION', 'var(--gold)'), 0, ''), (T('HOW DOES A TERRACE<br>BECOME A FRONTLINE?', 130), 0, ''), (CD(0, size=110), 1, 'margin-top:50px')]},
 'title': {'type': 'paper', 'dark': True, 'img': P('m8', 3)[0], 'imgop': .35, 'align': 'center', 'pad': '230px 100px', 'rows': [(K('THE FANLIFE GAZETTE · ULTRAS · EP. 03', 'var(--gold)'), 0, ''), (T('MAKSIMIR', 280), 0, ''), (TW('The match that never kicked off.', 36), 0, 'color:#ccc')]},
 'ch5': {'type': 'chapter', 'n': '05', 'title': 'THE COUNTRY', 'local': 'SPRING 1990 · YUGOSLAVIA', 'img': P('m4', 19)[0], 'credit': P('m4', 19)[1]},
 'country': ph('m4', 20, kb='in', title='FIRST VOTE', kicker='CROATIA · MULTI-PARTY ELECTIONS · 1990', size=150, tagpos='left:90px;top:130px', stamp='HDZ WINS', stamp_line=1, stamppos='right:140px;bottom:240px'),
 'pressure': {'type': 'paper', 'img': P('m4', 16)[0], 'imgop': .18, 'rows': [(K('ZAGREB · MAY 1990'), 0, ''), (T('NO ARMY.', 150, 'var(--ink)'), 1, ''), (T('NO BORDERS.', 150, 'var(--ink)'), 1, ''), (T('NO FLAG OF THEIR OWN.', 130, 'var(--red)'), 1, '')]},
 'terrace': ph('m8', 7, kb='right', title='SUNDAY.<br>BEHIND THE GOAL.', kicker='WHERE DO YOU SHOW WHO YOU ARE?', size=150),
 'ch4': {'type': 'chapter', 'n': '04', 'title': 'THE TRAIN', 'local': 'BELGRADE → ZAGREB', 'img': P('m4', 24)[0], 'credit': P('m4', 24)[1]},
 'bbb': ph('m4', 1, kb='in', title='BAD BLUE BOYS', kicker='NORTH STAND · SINCE 1986', size=170, gr='DINAMO ZAGREB'),
 'delije': {'type': 'map', 'cam': [cam('Belgrade', .55, -200, 0), cam('Zagreb', .8, 220, 40)], 'hl': ['Croatia', 'Serbia'], 'route': [('Belgrade', 'Zagreb')], 'pins': ['Belgrade', 'Zagreb'], 'labels': {'Belgrade': 'BELGRADE · DELIJE', 'Zagreb': 'ZAGREB · MAKSIMIR'}, 'title': '2,000–3,000 BY TRAIN', 'kicker': 'RED STAR’S DELIJE · 13.05.1990', 'arcdur': 3.4},
 'arkan': {'type': 'paper', 'dark': True, 'img': P('m4', 10)[0], 'imgop': .28, 'align': 'center', 'pad': '220px 80px', 'rows': [(K('AT THEIR HEAD, BY MOST ACCOUNTS', 'var(--gold)'), 0, ''), (T('“ARKAN”', 260), 0, ''), (TW('Željko Ražnatović. Remember the name.', 40), 0, 'color:#ddd'), (T('STREETS OF ZAGREB: FIGHTING BEFORE KICK-OFF', 70, 'var(--red)'), 1, 'margin-top:30px')]},
 'ch3': {'type': 'chapter', 'n': '03', 'title': 'THE FENCE', 'local': 'INSIDE MAKSIMIR', 'img': P('own:o03')[0], 'credit': P('own:o03')[1]},
 'south': ph('m8', 5, kb='left', title='SOUTH STAND', kicker='BOARDS RIPPED · SEATS TORN UP', size=180, stamp='THE DELIJE GO THROUGH', stamp_line=1, stamppos='right:120px;bottom:250px'),
 'police': {'type': 'paper', 'rows': [(K('THE YUGOSLAV MILITIA'), 0, ''), (T('BARELY MOVES.', 170, 'var(--ink)'), 0, ''), (T('THE NORTH STAND', 130, 'var(--ink)'), 1, ''), (T('SNAPS.', 220, 'var(--red)'), 1, '')]},
 'north': ph('own:o03', kb='in', bw=True, title='FENCE DOWN', kicker='BAD BLUE BOYS ON THE PITCH', size=200, stamp='BATONS · TEAR GAS · WATER CANNON', stamp_line=1, stamppos='right:90px;bottom:250px'),
 'halfway': {'type': 'paper', 'dark': True, 'align': 'center', 'pad': '260px 60px', 'rows': [(K('COUNTDOWN', 'var(--gold)'), 0, ''), (CD(2, size=140), 0, ''), (T('TWO STEPS LEFT', 150), 0, 'margin-top:40px')]},
 'ch2': {'type': 'chapter', 'n': '02', 'title': 'THE KICK', 'local': 'ZVONIMIR BOBAN', 'img': P('own:o01')[0], 'credit': P('own:o01')[1]},
 'boban': ph('own:o01', kb='in', bw=True, title='BOBAN', kicker='CAPTAIN · No. 10 · 21 YEARS OLD', size=230, pos='60% 40%', stamp='HE RUNS IN', stamp_line=1, stamppos='left:110px;bottom:250px'),
 'ahmet': {'type': 'paper', 'img': P('own:o01')[0], 'imgop': .22, 'rows': [(K('THE OFFICER HAS A NAME TOO'), 0, ''), (T('REFIK<br>AHMETOVIC', 180, 'var(--ink)'), 0, ''), (T('ONE SECOND → A SYMBOL', 100, 'var(--red)'), 1, 'margin-top:20px')]},
 'ban': ph('own:o05', kb='in', bw=True, title='THE PRICE', kicker='A LONG BAN · NO WORLD CUP IN ITALY', size=200, stamp='9 MONTHS → 4', stamp_line=0, stamppos='right:120px;bottom:250px', credit='Archive photo · Maksimir, 13 May 1990 · FanLife Maksimir file · ban per Dinamo’s own account'),
 'never': {'type': 'score', 'img': P('own:o04')[0], 'kicker': 'THE MATCH · 13.05.1990', 'a': 'DINAMO', 'b': 'RED STAR', 'ca': DZ, 'cb': RS, 'score': 'NOT<br>PLAYED', 'scfs': 150, 'sub': 'NO FIRST HALF · NO SECOND HALF', 'line': 0, 'credit': P('own:o04')[1]},
 'ch1': {'type': 'chapter', 'n': '01', 'title': 'THE STONE', 'local': 'WHAT ZAGREB REMEMBERS', 'img': P('m8', 9)[0], 'credit': P('m8', 9)[1]},
 'after': {'type': 'paper', 'dark': True, 'img': P('m4', 7)[0], 'imgop': .25, 'rows': [(K('1991 · YUGOSLAVIA AT WAR', 'var(--gold)'), 0, ''), (T('ARKAN’S TIGERS', 190), 1, ''), (TW('A paramilitary unit, recruited from the Delije terrace.', 40), 1, 'color:#ddd'), (T('INDICTED FOR WAR CRIMES', 90, 'var(--red)'), 1, 'margin-top:24px')]},
 'enlist': ph('m4', 2, kb='left', bw=True, title='SOME NEVER<br>CAME HOME', kicker='BAD BLUE BOYS · THE FIGHT FOR CROATIA', size=160),
 'stone': {'type': 'paper', 'align': 'center', 'pad': '200px 120px', 'rows': [(K('OUTSIDE MAKSIMIR · SINCE 1994'), 0, ''), (TW('“...to the Dinamo fans for whom the war started on', 50), 1, 'color:var(--ink)'), (T('13 MAY 1990', 230, 'var(--red)'), 1, ''), (TW('and ended with them laying down their lives on the altar of the Croatian homeland.”', 44), 1, 'color:var(--ink)')]},
 'myth': {'type': 'paper', 'dark': True, 'rows': [(K('DID A WAR START AT A FOOTBALL GROUND?', 'var(--gold)'), 0, ''), (T('HISTORIANS:', 140), 1, ''), (T('NO.', 300, 'var(--red)'), 1, ''), (TW('Politics. Guns. Men far from any terrace.', 42), 1, 'color:#ddd')]},
 'close': ph('own:o04', kb='in', bw=True, title='A FENCE.<br>A CAPTAIN.', kicker='WHAT ZAGREB REMEMBERS', size=170),
 'bookend': {'type': 'clock', 'vals': [3], 'kicker': 'MAKSIMIR · KICK-OFF IN', 'stamp': 'STILL STUCK · 36 YEARS', 'img': P('m8', 10)[0], 'imgop': .35, 'stopat': .3, 'fs': 600, 'credit': P('m8', 10)[1]},
 'cta': {'type': 'grid', 'tiles': [{'img': P('m5', 1)[0], 'label': 'CAIRO 2011', 'fs': 90}, {'img': P('m4', 37)[0], 'label': 'ISTANBUL 2013', 'fs': 90}, {'img': P('m8', 7)[0], 'label': 'ZAGREB 1990', 'fs': 90}, {'img': P('m4', 3)[0], 'label': 'YOUR CITY?', 'fs': 90}], 'credit': 'Photos: Wikimedia Commons · FanLife Maksimir file (see description)'},
}

META = {'series_tag': 'ULTRAS EP.03',
 'countdown': {'label': '5 STEPS TO MAKSIMIR', 'at': {5: 'ch5', 4: 'ch4', 3: 'ch3', 2: 'ch2', 1: 'ch1'}},
 'overlays': [
  {'at': 'bbb', 'kind': 'link', 'offset': 1.5, 'dur': 7, 'kicker': 'MISSED EP.01? ▶ ON THE CHANNEL', 'title': 'ULTRAS EP.01 · SPLIT 1950', 'text': 'The first ultras weren’t Italian. Watch where it started.'},
  {'at': 'police', 'kind': 'sub', 'offset': 1.0, 'dur': 7, 'text': 'ULTRAS · new episode every Monday · 21:00 Athens'},
  {'at': 'ahmet', 'kind': 'link', 'offset': 1.0, 'dur': 9, 'kicker': 'FROM OUR FILES ▶ WATCH NOW', 'title': 'CLASSIFIED 02 · MAKSIMIR 1990', 'text': 'The full afternoon, picture by picture. Our film is on the channel.'},
  {'at': 'myth', 'kind': 'link', 'offset': 1.0, 'dur': 8, 'kicker': 'FANLIFE.DUBELTEAM.COM', 'title': 'YOUR CLUB’S ARCHIVE', 'text': 'Every match · every kit · every legend of your curve.'},
 ]}

if __name__ == '__main__':
    print(gen.build('/home/claude/bi/ep3_cues.json', S, OUT, '/home/claude/bi/vo_ep3.wav', '/home/claude/bi/hf/assets/music.mp3', META))
