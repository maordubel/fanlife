"""Titles (English default + translations), descriptions and tags for each wallchart Short and decade film.

    python3 package.py 1955 1956 ... > package.json
"""
import json, sys, os
from pathlib import Path

sys.path.insert(0, str(Path(os.path.realpath(__file__)).parent))
from clubs import club  # noqa: E402
from facts import SEASONS, DECADES  # noqa: E402

DATA = Path(os.environ.get('SEASONS_JSON', str(Path(os.path.realpath(__file__)).parent / 'seasons.json')))
SITE = 'https://fanlife.dubelteam.com/?utm_source=youtube&utm_medium=short&utm_campaign=wallchart'

T = {
    'es': ('Copa de Europa {s}: ¿hasta dónde llegó tu club? 🏆', 'Cada club, cada ronda. Campeón: {c}. ¿Dónde terminó el tuyo? Cuéntanoslo en los comentarios.'),
    'it': ('Coppa dei Campioni {s}: fin dove è arrivato il tuo club? 🏆', 'Ogni club, ogni turno. Campione: {c}. Dove è arrivato il tuo? Scrivilo nei commenti.'),
    'pt': ('Taça dos Campeões {s}: até onde chegou o teu clube? 🏆', 'Cada clube, cada eliminatória. Campeão: {c}. Até onde chegou o teu? Diz-nos nos comentários.'),
    'el': ('Κύπελλο Πρωταθλητριών {s}: Πού έφτασε η ομάδα σου; 🏆', 'Κάθε ομάδα, κάθε γύρος. Πρωταθλήτρια: {c}. Πού έφτασε η δική σου; Γράψ\' το στα σχόλια.'),
}


def season_pkg(s):
    y = s['year']
    F = SEASONS[y]
    champ = club(s['final']['w'])[0]
    lo = s['final']['b'] if s['final']['w'] == s['final']['a'] else s['final']['a']
    run = [club(x)[0] for t in s['r16'] for x in (t['a'], t['b'])]
    title = f"European Cup {s['season']}: Where Did Your Club Finish? 🏆 #shorts"
    desc = '\n'.join([
        f"The {s['season']} European Cup on one wallchart — every club, every round, every score that ended a run.",
        f"Champions: {champ} ({F['final']['city']}, {F['final']['date']}). Top scorer: {F['scorer']['name']} ({F['scorer']['goals']}).",
        '',
        'Where did YOUR club finish? Tell us below 👇',
        'One season a day, all 71 of them — follow so you don\'t miss yours.',
        '',
        f'Every club\'s story: {SITE}',
        '',
        'Clubs: ' + ', '.join(run),
        '',
        'Data: engsoccerdata (J. Curley), openfootball, RSSSF, Wikipedia. Crests from the FAN LIFE crest library.',
        '#EuropeanCup #ChampionsLeague #UCL #FootballHistory #' + champ.replace(' ', '') + ' #FANLIFE',
    ])
    tags = ['European Cup', 'Champions League', 'UCL', f'European Cup {s["season"]}', s['season'], 'football history',
            'where did your club finish', 'champions league history', champ, club(lo)[0], F['scorer']['name'],
            'football wallchart', 'FAN LIFE', 'Football Stories', 'retro football']
    tr = {k: dict(title=v[0].format(s=s['season']) + ' #shorts', desc=v[1].format(c=champ) + f'\n\n{SITE}') for k, v in T.items()}
    return dict(year=y, title=title, desc=desc, tags=tags, tr=tr)


def film_pkg(decade, seasons):
    D = DECADES[decade]
    champs = sorted({club(s['final']['w'])[0] for s in seasons})
    title = f"Every European Cup of the {D['title'][4:]} — Where Did Your Club Finish? | The Wallchart"
    lines = [f"{s['season']} — {club(s['final']['w'])[0]}" for s in seasons]
    desc = '\n'.join([
        f"All {len(seasons)} European Cup seasons of the {D['title'][4:]} on the FAN LIFE wallchart: every club, every round, every score.",
        '', *lines, '', 'Records of the decade:', *[f'— {r}' for r, _ in D['records']], '',
        'Where did YOUR club finish? 👇', 'Every season has its own Short on the channel.', '',
        f'Every club\'s story: {SITE.replace("short", "film")}', '',
        'Data: engsoccerdata (J. Curley), openfootball, RSSSF, Wikipedia.',
        '#EuropeanCup #ChampionsLeague #FootballHistory #FANLIFE',
    ])
    tags = ['European Cup', 'Champions League', f'European Cup {D["title"][4:]}', 'football history', 'UCL history',
            *champs, 'every European Cup', 'FAN LIFE', 'Football Stories', 'retro football']
    trt = {'es': f'Todas las Copas de Europa de los {D["title"][4:]}: ¿hasta dónde llegó tu club?',
           'it': f'Tutte le Coppe dei Campioni degli anni {D["title"][4:]}: fin dove è arrivato il tuo club?',
           'pt': f'Todas as Taças dos Campeões dos anos {D["title"][4:]}: até onde chegou o teu clube?',
           'el': f'Όλα τα Κύπελλα Πρωταθλητριών της δεκαετίας του {D["title"][4:]}: Πού έφτασε η ομάδα σου;'}
    tr = {k: dict(title=v, desc=v + f'\n\n{SITE}') for k, v in trt.items()}
    return dict(decade=decade, title=title, desc=desc, tags=tags, tr=tr)


if __name__ == '__main__':
    S = {s['year']: s for s in json.load(open(DATA))}
    years = [int(a) for a in sys.argv[1:]]
    out = dict(shorts=[season_pkg(S[y]) for y in years])
    dec = years[0] // 10 * 10
    if dec in DECADES:
        out['film'] = film_pkg(dec, [S[y] for y in years])
    print(json.dumps(out, ensure_ascii=False, indent=1))
