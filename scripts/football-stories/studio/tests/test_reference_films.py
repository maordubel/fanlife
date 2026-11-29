"""The reference films (owner, 28.11.2026: "produce it yourself, as a standard of work for the studio"): a job names one
with a notes line "script | <name>", and each reference passes every gate a written script meets."""
import json
import unittest
from pathlib import Path

from studio import director, pipeline, research, story_judge
from studio.lab import reference_check

DOS = Path(__file__).resolve().parents[1] / 'dossiers'
REFS = [('celtic-2016-17-invincibles', 'celtic', '2016/17', 8), ('atalanta-2023-24-dublin', 'atalanta', '2023/24', 7),
        ('partizan-belgrade-1989-90-celtic', 'partizan-belgrade', '1989/90', 7)]
PACKS = (research.COMPILED / 'celtic.json').exists()


class ReferenceNotes(unittest.TestCase):
    def test_a_notes_line_names_a_reference_and_is_removed(self):
        r = pipeline.reference_of('quote | A | coach | words | https://x.org\nscript | celtic-2016-17-invincibles')
        self.assertEqual(r['name'], 'celtic-2016-17-invincibles')
        self.assertTrue(r['script'].exists() and r['dossier'].exists())
        self.assertNotIn('script |', r['notes'])

    def test_an_unknown_or_malformed_reference_is_ignored(self):
        self.assertIsNone(pipeline.reference_of('script | no-such-film'))
        self.assertIsNone(pipeline.reference_of('script | ../etc/passwd'))

    def test_every_reference_is_told_in_pictures(self):
        """Owner, 29.11.2026: the first cut of these films was "old graphics, not viral": two of every three beats were
        flat number cards. A reference is told in pictures (the press collage, the reveals, the shirt and the player
        cards come with them); a card is kept for a peak."""
        for name, *_ in REFS:
            s = json.loads((DOS / f'{name}.script.json').read_text(encoding='utf-8'))
            types = [b['visual']['type'] for ch in s['chapters'] for b in ch['beats']]
            flat = sum(t in ('stat', 'fact', 'timeline', 'table') for t in types)
            self.assertGreaterEqual(types.count('illustration') / len(types), 0.55, name)
            self.assertLessEqual(flat, 2, name)

    def test_every_reference_has_sourced_claims(self):
        for name, *_ in REFS:
            for c in json.loads((DOS / f'{name}.json').read_text(encoding='utf-8'))['claims']:
                research.validate_claim(c)


class Rules(unittest.TestCase):
    def test_a_late_may_single_european_match_after_two_legs_is_the_final(self):
        rows = [{'competition': 'UEFA Europa League', 'date': d, 'opponent': o} for d, o in
                (('2024-05-02', 'Marseille'), ('2024-05-09', 'Marseille'), ('2024-05-22', 'Leverkusen'))]
        self.assertTrue(research._european_final(rows))
        self.assertFalse(research._european_final(rows[:2] + [{**rows[2], 'date': '2024-04-22'}]))

    def test_spoken_scores_count_as_scores(self):
        j = story_judge.judge({'hook': 'x', 'chapters': [{'title': 't', 'beats': [{'narration': 'They lost the final to Juventus, one nil.'}]}]}, {'claims': []})
        self.assertNotIn('scoreless', [f['rule'] for f in j['failures']])

    def test_an_article_is_not_a_cut_name(self):
        self.assertIsNone(story_judge.CUT_NAME.search('A Celtic attack breaks down.'))
        self.assertIsNotNone(story_judge.CUT_NAME.search('Then P. Belgrade scored.'))


@unittest.skipUnless(PACKS, 'needs the compiled club packs (npm run clubs:precompile)')
class ReferenceGates(unittest.TestCase):
    def test_each_reference_passes_every_gate(self):
        for name, club, season, minutes in REFS:
            r = reference_check.check(name, club, season, minutes)
            self.assertEqual(r['errors'], [], name)
            self.assertEqual(r['judge']['verdict'], 'pass', name)

    def test_a_tie_turned_in_its_last_minutes_is_the_season_moment(self):
        L = research.build_ledger('partizan-belgrade', '1989/90')
        director.attach(L)
        top = L['story']['moments'][0]
        self.assertEqual(top['id'], 'partizan-belgrade:m-uefa-1212')
        self.assertEqual(top['why'], 'comeback')


if __name__ == '__main__':
    unittest.main()
