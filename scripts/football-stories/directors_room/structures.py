"""The directors' room, part 1: story structures.

Owner, 21.12.2026: every film must feel different — never a chronological "and then" chain. A structure decides the
order the facts are told in, where the hook sits, which loops stay open and how the film ends. Each one is a different
promise to the viewer. The picker (treatment.py) chooses one that the story's facts can carry and that the last films
did not use.

Shares are fractions of the runtime. `needs` are facts the brief must hold (see treatment.FACT_KEYS); a structure
whose needs are missing is never offered — no structure is allowed to invent what it needs.
"""

S = {}


def structure(sid, name, promise, needs, beats, hooks, devices, ending, loops=2, fits=()):
    S[sid] = dict(id=sid, name=name, promise=promise, needs=set(needs), beats=beats, hooks=hooks, devices=devices,
                  ending=ending, loops=loops, fits=set(fits))


structure('countdown', 'The unfinished countdown',
          'The viewer counts down with us to a number they will only see at the end.',
          ['countable'],
          [('cold_count', .05, 'count the record\'s own clock and freeze before zero'),
           ('question', .04, 'the question card: what the frozen number is hiding'),
           ('steps', .72, 'N steps counted down, each a chapter that ends on the next number'),
           ('two_left', .03, 're-open the loop in the middle'),
           ('number_one', .1, 'the step that was promised, told as a set piece'),
           ('bookend', .06, 'back to the frozen number — now it means something')],
          ['unfinished_count', 'frozen_frame'], ['clock', 'chapter', 'score', 'pitch'], 'return to the frozen number', loops=2,
          fits=['final', 'record', 'series'])

structure('medias_res', 'Start in the fire',
          'We drop the viewer into the loudest second and make them need the road that led to it.',
          ['decisive_moment'],
          [('fire', .08, 'the decisive second, mid-action, result withheld'),
           ('rewind', .04, 'a hard rewind: "how did we get here?"'),
           ('stakes', .22, 'what was on the line — told as stakes, never as a calendar'),
           ('turns', .38, 'three turns, each one reversing the one before'),
           ('fire_again', .14, 'the same second again — this time we know what it costs'),
           ('after', .14, 'what it left behind, in one image')],
          ['cold_verdict', 'mid_action'], ['rewind', 'clock', 'pitch', 'split'], 'the opening second replayed with its meaning', loops=2,
          fits=['final', 'comeback', 'late_goal'])

structure('object', 'The object that saw it',
          'One thing in the frame — a ticket, a shirt, a banner — carries the whole night and returns three times.',
          ['object'],
          [('object_cold', .08, 'the object alone, close, unexplained'),
           ('owner_of_it', .14, 'whose it was, and where it was that night'),
           ('night', .46, 'the night, with the object returning at each turn'),
           ('object_changed', .12, 'the same object, but now it means something else'),
           ('where_now', .2, 'where the object is today, what it costs, who keeps it')],
          ['the_object', 'tiny_door'], ['object', 'quote', 'photo'], 'the object, last shot, in new light', loops=1,
          fits=['final', 'fan_story', 'kit', 'banner'])

structure('two_clocks', 'Two clocks',
          'Two nights, years apart, cut against each other until they rhyme — the father\'s night and the son\'s.',
          ['two_eras'],
          [('clock_a', .1, 'night A, at its peak, frozen'),
           ('clock_b', .1, 'night B, same frame, same second'),
           ('cross', .5, 'cross-cut beat for beat: setup, wait, turn — A then B, each beat answering the other'),
           ('rhyme', .16, 'the shot where both nights match'),
           ('handover', .14, 'what passed from one night to the other')],
          ['two_numbers', 'match_cut'], ['split', 'score', 'photo'], 'one split frame becomes one picture', loops=2,
          fits=['rivalry', 'revenge', 'generations'])

structure('owner_cut', "The owner's cut",
          'The owner supplied the script (a production pack): his words are spoken verbatim, in his order; the director only cuts pictures to them.',
          ['owner_pack'],
          [('open', .1, "the pack's first scene, as written"),
           ('body', .75, "the pack's scenes, in order, each cut into 2-4 shots"),
           ('close', .15, "the pack's last scene and the end card")],
          ['the_pack'], ['photo', 'number', 'score', 'split', 'paper'], 'the pack decides', loops=1,
          fits=['owner_pack'])

structure('trial', 'The trial',
          'A contested story put on trial: evidence for, evidence against, and a verdict the viewer is asked to give.',
          ['contested'],
          [('charge', .08, 'the charge, read like a court: what people say happened'),
           ('prosecution', .3, 'the evidence for, each exhibit numbered'),
           ('defence', .3, 'the evidence against, each exhibit numbered'),
           ('witness', .14, 'the one voice from the stands, quoted with its source'),
           ('verdict', .18, 'what the record can say, and what it cannot — then the viewer votes')],
          ['the_charge', 'myth_buster'], ['verdict', 'quote', 'paper'], 'the verdict stamp, and the question to the viewer', loops=1,
          fits=['controversy', 'myth', 'ultras'])

structure('duel', 'The duel',
          'Two men, two clubs or two ideas, round by round, with a scorecard on screen.',
          ['two_sides'],
          [('weigh_in', .12, 'the two sides, side by side, their numbers'),
           ('rounds', .58, 'three to five rounds, each won by one side — the card updates'),
           ('decider', .18, 'the last round, the one that decides'),
           ('handshake', .12, 'what each side took away')],
          ['two_numbers', 'tale_of_tape'], ['split', 'score', 'number'], 'the final scorecard', loops=1,
          fits=['rivalry', 'players', 'managers'])

structure('wrong_answer', 'Everyone has it wrong',
          'A myth the viewer believes, broken piece by piece by the record.',
          ['myth'],
          [('myth', .1, 'the story everybody tells, told straight'),
           ('crack', .12, 'the first fact that does not fit'),
           ('dig', .48, 'the record, piece by piece — each fact a card that turns'),
           ('truth', .18, 'what really happened, and why the myth was better'),
           ('keep', .12, 'which part of the myth survives')],
          ['myth_buster', 'wrong_answer'], ['verdict', 'number', 'paper'], 'the myth card stamped with what is true', loops=2,
          fits=['myth', 'record'])

structure('road', 'The road',
          'A journey on the map: kilometres, cities, trains — the film moves as the supporters move.',
          ['route'],
          [('destination', .08, 'where we are going and why it matters, end first'),
           ('legs', .6, 'each leg a city: who, how far, what happened there'),
           ('arrival', .2, 'the night at the end of the road'),
           ('home', .12, 'the way home: what came back with them')],
          ['distance', 'destination_first'], ['map', 'photo', 'score'], 'the whole route drawn at once', loops=1,
          fits=['european_run', 'away_days'])

structure('one_minute', 'One minute, stretched',
          'The whole film lives inside one minute of match time; everything else is a door opened from it.',
          ['decisive_moment', 'minute'],
          [('minute_starts', .06, 'the clock shows the minute — it starts ticking slowly'),
           ('doors', .7, 'each second opens a door: a player, a past, a fear — and the clock moves one tick'),
           ('the_second', .14, 'the second it happens, in full'),
           ('clock_runs', .1, 'the clock suddenly runs at normal speed to full time')],
          ['frozen_frame', 'slow_clock'], ['clock', 'number', 'pitch', 'quote'], 'the clock released', loops=2,
          fits=['late_goal', 'penalty', 'final'])

structure('letter', 'The letter',
          'A supporter writes to someone — a son, a father, the club. Dated entries, second person, one voice.',
          ['fan_voice'],
          [('dear', .08, '"Dear …" — who is writing and to whom'),
           ('entries', .66, 'dated entries leading to the night, each a page'),
           ('the_night', .16, 'the entry written that night'),
           ('signature', .1, 'the last line, signed')],
          ['tiny_door', 'second_person'], ['quote', 'paper', 'photo'], 'the signed page', loops=1,
          fits=['fan_story', 'generations'])

structure('number', 'The number',
          'One number is the protagonist: where it came from, what it hides, why it still hurts or shines.',
          ['hero_number'],
          [('number_cold', .08, 'the number alone on screen, no context'),
           ('meaning', .14, 'what it is not — the wrong guesses'),
           ('build', .5, 'how it was built, piece by piece — the counter climbs'),
           ('the_last', .16, 'the last piece of the number'),
           ('now', .12, 'the number today: standing, broken, or waiting')],
          ['impossible_stat', 'wrong_answer'], ['number', 'score', 'paper'], 'the number again, now read in full', loops=1,
          fits=['record', 'unbeaten', 'season'])

structure('reverse', 'Backwards',
          'Start at the aftermath and walk back to the cause, one step at a time — the viewer solves it.',
          ['aftermath'],
          [('aftermath', .1, 'the scene after: empty stand, a headline, a banner'),
           ('back_steps', .64, 'each chapter one step earlier, each ends on "but before that…"'),
           ('cause', .16, 'the first domino'),
           ('forward', .1, 'fast forward through everything we just saw, in order, in five seconds')],
          ['cold_verdict', 'mystery'], ['rewind', 'paper', 'photo'], 'the fast-forward', loops=2,
          fits=['tragedy', 'ultras', 'controversy'])


def available(facts):
    """Structures whose needs the brief's facts cover."""
    have = {k for k, v in facts.items() if v}
    return [s for s in S.values() if s['needs'] <= have]


# Pace: each structure has a rhythm of its own, so two films never sound alike (voice speed, breath between lines,
# breath between scenes, and the cut rate the editor aims for). vo_story reads PACE[structure].
PACE = {
 'countdown':    dict(speed=1.06, gap=0.35, scene_gap=0.75, cuts_per_min=14),
 'medias_res':   dict(speed=1.10, gap=0.25, scene_gap=0.55, cuts_per_min=18),
 'object':       dict(speed=1.00, gap=0.45, scene_gap=0.90, cuts_per_min=10),
 'two_clocks':   dict(speed=1.06, gap=0.30, scene_gap=0.50, cuts_per_min=20),
 'trial':        dict(speed=1.02, gap=0.40, scene_gap=0.80, cuts_per_min=12),
 'duel':         dict(speed=1.08, gap=0.28, scene_gap=0.60, cuts_per_min=16),
 'wrong_answer': dict(speed=1.06, gap=0.35, scene_gap=0.70, cuts_per_min=14),
 'road':         dict(speed=1.04, gap=0.32, scene_gap=0.70, cuts_per_min=15),
 'one_minute':   dict(speed=1.02, gap=0.45, scene_gap=0.85, cuts_per_min=11),
 'letter':       dict(speed=0.98, gap=0.55, scene_gap=1.00, cuts_per_min=8),
 'number':       dict(speed=1.08, gap=0.28, scene_gap=0.60, cuts_per_min=16),
 'reverse':      dict(speed=1.05, gap=0.32, scene_gap=0.70, cuts_per_min=15),
 'owner_cut':    dict(speed=1.08, gap=0.22, scene_gap=0.40, cuts_per_min=20),
}
