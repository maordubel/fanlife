"""THE WALLCHART: the season data reads as a bracket and the printed facts are complete."""
import json, sys, unittest
from pathlib import Path

D = Path(__file__).resolve().parents[2] / 'seasons_cl'
sys.path.insert(0, str(D))


class Wallchart(unittest.TestCase):
    def setUp(self):
        self.S = {s['year']: s for s in json.load(open(D / 'seasons.json'))}

    def test_every_season_has_a_champion(self):
        self.assertEqual(len(self.S), 71)
        for y, s in self.S.items():
            self.assertIsNotNone(s['final'], y)
            self.assertEqual(len(s['sf']), 2 if y not in (1991, 1992) else 0, y)

    def test_bracket_order_feeds_the_final(self):
        import gen
        for y in range(1955, 1960):
            rows, reach, out, stages = gen.season_rounds(self.S[y])
            self.assertEqual(len(rows), 16)
            self.assertEqual(max(reach.values()), 5)
            self.assertEqual(sum(1 for v in reach.values() if v == 5), 1)
            self.assertEqual(len(out), 15)

    def test_facts_have_sources_and_no_disputed_crowd(self):
        from facts import SEASONS
        for y, f in SEASONS.items():
            self.assertTrue(f['src'])
            self.assertTrue(f['scorer']['goals'] > 0)
        self.assertIsNone(SEASONS[1958]['final']['crowd'])
        self.assertIsNone(SEASONS[1959]['final']['crowd'])

    def test_replay_score_shows_legs(self):
        import gen
        t = next(t for t in self.S[1956]['r16'] if 'Rapid Wien' in (t['a'], t['b']))
        self.assertEqual(gen.team_score(t, 'Rapid Wien'), '5–5 R')


if __name__ == '__main__':
    unittest.main()
