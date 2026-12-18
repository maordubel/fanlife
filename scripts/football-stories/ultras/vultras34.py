"""ULTRAS Ep.03 + Ep.04 Shorts — unfinished-countdown hooks, open loops into the full episode."""
import json
B = '/home/claude/bi/'
_c = {}


def IM(src, i=None):
    if src.startswith('own:'):
        return B + 'm6/' + src[4:] + '.jpg'
    if src not in _c:
        _c[src] = json.load(open(B + src + '/credits.json'))
    return B + src + '/' + _c[src][i]['file']


def CR(src, i=None):
    if src.startswith('own:'):
        return 'ARCHIVE PHOTO · MAKSIMIR 13.05.1990 · FANLIFE MAKSIMIR FILE'
    x = _c.get(src) or json.load(open(B + src + '/credits.json'))
    _c[src] = x; x = x[i]
    a = (x.get('author') or '').split('\n')[0][:36]
    return f'PHOTO: {a} · {x["license"]} · WIKIMEDIA COMMONS'


def bt(src, i=None, **k):
    d = dict(img=IM(src, i), credit=CR(src, i)); d.update(k); return d


RED = '#e0242f'; GOLD = '#e8b300'
EN3 = dict(acc=RED, t1='ULTRAS · EP.03', t1fs=150, cta1='MAKSIMIR · FULL EPISODE ON THE CHANNEL', series='ULTRAS · COUNTDOWN')
EL3 = dict(acc=RED, t1='ULTRAS · EP.03', t1fs=150, cta1='ΜΑΞΙΜΙΡ · ΟΛΟ ΤΟ ΕΠΕΙΣΟΔΙΟ ΣΤΟ ΚΑΝΑΛΙ', subtxt='ΕΓΓΡΑΦΗ', series='ULTRAS · COUNTDOWN')
EN4 = dict(acc=GOLD, t1='ULTRAS · EP.04', t1fs=150, cta1='THE BARRICADES · FULL EPISODE ON THE CHANNEL', series='ULTRAS · COUNTDOWN')
EL4 = dict(acc=GOLD, t1='ULTRAS · EP.04', t1fs=150, cta1='ΤΑ ΟΔΟΦΡΑΓΜΑΤΑ · ΟΛΟ ΤΟ ΕΠΕΙΣΟΔΙΟ ΣΤΟ ΚΑΝΑΛΙ', subtxt='ΕΓΓΡΑΦΗ', series='ULTRAS · COUNTDOWN')

SHORTS = {
 # Ep.3 A — the film's own cold open, narrated: kick-off in 10… freezes at 3
 'e3a_kickoff': dict(EN3, music=('cobblestone.mp3', 0), vo=('vo_ep3.wav', 0.0, 29.06), beats=[
   bt('m8', 7, kick='MAKSIMIR · 13.05.1990 · KICK-OFF IN', big=['10'], count=[10, 9, 8, 7, 6, 5, 4, 3], ctimes=[0, 1.56, 2.56, 3.56, 4.56, 5.56, 6.56, 7.56], stamp='NEVER REACHED 0', stamp_at=8.5, d=9.67, bs=520),
   bt('own:o03', bw=True, kick='13 MAY 1990', big=['IT NEVER', 'GOT TO ZERO'], d=2.6, bs=150),
   bt('own:o03', bw=True, kick='DINAMO ZAGREB v RED STAR', big=['NO KICK-OFF.', 'NO SCORE.'], small='Yugoslav First League. The match was never played.', d=8.31, bs=130, kb='out'),
   bt('own:o01', bw=True, kick='21 YEARS OLD · No.10', big=['ONE KICK'], small='Dinamo’s captain, Zvonimir Boban, runs in.', d=4.32, bs=200, pos='60% 40%'),
   bt('own:o04', bw=True, kick='ZAGREB STILL SAYS', big=['A WAR', 'STARTED', 'HERE?'], d=4.16, bs=170),
   bt('own:o05', bw=True, kick='5 STEPS · COUNTED DOWN', big=['No.1 IS IN', 'THE EPISODE'], small='ULTRAS Ep.3 · Maksimir · on the channel now.', d=3.2, bs=130),
 ]),
 # Ep.3 B — myth-bust: a monument vs the historians
 'e3b_stone': dict(EN3, music=('third_table.mp3', 12), beats=[
   bt('m8', 9, kick='OUTSIDE MAKSIMIR · ZAGREB', big=['A STONE SAYS', 'A WAR STARTED', 'AT A MATCH'], small='Since 1994, a monument to Dinamo fans.', d=3.4, bs=125),
   bt('m8', 7, kick='ITS WORDS', big=['13 MAY', '1990'], small='“…for whom the war started on 13 May 1990.”', d=3.6, bs=250),
   bt('own:o03', bw=True, kick='HISTORIANS', big=['NO.'], small='The war came from politics and guns — not from a terrace.', d=3.6, bs=340, stamp='SO WHY DOES ZAGREB REMEMBER IT?', stamp_at=2.0),
   bt('own:o01', bw=True, kick='THE ANSWER', big=['A FENCE.', 'A CAPTAIN.'], small='ULTRAS Ep.3 — five steps, counted down.', d=3.4, bs=160),
 ]),
 # Ep.3 C — Greek, tribal/curiosity: the name
 'e3c_arkan_el': dict(EL3, music=('hustle.mp3', 8), beats=[
   bt('m4', 10, kick='ΒΕΛΙΓΡΑΔΙ · 1990', big=['ΘΥΜΗΣΟΥ', 'ΑΥΤΟ ΤΟ', 'ΟΝΟΜΑ'], small='Επικεφαλής των Ντέλιγε στο Ζάγκρεμπ, κατά τις περισσότερες πηγές.', d=3.4, bs=150),
   bt('m4', 7, kick='ΖΕΛΙΚΟ ΡΑΖΝΑΤΟΒΙΤΣ', big=['ΑΡΚΑΝ'], small='13 Μαΐου 1990: 2.000–3.000 Ντέλιγε με το τρένο για το Μαξιμίρ.', d=3.6, bs=300),
   bt('m4', 14, kick='1991 · ΠΟΛΕΜΟΣ', big=['ΟΙ ΤΙΓΡΕΙΣ'], small='Παραστρατιωτική μονάδα με άντρες από την κερκίδα. Κατηγορήθηκε για εγκλήματα πολέμου.', d=4.0, bs=220),
   bt('own:o01', bw=True, kick='ΤΟ ΜΑΤΣ ΠΟΥ ΔΕΝ ΕΓΙΝΕ ΠΟΤΕ', big=['ULTRAS', 'ΕΠ. 3'], small='Όλη η ιστορία στο κανάλι μας. Ποιο ματς θυμάται ακόμα η πόλη σου;', d=3.4, bs=170),
 ]),
 # Ep.3 D — Greek countdown hook
 'e3d_sentra_el': dict(EL3, music=('cobblestone.mp3', 30), beats=[
   bt('m8', 10, kick='ΜΑΞΙΜΙΡ · 13.05.1990 · ΣΕΝΤΡΑ ΣΕ', big=['10'], count=[10, 9, 8, 7, 6, 5, 4, 3], step=0.7, stamp='ΔΕΝ ΕΦΤΑΣΕ ΠΟΤΕ ΣΤΟ 0', stamp_at=5.4, d=6.4, bs=520),
   bt('own:o03', bw=True, kick='ΝΤΙΝΑΜΟ ΖΑΓΚΡΕΜΠ – ΕΡΥΘΡΟΣ ΑΣΤΕΡΑΣ', big=['ΤΟ ΜΑΤΣ', 'ΔΕΝ ΕΓΙΝΕ', 'ΠΟΤΕ'], small='Ο φράχτης έπεσε. Η κερκίδα μπήκε στο γήπεδο.', d=3.6, bs=150),
   bt('own:o01', bw=True, kick='Ο ΑΡΧΗΓΟΣ · 21 ΕΤΩΝ', big=['Η ΚΛΩΤΣΙΑ', 'ΤΟΥ ΜΠΟΜΠΑΝ'], d=3.4, bs=150, pos='60% 40%'),
   bt('own:o05', bw=True, kick='5 ΒΗΜΑΤΑ · ΑΝΤΙΣΤΡΟΦΗ ΜΕΤΡΗΣΗ', big=['ΤΟ Νο.1', 'ΣΤΟ ΕΠΕΙΣΟΔΙΟ'], small='ULTRAS Επ.3 στο κανάλι μας.', d=3.2, bs=140),
 ]),
 # Ep.4 A — the film's own cold open, narrated: 18 days… freezes at 10
 'e4a_18days': dict(EN4, music=('cobblestone.mp3', 45), vo=('vo_ep4.wav', 0.0, 22.96), beats=[
   bt('m5', 3, bw=True, kick='TAHRIR · CAIRO · 2011 · DAYS TO GO', big=['18'], count=[18, 17, 16, 13, 11, 10], ctimes=[0, 1.74, 2.83, 3.83, 4.83, 5.83], stamp='STOP', stamp_at=6.8, d=7.93, bs=520),
   bt('m5', 1, kick='2 FEBRUARY 2011', big=['TEN DAYS', 'TO GO'], small='Tahrir Square, Cairo.', d=6.47, bs=160),
   bt('m5', 0, kick='DAY 9', big=['CAMELS.', 'HORSES.'], d=4.2, bs=180),
   bt('m5', 3, bw=True, kick='THE FRONT LINE', big=['FOOTBALL', 'FANS.'], d=4.36, bs=200),
   bt('m4', 37, kick='CAIRO → ISTANBUL', big=['HOW?', 'EP.4'], small='ULTRAS — five steps to the barricades, counted down.', d=3.2, bs=200),
 ]),
 # Ep.4 B — number shock + unfinished verdict countdown
 'e4b_coup': dict(EN4, music=('syntagma.mp3', 30), beats=[
   bt('m4', 39, kick='ISTANBUL · DECEMBER 2014', big=['35 FOOTBALL', 'FANS', 'CHARGED'], small='Beşiktaş’s group, Çarşı.', d=3.2, bs=140),
   bt('m4', 38, kick='THE CHARGE', big=['A COUP.'], small='Trying to overthrow the government. For joining a protest in a park.', d=3.6, bs=260),
   bt('m4', 41, kick='THE VERDICTS', big=['2015 · FREE', '2021 · RETRIAL'], small='Acquitted. Then the top court overturned it.', d=3.6, bs=200),
   bt('m4', 43, kick='2024 → ?', big=['THE ENDING', 'IS IN EP.4'], small='ULTRAS · The Barricades · on the channel.', d=3.2, bs=140, stamp='11 YEARS', stamp_at=1.4),
 ]),
 # Ep.4 C — Greek tribal call-out
 'e4c_united_el': dict(EL4, music=('hustle.mp3', 30), beats=[
   bt('m4', 37, kick='ΙΣΤΑΝΜΠΟΥΛ · 2013', big=['ΜΠΕΣΙΚΤΑΣ', 'ΦΕΝΕΡ', 'ΓΑΛΑΤΑ'], small='Ορκισμένοι αντίπαλοι. Στην ίδια πορεία.', d=3.4, bs=150),
   bt('m4', 41, kick='ΠΑΡΚΟ ΓΚΕΖΙ · ΤΑΞΙΜ', big=['ISTANBUL', 'UNITED'], small='Λίγες σκηνές και μερικά δέντρα έγιναν διαμαρτυρία σε όλη τη χώρα.', d=3.6, bs=190),
   bt('m4', 42, kick='ΣΤΗΝ ΠΡΩΤΗ ΓΡΑΜΜΗ', big=['ΤΣΑΡΣΙ'], small='Ο σύνδεσμος της Μπεσίκτας. 35 μέλη του δικάστηκαν για «πραξικόπημα».', d=3.8, bs=280),
   bt('m4', 43, kick='ΓΡΑΨΕ ΣΤΑ ΣΧΟΛΙΑ', big=['ΘΑ ΓΙΝΟΤΑΝ', 'ΣΤΗΝ ΑΘΗΝΑ;'], small='ULTRAS Επ.4 · Τα οδοφράγματα · στο κανάλι μας.', d=3.4, bs=140),
 ]),
 # Ep.4 D — Greek countdown hook
 'e4d_18_el': dict(EL4, music=('daysounds.mp3', 10), beats=[
   bt('m5', 3, bw=True, kick='ΚΑΪΡΟ · 2011 · ΜΕΡΕΣ ΠΟΥ ΜΕΝΟΥΝ', big=['18'], count=[18, 17, 16, 15, 13, 11, 10], step=0.75, stamp='ΣΤΟΠ', stamp_at=5.3, d=6.2, bs=520),
   bt('m5', 0, kick='ΜΕΡΑ 9 · ΠΛΑΤΕΙΑ ΤΑΧΡΙΡ', big=['ΚΑΜΗΛΕΣ.', 'ΑΛΟΓΑ.'], small='Εισβάλλουν στο πλήθος.', d=3.4, bs=170),
   bt('m5', 1, kick='ΠΟΙΟΙ ΤΟΥΣ ΣΤΑΜΑΤΗΣΑΝ;', big=['ΑΧΛΙ +', 'ΖΑΜΑΛΕΚ'], small='Αντίπαλοι για μια ζωή, στην ίδια πλευρά.', d=3.6, bs=180),
   bt('m4', 37, kick='5 ΒΗΜΑΤΑ · ΑΝΤΙΣΤΡΟΦΗ ΜΕΤΡΗΣΗ', big=['ΤΟ Νο.1', 'ΣΤΟ ΕΠ.4'], small='ULTRAS · Τα οδοφράγματα · στο κανάλι μας.', d=3.2, bs=150),
 ]),
}
