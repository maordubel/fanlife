"""A derby is one city (owner, 6.12.2026): the studio never calls a cross-city rivalry a "derby"."""
import unittest

from studio import derby


class SameCity(unittest.TestCase):
    def test_same_city_pairs(self):
        for a, b in [('Olympiacos', 'Panathinaikos'), ('AEK Athens', 'Olympiacos CFP'), ('Celtic', 'Rangers'),
                     ('Partizan Belgrade', 'Red Star Belgrade'), ('Hapoel Tel Aviv', 'Maccabi Tel Aviv'),
                     ('Hapoel Petah Tikva', 'Maccabi Petah Tikva'), ('Maccabi Haifa', 'Hapoel Haifa'),
                     ('Fenerbahçe', 'Galatasaray'), ('Raja Casablanca', 'Wydad AC'), ('FC St. Pauli', 'Hamburger SV'),
                     ('Zrinjski Mostar', 'FK Velež Mostar'), ('Al Ahly', 'Zamalek')]:
            self.assertTrue(derby.same_city(a, b), (a, b))

    def test_cross_city_is_not_a_derby(self):
        for a, b in [('PAOK', 'Olympiacos'), ('Atalanta', 'Brescia Calcio'), ('Celtic', 'Aberdeen'),
                     ('Hapoel Tel Aviv', 'Beitar Jerusalem'), ('Olympiacos', 'Olympiacos Volou'), ('AEK Athens', 'AEK Larnaca'),
                     ('Rangers', 'Queens Park Rangers'), ('Unknown FC', 'Unknown United')]:
            self.assertFalse(derby.same_city(a, b), (a, b))


class Words(unittest.TestCase):
    def test_stamp_and_phrase(self):
        self.assertEqual(derby.word('Olympiacos', 'Panathinaikos', 'stamp'), 'DERBY')
        self.assertEqual(derby.word('PAOK', 'Olympiacos', 'stamp'), 'RIVALRY')
        self.assertEqual(derby.word('PAOK', 'Olympiacos'), 'the rivalry')

    def test_rewrite_keeps_case_and_grammar(self):
        self.assertEqual(derby.rewrite('Derby day in Thessaloniki.'), 'Big-match day in Thessaloniki.')
        self.assertEqual(derby.rewrite('It was a derby nobody forgot.'), 'It was a big rivalry game nobody forgot.')
        self.assertEqual(derby.rewrite('WHO WON THE DERBY?'), 'WHO WON THE BIG ONE?')
        self.assertEqual(derby.rewrite('It was the derby, the match nobody in this city forgets.'),
                         'It was the big one, the match nobody on either side forgets.')

    def test_clean_follows_the_opponent(self):
        self.assertEqual(derby.clean('The derby against Panathinaikos.', 'Olympiacos', ['Panathinaikos']),
                         'The derby against Panathinaikos.')
        self.assertEqual(derby.clean('The derby against Olympiacos.', 'PAOK', ['Olympiacos']),
                         'The rivalry against Olympiacos.')
        # a line naming a cross-city club is rewritten even when the film also meets a same-city rival
        self.assertEqual(derby.clean('The derby against PAOK.', 'Olympiacos', ['Panathinaikos', 'PAOK']),
                         'The rivalry against PAOK.')
        # nobody known: never a derby
        self.assertEqual(derby.clean('A derby.', 'Atalanta', []), 'A big rivalry game.')

    def test_clean_script(self):
        s = {'title_candidates': [{'title': 'Atalanta vs Brescia: The Derby History'}],
             'chapters': [{'title': 'Derby week', 'beats': [
                 {'narration': 'Then came the derby.', 'claim_ids': ['m1'], 'visual': {'type': 'versus', 'headline': 'THE DERBY'}}]}]}
        ledger = {'club_name': 'Atalanta', 'claims': [{'id': 'm1', 'fact': {'kind': 'match', 'opponent': 'Brescia Calcio'}}]}
        n = derby.clean_script(s, ledger, log=lambda *_: None)
        self.assertEqual(n, 4)
        self.assertEqual(s['title_candidates'][0]['title'], 'Atalanta vs Brescia: The Rivalry History')
        self.assertEqual(s['chapters'][0]['title'], 'Rivalry week')
        self.assertEqual(s['chapters'][0]['beats'][0]['narration'], 'Then came the rivalry.')
        self.assertEqual(s['chapters'][0]['beats'][0]['visual']['headline'], 'THE BIG ONE')


if __name__ == '__main__':
    unittest.main()
