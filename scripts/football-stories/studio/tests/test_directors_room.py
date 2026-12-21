"""The directors' room (rule studio-directors-room): the doctor refuses 'and then', the picker never repeats."""
import os, sys, unittest, json, tempfile
DR = os.path.join(os.path.dirname(__file__), '..', '..', 'directors_room')
sys.path.insert(0, os.path.abspath(DR))
import script_doctor, structures, treatment, hooks, looks  # noqa: E402


class TestDoctor(unittest.TestCase):
    def test_and_then_costs(self):
        bad = [('a', ['The match starts.', 'And then they score.', 'Then the other team scores.', 'After that, nothing.'])]
        good = [('a', ['Ninety minutes and one.', 'What fits inside sixty seconds?']), ('b', ['Two. One. Gone.'])]
        self.assertLess(script_doctor.check(bad)[0], script_doctor.check(good)[0])
        self.assertEqual(script_doctor.check(bad)[2]['and_then'], 3)

    def test_calendar_opener_flagged(self):
        self.assertTrue(hooks.check_opening('The 27th of May, 2017. Hampden Park.'))
        self.assertFalse(hooks.check_opening('Ninety minutes and one.'))

    def test_undeclared_structure_refused(self):
        s, issues = script_doctor.check_direction({'SCENES': [('a', ['x'])]})
        self.assertLessEqual(s, -25)

    def test_sample_passes(self):
        import runpy
        mod = runpy.run_path(os.path.join(DR, 'samples', 'cel_minute.py'))
        score, _, _ = script_doctor.check(mod['SCENES'])
        ds, di = script_doctor.check_direction(mod, mod['SLUG'])
        self.assertGreaterEqual(score + ds, script_doctor.PASS, di)


class TestPicker(unittest.TestCase):
    def test_needs_are_respected(self):
        for s in structures.available({'countable': True}):
            self.assertTrue(s['needs'] <= {'countable'})

    def test_no_repeat_of_last_two(self):
        brief = {'slug': 'x', 'title': 'x', 'year': 2017, 'kind': 'final', 'facts': {k: True for k in treatment.FACT_KEYS}}
        st, lk, hk = treatment.pick(brief)
        last = treatment.ledger()[-2:]
        self.assertNotIn(st['id'], {f['structure'] for f in last})
        self.assertNotIn(lk, {f['look'] for f in last})
        self.assertEqual(len(set(hk)), 3)

    def test_every_look_is_complete(self):
        for k, v in looks.L.items():
            for key in ('head', 'paper', 'ink', 'grade', 'overlay', 'trans', 'chapter', 'cap'):
                self.assertIn(key, v, k)
            self.assertIn('cut' if 'cut' in v['trans'] else v['trans'][0], v['trans'])


if __name__ == '__main__':
    unittest.main()
