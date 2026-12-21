"""Club names as printed on the wallchart, and the crest each one wears.

`crest` is a file in `public/universe-crests` (the one crest library, rule: one crest library). A club the library does
not hold wears a FAN LIFE roundel: its initials on its known colours, or on ink when its colours are not sourced.
Keys are the names used in the open data (engsoccerdata / openfootball).
"""

CLUBS = {
    # name in data: (printed name, country, crest file or None, (primary, secondary) for the roundel or None)
    'Real Madrid': ('Real Madrid', 'ESP', 'real-madrid', None),
    'Stade Reims': ('Stade de Reims', 'FRA', None, ('#c8102e', '#ffffff')),
    'AC Milan': ('Milan', 'ITA', 'ac-milan', None),
    'ACF Fiorentina': ('Fiorentina', 'ITA', 'acf-fiorentina', None),
    'AFC Ajax': ('Ajax', 'NED', 'ajax-amsterdam', None),
    'Aarhus GF': ('Aarhus', 'DEN', 'aarhus-gf', None),
    'Athletic Bilbao': ('Athletic Club', 'ESP', 'athletic-bilbao', None),
    'Atletico Madrid': ('Atlético Madrid', 'ESP', 'atletico-de-madrid', None),
    'B 1909 Odense': ('B 1909 Odense', 'DEN', None, None),
    'BSC Young Boys': ('Young Boys', 'SUI', 'bsc-young-boys', None),
    'Barcelona': ('Barcelona', 'ESP', 'fc-barcelona', None),
    'Besiktas': ('Beşiktaş', 'TUR', 'besiktas-jk', None),
    'Borussia Dortmund': ('Borussia Dortmund', 'GER', 'borussia-dortmund', None),
    'Budapest Honved SE': ('Honvéd', 'HUN', None, ('#d71920', '#15130f')),
    'Budapesti Vasas': ('Vasas', 'HUN', None, ('#d71920', '#233c8f')),
    'Budapesti Voros Lobogo': ('Vörös Lobogó (MTK)', 'HUN', None, ('#233c8f', '#ffffff')),
    'CCA Bucuresti': ('CCA Bucharest', 'ROU', None, None),
    'CDNA Sofia': ('CDNA Sofia', 'BUL', 'cska-sofia', None),
    'Crvena Zvezda': ('Red Star Belgrade', 'YUG', 'red-star-belgrade', None),
    'Dinamo Bucuresti': ('Dinamo Bucharest', 'ROU', None, ('#d71920', '#ffffff')),
    'Djurgardens IF': ('Djurgården', 'SWE', 'djurgardens-if', None),
    'Dukla Praha': ('Dukla Prague', 'TCH', 'fk-dukla-prague', None),
    'FK Inter Bratislava': ('Červená Hviezda Bratislava', 'TCH', None, None),
    'Fenerbahce': ('Fenerbahçe', 'TUR', 'fenerbahce', None),
    'Frankfurter SG Eintracht': ('Eintracht Frankfurt', 'GER', 'eintracht-frankfurt', None),
    'Grasshoppers Zurich': ('Grasshoppers', 'SUI', 'grasshopper-club-zurich', None),
    'Gwardia Warszawa': ('Gwardia Warsaw', 'POL', None, None),
    'HPS Helsinki': ('HPS Helsinki', 'FIN', None, None),
    'Hibernian FC': ('Hibernian', 'SCO', 'hibernian-fc', None),
    'IFK Goteborg': ('IFK Göteborg', 'SWE', 'ifk-goteborg', None),
    'IFK Norrkoping': ('IFK Norrköping', 'SWE', 'ifk-norrkoping', None),
    'Jeunesse Esch': ('Jeunesse Esch', 'LUX', None, ('#15130f', '#ffffff')),
    'MTK': ('MTK Budapest', 'HUN', None, ('#233c8f', '#ffffff')),
    'Manchester United': ('Manchester United', 'ENG', 'manchester-united', None),
    'OGC Nice': ('Nice', 'FRA', 'ogc-nice', None),
    'PSV Eindhoven': ('PSV', 'NED', 'psv-eindhoven', None),
    'Partizan Belgrade': ('Partizan', 'YUG', 'fk-partizan-belgrade', None),
    'RSC Anderlecht': ('Anderlecht', 'BEL', 'rsc-anderlecht', None),
    'Rangers': ('Rangers', 'SCO', 'rangers-fc', None),
    'Rapid JC Heerlen': ('Rapid JC Heerlen', 'NED', None, None),
    'Rapid Wien': ('Rapid Wien', 'AUT', 'rapid-vienna', None),
    'Rot-Weiss Essen': ('Rot-Weiss Essen', 'GER', None, ('#d71920', '#ffffff')),
    'Royal Antwerp FC': ('Antwerp', 'BEL', 'royal-antwerp-fc', None),
    'SC Wismut Karl-Marx-Stadt': ('Wismut Karl-Marx-Stadt', 'GDR', None, None),
    'SK Slovan Bratislava': ('Slovan Bratislava', 'TCH', None, ('#6cb4e4', '#ffffff')),
    'Saarbrucken': ('Saarbrücken', 'SAA', None, ('#233c8f', '#15130f')),
    'Schalke 04': ('Schalke 04', 'GER', None, ('#233c8f', '#ffffff')),
    'Servette Geneve': ('Servette', 'SUI', 'servette-fc', None),
    'Sevilla': ('Sevilla', 'ESP', 'sevilla-fc', None),
    'Sparta Rotterdam': ('Sparta Rotterdam', 'NED', 'sparta-rotterdam', None),
    'Sporting CP': ('Sporting CP', 'POR', 'sporting-cp', None),
    'Standard Liege': ('Standard Liège', 'BEL', 'standard-liege', None),
    'Wiener Sport-Club': ('Wiener Sport-Club', 'AUT', None, ('#15130f', '#ffffff')),
    'Wolverhampton Wanderers': ('Wolves', 'ENG', 'wolverhampton-wanderers', None),
}

STOP = {'fc', 'cf', 'sc', 'ac', 'afc', 'if', 'sk', 'fk', 'sl', 'de', 'cd', 'the'}


def club(name):
    """Printed name, country, crest slug or None, roundel colours or None. Unknown names fall back to themselves."""
    if name in CLUBS:
        return CLUBS[name]
    return (name, '', None, None)


def initials(printed):
    words = [w for w in printed.replace('(', ' ').replace(')', ' ').split() if w.lower() not in STOP]
    if not words:
        return printed[:2].upper()
    if len(words) == 1:
        return words[0][:3].upper()
    return ''.join(w[0] for w in words[:3]).upper()
