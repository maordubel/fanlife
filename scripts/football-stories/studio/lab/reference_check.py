"""Check a reference film before a job makes it: the ledger the pipeline would build (archive + its dossier), then every
gate a written script meets (validate_script, the hook options, the story judge).

    python -m studio.lab.reference_check celtic-2016-17-invincibles celtic 2016/17 [minutes]

Offline: no season book, no deep research (the dossier carries what those would add, with its sources)."""
from __future__ import annotations

import json
import sys
from pathlib import Path

from .. import archive_props, characters, director, drama_facts, owner_story, research, story_judge, writer
from .. import script as sc

DOS = Path(__file__).resolve().parents[1] / 'dossiers'


def ledger_for(name: str, club: str, season: str) -> dict:
    dos = json.loads((DOS / f'{name}.json').read_text(encoding='utf-8'))
    for c in dos['claims']:
        research.validate_claim(c)
    L = research.build_ledger(club, season, dos['claims'], None)
    for m in (director, drama_facts, characters, archive_props):
        m.attach(L)
    return L


def check(name: str, club: str, season: str, minutes: float | None = None) -> dict:
    L = ledger_for(name, club, season)
    s = owner_story.normalize(json.loads((DOS / f'{name}.script.json').read_text(encoding='utf-8')), {})
    s = sc.with_cta(s, f'{club}-{season}-{name}')
    m = minutes or writer.script_minutes(s, {'duration': 10})
    errs = sc.validate_script(s, L, m, 'season') + writer.hook_option_errors(s, L)
    j = story_judge.judge(s, L)
    words = sum(len(b['narration'].split()) for *_, b in sc.all_beats(s))
    return {'errors': errs, 'judge': j, 'words': words, 'minutes': m}


if __name__ == '__main__':
    a = sys.argv[1:]
    r = check(a[0], a[1], a[2], float(a[3]) if len(a) > 3 else None)
    print(f"words {r['words']} · minutes {r['minutes']}")
    for e in r['errors']:
        print('ERR', e)
    j = r['judge']
    print('JUDGE', j['score'], j['verdict'])
    for f in j['failures']:
        print('  -', f)
