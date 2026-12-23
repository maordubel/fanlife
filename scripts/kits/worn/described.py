"""The shirts the archive describes and shows no picture of: the design and the colours are the archive's record as it stands, the maker
and the sponsor its own names in the lettering of that year, the crest of that era, the cut (neck, cuffs) of the club's nearest pictured
shirt. Graded `catalogue`, never `checked`: nobody has compared them with a picture. Written by catalogue.py.
"""
from checked import *

TRE = 'trefoil-1987'
YE, BK = '#fccb05', '#1b1b1b'
def d(marks, neck='crew', collar=None, ref='the archive\'s own record', **o):
    r = {'ref': ref, 'grade': 'catalogue', 'neck': neck, **o, 'marks': [q for q in marks if q]}
    if collar: r['collar'] = collar
    return r
def like(book, src, ref=None, **o):
    'one shirt under two of the archive\'s records: the second wears the first\'s'
    r = json.loads(json.dumps(book[src])); r['ref'] = f"the shirt of {src}: {r['ref']}"; r.update(o); return r
def crest_(w=.06, y=.49, x=.1): return {'k': 'crest', 'f': '@crest', 'x': x, 'y': y, 'w': w}
def mkr(f, w=.05, ink=None, y=.505, x=-.1): return mk(f, w, y, x, ink)

def aek(A):
    D, C = {}, crest_()
    def f(i, *q, **o): D['aek-fka-' + i] = d(*q, **o)
    def c(i, *q, **o): D['commons-k-aek' + i] = d(*q, **o)
    f('196213', [C], 'polo', W); c('1924', [C], 'polo', W); c('1925', [C], 'polo', W); c('1931', [C], 'polo', BK); f('426985', [C], 'crew', BK)
    for i in ('196212', '196211', '92907'): f(i, [C], 'crew', BK)
    for i, k in (('35461', K), ('35416', K), ('208380', K), ('35417', K), ('208379', YE), ('35460', K)): f(i, [mkr(TRE, .042, k), C], 'vee', k)
    c('fc7981', [mkr(TRE, .042, K), C], 'vee', K)
    f('35419', [mkr(TRE, .042, K), C, sp('citizen', .22, .39, K)], 'vee', K); f('208378', ['@maker', C, sp('citizen', .22, .39, K)], 'vee', K)
    for i, k in (('35418', '#f26b21'), ('35462', None), ('208377', K), ('35420', K), ('35421', K)): f(i, ['@maker', C, '@sponsor'], 'vee', k)
    dots = [['diamonds', '#1b1b1b', round(x * .036 + (.018 if False else 0), 3), 1, .006, .036, 0, .7] for x in range(-7, 8)]
    D['aek-fka-35421']['front'] = dots; c('8889', ['@aek-fka-35421.maker', C, '@aek-fka-35421.sponsor'], 'vee', K, front=dots)
    f('208376', [mkr('diadora-1991', .06, W), C, '@sponsor'], 'vee', YE)
    for i, k in (('35422', None), ('35423', K), ('35424', K)): f(i, [mkr('diadora-1991', .06, K), C, '@sponsor'], 'vee' if i != '35424' else 'polo', k)
    flecks = [p for p in camo('#fdf3c4', 7, 70)]
    D['aek-fka-35424']['front'] = flecks; c('9192', [mkr('diadora-1991', .06, K), C, '@aek-fka-35424.sponsor'], 'polo', K, front=flecks)
    f('35425', [mkr('diadora-1993', .05, K), C, sp('phoenix', .2, .39)], 'polo', K)
    f('35350', [m('print', 'aek-1993-print', 0, .3, .4, '#d9dbdf'), mkr('basic', .05, K), C, sp('phoenix', .2, .39, K)], 'polo', '#8a8d8f')
    c('9395a', [m('print', 'aek-1993-print', 0, .3, .4, '#4a4a4a'), mkr('basic', .05, W), C, sp('phoenix', .2, .39)], 'polo', K)
    c('9496h', [{'k': 'print', 'f': '@crest', 'x': 0, 'y': .3, 'w': .32, 'ink': '#e3b900'}, mkr('basic', .05, K), C, sp('phoenix', .2, .39, K)], 'polo', K)
    for i, k in (('35338', '#8a8d8f'), ('35116', K), ('35343', '#8a8d8f'), ('35114', K), ('35341', '#8a8d8f')): f(i, [mk(MK + 'maker-kappa-omini.png', .045, .505, -.1, K), C, '@sponsor'], 'polo', k)
    f('35259', [mk(MK + 'maker-kappa-omini.png', .045, .505, -.1, YE), C, '@sponsor'], 'polo', YE)
    nk = lambda ink: mkr(SW, .055, ink)
    c('9900', [C], 'crew', K); c('9900a', [C], 'crew', K)
    c('0001', [nk(K), C, sp('marfin', .2, .39, K)]); c('0002', [nk(K), C]); c('0002b', [nk('#ffef00'), C]); c('fc0001a', [nk('#ffef00'), C]); c('fc0001t', [nk(K), C])
    c('0102', [nk(K), C, sp('alpha-digital-ink', .2, .39, K)]); c('fc0102t', [nk(K), C, sp('alpha-digital-ink', .2, .39)]); c('fc0203a', [nk('#ffef00'), C, sp('alpha-digital', .2, .39)], 'vee')
    pir = lambda ink: sp(MK + 'piraeus-bank-2000.svg', .2, .39, ink)
    f('35267', [nk(K), C, pir('#1f3a78')], 'vee'); f('35427', [nk(W), C, pir(W)])
    f('35217', [nk(K), C]); c('fc04t', [nk(K), C])
    c('0506', [mkr('@cof-k-07.maker', .048, K), C, sp(MK + 'tim-2005.svg', .17, .4)], 'vee'); c('0607t', [mkr('@cof-k-07.maker', .048, W), C, sp(LG, .17, .4)])
    pu = lambda ink: mkr('@cof-k-20.maker', .046, ink); kin = sp('kino', .15, .39)
    c('0910h', [pu(K), C], 'vee'); c('1011a', [pu(K), C, kin], 'vee'); c('1112t', [pu(K), C, sp('kino', .15, .39, W)], 'polo'); c('1213a', [pu('#fdde25'), C], 'vee'); c('1213h', [pu(K), C], 'vee'); c('1213t', [pu(K), C], 'vee')
    c('1314a', [pu('#ffdf00'), C]); c('1314h', [pu(W), C]); f('35158', [pu('#1f4ea8'), C, '@sponsor'])
    f('35159', [pu(W), C, '@sponsor']); f('35454', [pu(K), C, '@sponsor']); c('fc1415h', [pu(K), C]); c('fc15f', [C])
    st = lambda f_='stoichima': sp(f_, .2, .4)
    f('35129', [nk('#f2c500'), C, st('stoichima-white')]); c('1516', [nk(K), C, st()]); c('1516a', [nk(W), C, st()]); c('1516c', [nk(K), C, st('stoichima-white')])
    c('1718c', [m('print', 'aek-1993-print', 0, .3, .4, '#303030'), nk(W), C, st()]); c('1718f', [nk(K), C, st()], 'vee')
    pam = sp(MK + 'pame-stoixima.svg', .2, .4)
    c('1920a', [mkr('capelli', .05, '#ffe000'), C, pam]); c('2324h-v2', [nk(K), C, pam]); c('fc2526a', [nk('#ffdd00'), C, pam])
    D['daily-kit-3a32c321e067a41ea6a43cad'] = like(A, 'photo-k-01')
    c('2627a', [nk(W), C]); c('2627h', [nk(K), C]); c('2627t', [nk(K), C]); return D

def olympiacos(O):
    D, C = {}, crest_(.064)
    def f(i, *q, **o): D['oly-fka-' + i] = d(*q, **o)
    R_, B_ = '#c8102e', '#1f4ea8'; tig = lambda ink: mkr('asics-tiger', .052, ink); pu = lambda ink: mkr('puma-1995', .036, ink); cit = lambda ink: sp('citizen', .23, .39, ink); shield = crest('oly-shield', .056, .49)
    f('304832', [C], 'vee', W); f('218011', [C], 'vee', W)
    f('110859', [tig(B_), C, sp('fiat', .21, .36)], 'vee', B_); f('110857', [tig(R_), C, '@sponsor'], 'vee', R_); f('110858', [tig(K), C, '@sponsor'], 'vee', W)
    f('111431', [pu(W), C, cit(W)], 'polo', W); f('401612', [pu(W), C, cit(W)], 'polo', W); f('111430', [pu(K), C, cit(K)], 'polo', R_)
    f('101131', [C, cit(R_)], 'polo', R_); f('304844', [C, '@sponsor'], 'vee', W); f('111428', [pu(K), C, '@sponsor'], 'vee', W)
    for i in ('111427', '111426'): f(i, [pu(K), C, '@sponsor'], 'vee', W)
    f('111433', [mkr('umbro-diamond', .05, W), shield, '@sponsor'], 'polo', W); f('111435', ['@maker', C, '@sponsor'], 'polo', W); f('304841', ['@maker', C, '@sponsor'], 'polo', R_); f('401613', ['@maker', C, '@sponsor'], 'polo', W)
    ad = lambda ink: m('maker', MK + 'adidas-wordmark-white.svg', -.1, .505, .062, ink)
    f('110865', [ad(K), C, '@sponsor'], 'vee', W); f('304836', [ad(R_), C, '@sponsor'], 'vee', R_); f('304839', [ad(W), C, '@sponsor'], 'vee', W)
    for i, k, n in (('111432', K, W), ('304842', W, W), ('390546', R_, R_), ('19712', K, W)): f(i, [pu(k), C, '@sponsor'], 'polo', n)
    asp = lambda ink: sp('aspis', .2, .385, ink)
    f('303849', [pu(R_), C, asp(K)], 'crew', R_); f('80866', [pu(K), C, asp(K)], 'crew', W); f('301269', [pu(R_), C, asp(W)], 'crew', R_); f('395295', [pu(W), C, asp(W)], 'polo', W); f('80865', [pu(R_), C, asp(K)], 'polo', R_)
    um = lambda ink: mkr('umbro-1994', .042, ink)
    f('110868', [um(K), C, sp('mobile-phones', .17, .4)], 'vee', R_); f('262873', [um(W), C, sp('mobile-phones', .17, .4)], 'vee', W)
    f('106873', [mkr('umbro-diamond', .052, R_), C, sp(MK + 'siemens-mobile-teal.svg', .2, .39)], 'vee', R_); f('80858', [mkr('umbro-diamond', .052, W), C, sp(MK + 'siemens-mobile-white.svg', .2, .39, W)], 'polo', W)
    f('19702', [mkr('@cof-k-22.maker', .046, R_), C, sp('stoichima-red', .21, .4)], 'vee', R_); f('31400', [mkr('@cof-k-22.maker', .046, W), C, sp('stoichima-white', .21, .4)], 'vee', W); return D

LG = '/club-kits/worn/own/lg-grey.svg'
ROUND = '/club-kits/worn/own/oly-roundel.webp'
def stars(book, season):
    'Olympiacos\' stars were four only from 2013: three from 2003, none before'
    q = own('oly-roundel')[1]
    for i, k in book.items():
        y = season(i); four = [z for z in k['marks'] if isinstance(z, dict) and z['k'] == 'star']; k['marks'] = [z for z in k['marks'] if z not in four]
        if y >= 2013: continue
        for j, z in enumerate(k['marks']):
            if z == '@crest' or isinstance(z, dict) and z.get('f') == '@crest':
                w, x, y0 = (z['w'], z['x'], z['y']) if isinstance(z, dict) else (.066, .1, .485); up = round(y0 - w * (.208 / 2), 4); k['marks'][j] = {'k': 'crest', 'f': ROUND, 'x': x, 'y': up, 'w': w, 'r': q}
                if y >= 2003: k['marks'] += [m('star', 'star', round(x + (n - 1) * .015, 4), round(up + w / 2 + (.011 if n == 1 else .008), 4), .011, '#d5ab52') for n in range(3)]
                break

def hapoel(H):
    D = {}; RED = '#c8102e'
    def f(i, *q, **o): D[i if i[0] == 'k' else 'hta-fka-' + i] = d(*q, **o)
    KC, KR, C2, C7 = CK + 'hapoel-tel-aviv/crests/keter-red.png', CK + 'hapoel-tel-aviv/crests/keter-red.png', C23, C27; um = lambda ink: mkr('umbro-diamond', .055, ink); ket = lambda ink: sp('keter-latin', .2, .39, ink)
    f('kit-kit-1978-79-home', [crest(C80, .06), sp('ata', .2, .39, '#f1e8cf')], 'polo', '#f1e8cf'); f('24629', [crest('worker-patch-1985', .06), sp('visa', .2, .39, '#1f3a93')], 'vee', RED)
    f('kit-kit-1984-85-home', [mkr(TRE, .042, '#f1e8cf'), crest('worker-patch-1985', .06), {'k': 'sponsor', 'f': '@sponsor', 'x': 0, 'y': .39, 'w': .24, 'ink': K}], 'vee', '#f1e8cf')
    f('125037', [mkr(TRE, .042, RED), crest('hapoel-1988', .06)], 'crew', RED); f('70781', [mkr('diadora-1991', .06, RED), crest(C80K, .06)], 'polo', RED); f('70782', [mkr('diadora-1991', .06, W), crest(C80, .06)], 'polo', K)
    f('99785', [mkr('diadora-1991', .06, RED), crest(C80K, .06), '@sponsor'], 'polo', RED); f('24623', [mkr('puma-1995', .036, K), crest(C80K, .06), sp('suzuki-1995', .2, .39, RED)], 'polo', RED)
    f('231947', [mkr('diadora-1996', .06, W), crest('crest-1996', .05), '@sponsor'], 'polo', W); f('24620', [nk_(RED), crest('hapoel-1997', .06), sp(MK + 'keter-1999-hebrew.svg', .2, .39, RED)], 'polo', RED)
    f('24615', [mkr('diadora-2002', .06, RED), crest(KR, .06), ket(RED)], 'polo', RED); f('24613', [mkr('@cof-k-03.maker', .05, W), crest(CK + 'hapoel-tel-aviv/crests/keter-red-onred.png', .06), ket(W)], 'vee', W)
    sub = lambda n: sp(MK + f'subaru-shirt-2006{n}.svg', .18, .39)
    f('24610', [mkr('@cof-k-03.maker', .05, RED), crest(KR, .06), sub('-red')], 'vee', RED); f('24611', [mkr('@cof-k-03.maker', .05, W), crest(KR, .06), sub('')], 'vee', RED)
    f('24602', [um(W), crest(C7, .062), sub('')], 'crew', K); f('24603', [um(RED), crest(C7, .062), sub('-red')], 'crew', RED)
    f('20113', [um(RED), crest(C7, .062), ket(RED)], 'vee', RED); f('20114', [um(W), crest(C7, .062)], 'vee', W); f('20116', [crest(C7, .062)], 'crew', W)
    f('20121', [um(W), crest(C7, .062), sp(MK + 'fujicom-shirt.svg', .2, .39)], 'vee', W); f('70326', [mkr('puma-1995', .036, RED), crest(C7, .062), sp('fujitsu-2013', .19, .39, K)], 'crew', RED)
    f('20130', [mkr('macron-man', .03, W), crest(C2, .062), sp(MK + 'arkia-shirt-home.svg', .18, .385)], 'crew', RED); f('537535', [nk_(W), crest(C2, .062), sp('/kits/marks/sponsor-ibi.svg', .2, .38, W)], 'crew', W); return D
def nk_(ink): return mkr(SW, .055, ink)
