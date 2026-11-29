"""The album scene (owner, 29.11.2026: the first cut repeated the same keeper and striker four times)."""
import unittest

from studio.docu import press as P


class Album(unittest.TestCase):
    def files(self):
        return {k: f'{k}.webp' for k in P.kit()}

    def test_the_owner_pieces_are_in_the_kit_and_mono(self):
        from PIL import Image
        k = P.kit()
        self.assertTrue(any(n.startswith('photo-') for n in k) and any(n.startswith('prop-') for n in k))
        for n, p in k.items():
            if n.startswith(('photo-', 'prop-')):
                im = Image.open(p).convert('RGB').resize((32, 32))
                self.assertTrue(all(abs(r - g) < 6 and abs(g - b) < 6 for r, g, b in im.getdata()), n)   # tinted by the film, never coloured

    def test_the_line_chooses_and_nothing_repeats_soon(self):
        f, used = self.files(), []
        ph, pr = P.pick_album('He lifts the cup.', f, used)
        self.assertEqual((ph, pr), ('photo-match-archive', 'prop-trophy'))
        seen = []
        for _ in range(6):
            got = P.pick_album('And then it went on.', f, used)
            used += list(got)
            seen.append(got[1])
        self.assertEqual(len(set(seen)), len(seen))   # six props, six different ones

    def test_a_film_alternates_album_with_the_kit_scenes(self):
        beats = []
        for n in range(1, 9):
            beats.append({'meta': {'n': n, 'type': 'illustration'}, 'd': 5.0, 'shots': [{'kind': 'image', 'dt': 0}]})
        shots = {n: {'narration': 'A line.', 'visual': {'type': 'illustration'}} for n in range(1, 9)}
        P.direct(beats, shots, self.files(), 'Celtic')
        scenes = [b['shots'][0]['scene'] for b in beats]
        self.assertEqual(scenes[0], 'album')
        self.assertTrue(all(a != b for a, b in zip(scenes, scenes[1:])))
        self.assertGreaterEqual(len(set(scenes)), 4)


if __name__ == '__main__':
    unittest.main()


class DarkClubSun(unittest.TestCase):
    """Partizan's black disc read as a hole in the sheet (29.11): a dark club gets a paper sun ringed in its colour."""

    def test_dark_colour_gets_paper_sun(self):
        from studio.docu import press
        self.assertIn('border:18px solid #1F1F1F', press.disc_css('#1F1F1F', '#F3EAD8'))
        self.assertEqual(press.disc_css('#0B7A3E', '#F3EAD8'), 'background:#0B7A3E')


class DarkClubGround(unittest.TestCase):
    """Partizan's album photographs and terrace printed black (29.11): a multiplied photograph sits on paper for a dark club."""

    def test_ground(self):
        from studio.docu import press
        self.assertEqual(press.ground('#1F1F1F', '#F3EAD8'), '#F3EAD8')
        self.assertEqual(press.ground('#1E5BC6', '#F3EAD8'), '#1E5BC6')

    def test_scenes_use_paper_ground(self):
        from studio.docu import press
        files = {k: f'{k}.webp' for k in ('paper', 'crowd', 'faithful', 'ground', 'celebrate', 'striker', 'keeper',
                                          'photo-duel', 'prop-trophy')}
        for sc in ('duotone', 'album', 'paste'):
            html, _ = press.scene('c1', {'files': files, 'scene': sc, 'photo': 'photo-duel', 'prop': 'prop-trophy'},
                                  0.0, 6.0, '#14110D', '#1F1F1F', '#F3EAD8')
            self.assertIn('background:#F3EAD8', html, sc)
