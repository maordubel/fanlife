"""The sound round (owner, 29.11.2026: "the sounds, the right volume, pleasant effects, a real, perfect experience")."""
import unittest

import numpy as np

from studio import audio as A


class Music(unittest.TestCase):
    def test_a_jump_in_the_track_lands_on_a_bar(self):
        loud = np.array([False] * 40 + [True] * 40)
        hop = A.SR // 2
        secs = [{'start': 0, 'end': 10, 'mood': 'minor'}, {'start': 10, 'end': 20, 'mood': 'joy'}]
        beat = (0.5, 0.1)   # 120 bpm, first beat at 0.1 s: bars every 2 s
        edit = A.passages(secs, loud, hop, beat=beat)
        start2 = edit[1][0] / A.SR
        self.assertAlmostEqual(((start2 - 0.1) / 2.0) % 1, 0.0, places=3)

    def test_joins_are_equal_power(self):
        trk = np.ones(A.SR * 30, 'float32')
        secs = [{'start': 0, 'end': 5, 'mood': 'minor'}, {'start': 5, 'end': 10, 'mood': 'joy'}]
        out = A.assemble(trk, secs, [(0, A.SR * 6), (A.SR * 10, A.SR * 6)], A.SR, 1.0, (0.5, 0.0))
        mid = out[int(5.25 * A.SR)]   # inside the half-beat join: sin² + cos² = 1 in power, the sum of gains ~1.41
        self.assertGreater(mid, 1.2)

    def test_the_gain_curve_is_the_levelling(self):
        m = (np.random.default_rng(0).normal(0, 0.2, A.SR * 8)).astype('float32')
        self.assertTrue(np.allclose(A.level_music(m, -20.0), m * A.music_gain(m, -20.0), atol=1e-6))


class Effects(unittest.TestCase):
    def test_the_whistle_is_not_a_test_tone(self):
        w = A.fx('whistle', np.random.default_rng(0))
        spec = np.abs(np.fft.rfft(w))
        f = np.fft.rfftfreq(len(w), 1 / A.SR)
        self.assertLess(f[int(np.argmax(spec))], 2600)       # under the old 2.9 kHz beep
        self.assertGreater(float(spec[(f > 4000) & (f < 5200)].sum()), 0)   # a second partial, not one sine


if __name__ == '__main__':
    unittest.main()
