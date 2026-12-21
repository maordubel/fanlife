"""The directors' room, part 2: hooks. A hook is the first 3–8 seconds: it must hold a concrete stake and leave a
question open. Every film is written with three hooks of different kinds; the best becomes the film's opening and the
others become Shorts (the A/B line the owner asked for on 14.12.2026)."""

H = {
 'unfinished_count': ('Count the record\'s own clock and stop before zero.', '"{a}. {b}. {c}…" — freeze.'),
 'frozen_frame': ('Freeze the decisive frame and say what is about to happen without saying how.', '"In one second, {who} will {what}. Nobody in the ground knows yet."'),
 'cold_verdict': ('Say the end first, flatly, and make the "how" the mystery.', '"{result}. And it should never have happened."'),
 'mid_action': ('Start inside the action, present tense, no date.', '"{who} has the ball. {minute} minutes on the clock. {stake}."'),
 'the_object': ('Show one object and ask what it saw.', '"This is a {object}. It cost {price}. It was there when {event}."'),
 'tiny_door': ('The smallest true thing that opens onto the biggest night.', '"{small_number} people. {place}. That\'s where this begins."'),
 'two_numbers': ('Two numbers that should not belong together.', '"{n1}. {n2}. Same {thing}. {gap} apart."'),
 'match_cut': ('Two frames years apart that look the same.', '"{year_a}. {year_b}. Same {place}. Same {moment}."'),
 'the_charge': ('Read the accusation like a court.', '"The charge: {claim}. The evidence is {n} pieces long."'),
 'myth_buster': ('State the myth as fact, then crack it in the next line.', '"Everybody knows {myth}. The record says something else."'),
 'wrong_answer': ('Ask a question and give the wrong answer first.', '"{question}? You\'d say {wrong}. It was {right}."'),
 'impossible_stat': ('A stat that sounds impossible, said plainly.', '"{stat}. Not a typo."'),
 'tale_of_tape': ('Two sides weighed like a boxing card.', '"In this corner, {a}. In that corner, {b}."'),
 'distance': ('A distance or a journey with a deadline.', '"{km} kilometres. {hours} hours. One match."'),
 'destination_first': ('Show where the road ends before the road.', '"It ends in {city}, with {result}. It starts {km} kilometres away."'),
 'slow_clock': ('The clock slows down on screen.', '"{minute}. The clock stops here for the next three minutes."'),
 'second_person': ('Talk to the viewer as the one who was there.', '"You were {age}. You were standing in {place}."'),
 'mystery': ('An unexplained image and a question.', '"Why is {thing} still {state}, {years} years later?"'),
}

BANNED_OPENERS = ('in this video', 'today we', 'welcome', 'hey guys', 'let\'s talk', 'have you ever wondered',
                  'once upon a time', 'it was a', 'on the', 'back in')


def check_opening(line):
    """Problems with a film's first line, by the hook laws: stake in sentence one, no calendar first, short."""
    p = []
    low = line.lower().strip()
    if any(low.startswith(b) for b in BANNED_OPENERS):
        p.append('opens with a stock phrase')
    import re
    if re.match(r'^(the )?(\d{1,2}(st|nd|rd|th)? of )?(january|february|march|april|may|june|july|august|september|october|november|december)\b', low) or re.match(r'^(in )?(19|20)\d\d\b', low):
        p.append('opens on the calendar — say the stake first, the date later')
    first = re.split(r'(?<=[.!?…])\s', line.strip())[0]
    if len(first.split()) > 12:
        p.append(f'first sentence is {len(first.split())} words — keep it under 12')
    NUMW = r'\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand)\b'
    if not re.search(r'\d|[A-Z][a-z]+', line[1:]) and not re.search(NUMW, low):
        p.append('no number and no name in the first line')
    return p
