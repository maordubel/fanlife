/**
 * LIFE · the hood — the words of the CLUB BREAK (components/clubs/life/hood/ClubBreak.tsx: the archive rounds on the
 * shelf) and the few lines the map and the street banners still carried as English in their components (rule 10: no
 * user-facing string in a component). English here; `i18n/he.json` and `i18n/el.json` carry them.
 */
export const BREAK_WORDS: Record<string, string> = {
  // the round titles
  'hood.break.title.goal': 'Build the goal', 'hood.break.title.pairs': 'Shirt pairs', 'hood.break.title.quiz': 'Quick pick', 'hood.break.title.xi': 'Starting XI',
  'hood.break.title.vote': 'Terrace vote', 'hood.break.title.cow': 'Blind Cow', 'hood.break.title.rumble': 'Royal Rumble', 'hood.break.title.shirt': 'Kit detective', 'hood.break.title.legends': 'All-time XI',
  // the cards on the shelf
  'hood.break.card.dad-replay': 'Dad’s replay · {year}', 'hood.break.card.replay': 'Archive replay · {year}', 'hood.break.card.pairs': 'The kit archive', 'hood.break.card.xi': 'Team sheet',
  'hood.break.card.rumble': 'Supporters’ café · Gate 9', 'hood.break.card.legends': 'The page left open', 'hood.break.card.cow': 'The face on the wall',
  'hood.break.card.shirt': 'The shirt in the window', 'hood.break.card.vote': 'Your ballot', 'hood.break.card.quiz': 'From the terrace',
  'hood.break.shelf': 'Club memories · {n}', 'hood.break.close': 'Return to LIFE', 'hood.break.back': 'Back to LIFE',
  // the finishing moves
  'hood.break.verb.shot': 'Shot', 'hood.break.verb.header': 'Header', 'hood.break.verb.dribble': 'Dribble', 'hood.break.verb.throughBall': 'Through ball',
  'hood.break.verb.save': 'Save', 'hood.break.verb.pass': 'Pass', 'hood.break.verb.cross': 'Cross',
  // a question round
  'hood.break.pick.question': 'The matchday question', 'hood.break.pick.sheet': 'TEAM SHEET', 'hood.break.pick.matchday': 'MATCHDAY',
  'hood.break.pick.right': 'Spot on. ', 'hood.break.pick.wrong': 'Good guess. ',
  // shirt pairs
  'hood.break.pairs.found': '{n} / 3 pairs', 'hood.break.pairs.turns': '{n} turns', 'hood.break.pairs.turn': 'Turn card {n}',
  'hood.break.pairs.all': 'All three shirts found', 'hood.break.pairs.differ': 'Two different seasons', 'hood.break.pairs.find': 'Find the same shirt',
  'hood.break.pairs.start': 'Turn two cards to match the shirts', 'hood.break.pairs.shuffle': 'Shuffle',
  // build the goal
  'hood.break.goal.opening': 'Opening the match report…', 'hood.break.goal.failed': 'Replay unavailable. Tap a zone to retry.',
  'hood.break.goal.ask': 'How did it end? Pick a finish, then tap its zone.', 'hood.break.goal.rebuilt': 'Move rebuilt · {n} corrections', 'hood.break.goal.perfect': 'Perfect recall!',
  'hood.break.goal.called': 'You called it! Watch the move.', 'hood.break.goal.compare': 'Finish · {verb} in {zone}   /   You · {guess} in {mine}',
  'hood.break.goal.near': 'One zone away. Try again.', 'hood.break.goal.other': 'Try another zone.', 'hood.break.goal.tap': 'Tap the zone you remember',
  'hood.break.goal.vs': 'v {team}', 'hood.break.goal.opp': ' (opp.)', 'hood.break.goal.replay': '↻ Replay', 'hood.break.goal.mine': 'My turn →',
  'hood.break.goal.again': 'Watch again', 'hood.break.goal.show': 'Show zone', 'hood.break.goal.zones': 'Archive zones · approximate positions', 'hood.break.goal.zone': 'Zone {zone}',
  // kit detective
  'hood.break.shirt.lost': 'Shirt unavailable. Keep this one for next time.', 'hood.break.shirt.rack': 'Club shop · Home rack', 'hood.break.shirt.alt': 'Mystery home shirt',
  'hood.break.shirt.q': 'Which season is this home shirt from?', 'hood.break.shirt.from': '{season} · From the home kit collection.',
  // blind cow (who am I)
  'hood.break.role.GK': 'Goalkeeper', 'hood.break.role.DF': 'Defender', 'hood.break.role.MF': 'Midfielder', 'hood.break.role.FW': 'Forward',
  'hood.break.cow.from': 'On the books from {year}', 'hood.break.cow.initials': 'Initials · {initials}', 'hood.break.cow.kicker': 'Who am I? · {state}',
  'hood.break.cow.revealed': 'Revealed', 'hood.break.cow.clues': '{n} of 3 clues', 'hood.break.cow.got': 'You got it in {n}!', 'hood.break.cow.was': 'It was {name}.',
  'hood.break.cow.more': 'Another clue →', 'hood.break.cow.pick': 'Pick a name to reveal the answer.',
  // the terrace vote
  'hood.break.vote.kicker': 'Supporters’ café · Private ballot', 'hood.break.vote.marked': 'Your pick will be marked on the all-time team sheet.',
  'hood.break.vote.last': 'Last pick · {name}', 'hood.break.vote.one': 'One vote, kept in this LIFE.', 'hood.break.vote.keep': 'Keep my vote',
  // the all-time XI
  'hood.break.xi.free': 'Keep this player free for another position.', 'hood.break.xi.count': '{n} / 11 selected', 'hood.break.xi.empty': 'empty',
  'hood.break.xi.change': 'Tap a shirt to make a change.', 'hood.break.xi.choose': 'Tap a shirt to choose a player, or let the café pick.',
  'hood.break.xi.keep': 'Keep my XI', 'hood.break.xi.fill': 'Fill empty shirts', 'hood.break.xi.pick': 'Pick a {role}',
  'hood.break.xi.find': 'Find a player', 'hood.break.xi.sheet': '← Team sheet', 'hood.break.xi.none': 'No match. Try another name.',
  // the café (Royal Rumble)
  'hood.break.cafe.won': 'Won · +2 in LIFE', 'hood.break.cafe.paid-won': 'Won · already paid today', 'hood.break.cafe.draw': 'Draw · play again', 'hood.break.cafe.lost': 'Full time · try again',
  'hood.break.cafe.offline': 'Original 5v5 · Play online. Café rewards are only available inside LIFE.', 'hood.break.cafe.open': 'Open Gate 9 ↗',
  'hood.break.cafe.paid': 'Paid today · Play for fun', 'hood.break.cafe.earn': 'Café · First win today earns +2 in LIFE', 'hood.break.cafe.dealing': 'Clearing the table', 'hood.break.cafe.frame': 'Royal Rumble · Gate 9',
  'hood.break.cafe.you': 'You',
  'hood.break.cafe.tally': 'You {you}, {name} {them}',
  'hood.break.cafe.last': 'Last one: {score}',
  'hood.break.cafe.taken': 'The older lot have the table tonight. One day it’s yours.',
  'hood.break.cafe.say.first': '“Sit. Five a side. Loser buys.”',
  'hood.break.cafe.say.ahead': '“Back for more? I’m still ahead.”',
  'hood.break.cafe.say.behind': '“Enjoy the lead. It ends today.”',
  'hood.break.cafe.say.level': '“All square. Not for long.”',
  'hood.break.cafe.say.won': '“Again. Right now. Sit down.”',
  'hood.break.cafe.say.lost': '“Chalk it up! I’ll have a coffee.”',
  'hood.break.cafe.say.draw': '“Nobody won, so nobody goes home.”',
  // the map card and the street banners
  'hood.map.reveal': 'Visit to reveal', 'hood.map.mode': 'Travel mode', 'hood.map.taxi': 'Taxi · {price} / {cash}', 'hood.map.race': 'Beat {n}s · Optional',
  'hood.map.pin.bus': 'BUS', 'hood.map.pin.you': 'YOU',
  'hood.race.up': 'Time’s up', 'hood.race.explore': 'Keep exploring', 'hood.race.left': '{n}s left', 'hood.race.optional': '{n}s · Optional', 'hood.race.secs': '{n}s',
  'hood.approach.ground': 'Follow the noise', 'hood.approach.ground.near': 'Find the gate by the crowd', 'hood.approach.ground.far': 'The stand is getting louder',
  'hood.approach.kiosk': 'The corner kiosk', 'hood.approach.kiosk.near': 'Step up to the counter', 'hood.approach.kiosk.far': 'Look for the shopfront',
  'hood.approach.pitch': 'Next goal wins', 'hood.approach.pitch.near': 'Reach the touchline', 'hood.approach.pitch.far': 'Look for the street pitch',
  'hood.who.kiosk.of': '{name}’s kiosk',
}
