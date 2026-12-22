"""The pack lane: the owner's script is the film — parsed whole, spoken verbatim, cut into shots, never rewritten."""
import sys, unittest
from pathlib import Path

FS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(FS))
from packfilm import pack, direct  # noqa: E402

SAMPLE = (FS / 'packfilm/tests/sample_SCRIPT.md').read_text()


class PackLane(unittest.TestCase):
    def test_script_md_is_read_whole(self):
        p = pack.from_script_md(SAMPLE)
        self.assertEqual(len(p['scenes']), 11)
        self.assertEqual(p['title'], 'THE NIGHT FOOTBALL WENT SILENT')
        self.assertTrue(p['scenes'][0]['voiceover'].startswith('Seven goals.'))
        self.assertEqual(p['scenes'][2]['asset'], 'graphics/03.svg')

    def test_find_prefers_the_script_and_keeps_the_short(self):
        p = pack.find([{'name': 'README.md', 'text': '# Production pack'}, {'name': 'SCRIPT.md', 'text': SAMPLE},
                       {'name': 'SHORT.md', 'text': '0–5s: Seven goals. Zero spectators.\n5–12s: A lead.'}])
        self.assertEqual(len(p['scenes']), 11)
        self.assertEqual(p['short'][0], 'Seven goals. Zero spectators.')

    def test_shots_keep_every_word_in_order(self):
        p = pack.from_script_md(SAMPLE)
        for sc in p['scenes']:
            self.assertEqual(' '.join(l for shot in direct.shots_of(sc) for l in shot), ' '.join(direct.sentences(sc['voiceover'])))
        scenes, specs, _ = direct.plan(p, 'Atalanta', 'Valencia', 'atalanta-bc', 'valencia-cf', [])
        spoken = ' '.join(l for _, ls in scenes for l in ls)
        self.assertEqual(spoken, ' '.join(s['voiceover'] for s in p['scenes']))
        self.assertGreaterEqual(len(scenes), 30)   # ~20 cuts a minute on a 3-minute script

    def test_devices_follow_the_words(self):
        p = pack.from_script_md(SAMPLE)
        scenes, specs, _ = direct.plan(p, 'Atalanta', 'Valencia', 'atalanta-bc', 'valencia-cf', [])
        self.assertEqual(specs[scenes[0][0]]['type'], 'number')          # "Seven goals."
        self.assertEqual(specs[scenes[0][0]]['value'], 7)
        score = next(s for s in specs.values() if s['type'] == 'score')   # "beaten Valencia four–one"
        self.assertEqual((score['a'], score['score'], score['b']), ('ATALANTA', '4–1', 'VALENCIA'))
        self.assertEqual(specs[scenes[-1][0]]['type'], 'paper')           # the last line is the bookend
        self.assertIn('cta', specs)

    def test_every_owner_picture_and_card_appears(self):
        p = pack.from_script_md(SAMPLE)
        cards = {i: f'/x/graphics/{i + 1:02d}.svg' for i in range(11)}
        photos = [{'file': f'/x/photo{i}.jpg'} for i in range(9)]
        scenes, specs, notes = direct.plan(p, 'Atalanta', 'Valencia', None, None, photos, cards)
        used = {v.get('card', '')[7:] for v in specs.values()} | {str(v.get('img', ''))[7:] for v in specs.values()}
        self.assertTrue(all(c in used for c in cards.values()))
        self.assertTrue(all(ph['file'] in used for ph in photos))
        self.assertEqual(notes['missing_owner_pictures'], [])


if __name__ == '__main__':
    unittest.main()
