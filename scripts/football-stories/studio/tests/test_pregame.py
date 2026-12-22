"""PRE-GAME desk (owner, 22.12.2026): directors pitch smart, accurate pre-match films."""
import json
import os
import sys
import tempfile
import unittest
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
ROOM = os.path.join(HERE, '..', '..', 'directors_room')
sys.path.insert(0, ROOM)
import pregame as pg  # noqa: E402

FX = os.path.join(ROOM, 'samples', 'derby2026_fixture.json')
NOW = datetime(2026, 12, 22, 12, 0, tzinfo=pg.ATHENS)


class PregameDesk(unittest.TestCase):
    def setUp(self):
        self.fx = json.load(open(FX))

    def test_fact_gate_two_hosts_or_official(self):
        self.assertFalse(pg.checked({'sources': ['https://a.com/1']}))
        self.assertFalse(pg.checked({'sources': ['https://a.com/1', 'https://www.a.com/2']}))
        self.assertTrue(pg.checked({'sources': ['https://a.com/1', 'https://b.com/2']}))
        self.assertTrue(pg.checked({'sources': ['https://club.com/1'], 'official': True}))

    def test_unchecked_fact_never_reaches_a_pitch(self):
        have, todo = pg.facts_by_kind(self.fx)
        self.assertIn('form', {f['kind'] for f in todo})
        self.assertNotIn('form', have)

    def test_three_pitches_from_three_directors(self):
        ch, have, todo, derby = pg.pitches(self.fx, NOW)
        self.assertEqual(len(ch), 3)
        self.assertEqual(len({p['director'] for p in ch}), 3)
        for p in ch:
            self.assertTrue(pg.fits(p, have))
            self.assertAlmostEqual(sum(s for _, s, _ in p['beats']), 1.0, places=2)
            for h in p['hooks']:
                self.assertIn(h, pg.H)

    def test_derby_word_only_for_one_city(self):
        fx = dict(self.fx, away='Maccabi Haifa', facts=self.fx['facts'])
        self.assertFalse(pg.pitches(fx, NOW)[3])
        self.assertTrue(pg.pitches(self.fx, NOW)[3])

    def test_plan_measured_back_from_kickoff(self):
        rows = pg.plan(self.fx, NOW)
        ko = pg.kickoff(self.fx)
        self.assertTrue(all(r['at'] <= ko for r in rows if r['kind'] in ('film', 'short')))
        self.assertEqual([r['moment'] for r in rows if r['kind'] == 'hub'], ['kickoff_live', 'go_deeper'])
        late = pg.plan(self.fx, datetime(2026, 12, 27, 10, 0, tzinfo=pg.ATHENS))
        self.assertTrue(all(r['at'] > datetime(2026, 12, 27, 10, 0, tzinfo=pg.ATHENS) for r in late if r['kind'] in ('film', 'short')))

    def test_pitch_file_ends_on_the_open_question(self):
        with tempfile.TemporaryDirectory() as d:
            md = open(pg.write_pitch(self.fx, NOW, d)).read()
        self.assertIn('open question', md)
        self.assertIn('Not yet checked', md)
        self.assertNotIn('will win', md.replace('no "will win"', ''))

    def test_pick_writes_treatment_and_skeleton(self):
        with tempfile.TemporaryDirectory() as d:
            files = pg.pick(self.fx, 1, NOW, d)
            self.assertTrue(all(os.path.exists(f) for f in files))
            self.assertIn("STRUCTURE = 'pregame_", open(files[1]).read())


if __name__ == '__main__':
    unittest.main()
