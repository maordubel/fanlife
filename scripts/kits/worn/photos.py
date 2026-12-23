"""The shirts read by eye off the archive's photographs (public/kits, public/club-kits/<club>/shop): Panathinaikos, Olympiacos,
Hapoel Tel Aviv. A photograph with its white cloth cut away or yellowed is read as white. Written by catalogue.py.
"""
from checked import *
from checked import P as _P, H as _H
PF, OF, HF = 'public/kits/panathinaikos/fka-%s.webp', 'public/kits/olympiacos/fka-%s.webp', 'public/kits/fka-%s.webp'
P, O, H = {}, {}, {}
G, DG, N = '#0f8a50', '#0d5a3a', '#1b2340'
RG, RB, LF = CK + 'panathinaikos/crest.png', CK + 'panathinaikos/crests/roundel-black.png', CK + 'panathinaikos/marks/shamrock-from-crest.svg'
KO, AD, PAME, SUP = MK + 'maker-kappa-omini.png', MK + 'adidas-wordmark-white.svg', MK + 'pame-stoixima.svg', MK + 'superbet.svg'
STX, IBI, ARK, HACH = '/kits/marks/sponsor-stoiximan.webp', '/kits/marks/sponsor-ibi.svg', MK + 'arkia-shirt-', MK + 'hachshara-shirt-'
both = ('left', 'right')
def three(c, w=.008): return ['shoulder', c, w, w]
def bars(c, w, x0=0): return ['bars', c, w, w, x0]
def rungs(c, w): return [['h', c, y, w] for y in (w * .5, w * 2.5, w * 4.5)]
def men(ink): return [m('maker', KO, 0, y, .034, ink, on=o) for o in both for y in (.13, .165, .2)]
def leaf(ink=G, x=.1, y=.5, w=.06): return m('crest', LF, x, y, w, ink)
def ad(ink=None, x=-.1, y=.505): return mk('@maker', .048, y, x, ink)
def word(ink, x=0, y=.505, w=.066): return m('maker', AD, x, y, w, ink)
def INT_(ink, y=.39, w=.26, x=0): return sp(CK + 'panathinaikos/marks/interamerican-1995.png', w, y, ink, x)
def pr(id, f, *q, **o): P['fka-k-' + id if id[0].isdigit() else id] = rec(PF % f, *q, **o)

pr('459866', '1971-72-away', W, 'crew', G, [leaf(w=.07)], cuff=[[G, .014]])
pr('140754', '1976-77-away', W, 'crew', DG, [leaf(DG, .09, .46, .085)])
pr('140755', '1981-82-away', W, 'crew', DG, [crest('pao-roundel-1979', .064, .49, .1, DG)], front=[['shoulder', DG, .032, 0, 1]], back=[['shoulder', DG, .032, 0, 1]])
pr('140750', '1983-84-away', W, 'polo', W, [mk('asics-tiger', .055, .505, -.105, DG), crest('pao-roundel-1979', .07, .495, .1, DG), sp('citroen-bx', .26, .385, DG)])
pr('459863', '1984-85-away', W, 'vee', W, [mk('asics-tiger', .055, .505, -.105, DG), crest('pao-1991', .06, .5, .1, DG)], front=[['weave', 'bars', .012, -.05], ['shoulder', DG, .007, .008, 2]], back=[['weave', 'bars', .012, -.05], ['shoulder', DG, .007, .008, 2]])
pr('140760', '1992-93-away', W, 'vee', DG, [mk('asics-1991', .05, .505, -.1, DG), crest('pao-1991', .06, .5, .1, DG), INT_(DG)], edge=[W, DG, W], cuff=[[DG, .008], [W, .005], [DG, .006]])
band93 = dict(front=[['h', N, .452, .0045], ['polys', G, [.2, .585, .3, .56, .3, .62, .2, .645]]], arms=[['h', G, .215, .03]], cuff=[[G, .01]])
for i, f in (('75173', '1993-94-away'),): pr(i, f, W, 'polo', W, [mk(KO, .036, .505, -.12, N), crest(RB, .058, .505), INT_(N)], edge=[W, G, W, G], **band93)
P['pao-fka-75172'] = rec(PF % 'x-away', W, 'polo', W, [mk(KO, .036, .505, -.12, N), crest(RB, .058, .505), INT_(N)], edge=[W, G, W, G], **band93)
gk94 = dict(front=[['weave', 'diamond', .03, .05], ['h', W, .452, .004], ['polys', W, [.15, .66, .17, .652, .235, .52, .22, .5]]], arms=[['v', W, -.1, .004], ['v', W, .1, .004]], cuff=[[W, .012]])
pr('140733', '1994-95-third', '#0c6b45', 'polo', W, [mk(KO, .036, .505, -.12, '#14231c'), crest(RB, .058, .505), INT_('#14231c')], edge=[W, '#0c6b45', W], **gk94)
P['pao-fka-75171'] = rec(PF % 'x-home' + ' and fka-1994-95-third.webp', '#0f7d48', 'polo', '#0f7d48', [mk(KO, .036, .505, -.12, '#14231c'), crest(RB, .058, .505), INT_('#14231c')], edge=[W], front=[['weave', 'diamond', .03, .05]], cuff=[[W, .012]])
pr('140770', '1994-95-special', W, 'polo', W, [mk(KO, .038, .495, -.11, DG), crest(RB, .062, .495), INT_(DG)], edge=[W, DG, W], front=[['h', DG, .452, .004]], arms=[['v', DG, -.1, .004], ['v', DG, .1, .004]])
flash = [(-.32, .02, -.32, .17, .1, .47), (-.32, .24, -.32, .33, .18, .52), (-.2, .4, -.26, .45, .3, .66), (-.1, .16, -.16, .2, .3, .44), (.0, .53, -.05, .56, .3, .74), (-.3, -.03, -.22, -.03, .06, .24)]
pr('75170', '1994-95-fourth', '#17885a', 'polo', W, [mk(KO, .036, .47, -.12, '#14231c'), crest(RB, .058, .505), INT_('#14231c')], sleeve=W, front=[['poly', '#e9ebe6', list(q)] for q in flash], arms=[['polys', '#17885a', [.04, .26, .1, .02, .25, .02, .25, .26]]], back=[])
pr('55657', '1995-96-away', '#eceeea', 'polo', '#14532f', [word(G, -.03, .505), crest(RB, .062, .485, .07), INT_('#14532f')], front=[['weave', 'diamond', .05, -.03], ['diamonds', '#1a7a48', -.162, 3, .037, .052, -.03, .74], three('#14532f', .007)], back=[three('#14532f', .007)])
pr('75169', '1995-96-third', W, 'polo', W, [crest(RB, .062, .5, .02), INT_(DG, .4)], front=[bars('#178a50', .062, .062)], arms=rungs('#178a50', .042))
pr('140763', '1996-97-third', '#0b4636', 'vee', W, [word(W, 0, .52), crest(RB, .062, .462, 0), INT_(W)], edge=[W, '#0b4636', W, '#0b4636'], front=[['polys', W, [.2, .4, .206, .4, .19, .2, .182, .2]], ['polys', W, [.214, .42, .224, .42, .206, .18, .196, .18]], ['polys', W, [.234, .4, .25, .4, .222, .15, .21, .15]]], arms=[['h', W, y, .02] for y in (.1, .155, .21)], back=[])
pr('55656', '1996-97-away', W, 'vee', DG, [word(N, 0, .505), crest(RB, .058, .475, .07), INT_(DG)], edge=[DG, W, DG], front=[three(DG)], back=[three(DG)], cuff=[[DG, .018], [W, .004], [DG, .004]])
pr('140738', '1997-98-fourth', W, 'vee', W, [word(N, -.01, .505), crest(RB, .062, .5, .1), INT_(N, .4)], edge=[N, W, N], front=[['v', '#128a5c', -.076, .06], ['v', '#128a5c', .076, .06], ['v', '#128a5c', -.21, .05], ['v', '#128a5c', .21, .05]], back=[])
def b97(c, ink): return [['h', c, .39, .098], ['h', W, .43, .005], ['h', W, .418, .004], ['h', W, .362, .004], ['h', W, .35, .005], ['h', W if ink != W else N, .39, .046]]
pr('55654', '1997-98-third', '#28397c', 'vee', '#0f7a50', [word(W, -.075, .505), crest(RB, .058, .505), INT_(W, .39, .22)], edge=[W, '#0f7a50', W], front=[['weave', 'bars', .008, .04]] + b97('#0f7a50', W), back=[])
pr('55655', '1997-98-away', W, 'vee', '#17a060', [word('#a9cf5a', -.075, .505), crest(RB, .058, .505), INT_('#28397c', .39, .22)], edge=[W, '#17a060', W], front=b97('#17a060', '#28397c'), back=[])
pr('140747', '1998-99-away', W, 'vee', W, [word(N, -.09, .51, .09), crest(RB, .08, .5)], front=[['h', '#0b4a36', y, h] for y, h in ((.43, .03), (.395, .012), (.372, .012), (.348, .02))], back=[])
pr('55651', '1999-00-away', W, 'polo', '#0f7a50', [ad(N), crest(RB, .058, .505), sp('motor-oil-clear', .2, .392)], edge=[W, N, W], front=[['h', '#0f7a50', .392, .07], ['h', '#0f7a50', .436, .005], ['h', '#0f7a50', .348, .005], three(N, .007)], back=[three(N, .007)], arms=[['h', '#0f7a50', .1, .07], ['h', '#0f7a50', .145, .005]])
P['photo-k-03'] = rec('public/club-kits/panathinaikos (photo-k-03)', W, 'polo', N, [ad(N, -.1, .49), crest(RG, .062, .49)], sleeve='#16a160', front=[['poly', '#16a160', [-.32, .53, .32, .53, .32, .8, -.32, .8]], three(W, .007)], back=[['h', '#16a160', .65, .2], three(W, .007)], cuff=[[N, .03]])
pr('140775', '2001-02-third', '#211c62', 'polo', '#211c62', [ad(W), crest(RG, .06, .52), sp(MK + 'ote-oval.svg', .13, .42, '#2a3f9a')], front=[['h', '#f4eef0', .42, .1]], back=[])
pr('55646', '2003-04-third', '#1c2833', 'vee', '#1c2833', [ad(W), crest(RG, .056, .505), sp(MK + 'ote-oval.svg', .17, .385, W)], front=[['polys', '#0f6b4c', [.13, .66, .15, .62, .3, .53, .3, .6]], ['polys', '#0f6b4c', [.3, .26, .23, .14, .3, .06]], three(W)], back=[three(W)])
pr('140762', '2004-05-third', '#1a1614', 'crew', '#1a1614', [ad(W), crest(RG, .06, .5), sp('cosmote-globe', .23, .39, W)], front=[three(W)], back=[three(W)])
pr('55639', '2006-07-third', '#c8ef90', 'polo', N, [ad(N, 0, .52), crest(RG, .056, .485), sp(MK + 'cosmote-home.svg', .2, .385, W)], front=[curve(N, [(.1, .7), (.2, .62), (.215, .46)], .003, .016), curve(N, [(.235, .36), (.17, .24), (.22, .04)], .002, .018), three(N)], back=[three(N)])
pr('55636', '2007-08-third', '#86f07e', 'crew', '#86f07e', [ad(N, 0, .52), crest(RG, .056, .485), sp(MK + 'cosmote-home.svg', .2, .39, W)], edge=[N], front=[three(N)], back=[three(N)])
pr('391401', '2008-09-third', '#2b2c57', 'polo', '#2b2c57', [ad(W), leaf(W), sp(MK + 'cosmote-home.svg', .22, .385)], front=[['weave', 'bars', .02, .04]])
pr('55631', '2009-10-third', '#16181a', 'crew', '#16181a', [ad(W, 0, .52), leaf('#1f9a5c'), sp(MK + 'cosmote-home.svg', .22, .385)], front=[bars('#153f2c', .034, .034), three('#1f9a5c')], back=[three('#1f9a5c')])
pr('40944', '2010-11-third', '#2a2423', 'polo', '#2a2423', [ad(W), leaf('#0f7a4a'), sp(MK + 'cosmote-home.svg', .21, .4, W)], front=[three('#0f7a4a')], back=[three('#0f7a4a')])
pr('40945', '2010-11-away', W, 'polo', W, [ad('#16945a'), leaf('#0f7a48'), sp('cosmote-green', .2, .4)], front=[three('#16945a'), curve('#16945a', [(.07, .64), (.11, .62), (.17, .625)], .002), ['h', '#16945a', .004, .008]], back=[three('#16945a')])
pr('22935', '2011-12-third', '#131217', 'crew', '#131217', [ad(W, 0, .515), leaf('#1a9a58'), sp('opap-2011', .13, .385)], front=[three(W)], back=[three(W)])
pr('22936', '2011-12-away', W, 'crew', DG, [ad(DG), leaf('#1b6b34', .1, .51, .07), sp('opap-blue', .13, .38)], front=[curve(DG, [(.17, .42), (.19, .28), (.165, .16)], .002), three(DG)], back=[three(DG)], cuff=[[DG, .022]])
pr('22941', '2013-14-third', W, 'polo', '#12905a', [ad('#12905a'), leaf('#35b34a', .1, .51, .066), sp('opap-blue', .13, .38)], front=[three('#12905a')], back=[three('#12905a')])
pr('22942', '2013-14-away', '#1c60c6', 'crew', '#18408c', [ad('#7bd63a'), leaf('#7bd63a', .1, .51, .066), sp('opap-2011', .13, .38)], front=[['fade', '#2a74da', '#1648a0', .6, 0], three('#5fc46a')], back=[three('#5fc46a')])
for i, f in (('119454', '2019-20-fourth'), ('21416', '2020-21-fourth')): pr(i, f, '#138f52', 'crew', '#138f52', [mk(KO, .045, .52, -.1, K), crest(RG, .058, .515), sp(PAME, .22, .41)] + men(W), front=[['v', W, -.1, .09], ['v', W, .1, .09], ['h', W, .006, .012]], cuff=[[W, .014]])
P['photo-k-04'] = rec('public/club-kits/panathinaikos (photo-k-04)', '#1b1b1a', 'crew', '#1b1b1a', [mk(KO, .045, .515, -.1, '#1f8a4c'), leaf('#1f8a4c')] + men('#25a05a'), edge=['#1f8a4c'], sleeve='#1c3a2a', front=[['polys', '#1c7a45', [.3, .42, .215, .36, .19, .1, .2, -.03, .3, -.03]]], arms=[['weave', 'diamond', .012, .06]], cuff=[[W, .005], ['#1c3a2a', .012]])
pr('258966', '2023-24-special', '#0f5b47', 'crew', '#0f5b47', [ad(W), leaf(W), sp(STX, .22, .41, W)], edge=[W], front=[['weave', 'diamond', .04, .045], three(W, .007)], back=[three(W, .007)])
pr('495732', '2026-27-away', W, 'crew', N, [ad(N), crest(RG, .06, .505), sp(SUP, .2, .375, '#0f6b4c')], front=[['h', N, .452, .014], ['h', '#0f6b4c', .434, .022], three('#0f6b4c', .006)], back=[three('#0f6b4c', .006)], cuff=[[N, .012], ['#0f6b4c', .006]])
pr('495733', '2026-27-third', '#1a1a1c', 'crew', '#1a1a1c', [ad('#b45ac4'), leaf('#124a38'), sp(SUP, .22, .4, '#0f7a4e')], front=[three('#8a4aa0', .007)], back=[three('#0f7a4e', .007)], cuff=[['#8a4aa0', .004], ['#0f4a38', .008]])

R1, RD, OCR = '#cf1230', '#dd1a26', '@crest'
FI, PUM, STAR = 'fiat', '@maker', '#d5ab52'
def stars(n, x=.1, y=.543): return [m('star', 'star', round(x + (i - (n - 1) / 2) * .015, 4), round(y - abs(i - (n - 1) / 2) * .0025, 4), .011, STAR) for i in range(n)]
def voda(ink, y=.385): return [m('sponsor', 'vodafone-ball', 0, y + .024, .064), m('sponsor', 'vodafone-word', 0, y - .03, .19, ink)]
def voda1(ink, y=.4): return [m('sponsor', 'vodafone-mini-white' if ink == W else 'vodafone-mini-red', -.096, y, .034), m('sponsor', 'vodafone-word', .02, y, .175, ink)]
def ol(id, f, *q, **o): O['fka-k-' + id if id[0].isdigit() else id] = rec(OF % f, *q, **o)
cr = lambda x=.1, y=.5, w=.062: crest(OCR, w, y, x)
ol('304833', '1960-61-home', W, 'vee', RD, [], front=[bars(RD, .052)], arms=[bars(RD, .05)])
ol('312877', '1962-63-home', W, 'vee', RD, [], front=[bars(RD, .044)], arms=[bars(RD, .044)], cuff=[[RD, .012]])
ol('397612', '1970-71-home', '#f6f1e6', 'vee', '#f6f1e6', [cr()], front=[bars(R1, .058)], arms=[bars(R1, .05)])
ol('304831', '1972-73-home', '#f1eee8', 'polo', '#6b5147', [cr()], front=[bars('#7d6053', .05)], arms=[bars('#7d6053', .05)], cuff=[['#6b5147', .014]])
ol('314879', '1978-79-home', W, 'polo', RD, [mk('trefoil-1987', .045, .505, -.1, K), cr()], front=[bars(RD, .044)], arms=[bars(RD, .044)], cuff=[[RD, .012]])
ol('303890', '1979-80-home', W, 'vee', R1, [mk('trefoil-1987', .045, .505, -.1, K), cr()], front=[bars(R1, .062)], arms=[bars(R1, .05)])
ol('401611', '1979-80-special', R1, 'vee', W, [cr()], arms=[['v', W, -.012, .01], ['v', W, .012, .01]])
ol('110864', '1980-81-home', '#efece8', 'crew', '#a01a26', [mk('asics-tiger', .046, .48, .1, '#a01a26'), cr(-.1, .5)], front=[bars('#a01a26', .05, .05)], arms=[bars('#a01a26', .05)])
ol('101132', '1981-82-away', W, 'vee', '#d8142a', [mk('asics-tiger', .05, .49, .1, '#d8142a'), cr(-.1, .49, .07), sp(FI, .23, .33)])
ol('304838', '1981-82-home', W, 'vee', '#b3142a', [mk('asics-tiger', .05, .49, -.062, '#b3142a'), cr()], front=[bars('#b3142a', .062)], arms=[bars('#b3142a', .05)])
ol('110861', '1982-83-home', W, 'vee', '#dc2a24', [mk('asics-tiger', .055, .505, -.1, K), cr(), sp(FI, .235, .36)], front=[bars('#dc2a24', .074)], cuff=[['#dc2a24', .01]])
ol('110862', '1982-83-away', W, 'vee', RD, [mk('trefoil-1987', .045, .505, -.1, RD), cr(), sp(FI, .21, .36)], front=[['bars', RD, .0025, .03], three(RD)], back=[['bars', RD, .0025, .03], three(RD)])
ol('110860', '1983-84-home', W, 'vee', '#d4122c', [mk('asics-tiger', .048, .48, -.056, '#d4122c'), crest('oly-shield', .05, .495), sp(FI, .18, .37)], front=[bars('#d4122c', .056)], arms=[bars('#d4122c', .05)], cuff=[['#d4122c', .02]])
ol('304843', '1983-84-third', '#c8142c', 'vee', W, [mk('asics-tiger', .055, .505, -.1, W), cr(), sp(FI, .22, .36)], cuff=[[W, .012]])
ol('101130', '1986-87-away', '#5f9fe6', 'polo', '#c8152f', [mk('puma-1995', .036, .5, -.1, '#c8152f'), cr(), sp('citizen', .24, .4, '#c8152f')], front=[['weave', 'bars', .03, .12], ['shoulder', '#c8152f', .05, 0, 1]], back=[['weave', 'bars', .03, .12], ['shoulder', '#c8152f', .05, 0, 1]], arms=[])
O['photo-k-01'] = rec('public/club-kits/olympiacos (photo-k-01)', W, 'polo', RD, [mk('umbro-diamond', .05, .49, -.1, '#2a4a9a'), crest('oly-shield', .06, .485)], edge=[W], front=[bars(RD, .044)], arms=rungs(RD, .042))
ol('80869', '1998-99-home', W, 'crew', W, [mk('puma-1995', .036, .5, -.062, '#c8142c'), cr(), sp('aspis', .22, .385, K)], front=[['poly', W, [-.13, .31, .13, .31, .13, .46, -.13, .46]], bars('#c8142c', .062)][::-1], back=[bars('#c8142c', .062)])
ol('80864', '1999-00-home', W, 'polo', W, [mk('puma-1995', .038, .505, -.09, K), cr(.115), sp('aspis', .18, .4, K, .03)], front=[['v', '#e02c26', -.066, .117], ['v', '#e02c26', .17, .13]], arms=[['poly', '#e02c26', [-.26, .1, .26, .1, .26, .2, -.26, .2]]], back=[['v', '#e02c26', -.066, .117], ['v', '#e02c26', .17, .13]])
O['photo-k-02'] = rec('public/club-kits/olympiacos (photo-k-02)', W, 'vee', RD, [mk('umbro-1994', .042, .51, -.09, K), cr(), sp('mobile-phones', .17, .4)], edge=[W, RD, K], front=[bars(RD, .044)], arms=rungs(RD, .042))
O['photo-k-03'] = rec('public/club-kits/olympiacos (photo-k-03)', '#0f121c', 'crew', '#0f121c', [mk('umbro-diamond', .055, .505, -.1, W), cr(), sp(MK + 'siemens-mobile-white.svg', .2, .39)] + stars(3), edge=['#a3142e'], sleeve='#a3142e', front=[['polys', '#a3142e', [.3, .16, .2, .1, .19, -.03, .3, -.03]]], arms=[['poly', '#0f121c', [-.3, .19, .3, .19, .3, .3, -.3, .3]], *[['h', '#0f121c', y, .007] for y in (.03, .055, .08)]], back=[])
ol('57712', '2006-07-third', '#ecca8e', 'crew', K, [mk(PUM, .045, .505, -.1, K), cr(), *voda1('#e0453a')] + stars(3), front=[p for p in camo('#e2bb7a', 12, 60) if min(p[2][1::2]) < .3], back=[])
O['photo-k-04'] = rec('public/club-kits/olympiacos (photo-k-04)', '#e61a1c', 'crew', '#e61a1c', [mk(PUM, .04, .505, -.09, W), cr(), *voda1(W)] + stars(3))
ol('110866', '2007-08-fourth', '#de2a31', 'polo', '#de2a31', [mk(PUM, .045, .505, -.1, W), cr(), *voda(W)] + stars(3), front=[['polys', K, [.155, .6, .2, .5, .21, .4, .24, .42, .222, .52]]], back=[])
for i, f, c, e in (('172353', '2008-09-third', '#e0101c', K), ('57714', '2008-09-fourth', '#1a1919', '#c8142c')): ol(i, f, c, 'polo', c, [mk(PUM, .045, .505, -.1, W), cr(), *voda(W)] + stars(3), edge=[e], front=[['weave', 'bars', .035, .03 if i == '57714' else -.05], *[['poly', '#b9bbbf', [-.24 + d, .59, -.23 + d, .59, -.17 + d, .72, -.18 + d, .72]] for d in (0, .02, .04)], ['polys', e, [.212, .44, .204, .4, .24, .34]]], cuff=[[e, .006]], back=[['weave', 'bars', .035, .03]])
ol('90618', '2009-10-fourth', W, 'vee', W, [mk(PUM, .045, .505, -.1, '#e0301c'), cr()] + stars(3), front=[curve('#d8361e', [(.205, .43), (.195, .2), (.172, -.02)], .005), ['h', '#d8361e', .003, .006]], back=[])
O['photo-k-05'] = rec('public/club-kits/olympiacos (photo-k-05)', '#15161c', 'crew', '#15161c', [m('patch', 'solid', 0, .12, .49, '#c8142c', on='right'), mk(PUM, .045, .53, -.1, W), cr(.1, .47)] + stars(3, y=.513), sleeve=W, front=[['poly', W, [-.24, .4, -.24, .425, .1, .6, .24, .62, .24, .6, .11, .575]], ['poly', '#c8142c', [-.3, .48, -.02, .62, -.06, .76, -.3, .76]]], back=[])
ol('350007', '2024-25-special', W, 'polo', W, [mk('trefoil-only', .036, .505, -.1, STAR), cr()], edge=[W, '#c8123c'], sleeve='#c8123c', front=[['bars', '#c8123c', .052, .044], three(W, .007)], back=[['bars', '#c8123c', .052, .044], three(W, .007)], cuff=[[W, .008]])
ol('485564', '2026-27-home', W, 'crew', RD, [ad('#d81e26'), cr(), sp(STX, .22, .405, W)] + stars(4), sleeve='#d81e26', front=[bars('#d81e26', .046, .046), ['poly', '#d81e26', [-.125, .378, .125, .378, .125, .432, -.125, .432]], three(W, .007)], back=[bars('#d81e26', .046, .046), three(W, .007)])
ol('493261', '2026-27-away', '#f7f6f0', 'crew', '#b3142a', [ad('#b3142a'), cr(), sp(STX, .21, .405, '#b3142a')] + stars(4), edge=['#cdbb8a'], front=[three('#b3142a')], back=[three('#b3142a')], cuff=[['#cdbb8a', .006], ['#b3142a', .008]])
ol('493558', '2026-27-third', '#1a2148', 'polo', '#1a2148', [ad('#e9dfc0'), cr(), sp(STX, .21, .405, '#e9dfc0')] + stars(4), edge=['#e9dfc0'], front=[['weave', 'check', .03, .035], three('#e9dfc0')], back=[['weave', 'check', .03, .035], three('#e9dfc0')], cuff=[['#e9dfc0', .018]])

def ht(id, f, *q, **o): H['hta-fka-' + id if id[0].isdigit() else id] = rec(HF % f, *q, **o)
MR, HR = '#8c1a28', '#d3141c'
MM = lambda ink: [m('maker', 'macron-man', 0, .17, .05, ink, on=o) for o in both]
ht('273661', '2015-16-third', '#4b4d4c', 'crew', W, [mk('puma-1995', .036, .54, -.1, W), crest(C27, .062, .505), sp('fujitsu-2013', .19, .39)], front=[['shoulder', W, .008, .02, 2]], back=[['shoulder', W, .008, .02, 2]])
ht('397200', '2017-18-third', '#262628', 'crew', W, [mk('macron-word', .09, .515, -.1, W), crest(C23, .062, .505), sp(ARK + 'home.svg', .17, .37)], front=[['shoulder', W, .045, 0, 1]], back=[['shoulder', W, .045, 0, 1]])
ht('397201', '2017-18-away', '#f4f4f4', 'crew', '#c4161e', [mk('macron-word', .09, .515, -.1, '#c4161e'), crest(C23, .062, .505), sp(ARK + 'away.svg', .17, .37)])
ht('20132', '2019-20-away', '#f3f2f0', 'crew', MR, [mk('macron-man', .03, .505, -.09, MR), crest(C23, .058, .505), sp(ARK + 'away.svg', .18, .385)], front=[['polys', MR, [.15, .72, .19, .7, .175, .6, .155, .62]]], arms=[['h', MR, .245, .02]])
ht('photo-k-01', '2021-22-away', '#f5f5f6', 'vee', '#f5f5f6', [mk('macron-man', .03, .505, -.1, HR), crest(C23, .058, .505), sp(HACH + 'red.svg', .23, .4)], front=[['poly', '#e4e5e8', [round(v, 3) for v in q]] for q in ((-.3, .02, .1, .16, .3, .27, .3, .2, .0, .04, -.3, -.03), (-.2, .16, .2, .3, .3, .33, .1, .22), (.0, .0, .3, .12, .3, .07, .1, -.02))], arms=[['polys', HR, [.09, .26, .12, .21, .15, .26]]], back=[])
sl = random.Random(21)
ht('photo-k-03', '2021-22-third', '#17171b', 'vee', '#b3182a', [mk('macron-man', .03, .505, -.1, '#c4182a'), crest(C23, .058, .505), sp(HACH + 'white.svg', .23, .4)], front=[['poly', '#565b78', [.0, .5, .26, .5, .26, .7, .1, .7]], ['poly', '#565b78', [-.3, .06, .04, .3, .04, .2, -.12, .02]], ['poly', '#6d7290', [.04, .2, .1, .2, .1, .3, .04, .3]], ['poly', '#565b78', [.1, .1, .16, .1, .16, .2, .1, .2]], ['poly', '#6d7290', [.1, .24, .22, .24, .22, .32, .1, .32]], ['poly', '#565b78', [.04, .02, .1, .02, .1, .1, .04, .1]]] + [['poly', c, [x, y, x + L, y + L * .72, x + L + .012, y + L * .72, x + .014, y - .004]] for c, x, y, L in [(sl.choice([W, '#17171b', '#17171b', '#d8d9e2']), round(sl.uniform(-.28, .1), 3), round(sl.uniform(0, .3), 3), round(sl.uniform(.06, .2), 3)) for _ in range(20)] + [('#c4182a', -.12, .04, .16), (W, -.25, .56, .13), (W, -.23, .54, .14), (W, -.2, .53, .12)]], back=[])
def web(c): return [['poly', c, [x, y, x + .05, y + .035, x + .1, y, x + .1, y + .004, x + .05, y + .039, x, y + .004]] for y in [.02 + i * .07 for i in range(9)] for x in [-.3 + (round(y / .07) % 2) * .05 + j * .1 for j in range(6)]]
rnd = lambda ps: [[*p[:2], [round(v, 3) for v in p[2]]] for p in ps]
ht('photo-k-04', '2023-24-away', '#f7f7f9', 'vee', '#f7f7f9', [ad(N), crest(C23, .058, .505), sp(HACH + 'red.svg', .23, .4)], front=rnd(web('#e6e7ec')) + [three('#3a4058')], back=[three('#3a4058')])
ht('photo-k-06', '2023-24-third', '#1b1b1d', 'vee', '#1b1b1d', [ad(W), crest(C23, .058, .505), sp(HACH + 'white.svg', .23, .4)], front=rnd(web('#2b2b2e')) + [three(W)], back=[three(W)])
ht('274749', '2024-25-third', '#1c1c1e', 'vee', '#1c1c1e', [mk(SW, .055, .5, -.1), crest(C23, .068, .5)], front=[['poly', '#7c8086', [round(v, 3) for v in (x, y, x + .05, y + .11, x + .057, y + .11, x + .009, y)]] for y in [i * .115 for i in range(6)] for x in [-.27 + j * .019 + (y * .2) for j in range(24)]], back=[])
ht('274750', '2024-25-away', '#f5f6f9', 'crew', K, [mk(SW, .058, .505, -.1, K), crest(C23, .072, .49), sp(IBI, .2, .37, N)], front=chevs('#e2e5ee', .01, .66, .05, .016) + [['polys', K, [.3, -.03, .225, -.03, .222, .3, .3, .42]]], back=[])
ht('496704', '2026-27-away', '#f6f6f6', 'crew', '#f6f6f6', [mk(SW, .055, .515, -.1, HR), crest(C23, .064, .505), sp(IBI, .2, .38, HR)], cuff=[[HR, .03]])
