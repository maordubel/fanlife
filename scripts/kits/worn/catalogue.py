"""The shirts read off the archive's own catalogue drawings (owner, 23.12.2026: the archive is an authorised source): the cloth
is traced (`trace.py`), and beside each shirt stands what the eye read off the drawing: neck, collar, the maker's and the
sponsor's own print and its ink. Then every record of the four clubs is written.
    python3 scripts/kits/worn/catalogue.py && npm run kits:worn
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from checked import *
from trace import trace
Y, G, N = '#ffe100', '#0f7d48', '#1b2340'
PU, AD3, KO, UM = '@maker', '@maker', MK + 'maker-kappa-omini.png', 'umbro-diamond'
SM, IBI = '/kits/marks/sponsor-stoiximan.webp', '/kits/marks/sponsor-ibi.svg'
BOOK = {c: {k['id']: k for k in json.load(open(R + f'content/generated/kit-svgs/{c}.json'))['kits']} for c in ('hapoel-tel-aviv', 'panathinaikos', 'olympiacos', 'aek-athens')}
def panel(c, w, y, h): return ['poly', c, [-w / 2, round(y - h / 2, 3), w / 2, round(y - h / 2, 3), w / 2, round(y + h / 2, 3), -w / 2, round(y + h / 2, 3)]]
def T(club, id, neck, collar, mak=None, spo=None, ink=None, crest='@crest', edge=None, adi=None, stars=0, on=None, sink=None, sw=None, cw=.064, cink=None, mw=None, sy=None, base=None, sleeve=None, extra=(), front=(), arms=None, inner=None, cuff=None, **o):
    """one traced shirt. mak/ink: the maker's print and its ink; spo/sink: the sponsor's; on: the plain field it is printed on; adi: three stripes on the shoulder; stars over the crest"""
    k = BOOK[club][id]; t = trace(R + 'public' + k['image'], stripes=bool(adi), **o); at = t['at']; M = []
    if mak:
        a = at['maker'] or at['mid']; x, y = (a['x'], a['y']) if a else (-.1, .5)
        if at['mid'] and not at['maker'] and at['crest']: x = 0
        w = mw or (.05 if mak == '@maker' else .058); M.append(m('maker', mak, 0 if x == 0 else round(-min(.112, max(.085, -x * .86)), 3), round(min(.52, max(.49, y)), 3), w, ink))
    if crest:
        a = at['crest']; mid = a is None and at['mid'] is not None; M.append(m('crest', crest, round(at['mid']['x'], 3) if mid else .102, round(min(.51, max(.48, (a or at['mid'] or {'y': .5})['y'] - (.008 if stars else 0))), 3), cw, cink))
        c = M[-1]
        for i in range(stars): u = (i - (stars - 1) / 2); M.append(m('star', 'star', round(c['x'] + u * .015, 4), round(c['y'] + cw * .62 - abs(u) * .0025, 4), .011, '#d5ab52'))
    if spo:
        a = at['sponsor'] or {'y': .39, 'w': .22}; y = sy or round(min(.42, max(.365, a['y'] + .035)), 3)
        if spo == 'voda': M += [m('sponsor', 'vodafone-ball', 0, y + .024, .064), m('sponsor', 'vodafone-word', 0, y - .03, .19, sink)]
        elif spo == 'voda1': M += [m('sponsor', 'vodafone-ball', -.096, y, .034), m('sponsor', 'vodafone-word', .02, y, .175, sink)]
        else: M.append(m('sponsor', spo, 0, y, sw or round(min(.265, max(.15, a['w'] * .84)), 3), sink))
        if on:
            s = M[-1]; low = .1 if spo == 'voda' else s['w'] * (s['r'] or .3) + .016
            front = [panel(on, .23 if spo in ('voda', 'voda1') else round(s['w'] + .014, 3), y, .13 if spo == 'voda' else .055 if spo == 'voda1' else round(low, 3))] + list(front)
    if mak in (KO, 'kappa-word'): M += [m('maker', KO, 0, y_, .034, ink, on=o_) for o_ in ('left', 'right') for y_ in (.13, .165, .2)]
    M += list(extra); r = {'ref': 'public' + k['image'], 'base': base or t['base'], 'neck': neck, 'collar': collar, 'sleeve': sleeve or t['sleeve']}
    if edge: r['edge'] = edge
    if inner: r['inner'] = inner
    f = t.get('front', []) + ([['shoulder', adi, .008, .008]] if adi else []) + list(front)
    if f: r['front'] = f
    r['back'] = [p for p in f if p[0] == 'shoulder'] + (t.get('front', []) if o.get('round') else [])
    A = t['arms'] if arms is None else arms
    if A: r['arms'] = A
    if cuff or t.get('cuff'): r['cuff'] = cuff or t['cuff']
    r['marks'] = M
    return r

EX = {'o': {'24': dict(cols_=22), '37': dict(cols_=22), '40': dict(cols_=22), '43': dict(cols_=22), '46': dict(cols_=22), '49': dict(cols_=22), '52': dict(cols_=22), '53-v2': dict(cols_=22), '56': dict(cols_=22), '57-v2': dict(cols_=22), '60': dict(cols_=22), '63': dict(cols_=22), '66': dict(cols_=22), '69': dict(cols_=22), '26': dict(cols_=30), '29': dict(cols_=40), '32-v2': dict(cols_=40), '35': dict(cols_=40), '64': dict(tex=34), '65': dict(tex=34), '58': dict(tex=34), '59': dict(tex=34), '62': dict(tex=34), '25': dict(sym=False), '71': dict(sym=False)}, 'a': {'30': dict(cols_=22), '31': dict(cols_=22), '34': dict(cols_=22), '42': dict(cols_=22), '54': dict(cols_=22), '55-v2': dict(cols_=22), '23': dict(cols_=26, sym=False), '20': dict(sym=False), '24': dict(sym=False), '45': dict(tex=34, least=9)}, 'p': {'45': dict(cols_=22), '50': dict(cols_=22), '47': dict(cols_=22)}}   # how some drawings are read: stripes standing on under the marks, a print all over, two unlike halves
AEK = {}
SP0 = dict(sp=(45, 45, 105, 69))
for i_ in ('01', '03', '05', '09'): EX['a'].setdefault(i_, {}).update(SP0)
for i_ in ('30', '31', '33-v2', '34', '36'): EX['o'].setdefault(i_, {}).update(sym=False)
EX['o'].setdefault('68', {}).update(sym=True); EX['o'].setdefault('48', {}).update(tex=34); EX['o'].setdefault('54', {}).update(tex=34); EX['o'].setdefault('70', {}).update(tex=40)
def a(id, *q, **o): AEK[id] = T('aek-athens', id, *q, **{**EX.get('a', {}).get(id[6:], {}), **o})
KK = '#262626'
a('cof-k-01', 'crew', Y, SW, 'alpha-digital', K, sw=.15); a('cof-k-02', 'vee', W, SW, 'alpha-digital-ink', '#1b86c9', sink=K, sw=.15, plain=True, sleeve='#0f97dd', front=[['fade', '#a9d8e6', '#0f97dd', .42, .16], ['polys', '#0f97dd', [.16, .74, .3, .74, .3, .2, .185, .4]]])
a('cof-k-03', 'crew', Y, SW, MK + 'piraeus-bank-2000.svg', K, on='#ffffff', sw=.2); a('cof-k-04', 'crew', W, SW, MK + 'piraeus-bank-2000.svg', W, on='#ffffff', sw=.2)
a('cof-k-05', 'crew', K, SW, None, K); a('cof-k-06', 'crew', W, SW, None, K)
TIM, LG, LGG = MK + 'tim-2005.svg', MK + 'lg-aek-period.svg', OWN + 'lg-grey.svg'
for i, c, mi, st in (('07', K, K, K), ('08', Y, Y, Y), ('09', '#8fd0ea', '#1d4f91', '#8fd0ea'), ('10', Y, Y, Y), ('11', K, K, K)): a('cof-k-' + i, 'vee', c, AD3, TIM, mi, adi=st, sw=.235)
a('cof-k-12', 'crew', K, AD3, LGG, K, adi=K, sw=.2); a('cof-k-13', 'crew', Y, AD3, LG, Y, adi=K, sw=.2)
for i, n, c, mi, l in (('14', 'vee', K, K, LGG), ('15', 'vee', Y, Y, LG), ('16', 'crew', W, K, LGG), ('17', 'vee', K, Y, LG), ('18', 'polo', Y, K, LGG), ('19', 'polo', '#6b4048', '#e8dcc0', LG)): a('cof-k-' + i, n, c, PU, l, mi, sw=.2, mw=.052)
for i, n, c, mi in (('20', 'vee', Y, K), ('21', 'crew', Y, Y), ('22', 'crew', Y, Y), ('23', 'vee', K, Y), ('24', 'vee', Y, K), ('25', 'crew', '#ee7f3f', W)): a('cof-k-' + i, n, c, PU, None, mi, mw=.052)
a('cof-k-26', 'polo', '#ffc600', PU, 'kino', K, sw=.17); a('cof-k-27', 'vee', K, PU, 'kino', Y, sw=.17, cols_=26, sym=False)
ST, PM = 'stoichima', MK + 'pame-stoixima.svg'
for i, n, c, mi in (('28', 'crew', KK, Y), ('29', 'crew', '#ee5e78', K), ('30', 'vee', KK, W), ('31', 'vee', KK, W), ('32', 'vee', '#6d6470', W), ('33', 'crew', KK, W)): a('cof-k-' + i, n, c, SW, ST, mi, sw=.24)
CP = 'capelli'
for i, n, c, mi in (('34', 'crew', Y, W), ('35', 'crew', Y, Y), ('36', 'polo', Y, Y), ('37', 'vee', KK, W), ('38', 'crew', KK, K), ('39', 'polo', KK, Y), ('40', 'vee', KK, Y), ('41', 'vee', '#44545a', '#44545a')): a('cof-k-' + i, n, c, CP, PM, mi, sw=.21, mw=.075)
for i, n, c, mi in (('42', 'crew', '#ffcf0c', K), ('43', 'crew', '#333333', W), ('44', 'crew', '#0b57a4', W), ('45', 'vee', KK, K), ('46', 'crew', '#ffdc45', K), ('47', 'crew', '#86202f', W), ('48', 'crew', K, K), ('49', 'crew', '#fb6407', K), ('50', 'crew', '#1d1d1d', W), ('51', 'crew', K, K), ('52', 'crew', W, K), ('53', 'crew', K, Y), ('54', 'crew', K, K), ('55-v2', 'crew', K, Y), ('56', 'crew', W, '#e5b817'), ('57', 'crew', Y, Y)): a('cof-k-' + i, n, c, SW, PM, mi, sw=.21)

OLY = {}
def o(id, *q, **z): OLY[id] = T('olympiacos', id, *q, **{**EX.get('o', {}).get(id[6:], {}), **z})
RD, SMT, SMK, SMW = '#e2131f', MK + 'siemens-mobile-teal.svg', MK + 'siemens-mobile-black.svg', MK + 'siemens-mobile-white.svg'
o('cof-k-01', 'vee', RD, UM, SMT, K, on='#ffffff', sw=.19, cols_=22); o('cof-k-02', 'vee', W, UM, SMT, K, sw=.19); o('cof-k-03', 'vee', RD, UM, SMT, K, on='#ffffff', sw=.19, cols_=22); o('cof-k-04', 'polo', K, UM, SMW, W, edge=[RD], sw=.19)
o('cof-k-05', 'polo', RD, UM, SMK, W, on='#ffffff', sw=.19, stars=3, cols_=22); o('cof-k-06', 'polo', '#1d2b36', UM, SMW, W, edge=[RD], sw=.19, stars=3); o('cof-k-07', 'polo', RD, UM, SMK, K, on='#ffffff', sw=.19, stars=3, cols_=22); o('cof-k-08', 'crew', KK, UM, SMW, RD, sw=.19, stars=3)
SI = MK + 'siemens-2005.svg'
o('cof-k-09', 'vee', W, PU, SI, W, on='#ffffff', sink=K, sw=.21, stars=3, cols_=40); o('cof-k-10', 'vee', K, PU, SI, W, sink=W, sw=.21, stars=3); o('cof-k-11', 'vee', W, PU, SI, RD, sink=K, sw=.21, stars=3)
o('cof-k-12', 'crew', W, PU, 'voda1', K, on='#ffffff', sink=RD, stars=3, cols_=30); o('cof-k-13', 'crew', W, PU, 'voda1', RD, sink=RD, stars=3); o('cof-k-14', 'vee', W, PU, 'voda', K, on='#ffffff', sink=RD, stars=3, cols_=40); o('cof-k-15', 'vee', W, PU, 'voda', RD, sink=RD, stars=3); o('cof-k-16', 'vee', W, PU, 'voda', K, sink=RD, stars=3)
o('cof-k-17', 'vee', W, PU, 'voda', K, on='#ffffff', sink=RD, stars=3, cols_=30); o('cof-k-18', 'polo', KK, PU, 'voda', W, edge=[RD], sink=W, stars=3)
CB, CBW = MK + 'citibank-2009.svg', MK + 'citibank-2009-white.svg'
o('cof-k-19', 'polo', W, PU, CB, K, on='#ffffff', sw=.21, stars=3, cols_=40); o('cof-k-20', 'polo', '#2b2d3a', PU, CBW, W, sw=.21, stars=3); o('cof-k-21', 'polo', '#75797c', PU, CBW, W, sw=.21, stars=3)
o('cof-k-22', 'vee', RD, PU, None, W, stars=3, front=[panel('#ffffff', .26, .39, .085)], cols_=40); o('cof-k-23', 'vee', KK, PU, None, '#c9a35a', stars=3)
SR, SW_ = 'stoichima-red', 'stoichima-white'
GD = '#c9a45c'
for i, n, c, mi, s, on in (('24', 'polo', W, GD, SR, '#ffffff'), ('25', 'vee', W, K, SR, None), ('26', 'vee', RD, GD, SR, '#ffffff'), ('27', 'vee', W, W, SR, None), ('28', 'crew', '#2b3560', GD, SW_, None), ('29', 'vee', W, GD, SR, '#ffffff'), ('30', 'crew', '#343d63', W, SW_, None), ('31', 'crew', W, W, SR, None)): o('cof-k-' + i, n, c, PU, s, mi, on=on, sw=.24, stars=3)
UN = MK + 'unicef-2012.svg'
for i, n, c, mi, s, on in (('32-v2', 'vee', W, GD, None, '#ffffff'), ('33-v2', 'crew', '#343d63', W, W, None), ('34', 'crew', W, W, None, None), ('35', 'vee', W, GD, None, '#ffffff'), ('36', 'crew', '#343d63', W, W, None)): o('cof-k-' + i, n, c, PU, UN, mi, on=on, sink=s, sw=.22, stars=4)
SG = 'stoiximan-gr'
for i, n, c, mi, st in (('37', 'vee', W, W, RD), ('38', 'vee', '#c22a4a', W, '#c22a4a'), ('39', 'vee', W, W, W), ('40', 'crew', RD, RD, None), ('41', 'vee', RD, RD, RD), ('42', 'polo', W, RD, RD), ('43', 'vee', RD, GD, None), ('44', 'vee', N, N, None), ('45', 'polo', '#c4162a', '#e6c98a', None), ('46', 'crew', W, GD, GD), ('47', 'vee', W, RD, None), ('48', 'crew', W, W, W), ('49', 'crew', W, W, RD), ('50', 'vee', W, W, None), ('51', 'crew', '#24407f', W, W)): o('cof-k-' + i, n, c, AD3, SG, mi, adi=st, sw=.185, stars=4)
for i, n, c, mi, st, si, on in (('52', 'vee', RD, GD, None, RD, '#ffffff'), ('53-v2', 'vee', RD, GD, None, RD, '#ffffff'), ('54', 'polo', '#1296b5', '#ee8a3c', '#ee8a3c', W, None), ('55', 'polo', W, W, None, W, None), ('56', 'crew', W, RD, W, RD, '#ffffff'), ('57-v2', 'crew', W, RD, W, RD, '#ffffff'), ('58', 'crew', '#1f56ab', W, W, W, None), ('59', 'crew', '#b9babd', W, W, RD, None), ('60', 'vee', W, RD, W, RD, '#ffffff'),
    ('61', 'vee', '#3a4a9c', RD, RD, W, None), ('62', 'vee', W, W, W, RD, None), ('63', 'crew', RD, W, W, RD, '#ffffff'), ('64', 'crew', W, W, '#8fc7ea', RD, None), ('65', 'crew', '#6b6d78', W, '#f07a28', W, None), ('66', 'crew', '#c4162a', RD, W, RD, '#ffffff'), ('67', 'crew', RD, RD, RD, RD, None), ('68', 'crew', '#0a32c8', W, None, W, None), ('69', 'crew', W, RD, RD, RD, '#ffffff'), ('70', 'crew', RD, RD, RD, RD, None), ('71', 'crew', RD, RD, RD, W, None)):
    o('cof-k-' + i, n, c, AD3, SM, mi, adi=st, sink=si, on=on, sw=.215, stars=5 if i == '71' else 4)

PAO = {}
def p(id, *q, **z): PAO[id] = T('panathinaikos', id, *q, **{**EX.get('p', {}).get(id[6:], {}), **z})
OT, OB, LEAF = MK + 'ote-oval.svg', '#2b55a5', dict(crest=LF, cink=G, cw=.054)
p('cof-k-02', 'polo', W, AD3, OT, G, sink=OB, adi=W, sw=.18); p('cof-k-04', 'polo', '#1c6b45', AD3, OT, W, sink=W, adi=W, sw=.18); p('cof-k-05', 'vee', '#1c6b45', AD3, OT, G, sink=OB, adi=W, sw=.18); p('cof-k-07', 'vee', W, AD3, OT, G, sink=OB, adi='#1c6b45', sw=.18); p('cof-k-09', 'vee', W, AD3, OT, G, sink=OB, adi='#1c6b45', sw=.18)
CO = MK + 'cosmote-home.svg'; LM = ('#8dc63f',)
p('cof-k-11', 'vee', '#1c6b45', AD3, 'cosmote-globe', G, adi=W, sw=.22); p('cof-k-13', 'vee', '#1c6b45', AD3, CO, G, on='#3f9b3f', adi=W, sw=.16); p('cof-k-15', 'vee', W, AD3, CO, G, on='#3f9b3f', adi='#1c6b45', sw=.16)
p('cof-k-17', 'polo', W, AD3, 'cosmote-green', G, adi='#1c6b45', sw=.21, **LEAF); p('cof-k-19', 'crew', W, AD3, 'cosmote-green', G, adi=G, sw=.21, **LEAF); p('cof-k-21', 'polo', W, AD3, 'cosmote-green', G, adi=G, sw=.21, **LEAF)
LI = '#a9d141'
p('cof-k-23', 'crew', LI, AD3, 'opap-2011', W, adi=LI, sw=.115, sy=.385, crest=LF, cink=W, cw=.054); p('cof-k-24', 'polo', '#176a58', AD3, 'opap-blue', G, adi='#176a58', sw=.115, sy=.385, **LEAF)
p('cof-k-26', 'vee', '#4fa64a', AD3, ST, '#4fa64a', adi='#4fa64a', sw=.24, crest=LF, cink='#4fa64a', cw=.054); p('cof-k-27', 'vee', '#1f55a8', AD3, ST, '#1f55a8', adi='#1f55a8', sw=.24, **LEAF)
p('cof-k-29', 'vee', W, PU, ST, W, sw=.24, crest=LF, cink=W, cw=.054, d=7); p('cof-k-30', 'vee', W, PU, ST, G, sw=.24, **LEAF); p('cof-k-32', 'crew', G, PU, ST, G, sw=.24, **LEAF); p('cof-k-33', 'crew', KK, PU, ST, W, sw=.24, **LEAF)
for i, n, c, mi, s in (('35', 'crew', KK, W, ST), ('36', 'vee', G, G, ST), ('38', 'crew', '#51349a', W, PM), ('39', 'crew', W, K, PM)): p('cof-k-' + i, n, c, SW, s, mi, sw=.24 if s == ST else .21, **LEAF)
for i, n, c, mi, s, si in (('42', 'crew', G, W, PM, None), ('43', 'vee', W, K, PM, None), ('45', 'vee', G, G, PM, None), ('46', 'vee', G, W, PM, None), ('48', 'vee', G, G, PM, None), ('49', 'crew', G, G, PM, None), ('51', 'crew', G, G, SM, G), ('52', 'crew', '#8ee000', '#8ee000', SM, '#8ee000')): p('cof-k-' + i, n, c, KO, s, mi, sink=si, sw=.21, mw=.05, **{**LEAF, 'cink': '#8ee000' if i == '52' else G})
S24, SH = CK + 'panathinaikos/marks/stoiximan-2024.svg', 'little-shelter'
p('cof-k-54', 'crew', W, AD3, SM, G, adi=G, sink=G, sw=.215, **LEAF, cols_=22); p('cof-k-55', 'crew', KK, AD3, SM, '#1d9a5c', sink='#1d9a5c', sw=.215, crest=LF, cink='#1d9a5c', cw=.054, d=6); p('cof-k-57', 'crew', '#0b5a4c', AD3, S24, '#0b5a4c', sw=.22, **LEAF); p('cof-k-58', 'crew', '#0d8a5e', AD3, SM, '#0d8a5e', sink='#0d8a5e', adi='#0d8a5e', sw=.215, crest=LF, cink='#1d9a5c', cw=.054)
p('cof-k-60', 'polo', W, AD3, SH, '#0b5a4c', adi='#0b5a4c', sink='#0b5a4c', sw=.185); p('cof-k-61', 'crew', N, AD3, SH, '#0f9a76', adi='#c9a7dc', sink='#f0bfe4', sw=.185, crest=LF, cink='#0f9a76', cw=.054, cols_=22)

def h(id, *q, **z): H[id] = T('hapoel-tel-aviv', id, *q, **{**EX.get('h', {}).get(id[6:], {}), **z})
HR, CRH = '#e2131f', CK + 'hapoel-tel-aviv/crests/'
h('cof-k-02', 'vee', W, 'diadora-2002', 'keter-latin', K, sink=HR, crest=CRH + 'keter-red.png', sw=.17); h('cof-k-05', 'vee', W, UM, MK + 'subaru-shirt-2006-red.svg', HR, crest=CRH + 'keter-red.png', sw=.2); h('cof-k-07', 'vee', W, UM, MK + 'umbro-wordmark-2000.svg', K, sink='#4a4a4c', crest=C27, sw=.2)
h('cof-k-09', 'crew', HR, 'kappa-word', MK + 'boney-hatichon-shirt.svg', K, crest=C27, sw=.2, mw=.07); h('cof-k-11', 'crew', W, 'kappa-word', None, '#9a9ca2', crest=C27, mw=.07); h('cof-k-13', 'vee', K, UM, MK + 'fujicom-shirt.svg', W, crest=C27, sw=.22)
h('cof-k-17', 'vee', W, SW, MK + 'fujicom-shirt-red.svg', K, crest=C23, sw=.22); h('cof-k-18', 'vee', K, SW, MK + 'fujicom-shirt.svg', W, crest=C23, sw=.22)
AR, HC = MK + 'arkia-shirt-', MK + 'hachshara-shirt-'
h('cof-k-20', 'vee', K, 'macron-word', AR + 'home.svg', W, crest=C23, sw=.17, mw=.075, d=7); h('cof-k-21-v2', 'crew', W, 'macron-word', AR + 'away.svg', K, crest=C23, sw=.17, mw=.075); h('cof-k-22', 'polo', HR, 'macron-word', AR + 'home.svg', K, on=HR, crest=C23, sw=.17, mw=.075, cols_=30)
MA = 'macron-man'
h('cof-k-25', 'vee', W, MA, HC + 'red.svg', '#77787c', crest=C23, sw=.235, mw=.04); h('cof-k-26', 'vee', K, MA, HC + 'white.svg', W, crest=C23, sw=.235, mw=.04)
h('cof-k-29', 'crew', K, AD3, HC + 'white.svg', W, adi=W, crest=C23, sw=.235, d=7); h('cof-k-30', 'crew', W, AD3, HC + 'red.svg', K, adi=K, crest=C23, sw=.235, d=5)
h('cof-k-32', 'crew', W, SW, IBI, K, sink=K, crest=C23, sw=.2, d=4, tex=34); h('cof-k-33', 'crew', K, SW, IBI, W, crest=C23, sw=.2, d=4, tex=34)

# read by hand: halftone, slanted bars and yokes the tracer cannot follow
def Q(c, *pts): return ['poly', c, [round(v, 4) for x, y in pts for v in ((x / 3.267 - 74.2) * .00562, .336 + (55 - y / 3.267) * (.00726 if y / 3.267 < 55 else .00487))]]
def tone(c, y, h, soft, up=1, down=1): return [['h', c, y, h]] + [['h', c, round(y + s * (h / 2 + .004 + i * .0085), 4), round(.0062 * (1 - i / (soft / .0085)), 4)] for s in ([1] if up else []) + ([-1] if down else []) for i in range(int(soft / .0085))]
BLOCKS = [[(242.4 + m_ * a, b) for a, b in q] for m_ in (1, -1) for q in ([(56, 14), (74, 19), (71, 34), (53, 28)], [(80, 21), (98, 27), (94, 42), (77, 36)], [(104, 30), (122, 37), (117, 52), (100, 45)])]
def fix(book, id, **o): book[id] = {**book[id], **o}
D3 = '#333333'
fix(AEK, 'cof-k-37', base=Y, sleeve=D3, back=[], arms=[['h', Y, .026, .004], ['h', Y, .036, .002]], front=[Q(D3, (95, 118), (152, 38), (150, -10), (80, -10), (80, 118)), Q(D3, (140, 152), (212, 45), (212, 0), (292, 0), (285, 30), (203, 152)), Q(D3, (282, 152), (345, 38), (345, -10), (410, -10), (410, 30), (388, 62), (327, 152)),
    Q(D3, (90, 217), (148, 217), (105, 285), (90, 308)), Q(D3, (90, 398), (205, 217), (277, 217), (142, 420), (90, 420)), Q(D3, (196, 420), (332, 217), (395, 217), (395, 232), (268, 408), (260, 420)), Q(D3, (332, 420), (395, 325), (395, 420))])
fix(AEK, 'cof-k-38', front=tone(Y, .55, .055, .075), arms=[], back=[])
fix(AEK, 'cof-k-40', front=[t for y in (.43, .29, .18, .06) for t in tone('#6a6462', y, .008, .042)], arms=[], cuff=[[Y, .016]], back=[])
for i in ('35', '36'): fix(AEK, 'cof-k-' + i, front=[], arms=[], back=[])
for i in ('35', '36', '37', '38', '39', '40', '41'):   # the maker's blocks along the shoulder
    c_ = '#44545a' if i == '41' else Y; AEK['cof-k-' + i].update(front=AEK['cof-k-' + i].get('front', []) + [Q(c_, *q) for q in BLOCKS], arms=AEK['cof-k-' + i].get('arms', []) + [['polys', c_, [.006, y, .024, y, .024, y + .02, .006, y + .02]] for y in (.2, .23)])
bk = '#1d1d1d'
fix(AEK, 'cof-k-57', arms=[], back=[], cuff=[[Y, .03]], front=[['poly', Y, [x - w, a, x + w, a, x + w, b, x - w, b]] for x in (-.186, -.094, 0, .094, .186) for w in (.026 if x else .017,) for a, b in ((-.03, .2), (.5, .76))] + [['v', bk, x + d, .0032] for x in (-.186, -.094, 0, .094, .186) for d in (-.013, 0, .013)] + [['h', bk, round(y, 3), .0042] for y in [.005 + i * .0105 for i in range(19)]] + [['h', bk, round(.505 + i * .0105, 3), round(.0062 - i * .00012, 4)] for i in range(20)])
def chev(id, yoke):
    b = AEK[id]['base']; fix(AEK, id, back=[], front=[['polys', yoke, [0, .49, .035, .55, .19, .605, .22, .76, 0, .76]], ['weave', 'diamond', .03, .04], curve(Y, [(-.001, .482), (.036, .546), (.205, .604)], .0045), ['polys', Y, [.224, -.03, .3, -.03, .3, .16, .232, .14]]], collar=Y, neck='crew')
chev('cof-k-21', '#38434e'); chev('cof-k-22', '#6f7f88')
for i in ('23', '27'): AEK['cof-k-' + i]['front'].append(['poly', AEK['cof-k-' + i]['base'], [-.32, .4, -.2, .42, -.02, .56, .03, .64, .03, .76, -.32, .76]])
AEK['photo-k-01'] = {**AEK['cof-k-36'], 'ref': 'public/club-kits/aek-athens/cfs/third-2018-19-2.webp'}

# AEK 1993/94 and 1994/95: the big prints of the photographs, laid over the cloth
SHOP = 'public/club-kits/aek-athens/shop/vintagefootballshirts-'; INKK = '#1c1c1c'
AEK['photo-k-02'] = rec(SHOP + '1993-94-aek-athens-home-shirt-xl-24331.webp', '#fee21c', 'polo', INKK, [m('patch', 'aek-1993-print', .117, .347, .209, INKK), mk('basic', .05, .515, -.07, INKK), crest('@crest', .056, .5, .095), sp('phoenix', .19, .385, INKK)], edge=['#f2c230'], cuff=[['#fee21c', .012], [INKK, .012]], back=[])
AEK['photo-k-03'] = rec(SHOP + '1994-95-aek-athens-champions-league-home-shirt-s.webp', '#1b1b1b', 'polo', INKK, [m('patch', 'aek-1994-print', 0, .35, .47, '#ffb612'), mk('basic', .054, .515, -.08), crest('@crest', .058, .505, .098), sp('phoenix', .2, .385)], edge=['#ffcb2e'], sleeve='#ffb612', cuff=[['#ffd23c', .012], [INKK, .012]], back=[], arms=[['polys', '#1b1b1b', [.08, .26, .12, .2, .1, .15, .15, .12, .13, .07, .26, .05, .26, .26]]])
AEK['cof-k-05'].update(front=[curve(INKK, [(.08, .69), (.2, .52), (.172, .3)], .0026), curve(INKK, [(.172, .3), (.166, .2), (.17, .1)], .0026), curve(INKK, [(.17, .1), (.09, .076), (-.002, .058)], .0026)], back=[]); AEK['cof-k-06'].update(front=[curve(W, [(.08, .69), (.2, .52), (.172, .3)], .0026), curve(W, [(.172, .3), (.166, .2), (.17, .1)], .0026), curve(W, [(.17, .1), (.09, .076), (-.002, .058)], .0026)], back=[])
for i in ('01', '03'): AEK['cof-k-' + i].update(base='#262626', front=[['v', Y, x, w] for x, w in ((-.128, .036), (-.045, .043), (.045, .043), (.128, .036))] + [['polys', '#262626', [.1, .3, .112, .16, .16, -.03, .1, -.03]], ['polys', Y, [.192, .76, .214, .74, .212, .5, .206, .35, .178, .05, .155, -.04, .125, -.04, .16, .12, .188, .35]]])
AEK['cof-k-09'].update(front=[['v', '#c5e8f0', x, .052] for x in (-.115, 0, .115)] + [['v', '#93d3e2', x, .036] for x in (-.115, 0, .115)] + [['poly', W, [-.3, .53, .3, .53, .3, .8, -.3, .8]], ['polys', '#93d3e2', [.3, .62, .2, .56, .208, .48, .24, .4, .3, .4]], ['shoulder', '#93d3e2', .008, .008]], back=[])
# Olympiacos: yokes, bands and fades read by eye
def only(id, *inks): OLY[id]['front'] = [p_ for p_ in OLY[id].get('front', []) if p_[0] != 'poly' or p_[1] in inks]
OLY['cof-k-06'].update(front=[['h', '#6f7d78', y, .003] for y in (.09, .14, .19, .24, .29, .345, .4, .46, .52, .57)], back=[['h', '#6f7d78', y, .003] for y in (.09, .14, .19, .24, .29, .345, .4, .46, .52, .57)])
OLY['cof-k-10'].update(base='#232326', sleeve='#1d1d20', front=[['fade', '#232326', '#8a8a8e', .2, -.03], ['polys', RD, [.12, .74, .135, .74, .21, .52, .205, .44, .17, .36, .196, .47]], ['polys', RD, [.3, .4, .22, .34, .225, .22, .3, .22]]], back=[])
OLY['cof-k-41'].update(front=[['polys', '#7d8488', [0, .47, .3, .53, .3, .57, 0, .51]], ['polys', '#b4b8bc', [0, .5, .3, .56, .3, .61, 0, .55]], ['shoulder', RD, .008, .008]], back=[['shoulder', RD, .008, .008]])
OLY['cof-k-42'].update(front=[['h', RD, .02, .03], ['shoulder', RD, .008, .008]], arms=[['h', RD, .06, .016]], back=[['h', RD, .02, .03]])
OLY['cof-k-47'].update(front=[['poly', RD, [-.3, .6, .3, .6, .3, .8, -.3, .8]], ['h', RD, .578, .012], ['sides', RD, .236]], back=[])
OLY['cof-k-55'].update(front=camo('#2e3a5c', 5, 30), back=[], arms=[], cuff=[['#1b2340', .012], [W, .022]])
for i, c_ in (('58', '#2a63b8'), ('59', '#aeb0b4'), ('62', '#cfd1d4')): OLY['cof-k-' + i]['front'] = camo(c_, int(i), 46) + OLY['cof-k-' + i].get('front', [])
for i in ('52', '53-v2'): OLY['cof-k-' + i]['front'] = OLY['cof-k-' + i]['front'] + tone(RD, .72, .15, .11, up=0)
for i in ('37', '38'): OLY['cof-k-' + i]['front'] = [p_ for p_ in OLY['cof-k-' + i]['front'] if p_[0] != 'poly' or max(p_[2][1::2]) > .07] + [['h', '#f2744d' if i == '37' else '#8d3358', .03, .012]]

for i in ('30', '33-v2', '36'): OLY['cof-k-' + i].update(front=[['poly', RD, [-.24, .588, -.06, .662, -.06, .676, -.24, .604]]], back=[])
for i in ('31', '34'): OLY['cof-k-' + i].update(front=[['poly', RD, [-.3, .575, -.05, .545, .1, .49, .3, .45, .3, .8, -.3, .8]]], back=[['h', RD, .7, .1]])
# Panathinaikos and Hapoel: the same
def less(book, id, *inks): book[id]['front'] = [p_ for p_ in book[id].get('front', []) if p_[0] not in ('poly', 'polys') or p_[1] not in inks]
for i in ('32', '36'): PAO['cof-k-' + i].update(front=[['shoulder', G, .035, 0, 1]], back=[['shoulder', G, .035, 0, 1]])
PAO['cof-k-24'].update(front=[['shoulder', '#176a58', .008, .008]])
PAO['cof-k-33'].update(front=[['fade', '#2b2b30', '#2a49a8', .46, .1], ['weave', 'hoops', .006, -.12], ['shoulder', G, .035, 0, 1]], back=[['fade', '#2b2b30', '#2a49a8', .46, .1], ['shoulder', G, .035, 0, 1]])
PAO['cof-k-51'].update(front=[['h', G, .47, .06], ['h', G, .512, .006], ['h', G, .428, .006], ['h', G, .02, .012]], back=[['h', G, .02, .012]])
for i in ('45', '46', '52', '19'): less(PAO, 'cof-k-' + i, '#8ee000', *[p_[1] for p_ in PAO['cof-k-' + i]['front'] if p_[0] == 'poly' and i != '45' and int(p_[1][3:5], 16) > int(p_[1][1:3], 16) + 50])
H['cof-k-11'].update(front=[], back=[])
for i, c_, d_ in (('05', HR, .0), ('07', HR, .0)): H['cof-k-' + i].update(front=[['poly', c_, [-.158, .8, -.148, .8, -.148, .6, -.158, .6]], ['poly', c_, [-.24, .565, -.24, .58, -.1, .68, -.1, .665]], curve(c_, [(.235, .14), (.2, .03), (.13, -.02)], .003)], back=[])
H['cof-k-29'].update(front=[p_ for p_ in H['cof-k-29']['front'] if p_[1] == '#ffffff' and False or p_[0] == 'poly' and int(p_[1][1:3], 16) < 120 or p_[0] == 'shoulder'] + [['polys', W, [.205, .5, .3, .5, .3, .2, .235, .2, .215, .36]]])

# Hapoel 1997/98, off the owner's own picture
H['kit-kit-1997-98-home'] = rec('public/club-kits/hapoel-tel-aviv/references/owner-1997-98-home.png', '#d20a1e', 'polo', W, [mk(SW, .058, .5, -.1), crest('hapoel-1997', .062, .505, .1), sp(KH, .19, .37)], edge=[W, '#c8142a', W], sleeve=W, cuff=[[W, .012], ['#c8142a', .006]], arms=[['polys', '#d20a1e', [.085, -.03, .27, -.03, .27, .27, .155, .27, .13, .13]]], back=[])

if __name__ == '__main__':
    import photos as F; P.update(PAO); P.update(F.P); OLY.update(F.O); H.update(F.H)
    import re, described as D; YEAR = {k['id']: int(re.search(r'\d{4}', k['season'])[0]) for k in json.load(open(R + 'content/generated/kit-svgs/olympiacos.json'))['kits']}
    AEK.update(D.aek(AEK)); OLY.update(D.olympiacos(OLY)); H.update({i: v for i, v in D.hapoel(H).items() if i not in H}); D.stars(OLY, YEAR.get)
    write('hapoel-tel-aviv', H, PART); write('panathinaikos', P); write('olympiacos', OLY); write('aek-athens', AEK)
