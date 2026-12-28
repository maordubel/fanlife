/**
 * LIFE · the hood — the words of the big nights (`heist.ts`). English; film, not book: one line where three were written.
 * Authored fiction only: no club, no date, no score, no real person. The night itself is the archive's, printed as recorded.
 * The prep missions and the Monday talk share their words across nights; the word in the street, why the lead comes first
 * at the table, and the road are the night's own.
 */
import {HEISTS, NEEDS, PREP_WAY_IDS, mondayId, prepId} from './heist'
import {LIFE_MISSIONS} from './stages'

const NIGHT: Record<string, string> = {
  // 1 · the word in the street, night by night
  'story.heist.the-way-in.word': '“Saturday’s the big one. Your dad’s face says you’re going.”',
  'story.heist.no-ticket.word': '“Biggest game in years, and not a ticket left in this street.”',
  'story.heist.first-away.word': '“The away list goes up this week. Your lot are on it, I hear.”',
  'story.heist.too-dear.word': '“The big one. Have you seen what they want for a ticket?”',
  'story.heist.the-end.word': '“Derby week. The flag comes out of the loft for this one.”',
  'story.heist.away-abroad.word': '“Europe. A real night, that one. Lights, flags, the lot.”',
  'story.heist.the-promise.word': '“The big one is coming. You said, last time: the next one, we go together. I’m holding you to it.”',
  'story.heist.the-new-gate.word': '“The new ground opens. Nobody knows the way in yet.”',
  'story.heist.nobody-went-home.word': '“If they do it on Saturday, nobody in this street sleeps.”',
  // 2 · the kitchen table: why the one thing the night waits for comes first, night by night (rule life-matchday-day B)
  'story.heist.the-way-in.first': 'First time in. Dad has the tickets. Who walks you through the gate comes first.',
  'story.heist.no-ticket.first': 'Not a ticket left in the street. The one who found the gap first.',
  'story.heist.first-away.first': 'Your ticket’s on the coach. It waits for nobody. Know who you’re going with first.',
  'story.heist.too-dear.first': 'The ticket costs more than you’ve ever held. The money first.',
  'story.heist.the-end.first': 'Derby week. The flag is ready before anything else.',
  'story.heist.away-abroad.first': 'In a crowd like that, you hold his ticket and he holds yours. Who you go with first.',
  'story.heist.the-promise.first': 'You promised: the next one, together. Who comes first.',
  'story.heist.the-new-gate.first': 'A new ground. Take something of the old one in with you first.',
  'story.heist.nobody-went-home.first': 'If they do it, something has to go up. Make it first.',
  // 3 · the road: one hitch, a person at its centre
  'story.s.heist.the-way-in.road': '“Wait, my shoe!” He’s fallen behind. You hold the line till he catches up.',
  'story.s.heist.no-ticket.road': '“You dropped this, love.” Your scarf, in her hand, at the corner.',
  'story.s.heist.first-away.road': '“Forgot these.” Dad, running for the stop, your sandwiches held high.',
  'story.s.heist.too-dear.road': '“This says the other end.” The ticket’s for the far gate. He walks you round.',
  'story.s.heist.the-end.road': '“The pole!” She’s on the balcony, holding the one piece you left behind.',
  'story.s.heist.away-abroad.road': '“You’ll want this.” She’s at the door with the ticket off your table.',
  'story.s.heist.the-promise.people': '“You remembered. The next one, together. I’m in.”',
  'story.s.heist.the-promise.road': '“Wrong gate, son.” She turns you round by the sleeve, like when you were small.',
  'story.s.heist.the-new-gate.road': '“It’s not this one!” He’s found the right gate and he’s waving you over.',
  'story.s.heist.nobody-went-home.road': '“I’m not missing this.” He’s still in his work boots, running to catch you.',
}

const SHARED: Record<string, string> = {
  'story.heist.word.ok': 'Tell Dad.',
  // 2 · the kitchen table
  'story.heist.table': '“Look. We’re in the paper.” It goes from hand to hand. “Three things first.”',
  'story.heist.table.again': '“Saturday. One thing first.”', 'story.heist.table.open': 'Sit at the table', 'story.heist.table.title': 'The kitchen table', 'story.heist.table.hud': 'The table',
  'story.heist.table.done': 'Done', 'story.heist.table.doing': 'On it', 'story.heist.table.as-it-stands': 'As it stands:', 'story.heist.table.close': 'Up from the table',
  // fast pace (21.12.2026): the one the night waits for, and the two errands
  'story.heist.table.must': 'First this', 'story.heist.table.extra': 'If there’s time',
  'story.heist.q.money': 'Money for a ticket?', 'story.heist.q.people': 'Who comes with me?', 'story.heist.q.thing': 'What do we bring?',
  'story.heist.title.money': 'The ticket money', 'story.heist.title.people': 'Who comes', 'story.heist.title.thing': 'Something to hold up',
  'story.heist.offer.money': '“Find the money and the ticket’s yours. How is up to you.”',
  'story.heist.offer.people': '“Nobody goes on their own. Who are you bringing?”',
  'story.heist.offer.thing': '“You don’t go empty-handed. Make something.”',
  'story.heist.again': '“Still on it? The table will wait.”',
  'story.heist.done': 'Back at the table.',
  'story.heist.after.money': 'The money’s on the table.', 'story.heist.after.people': 'Nobody goes alone.', 'story.heist.after.thing': 'It’s by the door, ready.',
  'story.heist.a.coupon': 'Check the coupons at the kiosk', 'story.heist.a.shift': 'A shift behind the counter', 'story.heist.a.loan': 'Borrow it', 'story.heist.a.buy': 'Buy it at the window',
  'story.heist.a.dad': 'Talk Dad round', 'story.heist.a.neighbour': 'Ask next door', 'story.heist.a.mate': 'Find your mate', 'story.heist.a.ring': 'Ring your mate',
  'story.heist.a.flag': 'Paint a flag', 'story.heist.a.confetti': 'Cut confetti', 'story.heist.a.radio': 'Get the radio working',
  'story.s.heist.money.coupon': '“Check these coupons against the paper for me. I pay by the pile. Don’t tell your father my eyes are going.”',
  'story.s.heist.money.shift': '“The only shift I’ve got is the big night’s. Take it or leave it.”',
  'story.s.heist.money.buy': '“One for the big one. Keep it somewhere dry.”',
  'story.s.heist.money.loan': '“Pay me back when you can. I know where you live.”',
  'story.s.heist.people.dad': '“Fine. But you hold my hand at the gate.”',
  'story.s.heist.people.mate': '“Thought you’d never ask.”', 'story.s.heist.people.neighbour': '“Me? At my age? Go on, then.”',
  'story.s.heist.thing.radio': '“Batteries in, aerial up. There. It talks.”',
  // 4 · the night he got
  'story.heist.was.inside': 'Inside: elbows, sleeves, a roar. You saw it.',
  'story.heist.was.gate': 'Outside the gate: you heard the roar before you knew whose it was.',
  'story.heist.was.radio': 'At the kiosk with the radio, the whole street leaning in.',
  'story.heist.was.witness': 'Behind the counter. A customer came back from it and told you everything.',
  'story.heist.made.flag': 'The flag went up with all the others.', 'story.heist.made.confetti': 'The confetti went up and stuck in everybody’s hair.', 'story.heist.made.radio': 'The radio held out to the last.',
  'story.heist.stub.inside': 'Inside', 'story.heist.stub.gate': 'At the gate', 'story.heist.stub.radio': 'By the radio', 'story.heist.stub.witness': 'On shift',
  // 5 · Monday
  'story.heist.street.inside': '“You were in there? Go on, tell it again.”',
  'story.heist.street.gate': '“Heard you were at the gate. Best seat in the street, outside.”',
  'story.heist.street.radio': '“The kiosk was louder than the ground, they say.”',
  'story.heist.street.witness': '“He says you heard it before half the people inside.”',
  'story.heist.monday.title': 'Monday', 'story.heist.monday.offer': '“You weren’t there Saturday. I waited.”',
  'story.heist.monday.again': '“Well? I’m listening.”', 'story.heist.monday.done': 'Said.', 'story.heist.monday.after': 'A plate was waiting for you, covered. You ate it cold, standing up.',
  'story.heist.monday.a.own-it': 'Tell the truth', 'story.heist.monday.a.make-it-up': 'Make it up to them',
  'story.s.heist.monday.own-it': '“You chose the match. You’d do it again. At least you said it to my face.”',
  'story.s.heist.monday.make-it-up': '“What’s this, a sandwich? You sat on it. Come on, half each.”',
  'story.s.heist.monday.dad': '“Next time, tell me first.”', 'story.s.heist.monday.mate': '“Fine. You’re buying.”',
  'story.s.heist.monday.kiosk': '“Go on, then. Tell me how it was.”', 'story.s.heist.monday.neighbour': '“Sit down. Tell me all of it.”',
}

/** the prep missions and the Monday talks, every big night, keyed as the story keys every mission */
const MISSIONS: Record<string, string> = Object.fromEntries(HEISTS.flatMap(h => [
  ...NEEDS.flatMap(n => { const k = `story.m.${prepId(h.night, n)}`; return [
    [`${k}.title`, SHARED[`story.heist.title.${n}`]!], [`${k}.offer`, SHARED[`story.heist.offer.${n}`]!], [`${k}.again`, SHARED['story.heist.again']!],
    [`${k}.done`, SHARED['story.heist.done']!], [`${k}.aftermath`, SHARED[`story.heist.after.${n}`]!],
    ...(LIFE_MISSIONS.find(m => m.id === prepId(h.night, n))?.approaches.map(x => x.id) ?? PREP_WAY_IDS[n]).map(w => [`${k}.a.${w}`, SHARED[`story.heist.a.${w}`]!]),
  ] }),
  ...(['title', 'offer', 'again', 'done'] as const).map(x => [`story.m.${mondayId(h.night)}.${x}`, SHARED[`story.heist.monday.${x}`]!]),
  [`story.m.${mondayId(h.night)}.aftermath`, SHARED['story.heist.monday.after']!],
  ...(['own-it', 'make-it-up'] as const).map(w => [`story.m.${mondayId(h.night)}.a.${w}`, SHARED[`story.heist.monday.a.${w}`]!]),
]))

export const HEIST_WORDS: Record<string, string> = {...SHARED, ...NIGHT, ...MISSIONS}
