"""The production crew round (owner, 29.11.2026: "a good studio with an organised, effective production crew"): the
measured waste of the Celtic film removed — 50 minutes asking a busy model about clubs and grounds as if they were
people, and a second 66-minute render that drew the same page."""
import unittest
from pathlib import Path
from unittest import mock

from studio import looks
from studio.docu import plan as P


class People(unittest.TestCase):
    def adapter(self):
        class A(P.Adapter):
            def __init__(self, led):
                self.led = led
        return A({'club_name': 'Celtic', 'claims': [
            {'fact': {'kind': 'match', 'opponent': 'Aberdeen', 'scorers': [{'name': 'Tom Rogic', 'minute': 92}]}},
            {'fact': {'kind': 'final', 'venue': 'Hampden Park', 'city': 'Glasgow', 'club_scorers': [{'name': 'Stuart Armstrong'}]}}]})

    def test_clubs_and_grounds_are_not_people(self):
        a = self.adapter()
        a.named('')
        for place in ('Celtic', 'Celtic Park', 'Hampden', 'Real Madrid', 'Olympiacos'):
            self.assertNotIn(place, a._names, place)

    def test_the_ledger_scorers_are_people(self):
        a = self.adapter()
        self.assertEqual(a.names_on('Then Tom Rogic, and Stuart Armstrong before him.'), ['Stuart Armstrong', 'Tom Rogic'])


class Looks(unittest.TestCase):
    def test_a_busy_model_is_asked_once(self):
        from studio.common import StageError
        asked = []

        def research(name, *a, **k):
            asked.append(name)
            raise StageError('WRITER_BUSY', 'Gemini stayed busy for 5 minutes')
        people = [{'name': n} for n in ('A One', 'B Two', 'C Three')]
        with mock.patch.object(looks, 'load', side_effect=lambda p=None: {'people': people} if p else {}), \
                mock.patch.object(looks, 'research', research), mock.patch.object(looks, 'save'), \
                mock.patch.dict('os.environ', {'GEMINI_API_KEY': 'x', 'GITHUB_WORKFLOW': ''}):
            looks.after_film(Path('/tmp'), log=lambda m: None, commit=lambda *a: None)
        self.assertEqual(asked, ['A One'])


if __name__ == '__main__':
    unittest.main()


class Farm(unittest.TestCase):
    def test_segments_cover_every_frame_once(self):
        from studio.hyperframes import farm
        segs = farm.plan_segments(434.56, 25)
        self.assertEqual(len(segs), 8)
        self.assertEqual(segs[0][0], 0.0)
        self.assertAlmostEqual(segs[-1][1], 434.56, places=3)
        for (a, z), (b, _) in zip(segs, segs[1:]):
            self.assertEqual(z, b)
            self.assertAlmostEqual(z * 25, round(z * 25), places=6)   # whole frames

    def test_off_without_a_token_or_for_a_short_film(self):
        from studio.hyperframes import farm
        with mock.patch.dict('os.environ', {'STORIES_FARM': '1', 'GITHUB_TOKEN': '', 'GITHUB_REPOSITORY': 'x/y'}):
            self.assertFalse(farm.enabled(400))
        with mock.patch.dict('os.environ', {'STORIES_FARM': '1', 'GITHUB_TOKEN': 't', 'GITHUB_REPOSITORY': 'x/y'}):
            self.assertFalse(farm.enabled(60))
            self.assertTrue(farm.enabled(400))
