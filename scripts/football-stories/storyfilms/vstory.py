"""Story-film Shorts (Panathinaikos 1986, Celtic 2017): unfinished-countdown open loops into the full film."""
import json
B = '/home/claude/bi/'
_c = {}
def IM(src, i=None):
    if src.startswith('url:'): return B + 'm9/urls/' + src[4:] + '.jpg'
    if src.startswith('file:'): return src[5:]
    if src not in _c: _c[src] = json.load(open(B + src + '/credits.json'))
    return B + src + '/' + _c[src][i]['file']
def CR(src, i=None):
    if src.startswith('url:'): return 'ARCHIVE PHOTO · 28.05.1986 · VIA SPORTDAY.GR'
    if src.startswith('file:'): return FILECRED.get(src, 'FANLIFE FILE')
    x = _c.get(src) or json.load(open(B + src + '/credits.json')); _c[src] = x; x = x[i]
    return f'PHOTO: {(x.get("author") or "").split(chr(10))[0][:36]} · {x["license"]} · WIKIMEDIA COMMONS'
def bt(src, i=None, **k):
    d = dict(img=IM(src, i), credit=CR(src, i)); d.update(k); return d
_m9 = json.load(open(B + 'm9/credits.json'))
HAMI = next(k for k, x in enumerate(_m9) if x['file'].endswith('Hampden_Park_September_2023_01.jpg'))
HAMA = next(k for k, x in enumerate(_m9) if x['file'].endswith('Hampden_Park_Glasgow_aerial_view_cropped.jpg'))
WIN = 'file:/mnt/user-data/uploads/FANLIFE_Celtic_Invincibles/3d041f1d93d8d17ba5d532998a64a046.jpg'
FILECRED = {'file:/mnt/user-data/uploads/FANLIFE_Celtic_Invincibles/3d041f1d93d8d17ba5d532998a64a046.jpg': 'CELTIC · HAMPDEN 27.05.2017 · FANLIFE FILE', 'file:/home/claude/bi/aek/kit7879.png': 'AEK HOME SHIRT 1978/79 · FANLIFE KIT ARCHIVE'}
PG = '#14a35a'; CG = '#1fbf6a'
PAO = dict(acc=PG, series='FOOTBALL STORIES · CUP FINALS', t1='ATHENS 1986', t1fs=150, cta1='THE DAY ATHENS TURNED GREEN · FULL FILM ON THE CHANNEL')
PAOEL = dict(acc=PG, series='FOOTBALL STORIES · CUP FINALS', subtxt='ΕΓΓΡΑΦΗ', t1='ΑΘΗΝΑ 1986', t1fs=150, cta1='Η ΜΕΡΑ ΠΟΥ Η ΑΘΗΝΑ ΕΓΙΝΕ ΠΡΑΣΙΝΗ · ΟΛΗ Η ΤΑΙΝΙΑ ΣΤΟ ΚΑΝΑΛΙ')
AEK = dict(acc='#F2C200', series='FOOTBALL STORIES · EUROPEAN NIGHTS', t1='ATHENS 1978', t1fs=150, cta1='THE NIGHT OF SIX · FULL FILM ON THE CHANNEL')
AEKEL = dict(acc='#F2C200', series='FOOTBALL STORIES · EUROPEAN NIGHTS', subtxt='ΕΓΓΡΑΦΗ', t1='ΑΘΗΝΑ 1978', t1fs=150, cta1='Η ΝΥΧΤΑ ΤΩΝ ΕΞΙ · ΟΛΗ Η ΤΑΙΝΙΑ ΣΤΟ ΚΑΝΑΛΙ')
CEL = dict(acc=CG, series='FOOTBALL STORIES · CUP FINALS', t1='HAMPDEN 2017', t1fs=150, cta1='90 MINUTES FROM IMMORTALITY · FULL FILM ON THE CHANNEL')

SHORTS = {
 'p_a': dict(PAO, music=('cobblestone.mp3', 0), vo=('vo_pao.wav', 0.0, 22.97), beats=[
   bt('url:pao_A01', kick='ATHENS · 28.05.1986 · GOALS', big=['GOALS'], count=['GOALS', '4', '3', '2'], ctimes=[0, 1.07, 2.12, 3.17], stamp='PENALTY SAVED', stamp_at=4.2, d=5.38, bs=330, pos='60% 50%'),
   bt('url:pao_A01', bw=True, kick='THE GOAL THAT SHOULD NEVER HAVE HAPPENED', big=['SAVED.'], small='And Athens still talks about it.', d=8.48, bs=260, pos='70% 50%'),
   bt('m10', 63, bw=True, kick='PANATHINAIKOS v OLYMPIACOS', big=['A CITY’S JOY', 'IN FOUR', 'NUMBERS?'], d=4.15, bs=150),
   bt('url:pao_A02', kick='4 GOALS · COUNTED DOWN', big=['No.1 IS IN', 'THE FILM'], small='The day Athens turned green · on the channel now.', d=4.96, bs=140, pos='50% 20%'),
 ]),
 'p_b_el': dict(PAOEL, music=('hustle.mp3', 8), beats=[
   bt('url:pao_A01', kick='ΟΑΚΑ · 28.05.1986 · ΓΚΟΛ', big=['4'], count=['4', '3', '2'], step=0.8, stamp='ΠΕΝΑΛΤΙ… ΑΠΟΚΡΟΥΣΗ', stamp_at=2.6, d=3.8, bs=520, pos='60% 50%'),
   bt('url:pao_A01', bw=True, kick='ΤΕΛΙΚΟΣ ΚΥΠΕΛΛΟΥ · ΠΑΝΑΘΗΝΑΪΚΟΣ – ΟΛΥΜΠΙΑΚΟΣ', big=['ΒΛΑΧΟΣ.', 'ΔΗΜΟΠΟΥΛΟΣ.', 'ΣΑΡΑΒΑΚΟΣ.'], small='72.948 κόσμος. Το νταμπλ στη μία πλευρά.', d=4.0, bs=135, pos='70% 50%'),
   bt('url:pao_A01', kick='Ο ΣΑΡΑΒΑΚΟΣ ΣΤΗΝ ΑΣΠΡΗ ΒΟΥΛΑ', big=['ΑΠΟΚΡΟΥΣΗ.', 'ΚΑΙ ΜΕΤΑ;'], d=3.6, bs=160, pos='40% 50%'),
   bt('url:pao_A02', kick='Η ΜΕΡΑ ΠΟΥ Η ΑΘΗΝΑ ΕΓΙΝΕ ΠΡΑΣΙΝΗ', big=['ΤΟ Νο.1', 'ΣΤΗΝ ΤΑΙΝΙΑ'], small='Ποιον τελικό θυμάται ακόμα η οικογένειά σου;', d=3.6, bs=150, pos='50% 20%'),
 ]),
 'c_a': dict(CEL, music=('cobblestone.mp3', 20), vo=('vo_cel.wav', 0.0, 30.15), beats=[
   bt('m9', HAMI, bw=True, kick='HAMPDEN · 27.05.2017 · THE CLOCK', big=["90'"], count=["90'", "87'", "88'", "89'", "90'"], ctimes=[0, 1.2, 2.4, 3.48, 4.57], stamp='1–1', stamp_at=5.5, d=6.93, bs=480),
   bt('m9', HAMA, bw=True, kick='CELTIC 1–1 ABERDEEN', big=['A SEASON', 'NOBODY HAD', 'FINISHED'], small='Unbeaten all season. About to slip away.', d=6.81, bs=140),
   bt('m10', 43, kick='ABERDEEN', big=['NOT A', 'FOOTNOTE'], small='They had no intention of being one.', d=6.0, bs=170),
   bt('m10', 38, kick='5 STEPS · COUNTED DOWN', big=['UNBEATEN', 'WITH 90', 'TO GO?'], d=5.41, bs=150),
   bt(WIN, kick='90 MINUTES FROM IMMORTALITY', big=['No.1 IS IN', 'THE FILM'], small='Celtic v Aberdeen · Scottish Cup final 2017 · on the channel now.', d=5.0, bs=140),
 ]),
 'c_b': dict(CEL, music=('syntagma.mp3', 20), beats=[
   bt('m10', 13, kick='SCOTTISH CUP FINAL 2017', big=['TIERNEY', 'OFF.'], small='A bad facial injury, in the first half.', d=3.2, bs=200),
   bt('m10', 1, kick='ON COMES…', big=['ROGIC'], small='Nobody knows yet what that change will mean.', d=3.4, bs=280, pos='50% 30%'),
   bt('m9', HAMA, bw=True, kick="CELTIC 1–1 ABERDEEN · 90'", big=["90'", "+1", "+2…"], d=3.4, bs=200, stamp='EXTRA TIME?', stamp_at=1.6),
   bt(WIN, kick='THE INVINCIBLES', big=['THE ENDING', 'IS IN', 'THE FILM'], small='90 minutes from immortality · on the channel.', d=3.4, bs=150),
 ]),

 'k_a': dict(AEK, music=('hustle.mp3', 12), vo=('aek/vo_aek78.wav', 0.0, 12.3), beats=[
   bt('m11', 0, kick='EUROPEAN CUP · 1978', big=['SIX.'], d=1.37, bs=420),
   bt('m11', 37, bw=True, kick='AEK v THE CHAMPIONS OF PORTUGAL', big=['SIX', 'GOALS'], d=5.04, bs=260),
   bt('m11', 31, kick='AND AEK NEEDED', big=['ALMOST', 'EVERY', 'ONE'], d=3.63, bs=200),
   bt('m11', 23, kick='HOW DO YOU NEED SIX?', big=['THE ANSWER', 'IS IN', 'THE FILM'], small='The night of six · full film on the channel.', d=4.0, bs=140),
 ]),
 'k_b_el': dict(AEKEL, music=('cobblestone.mp3', 30), beats=[
   bt('m11', 37, bw=True, kick='ΑΕΚ – ΠΟΡΤΟ · 1978', big=['6–1'], d=3.0, bs=420, stamp='ΦΙΛΙΚΟ;', stamp_at=1.6),
   bt('m11', 3, kick='ΚΥΠΕΛΛΟ ΠΡΩΤΑΘΛΗΤΡΙΩΝ', big=['ΟΧΙ.', 'ΚΟΝΤΡΑ ΣΤΟΝ', 'ΠΡΩΤΑΘΛΗΤΗ', 'ΠΟΡΤΟΓΑΛΙΑΣ'], d=3.8, bs=118),
   bt('m11', 31, kick='ΝΕΑ ΦΙΛΑΔΕΛΦΕΙΑ · 13.09.1978', big=['ΚΑΙ ΧΡΕΙΑΣΤΗΚΑΝ', 'ΣΧΕΔΟΝ ΟΛΑ.'], d=3.4, bs=118),
   bt('m11', 23, kick='Η ΝΥΧΤΑ ΤΩΝ ΕΞΙ', big=['ΓΙΑΤΙ;', 'ΣΤΗΝ ΤΑΙΝΙΑ'], small='Στείλ’ το σε όποιον το θυμάται ακόμα.', d=3.8, bs=150),
 ]),
 'k_c': dict(AEK, music=('syntagma.mp3', 10), beats=[
   bt('file:/home/claude/bi/aek/kit7879.png', kick='AEK · HOME SHIRT 1978/79', big=['THIS', 'SHIRT'], d=2.8, bs=230),
   bt('m11', 31, kick='NEA FILADELFEIA · 13.09.1978', big=['SCORED', 'SIX'], small='Against the champions of Portugal.', d=3.0, bs=230),
   bt('m11', 23, kick='PORTO · TWO WEEKS ON', big=['AND IT WAS', 'ALMOST NOT', 'ENOUGH'], d=3.4, bs=130),
   bt('m11', 0, kick='THE NIGHT OF SIX', big=['FULL STORY', 'ON THE', 'CHANNEL'], small='Send it to the one who still argues about it.', d=3.4, bs=150),
 ]),
}
