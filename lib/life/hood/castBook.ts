/**
 * LIFE · the hood — THE CAST BOOK (GOLD 02_CHARACTER_BIBLE.md, 19_CAST_DIRECTION.md, the directors' book's casting tables).
 *
 * Every fictional person and role of the source register who is not already one of the hood's four talking people gets a
 * body, a place, the years he is there, something his hands are doing a second before you walk in, and one meeting with
 * three things you can do — and what you did STAYS: on every later visit he greets you with a gesture that remembers it
 * (the bible: "a first line reacts to a prop or a known event; repeated visits use gestures").
 *
 * The bible's five questions for every meeting are the fields: what he is doing before you enter (`motion`, `hands`),
 * what he wants today whatever you do (`want`), what you can read before a word (`see`), what pushes him away (`cools`),
 * and what detail is still there next time (`picks[].stay`). Relationship is two numbers, not one (the bible: "affection"
 * and "trust" — a man can like you and still not lend you money): `aff:<id>` and `trust:<id>` in the flags.
 *
 * Names: THE WORKER's on Hapoel Tel Aviv; the directors' book's local name on each of its clubs (`hood.cast.club.<club>.<id>`,
 * cast-words.ts); elsewhere the role's own word. Documented real people (`DOCUMENTED`) have no body, no meeting and no
 * line here: they are public record, met only through the archive. Pogi is the player; Kobi, Ofir, Rafi and the
 * neighbour (Ilan, then Batya) already live in the street (cast.ts) — Ilan and Batya get their bible beats as home scenes.
 * Pure data and readers; the words are in `castBookWords` below, English.
 */
import type {Scene, SceneAt} from './scenes'
import type {GestureView} from './gesture'

/** what his hands are doing (rush-render: a pose on a point in front of him) */
export type CastMotion = 'fold' | 'count' | 'tune' | 'write' | 'read' | 'drum' | 'peel' | 'phone' | 'camera' | 'wait'
/** where he is met: a place of the street, a room of the flat, or a walk-in place of the atlas */
export type CastPlace = 'kitchen' | 'corner' | 'kiosk' | 'yard' | 'court' | 'barrier' | 'cafe' | 'workshop' | 'ticket' | 'office' | 'media' | 'station' | 'business' | 'training' | 'park'
type Icon = GestureView['picks'][number]['icon']
export type CastPick = {id: string; icon: Icon; label: string; after: string; /** the gesture he greets you with on every later visit */ stay: string; aff: number; trust: number}
export type CastEntry = {
  id: string
  /** THE WORKER's name on its own club; null: a role, called by its word everywhere */
  name: string | null
  role: string
  sex: 'm' | 'f'
  /** `real`: a real person of THE WORKER's club (owner, 17.12.2026: real people and past players are welcome), there on that club only */
  kind: 'fiction' | 'role' | 'real'
  /** the one club he stands on (a real person of its own story) */
  club?: string
  /** his age minus the hero's */
  off: number
  /** the hero's ages he is there (the register's windows, Pogi born 1978) */
  from: number; to: number
  at: CastPlace
  motion: CastMotion
  look: {skin: string; hair: string; top: string; pants: string; cap?: boolean; beard?: boolean; grey?: boolean; scarf?: boolean; tall?: boolean}
  want: string; hands: string; warms: string; cools: string
  see: string; title: string; say: string
  picks: readonly [CastPick, CastPick, CastPick]
}

const k = (id: string, icon: Icon, label: string, after: string, stay: string, aff = 1, trust = 0): CastPick => ({id, icon, label, after, stay, aff, trust})
const L = (skin: string, hair: string, top: string, pants: string, o: Partial<CastEntry['look']> = {}): CastEntry['look'] => ({skin, hair, top, pants, ...o})
// skin tones and plain era cloth (never yellow: rule 8)
const S1 = '#e7c3a0', S2 = '#d2a47c', S3 = '#b98560', S4 = '#8d5d3d'
const DK = '#2a1d16', BK = '#1b1b1f', BR = '#5a3a22', GR = '#8a8a90', SV = '#c9c6c0', AU = '#7a4a2a'
const CR = '#efe6d6', WH = '#ece7de', DN = '#3e5674', NV = '#1f2a4a', SL = '#3a3f48', OL = '#4f5a3a', BG = '#7a3a46', TE = '#2f5f62', RU = '#8a4a32', KH = '#8c7a5a', SA = '#5a6472', PL = '#5a3a5f'

export const CAST_BOOK: readonly CastEntry[] = [
  {id: 'rachel', name: 'Rachel', role: 'Mum', sex: 'f', kind: 'fiction', off: 28, from: 6, to: 48, at: 'kitchen', motion: 'peel', look: L(S2, DK, BG, NV),
    want: 'An hour of her own once the week’s sums are done, and one song heard to the end.', hands: 'Peels an apple in one unbroken ribbon.', warms: 'When he owns a mistake without dragging his father into the excuse.', cools: 'When her time is taken for free because she is at home.',
    see: 'Mum, peeling an apple by the radio', title: 'A place by the radio', say: 'The peel turns and turns without breaking. “Keep me a place by the radio tonight. I want to hear one song to the end.”',
    picks: [k('keep-it', 'sit', 'Keep her a chair', 'She brings her own cup and sits through the whole song.', 'She tips her head at the chair by the radio: still hers.', 2, 1),
      k('forget', 'rail', 'Say you will, and go', 'She ends up outside with the apple. The evening goes on without her.', 'She peels on, eyes on the apple, not on you.', -1, -1),
      k('her-song', 'dial', 'Ask which song', '“The old one. You won’t know it.” She hums the first line.', 'She hums two notes as you come in. Your cue.', 1, 1)]},
  {id: 'amit', name: 'Amit', role: 'the friend who reads', sex: 'm', kind: 'fiction', off: 0, from: 8, to: 48, at: 'corner', motion: 'read', look: L(S1, BR, CR, SL),
    want: 'For someone to ask him for the arts page, just once.', hands: 'Folds the paper so it stays clean even at the kiosk.', warms: 'A good correction.', cools: 'His mistake used to make the others laugh.',
    see: 'Amit, deep in the small print', title: 'The line under the headline', say: 'He reads the tiny line under the headline twice. “That’s wrong. The number’s wrong.” Nobody else is listening.',
    picks: [k('quietly', 'paper', 'Check it with him, quietly', 'You find it together. He folds the page over, satisfied.', 'He hands you the paper already open at the right page.', 1, 2),
      k('shout', 'dial', 'Call it out to everyone', 'Everyone laughs — at him, not the paper. He folds it shut.', 'He hands you the paper folded, saying nothing.', -1, 0),
      k('arts', 'hold', 'Ask him for the arts page', 'He looks up as if nobody has ever asked. He has been waiting years.', 'He has torn out the arts page for you, already.', 2, 1)]},
  {id: 'efi', name: 'Efi', role: 'the older boy from the hall', sex: 'm', kind: 'fiction', off: 4, from: 8, to: 48, at: 'workshop', motion: 'fold', look: L(S2, DK, TE, BK),
    want: 'The second the hall empties and you hear only soles.', hands: 'Checks the work before he hands over a key.', warms: 'Whoever comes back the morning after.', cools: 'Somebody offering to run work other people did.',
    see: 'Efi, stacking chairs in the empty hall', title: 'Who closes', say: 'The last chair goes on the stack. “Watch how I close. Then you close.”',
    picks: [k('close', 'hold', 'Let him show you, then close it yourself', 'You lock up. He checks the door once, then hands you the key.', 'He tosses you the key without a word. You close now.', 1, 2),
      k('leave', 'coat', 'Leave straight after the song', 'Next time you come, he has already asked someone else.', 'He nods, and gives the key to the boy beside you.', -1, -1),
      k('morning', 'sit', 'Come back the next morning', '“Nobody comes back the morning after.” He makes room on the bench.', 'He keeps the early coffee for two.', 2, 1)]},
  {id: 'keren', name: 'Keren', role: 'the girl across the street', sex: 'f', kind: 'fiction', off: 0, from: 8, to: 48, at: 'cafe', motion: 'write', look: L(S1, AU, PL, BK),
    want: 'For him to come and hear her sing, on a night with no match.', hands: 'Finishes her own line in the notebook before she looks up.', warms: 'His friends.', cools: 'Being asked only because someone else cancelled.',
    see: 'Keren, finishing a line in her notebook', title: 'A night with no match', say: '“I know the score.” She finishes the line first. “I can not-tell you for half an hour. Thursday, I’m singing.”',
    picks: [k('on-time', 'coat', 'Be there for her song', 'You are there for the first note. She finds you in the room and doesn’t stop.', 'She closes the notebook when you come in. Your turn to talk.', 2, 2),
      k('late', 'hold', 'Come late, stay for the set', 'You miss her song and catch the rest. She lets you buy the tea.', 'She raises the cup: you still owe her a song.', 1, 0),
      k('match', 'rail', 'Choose the match', '“I have plans too.” She does, and you aren’t in them that night.', 'She waves, and keeps writing.', -1, -1)]},
  {id: 'teacher', name: null, role: 'the teacher', sex: 'f', kind: 'role', off: 25, from: 12, to: 20, at: 'yard', motion: 'write', look: L(S2, GR, NV, SL),
    want: 'To finish a sentence without the class waiting for the bell.', hands: 'Catches every note passed, and can look away when he tells her the truth.', warms: 'Being angry WITH him, about something.', cools: 'Being made the target of his anger.',
    see: 'The teacher, marking by the window', title: 'Before the next lesson', say: 'She doesn’t look up from the marking. “Yesterday you said something to someone. Say it again, or say it better.”',
    picks: [k('window', 'hold', 'Talk to her by the window', 'Two minutes, low voices. She points you back to your desk.', 'She nods you to your desk before the bell.', 1, 2),
      k('everyone', 'dial', 'Apologise in front of the class', 'It is meant well. It embarrasses her too.', 'She gives you a short, careful smile.', 0, 1),
      k('nothing', 'rail', 'Say nothing', 'The next lesson starts without you in it.', 'She marks on. Your name is the last she reads.', -1, -1)]},
  {id: 'usher', name: null, role: 'the usher', sex: 'm', kind: 'role', off: 30, from: 6, to: 12, at: 'ticket', motion: 'fold', look: L(S3, GR, SA, BK, {cap: true}),
    want: 'A clear aisle, so the latecomer can see too.', hands: 'Folds the edge of a ticket and tucks it in his pocket.', warms: 'Someone who steps aside to let another through.', cools: '“Do you know who I am?”',
    see: 'The usher, at the inner door', title: 'The aisle', say: '“Shift a bit. Behind you they see only you.” He looks at your shoes before your face.',
    picks: [k('step-aside', 'rail', 'Step aside for the man', 'The man gets through. The usher remembers your shoes.', 'He moves a chair for you without a word.', 2, 1),
      k('your-seat', 'sit', 'Go to your seat', 'Fair enough. He waves the next one in.', 'He checks your ticket like anyone’s.', 0, 0),
      k('argue', 'dial', 'Argue it is your place', '“Everyone’s place is somebody’s.” He doesn’t look at you again.', 'He looks at your ticket twice.', -1, -1)]},
  {id: 'vendor', name: null, role: 'the vendor', sex: 'm', kind: 'role', off: 25, from: 12, to: 15, at: 'barrier', motion: 'count', look: L(S2, BK, WH, NV),
    want: 'To catch one moment of the game between two rows.', hands: 'Keeps his coins sorted by size.', warms: 'A boy who brings the tray back.', cools: 'Being asked, a third time while he serves, if he saw the goal.',
    see: 'The vendor, coins sorted by size', title: 'Between two rows', say: 'He hands down a cup without looking. “Did I see it? I saw a hand. Tell me.”',
    picks: [k('tell', 'dial', 'Tell him what happened', 'He listens with the tray on his hip. Next week you hear him tell it — your angle.', 'He tells a customer the goal the way you told it.', 2, 1),
      k('tray', 'give', 'Bring his tray back', 'He takes it without a word and saves you the last cup.', 'He keeps the last cup back for you.', 1, 2),
      k('ask-again', 'hold', 'Ask if he saw the goal', '“Third time.” He turns to the next row.', 'He serves you fast and turns away.', -1, 0)]},
  {id: 'yosef', name: 'Yosef', role: 'the voice of the stand', sex: 'm', kind: 'fiction', off: 6, from: 22, to: 48, at: 'workshop', motion: 'wait', look: L(S3, BK, BK, DN, {beard: true, tall: true}),
    want: 'To hear whether the crew carries on when he stops.', hands: 'Waits with his back to them for two beats.', warms: 'The drummer keeping time.', cools: 'Somebody deciding who may sing instead of listening to who already started.',
    see: 'Yosef, back to the room, waiting', title: 'Two beats', say: 'He stops singing mid-line and turns his back. Two beats. “Now. Without me.”',
    picks: [k('let-go', 'give', 'Hand the chorus to another row, and really let go', 'It wobbles, then holds. He stays at the back, smiling at the floor.', 'He drops back a row when you arrive: you start.', 2, 2),
      k('carry', 'dial', 'Carry it yourself', 'You hold it. It is yours, not theirs.', 'He points two fingers at your throat: save it.', 0, 1),
      k('choose', 'hold', 'Choose who sings next', 'The boy who had started goes quiet. He turns round.', 'He keeps his back to you a beat longer.', -1, -1)]},
  {id: 'barry', name: 'Barry', role: 'the man on the two steps', sex: 'm', kind: 'fiction', off: 40, from: 8, to: 22, at: 'barrier', motion: 'read', look: L(S1, SV, KH, SL, {cap: true, grey: true}),
    want: 'To get to the two familiar steps in time.', hands: 'Crushes the paper round his sandwich when he is nervous.', warms: 'A boy who waits beside him when there is no news.', cools: 'His place being promised in his name.',
    see: 'Barry, on his two steps', title: 'Somebody in his place', say: '“Somebody’s on my step.” He stands one step below, crushing the sandwich paper.',
    picks: [k('ask', 'dial', 'Ask the man to make room', 'Words, not shoves. The man moves. He doesn’t thank you; he nods.', 'He shifts over on the step: there is room for two.', 1, 1),
      k('beside', 'hold', 'Stand beside him, one row down', 'You watch the first half from the wrong step, together.', 'He was looking for you, not for the step.', 2, 1),
      k('leave', 'rail', 'Leave it', 'At half time he is gone from the step.', 'He looks at your shoes on his step, and back at the pitch.', 0, 0)]},
  {id: 'liron', name: 'Liron', role: 'the radio man', sex: 'm', kind: 'fiction', off: 20, from: 6, to: 31, at: 'workshop', motion: 'tune', look: L(S2, DK, OL, BK),
    want: 'To fix the one receiver he keeps in a drawer and never could.', hands: 'Listens for the creak under the static, not the voice.', warms: 'A friend bringing the model’s drawing.', cools: 'A guess dressed up as a fact.',
    see: 'Liron, ear to a radio', title: 'Before and after', say: 'He turns the knob a hair. “Hear the creak? That’s the fault. Not the voice. Listen for what’s wrong.”',
    picks: [k('hold', 'hold', 'Hold the last test for him', 'Your hand on the knob, his on the case. It clears.', 'He hands you the screwdriver as you come in.', 1, 2),
      k('try', 'dial', 'Ask to try yourself', 'You make it worse. He makes you listen to the difference instead of a lecture.', 'He puts a broken set in front of you: yours to listen to.', 2, 1),
      k('guess', 'paper', 'Say what you think it is', '“Think, or know?” He goes back to listening.', 'He keeps his ear to the set when you come in.', -1, -1)]},
  {id: 'crowd-aliza', name: 'Aliza', role: 'the ticket woman', sex: 'f', kind: 'fiction', off: 35, from: 6, to: 19, at: 'kiosk', motion: 'write', look: L(S2, GR, BG, BK, {grey: true}),
    want: 'To write on the back of a ticket who came with whom.', hands: 'Knows who sat next to you by how your ticket is folded.', warms: 'Names of people the others forgot.', cools: 'A photo cut so someone at the edge is gone.',
    see: 'Aliza, writing on the back of a ticket', title: 'The back of the ticket', say: 'She holds out your ticket stub and a pen. “Write who you came with. The score, everyone remembers.”',
    picks: [k('friend', 'paper', 'Write your friend’s name', 'She reads it twice, and keeps the stub in her tin.', 'She tells you who you came with, years ago, from the stub.', 2, 1),
      k('score', 'dial', 'Write the score', '“Everyone writes the score.” She keeps it anyway.', 'She remembers the score. Nothing else.', 0, 0),
      k('her', 'give', 'Ask her to write it', 'She writes your name and the one beside it.', 'She has kept a stub with your name for you.', 1, 1)]},
  {id: 'melamed', name: 'Melamed', role: 'the drummer', sex: 'm', kind: 'fiction', off: 15, from: 12, to: 41, at: 'workshop', motion: 'drum', look: L(S3, BK, RU, BK, {beard: true}),
    want: 'The moment the darbuka can stop and everyone still comes in together.', hands: 'Tightens the skin and listens to it in his palm.', warms: 'The man who starts the songs. They both know how to wait.', cools: 'Fast clapping at a kid who is still learning.',
    see: 'Melamed, tightening the drum skin', title: 'One bar', say: '“Thumb.” He taps once and stops. A boy beside him tries the next bar and loses it.',
    picks: [k('let-him', 'give', 'Let the boy finish the bar', 'He gets it on the third go. A heel taps the floor, twice.', 'He has put the boy beside you.', 2, 2),
      k('take', 'dial', 'Take the bar yourself', 'Clean, fast. The boy steps back.', 'He hands you the sticks without a smile.', 0, 1),
      k('clap', 'hold', 'Clap the boy along, fast', 'The boy freezes. He stops drumming.', 'He keeps the skin tight, eyes on his hands.', -1, -1)]},
  {id: 'shachor', name: 'Shachor', role: 'the big man with the hall keys', sex: 'm', kind: 'real', club: 'hapoel-tel-aviv', off: 24, from: 12, to: 41, at: 'workshop', motion: 'fold', look: L(S3, BK, RU, BK, {tall: true}),
    want: 'The hall open on time, the cloth up, and the work done by whoever turned up.', hands: 'A bundle of hall keys on one finger, a folded cloth the size of a living room under his arm.', warms: 'Hands that carried something unglamorous.', cools: 'Anyone who stands in the doorway.',
    see: 'Shachor, keys on one finger', title: 'I remember hands', say: 'A big man in a red tracksuit, a folded cloth the size of a living room. He looks at the doorway. You are standing in it.',
    picks: [k('carry', 'hold', 'Take the other end of the cloth', 'Half an hour of folding. He doesn’t thank you. He remembers your hands.', 'He tosses you the cloth’s corner without looking.', 2, 2),
      k('door', 'rail', 'Step out of the doorway', 'He walks past with the cloth. Nobody stands there again.', 'He looks at the doorway, and it is empty. Good.', 0, 1),
      k('ask', 'dial', 'Ask what the cloth is for', 'He puts the other end in your hands. That is the answer.', 'He holds up a corner of the cloth: here.', 1, 0)]},
  {id: 'omer-hermesh', name: 'Omer', role: 'the one with the record under his arm', sex: 'm', kind: 'real', club: 'hapoel-tel-aviv', off: 3, from: 19, to: 48, at: 'media', motion: 'read', look: L(S1, BK, BK, DN),
    want: 'If you’re going to do something, do it with good music.', hands: 'A record under his arm, always, as if it were a ticket.', warms: 'Someone who listens to the B-side.', cools: 'Noise mistaken for music.',
    see: 'Omer, a record under his arm', title: 'With good music', say: '“If we’re doing something, let it be with good music.” He holds the record out, and waits.',
    picks: [k('b-side', 'dial', 'The B-side', 'He grins. The B-side is the one he loves.', 'He turns the record to the B-side as you come in.', 2, 2),
      k('a-side', 'paper', 'The A-side', 'He puts the needle down. The whole room knows this one.', 'He plays the A-side, teasing you.', 1, 0),
      k('quiet', 'hold', 'Ask him to play what he’d play alone', 'Something nobody knows. He watches you listen.', 'He saves a record for you.', 2, 1)]},
  {id: 'organiser', name: 'Michel', role: 'the man with the bus list', sex: 'm', kind: 'fiction', off: 22, from: 14, to: 22, at: 'station', motion: 'write', look: L(S3, BK, NV, KH, {beard: true}),
    want: 'Every seat a name, every name a seat, and the bus away on the minute.', hands: 'Counts heads twice and writes once, in ink.', warms: 'Somebody who says “I can’t” before half past six, not after.', cools: '“Everybody’s probably coming.”',
    see: 'The organiser, a biro behind his ear', title: 'Yes or no', say: 'He doesn’t look up from the notebook. “If you’re on my list, you’re on my list. If you’re not, say so. Don’t make me guess.”',
    picks: [k('name', 'paper', 'Give him your name, spelled out', 'He writes it in ink. He spells it right.', 'He finds your line in the notebook before you speak.', 1, 2),
      k('maybe', 'dial', '“Maybe. Put me down as maybe.”', '“There’s no maybe column.” He leaves the line empty.', 'He taps the empty line at you.', -1, -1),
      k('help', 'hold', 'Offer to count heads at twenty past', 'He hands you the biro, then takes it back. “Next time.”', 'He tilts the notebook so you can see the count.', 1, 1)]},
  {id: 'soko', name: 'Soko', role: 'the record keeper', sex: 'm', kind: 'fiction', off: 25, from: 14, to: 28, at: 'media', motion: 'camera', look: L(S1, GR, SA, KH, {beard: true}),
    want: 'To leave tomorrow’s people enough to know where they stood.', hands: 'Photographs the entrance even when it is shut. Pencil dates on envelopes.', warms: 'Batya — and her box is hers, not a museum’s.', cools: 'A cropped credit.',
    see: 'Soko, envelopes in pencil', title: 'Two photos', say: '“Which one goes up?” Two prints on his desk. A beautiful one with no names. A crooked one with every name and the date.',
    picks: [k('crooked', 'paper', 'Keep the crooked one with the names', '“Good.” He writes the date in pencil on the back.', 'He asks you to come back and fill in the one name missing.', 2, 2),
      k('beautiful', 'cloth', 'Keep the beautiful one', 'He files it. “Someone will ask who these are. Not you, not me.”', 'He hands you an envelope: the names are still to find.', 0, 0),
      k('both', 'hold', 'Ask for both', 'He gives you the crooked one, and keeps the other for the wall.', 'He has pinned both, side by side.', 1, 1)]},
  {id: 'freddy', name: 'Freddy', role: 'the friend from the base', sex: 'm', kind: 'fiction', off: 0, from: 18, to: 41, at: 'cafe', motion: 'write', look: L(S2, DK, CR, OL),
    want: 'To win the argument — and, better, to have his mind changed.', hands: 'Draws a margin round every note he makes.', warms: 'Working fine with a man he disagrees with about everything.', cools: 'His own opinion repeated back to please him.',
    see: 'Freddy, ringing a note in the margin', title: 'An argument worth losing', say: 'He taps the margin. “Go on. Change my mind. With something you lived, not something you read.”',
    picks: [k('lived', 'dial', 'Bring something you lived', 'He is quiet for a long time. Then he rings your sentence in the margin.', 'He uses your argument against you, with a wink.', 2, 2),
      k('agree', 'hold', 'Agree with him', 'He loses interest mid-sentence.', 'He goes to find somebody who’ll disagree.', -1, 0),
      k('ask', 'paper', 'Ask him a question back', '“That’s cheating.” He answers it anyway, for an hour.', 'He has a question ready for you.', 1, 1)]},
  {id: 'crowd-dudu', name: 'Dudu', role: 'the singer at the back of the bus', sex: 'm', kind: 'fiction', off: 5, from: 12, to: 19, at: 'station', motion: 'wait', look: L(S3, BK, BG, DN, {scarf: true}),
    want: 'For the quiet bus not to show how much the defeat hurt.', hands: 'Shuts the window just as the songs stop.', warms: 'A partner in noise.', cools: 'Being told to be quiet without being told why.',
    see: 'Dudu, by the bus window', title: 'The quiet bus', say: '“Anybody know the second verse?” A defeat. The bus home is silent. He starts the song, off-key, alone.',
    picks: [k('sing', 'dial', 'Sing with him', 'Two voices, both wrong. Three. The bus is a bus again.', 'He saves you the seat at the back.', 2, 1),
      k('water', 'give', 'Offer him water', 'He drinks, stops singing, and talks instead.', 'He keeps a bottle for you on the trip.', 1, 2),
      k('sit', 'sit', 'Just sit down beside him', '“Quiet, then?” You tell him why. He saves you a seat far from the speaker next time.', 'He has saved you a seat far from the speaker.', 1, 1)]},
  {id: 'crowd-limor', name: 'Limor', role: 'the woman at the side door', sex: 'f', kind: 'fiction', off: 8, from: 12, to: 21, at: 'station', motion: 'wait', look: L(S2, DK, TE, SL),
    want: 'For everyone to get off the bus the way they got on.', hands: 'Stands at the side of the queue to see faces and the door at once.', warms: 'Someone who asks before helping.', cools: 'Someone dragging a child by the hand to “save time”.',
    see: 'Limor, beside the queue', title: 'The wrong stop', say: '“One’s missing. Got off a stop early.” She looks at you, not at the driver.',
    picks: [k('fetch', 'coat', 'Go back for him', 'You bring him back. She hears why he got off, and holds the door for him.', 'On the way home she checks your stop for you.', 2, 2),
      k('driver', 'dial', 'Tell the driver', 'The driver waits. Someone else walks back.', 'She counts you on the bus with one raised eyebrow.', 1, 1),
      k('wait', 'rail', 'Wait for the bus to go', 'It goes. She stays behind, alone, for him.', 'She counts heads and skips yours.', -1, 0)]},
  {id: 'yaron', name: 'Yaron', role: 'the friend from the service', sex: 'm', kind: 'fiction', off: 0, from: 18, to: 48, at: 'park', motion: 'write', look: L(S2, BK, OL, KH),
    want: 'To leave at the end of one shift without explaining himself to anyone.', hands: 'Marks his rota in pen on the back of an old ticket.', warms: 'Someone who can say “I won’t swap.”', cools: 'A promise made in his name before he was asked.',
    see: 'Yaron, marking a rota on an old ticket', title: 'A swap', say: 'He turns the old ticket over: the rota. “You want my Saturday. What do I get back, and when?”',
    picks: [k('date', 'paper', 'Swap, and write the date you’ll pay it back', 'You write it on his ticket. He folds it into his wallet.', 'He asks for the date first — then answers.', 1, 2),
      k('no', 'hold', 'Don’t swap — the match can wait', '“That I respect.” He lights a cigarette, turns the packet to you, and shrugs when you take your time.', 'He tells you about his Saturday.', 2, 1),
      k('sometime', 'rail', 'Swap, “I’ll pay you back sometime”', 'He swaps. He doesn’t write anything down.', 'He asks for the date before anything else.', -1, -1)]},
  {id: 'asaf', name: 'Asaf', role: 'the gate organiser', sex: 'm', kind: 'fiction', off: 2, from: 18, to: 48, at: 'workshop', motion: 'write', look: L(S3, DK, NV, BK, {beard: true}),
    want: 'For people to see who built the display before it went up.', hands: 'Hands out jobs on scraps of paper.', warms: 'Whoever found a replacement, even if he didn’t stay.', cools: 'Friends who want to be in the photo and then leave.',
    see: 'Asaf, writing jobs on scraps', title: 'Credit', say: 'The display is finished. The photographer is waiting. “Who goes in the credit? You decide.”',
    picks: [k('all', 'paper', 'Everyone who stayed to fold', 'A long list in small letters. He reads every name aloud.', 'People whose names you wrote come straight to you now.', 2, 2),
      k('photo', 'hold', 'Whoever is in the photo', 'It is quick. Two who folded till midnight aren’t in it.', 'He hands you a scrap with fewer names on it.', -1, 0),
      k('asaf', 'give', 'Put his name first', '“No. Under everyone else’s.” He writes it last.', 'He gives you the first scrap of the night.', 1, 1)]},
  {id: 'uli', name: 'Uli', role: 'the driver', sex: 'm', kind: 'fiction', off: 3, from: 22, to: 41, at: 'station', motion: 'phone', look: L(S1, BR, RU, DN),
    want: 'To leave the moment the road is clear.', hands: 'Checks the fuel late.', warms: 'Ofir’s improvising.', cools: 'Half an hour of organising that ends in the same decision.',
    see: 'Uli, keys in hand, engine running', title: 'One seat left', say: 'Engine running. “One seat. Ten seconds. Yes or no — and if no, say so now.”',
    picks: [k('yes', 'coat', 'Yes, now', 'You get in before he finishes the sentence.', 'He rings you first when there is a seat.', 2, 1),
      k('no', 'hold', 'No — say it straight away', '“Thanks for saying.” He is gone in a second.', 'He rings you when you really need a lift.', 1, 2),
      k('maybe', 'rail', 'Ask him to wait while you decide', 'He waits a minute, then leaves without you.', 'He jingles the keys, already going.', -1, -1)]},
  {id: 'yonatan', name: 'Yonatan', role: 'the friend from the other side', sex: 'm', kind: 'fiction', off: 0, from: 32, to: 48, at: 'cafe', motion: 'tune', look: L(S2, DK, SA, BK),
    want: 'Ten minutes of music with you, without a word about football.', hands: 'Tunes a string when the talk turns to referees.', warms: 'Music beside a real rivalry.', cools: 'Being told not to be happy when you are sad.',
    see: 'Yonatan, tuning a guitar', title: 'After the derby', say: 'His side won. He tunes a string and doesn’t mention it. “Play something?”',
    picks: [k('play', 'dial', 'Play the song you both know', 'Neither of you talks for two songs. It is the best talk of the week.', 'He starts the song halfway through a sentence about football.', 2, 1),
      k('referee', 'paper', 'Talk about the referee', 'He tunes the same string for ten minutes.', 'He tunes a string as you sit down.', 0, 0),
      k('his-day', 'hold', 'Let him be happy', '“You mean it?” He plays loud, for once.', 'He lets you pick the song.', 1, 2)]},
  {id: 'melanie', name: 'Melanie', role: 'a woman with her own plans', sex: 'f', kind: 'fiction', off: -2, from: 32, to: 48, at: 'park', motion: 'phone', look: L(S1, BK, TE, BK),
    want: 'For the evening she planned to count as much as any match.', hands: 'Sits a minute in an empty hall after everyone leaves.', warms: 'Spontaneity she can say no to.', cools: 'Every shared evening hanging on when the match ends.',
    see: 'Melanie, phone face-down', title: 'Extra time', say: '“Saturday. Mine, this time.” Your match is going to extra time. She has tickets for nine.',
    picks: [k('tell-now', 'dial', 'Tell her now, while the choice is hers', 'She goes with a friend. She suggests another date, because you trusted her to choose.', 'She asks what your Saturday looks like before planning hers.', 1, 2),
      k('ask', 'hold', 'Ask what the evening is', 'She tells you. It is better than you thought.', 'She tells you about her evening first.', 2, 1),
      k('hope', 'rail', 'Hope it ends in ninety', 'It doesn’t. She goes alone.', 'She keeps the phone face-down.', -1, -1)]},
  {id: 'dor', name: 'Dor', role: 'the one who kept the first leaflet', sex: 'm', kind: 'fiction', off: 0, from: 32, to: 48, at: 'park', motion: 'fold', look: L(S2, DK, BK, DN),
    want: 'A protest that connects people without eating all their time.', hands: 'Keeps a copy of the first leaflet even after the wording changes.', warms: 'Whoever comes back after the cameras leave.', cools: 'Friendship treated as agreement with every decision.',
    see: 'Dor, folding leaflets', title: 'The wording', say: 'A stack of leaflets. “I hate the new wording too. Fold anyway?”',
    picks: [k('fold', 'cloth', 'Disagree, and fold anyway', 'You argue for an hour and fold two hundred. He remembers that you could do both.', 'He hands you half the stack, no speech.', 2, 2),
      k('leave', 'coat', 'Leave until they fix it', '“Fair.” He keeps folding.', 'He shows you the new wording, hopeful.', 0, 0),
      k('first', 'paper', 'Ask to see the first one', 'He takes it from his wallet. It is better.', 'He has the first leaflet out for you.', 1, 1)]},
  {id: 'crowd-erez', name: 'Erez', role: 'the set builder', sex: 'm', kind: 'fiction', off: 1, from: 22, to: 41, at: 'workshop', motion: 'fold', look: L(S3, BK, KH, BK),
    want: 'Credit for whoever finishes the edges no one sees.', hands: 'Stands on the cloth to steady it, which drives the photographer mad.', warms: 'Being checked properly at work.', cools: '“It’s fine, it’s late.”',
    see: 'Erez, standing on the cloth', title: 'There’s a fold', say: '“You’re standing on it.” The banner is nearly done. There is a crease in the corner nobody but you has seen.',
    picks: [k('fold', 'dial', 'Say there’s a fold', 'He rolls it up and opens it again. Flat.', 'He calls you over to check the corners first.', 1, 2),
      k('fix', 'cloth', 'Fix the corner yourself', 'He watches, then shows you the hard corner.', 'He leaves you the corner that’s hard to straighten.', 2, 1),
      k('fine', 'rail', '“It’s fine, it’s late”', 'In the stand the crease shows. Everyone sees who checked.', 'He checks your corner twice.', -1, -1)]},
  {id: 'crowd-inbal', name: 'Inbal', role: 'the volunteer at the table', sex: 'f', kind: 'fiction', off: 4, from: 22, to: 41, at: 'ticket', motion: 'count', look: L(S1, DK, NV, BK),
    want: 'To sit through one whole half, once.', hands: 'Keeps a water bottle by the table and never opens it.', warms: 'Someone who set a time and said in advance he would be late.', cools: '“One more minute” from a replacement.',
    see: 'Inbal, the unopened bottle beside her', title: 'One shift', say: 'The table is full. Her bottle is still sealed. “Can anyone actually take over?”',
    picks: [k('cover', 'sit', 'Take her shift, really', 'She watches a whole half. When she comes back the bottle is open.', 'Her chair is empty; the bottle open. She saved you a seat in the stand.', 2, 2),
      k('ten', 'hold', 'Cover her for ten minutes', 'Ten minutes. She is grateful. Then she is back.', 'She hands you the cash box without counting.', 1, 1),
      k('later', 'rail', '“One more minute”', 'You don’t come. The bottle stays shut.', 'She doesn’t look up from the table.', -1, -1)]},
  {id: 'crowd-lior', name: 'Lior', role: 'the one on the phones', sex: 'm', kind: 'fiction', off: -3, from: 32, to: 48, at: 'media', motion: 'phone', look: L(S2, BK, SA, BK),
    want: 'For the message to reach everyone on time without needing a correction.', hands: 'Types and deletes more than he sends.', warms: 'A friend who can say “I haven’t checked yet.”', cools: 'The photographer and he still argue about one caption.',
    see: 'Lior, typing and deleting', title: 'Check it first', say: 'His thumb over Send. Another group has already sent its version. “Is it right? I can’t tell.”',
    picks: [k('check', 'paper', 'Slow down and check it', 'It goes out late and right. Nobody has to correct it.', 'He shows you his drafts first now.', 2, 2),
      k('send', 'dial', 'Send it, fix it later', 'It goes out first. The correction goes out an hour after.', 'He hovers over Send, waiting for you.', 0, -1),
      k('not-checked', 'hold', '“I haven’t checked yet”', 'He laughs with relief. “Me neither.” You check together.', 'He says “not checked yet” before you can.', 1, 1)]},
  {id: 'crowd-shani', name: 'Shani', role: 'the photographer on the trips', sex: 'f', kind: 'fiction', off: -1, from: 22, to: 48, at: 'station', motion: 'camera', look: L(S1, BR, OL, BK),
    want: 'To photograph the ones left behind, from the side.', hands: 'Keeps a missed frame because someone touched the camera to help her.', warms: 'Asking whoever is in the photo if it can be published.', cools: 'Being asked to restage crying for a nice shot.',
    see: 'Shani, the camera lowered', title: 'A photo kept private', say: '“It’s a great frame. What do I do?” A fan asks her to keep the photo private. She looks at you.',
    picks: [k('private', 'hold', 'Give the photo back to her', 'The fan keeps it. She deletes her copy in front of the fan.', 'She hands you the camera so she can just watch a match.', 2, 2),
      k('ask', 'dial', 'Ask the fan once more, gently', 'The fan says no again, and thanks you for asking.', 'She lets you hold the camera bag.', 1, 1),
      k('publish', 'paper', 'Say publish it', 'She doesn’t. She doesn’t ask you the next time either.', 'She keeps the lens cap on as you come.', -1, -1)]},
  {id: 'crowd-noam', name: 'Noam', role: 'the song collector', sex: 'm', kind: 'fiction', off: -10, from: 42, to: 48, at: 'media', motion: 'read', look: L(S1, DK, CR, DN),
    want: 'The word that differs between two versions of a chant.', hands: 'Gets stuck on which version came first.', warms: 'Hearing who sang it differently.', cools: 'The drummer wants everyone in time; he wants to hear who is off.',
    see: 'Noam, two lyric sheets side by side', title: 'Two versions', say: 'Two sheets, one word different. “Which came first? Don’t say it doesn’t matter.”',
    picks: [k('both', 'paper', 'Keep room for both versions', 'Two pages in the album. He asks to record the bridge between them on the next trip.', 'He plays you the bridge between the two versions.', 2, 1),
      k('first', 'dial', 'Pick the older one', 'He crosses the newer one out, and then un-crosses it.', 'He shows you a third version.', 1, 0),
      k('doesnt', 'rail', 'Say it doesn’t matter', 'He folds both sheets away.', 'He hides the sheets when you sit down.', -1, -1)]},
  {id: 'crowd-maya', name: 'Maya', role: 'the one who knows who needs help', sex: 'f', kind: 'fiction', off: -8, from: 42, to: 48, at: 'station', motion: 'phone', look: L(S2, DK, PL, BK),
    want: 'To learn not to offer help out loud before the person in front of her.', hands: 'Keeps a note with a spare driver’s number.', warms: 'Someone who asks her for something for himself.', cools: 'Being praised as if she has no needs.',
    see: 'Maya, the spare driver’s number in her hand', title: 'How does she get home?', say: '“Who still needs a lift?” The match is over. She sorts everyone’s. Nobody has asked about hers.',
    picks: [k('ask-her', 'hold', 'Ask how she’s getting home', 'She stops. “Nobody asks that.” She chooses to stay, and it’s her choice.', 'She asks you for a lift, plainly.', 2, 2),
      k('help', 'give', 'Help her sort the lifts', 'Faster with two. She still gets home last.', 'She hands you half the list.', 1, 1),
      k('praise', 'dial', 'Tell her she’s amazing', 'She smiles the way you smile at a stranger.', 'She waves, busy.', -1, 0)]},
  {id: 'metuki', name: 'Metuki', role: 'the one with the list', sex: 'm', kind: 'fiction', off: 6, from: 22, to: 48, at: 'station', motion: 'read', look: L(S3, GR, WH, SL, {beard: true}),
    want: 'For the list to serve the people in it.', hands: 'Folds the page in seating order.', warms: 'Being reassured.', cools: 'Feeling guilty when someone comes home alone.',
    see: 'Metuki, the list in seating order', title: 'So who’s missing?', say: '“Everyone’s here. So who’s missing?” He has read the whole list aloud. One seat is empty: he forgot to write himself.',
    picks: [k('check', 'paper', 'Write him in', 'You write his name at the bottom, in pen. He reads it twice, and hands you the list.', 'He hands you the list to hold.', 2, 2),
      k('recount', 'dial', 'Read his name out loud', '“Here,” he says, before he understands. The whole bus laughs. He blushes to the ears.', 'He says “here” before you can open your mouth.', 0, 1),
      k('wait', 'sit', 'Say nothing', 'He counts all the way there. On the way back he finds him: he is the one counting.', 'He keeps the seat beside the door for you.', 1, 1)]},
  {id: 'roma', name: 'Roma', role: 'the host abroad', sex: 'm', kind: 'fiction', off: 5, from: 22, to: 48, at: 'station', motion: 'wait', look: L(S1, BR, BG, BK, {tall: true}),
    want: 'A guest at ease enough to open the cupboard himself — who also says when he is leaving.', hands: 'Leaves the key where it can be seen.', warms: 'An evening with one friend that is only theirs.', cools: 'Guests turning his home into a club.',
    see: 'Roma, the key in plain view', title: 'Before you go', say: '“Leave the cups. You’ve got a train.” The flat after the away match. Cups everywhere. One hour.',
    picks: [k('tidy', 'cloth', 'Put the room back before you go', 'He doesn’t say thank you. The next away trip, the door opens while he’s still at work.', 'The key is under the mat for you.', 2, 2),
      k('tell', 'dial', 'Tell him when you’re leaving', 'He walks you to the station.', 'He asks when your train is, first.', 1, 1),
      k('go', 'coat', 'Just go', 'He finds the cups at midnight.', 'The key is on his belt.', -1, -1)]},
  {id: 'lina', name: 'Lina', role: 'the organiser between cities', sex: 'f', kind: 'fiction', off: 2, from: 32, to: 48, at: 'office', motion: 'write', look: L(S2, DK, TE, BK),
    want: 'For people to tell their story in the language they feel at home in.', hands: 'Repeats a person’s name after meeting them.', warms: 'Someone who gives others time to finish an answer.', cools: 'A campaign that already decided what people should say.',
    see: 'Lina, saying a name back', title: 'Before it’s published', say: 'A guest’s story, translated. “He has the right to read it before we publish. If he says no, it’s no.”',
    picks: [k('read', 'paper', 'Give him the text to read', 'He changes three words. They were the important three.', 'She introduces you by name, twice.', 2, 2),
      k('publish', 'dial', 'Publish — it’s good', 'It is good. It isn’t his.', 'She checks your drafts.', -1, -1),
      k('accept-no', 'hold', 'He says no; drop it', 'She remembers who respected the no.', 'She trusts you with the next guest.', 1, 2)]},
  {id: 'nico', name: 'Nico', role: 'the partner across the border', sex: 'm', kind: 'fiction', off: 4, from: 32, to: 41, at: 'office', motion: 'wait', look: L(S2, BK, OL, DN),
    want: 'A friend in you who also knows how to be quiet.', hands: 'Checks what he understood with an example.', warms: 'Being asked whether to translate.', cools: 'People assuming he understands everything because he nods.',
    see: 'Nico, nodding, not sure', title: 'The second half of the story', say: '“Yes. And after that?” You started telling his story for him. He waits. He has the second half.',
    picks: [k('his', 'give', 'Let him tell the second half', 'Two words and a tune. Everyone understands.', 'He remembers who left him room.', 2, 2),
      k('finish', 'dial', 'Finish it for him', 'Smooth. Not his.', 'He pours you a glass, politely.', -1, 0),
      k('quiet', 'sit', 'Sit quietly with him after', 'Neither of you says anything. It is enough.', 'He sits beside you without a word.', 1, 1)]},
  {id: 'tamar', name: 'Tamar', role: 'a friend outside football', sex: 'f', kind: 'fiction', off: -1, from: 32, to: 41, at: 'park', motion: 'read', look: L(S1, AU, CR, DN),
    want: 'For you to tell her one thing that didn’t happen in the stand.', hands: 'Has a story she never finds the moment to finish.', warms: 'Enthusiasm, even when she doesn’t share it.', cools: 'Her time treated as a break between matches.',
    see: 'Tamar, a book open on her knee', title: 'Where she stopped', say: '“It’ll keep. Finish your call.” She had started telling you about her day. Then it rang, about the match.',
    picks: [k('back', 'hold', 'Go back: ask how her day ended', 'She looks at you for a second. Then she tells you.', 'She remembers you knew where she stopped.', 2, 2),
      k('match', 'dial', 'Finish about the match', 'She lets you. She doesn’t finish hers.', 'She asks about the match. Only the match.', -1, -1),
      k('later', 'paper', 'Promise to ask her later', 'You do. Later.', 'She waits to see if you ask.', 0, 0)]},
  {id: 'alex', name: 'Alex', role: 'the colleague abroad', sex: 'm', kind: 'fiction', off: 1, from: 32, to: 48, at: 'business', motion: 'write', look: L(S1, BR, NV, SL),
    want: 'To finish work while there is still light outside.', hands: 'Fixes mistakes quietly — and finds people began to count on it too much.', warms: 'A clear return date.', cools: '“Sometime.”',
    see: 'Alex, eyes on the clock', title: 'The shift that costs', say: 'The swap you owe him falls on a big night for your team. “You said Tuesday.”',
    picks: [k('keep', 'hold', 'Keep your word, miss the night', 'It hurts. He knows it hurts. He swaps you a better one, later, unasked.', 'He writes your next date in his diary first.', 2, 2),
      k('beg', 'dial', 'Ask to move it again', 'He does. He writes the new date in red.', 'He asks for the date in writing.', 0, -1),
      k('pay', 'give', 'Find him a replacement', 'He takes it. Not the same, but honest.', 'He hands you the keys without asking for a date.', 1, 1)]},
  {id: 'michal', name: 'Michal', role: 'the one who keeps what’s open', sex: 'f', kind: 'fiction', off: 3, from: 42, to: 48, at: 'office', motion: 'write', look: L(S2, DK, SA, BK),
    want: 'For a meeting to end with one person who knows what happens tomorrow morning.', hands: 'Keeps everything still open on a separate copy.', warms: 'Checking what was actually agreed.', cools: 'A source not recorded before something goes out.',
    see: 'Michal, the separate copy', title: 'The reservation', say: 'A worker has a reservation. It ruins the neat summary. “Do we write it down?”',
    picks: [k('record', 'paper', 'Record it, even if it’s messy', 'The next meeting, he is ready to speak without her.', 'She hands you her open list.', 2, 2),
      k('tidy', 'dial', 'Keep the summary clean', 'Clean. And wrong, she says, quietly.', 'She checks your notes against hers.', -1, -1),
      k('ask', 'hold', 'Ask him to say it himself', 'He does. Shakily. It’s in the minutes in his words.', 'She lets you lead the next one.', 1, 1)]},
  {id: 'adam', name: 'Adam', role: 'the one who wants it done today', sex: 'm', kind: 'fiction', off: -2, from: 42, to: 48, at: 'business', motion: 'phone', look: L(S2, BK, WH, NV),
    want: 'Small decisions that can be carried out at once.', hands: 'Hates seeing people give an hour to a meeting that comes to nothing.', warms: 'Somebody pointing out an inaccuracy.', cools: 'A check that turns into delay with no new date.',
    see: 'Adam, already standing', title: 'A temporary fix', say: '“We check it, fine. When? Give me a date or give me the decision.”',
    picks: [k('date', 'paper', 'A temporary fix, and a date to review it', 'He comes back on the date, even though the first fix failed.', 'He arrives on the date, notes in hand.', 2, 2),
      k('now', 'dial', 'Decide now', 'Done today. Undone next week.', 'He asks what you decided, not why.', 0, 0),
      k('later', 'rail', '“We’ll look into it”', 'He sits down, slowly, and says nothing.', 'He stands when you come in, ready to go.', -1, -1)]},
  {id: 'fan-azoulay', name: 'Azoulay', role: 'the rival fan who feeds you', sex: 'm', kind: 'fiction', off: 6, from: 22, to: 41, at: 'barrier', motion: 'wait', look: L(S3, BK, CR, SL),
    want: 'To see a guest enjoy his city, even when his team won.', hands: 'Starts every conversation with food.', warms: 'A real rivalry, held warmly.', cools: 'Being asked to apologise for being happy.',
    see: 'Azoulay, with a bag of food', title: 'A warm seat', say: 'His lot won. He holds out a bag. “Eat. Then be sad. In that order.”',
    picks: [k('eat', 'sit', 'Accept, even if it hurts', 'You sit next to a rival fan and eat. Next time he asks if you liked the place before he asks about the match.', 'He asks about the food first, the match second.', 2, 1),
      k('no', 'rail', 'Thank him, and go', '“Next time.” He means it.', 'He holds out the bag again.', 0, 0),
      k('tease', 'dial', 'Tease him back', 'He laughs till he coughs. The rivalry is very alive.', 'He has a joke ready about your keeper.', 1, 0)]},
  {id: 'fan-erez-haifa', name: 'Erez from Haifa', role: 'the dry rival', sex: 'm', kind: 'fiction', off: 2, from: 22, to: 41, at: 'barrier', motion: 'wait', look: L(S2, BR, NV, BK),
    want: 'A long pause before the punchline.', hands: 'Makes a gesture a second earlier that is easy to miss.', warms: 'A dig about one match.', cools: 'All his fans lumped into the same joke.',
    see: 'Erez from Haifa, at the stop', title: 'The stop after', say: '“Good stand.” Silence. “Team, less.” Same stop, both waiting. He doesn’t leave.',
    picks: [k('wait', 'sit', 'Wait with him anyway', 'Twenty minutes of nearly nothing. Next time he is early, and waits with you, and doesn’t say why.', 'He is already at the stop, waiting.', 2, 1),
      k('dig', 'dial', 'One dig, about one match', 'He takes it, pauses, and wins.', 'He has the comeback ready.', 1, 0),
      k('all', 'rail', 'Joke about his whole lot', 'The pause is a different one. He walks to the next stop.', 'He raises one eyebrow, from across the road.', -1, -1)]},
  {id: 'shlomi-tattoo', name: 'Shlomi', role: 'the rival with the tattoo', sex: 'm', kind: 'fiction', off: 3, from: 22, to: 31, at: 'barrier', motion: 'wait', look: L(S3, BK, BK, DN),
    want: 'The friction at the start of the story carries a different weight after his absence, as the source tells it.', hands: 'The tattoo is how you know him across the same space.', warms: 'Nothing that is not in the source.', cools: 'Anything invented about him.',
    see: 'The place where he used to stand', title: 'Where he stood', say: 'You are back at the place. He isn’t here any more. The tattoo is something you remember, not something you see.',
    picks: [k('stop', 'hold', 'Stop here a moment', 'You stand where he stood. Nobody else knows why.', 'You slow down at the place, every time.', 0, 0),
      k('go-on', 'coat', 'Go on', 'You go on. That is allowed too.', 'You walk past. The place is just a place.', 0, 0),
      k('tell', 'dial', 'Tell a friend about him', 'You tell it as it was, no more. Your friend listens.', 'Your friend nods at the place when you pass.', 0, 0)]},
  {id: 'yevgeny', name: 'Yevgeny', role: 'the leader in the stand', sex: 'm', kind: 'fiction', off: 4, from: 22, to: 48, at: 'barrier', motion: 'wait', look: L(S1, BR, BK, BK, {tall: true}),
    want: 'Someone to tell him what the back row didn’t hear.', hands: 'Asks a friend to correct him backstage.', warms: 'Being corrected in private.', cools: 'Someone speaking for the whole crowd without asking.',
    see: 'Yevgeny, the megaphone down', title: 'The back row', say: 'He lowers the megaphone. “The back row. What didn’t they hear?”',
    picks: [k('change', 'dial', 'Suggest a change, and let them try', 'It doesn’t catch. He stands with you in the awkward moment instead of leaving you there.', 'He hands you the megaphone for one line.', 2, 2),
      k('truth', 'hold', 'Tell him straight: they lost the second line', 'He writes it on his palm. Next time the second line is shorter.', 'He looks to you after the second line.', 1, 2),
      k('fine', 'rail', '“All good”', 'The back row keeps not hearing.', 'He looks past you at the back row.', -1, -1)]},
  {id: 'neta-katamin', name: 'Neta', role: 'the bass player', sex: 'm', kind: 'fiction', off: 5, from: 32, to: 48, at: 'media', motion: 'tune', look: L(S2, DK, SA, BK),
    want: 'To hear what is left when everything stops.', hands: 'Lets the bass line disappear on purpose.', warms: 'The drummer trying the same part all evening.', cools: 'Amplification nobody needed.',
    see: 'Neta, one fader down', title: 'What they kept singing', say: 'He mutes the drums. “Listen. What did they keep singing without it?”',
    picks: [k('listen', 'hold', 'Listen to what’s left', 'A line nobody planned. He writes it down for the rehearsal.', 'He mutes a channel as you come in: listen.', 2, 2),
      k('louder', 'dial', 'Ask for more volume', 'He brings it up. The line is gone.', 'He keeps the faders where they are.', -1, 0),
      k('record', 'paper', 'Ask to record it', 'He presses record. It’s on the next rehearsal.', 'He plays you last week’s take.', 1, 1)]},
  {id: 'gur-katamin', name: 'Gur', role: 'the drummer of the band', sex: 'm', kind: 'fiction', off: 3, from: 32, to: 48, at: 'workshop', motion: 'drum', look: L(S1, BK, BK, DN),
    want: 'The second when someone who never played comes in on time.', hands: 'Holds the silence between two strikes.', warms: 'The terrace drum’s language on another instrument.', cools: 'Being asked to fill every gap with drumming.',
    see: 'Gur, sticks still', title: 'The gap', say: 'He holds the sticks still in the gap. “Signal them in with your hand. Then let them come in without me.”',
    picks: [k('signal', 'give', 'Signal, then let them in', 'They come in on the beat. He grins at the floor.', 'He remembers you let the silence pass.', 2, 2),
      k('fill', 'dial', 'Fill the silence', 'It’s loud. It’s yours. He shrugs.', 'He counts you in, tight.', -1, 0),
      k('watch', 'hold', 'Just watch him', 'He shows you the gap three times.', 'He holds the sticks out to you.', 1, 1)]},
  {id: 'veteran', name: null, role: 'the old fan', sex: 'm', kind: 'role', off: 45, from: 6, to: 12, at: 'barrier', motion: 'read', look: L(S1, SV, BR, SL, {grey: true, cap: true}),
    want: 'Someone who can also say “I was too young to remember.”', hands: 'Folds his newspaper in a way a boy recognises before he knows his name.', warms: 'Honesty about what you saw.', cools: 'Having to prove he was there.',
    see: 'The old fan, folding his paper', title: 'One sentence', say: '“You’ve got the good step.” He folds the paper into a long strip. “Were you here for the old ground? No? Good. Don’t pretend.”',
    picks: [k('sit', 'sit', 'Sit beside him', 'One sentence, said to the pitch, not to you. You keep it.', 'He folds his paper the same way: you know him by it.', 2, 1),
      k('too-young', 'hold', '“I was too young to remember”', '“Good answer.” He tells you what it was like.', 'He saves the paper for you.', 1, 2),
      k('pretend', 'dial', 'Pretend you remember', 'He looks at you for a long time.', 'He folds the paper and looks away.', -1, -1)]},
  {id: 'coach', name: null, role: 'the coach', sex: 'm', kind: 'role', off: 22, from: 8, to: 20, at: 'training', motion: 'wait', look: L(S3, BK, TE, BK),
    want: 'Selection by skill and evidence, nothing else.', hands: 'Demonstrates the first touch, watches the real play.', warms: 'Doing it, not saying it.', cools: 'Claims.',
    see: 'The coach, ball under his foot', title: 'One touch', say: '“One touch. Then look up.” He rolls you the ball.',
    picks: [k('one-touch', 'hold', 'One touch, then look up', 'Not pretty. Right. He writes something on the clipboard.', 'He rolls you the ball before you ask.', 1, 2),
      k('trick', 'dial', 'Show him a trick', '“Again. One touch.”', 'He points at the line: one touch.', 0, 0),
      k('ask', 'paper', 'Ask what he writes', '“What you did. Not what you said.”', 'He shows you the clipboard.', 1, 1)]},
  // THE PLAYERS (owner, 25.12.2026: "several characters who can be footballers and basketball players, authentic, captivating
  // to look at"): invented men and women of the town's own teams. No real player, no shirt that belonged to one
  {id: 'pl-winger', name: 'Shay', role: 'the winger who runs before he thinks', sex: 'm', kind: 'fiction', off: 2, from: 12, to: 30, at: 'training', motion: 'wait', look: L(S3, DK, TE, BK),
    want: 'To be asked once what he saw, not how fast he got there.', hands: 'Bounces the ball on the same crack in the ground and never looks down.', warms: 'A pass played where he will be, not where he is.', cools: 'Being told he is lucky to be quick.',
    see: 'Shay, bouncing a ball on one crack in the ground', title: 'Where he will be', say: 'He doesn’t look up. “Everybody passes to where I am.” The ball hits the same crack again. “I’m never there.”',
    picks: [k('ahead', 'hold', 'Play it ten metres in front of him', 'He is already running. He catches it on the line and laughs out loud.', 'He points at a patch of empty grass. Your pass goes there.', 2, 1),
      k('race', 'rail', 'Race him to the corner flag', 'You lose by a street. He waits for you at the flag so you don’t lose alone.', 'He nods at the corner flag: again?', 1, 1),
      k('lucky', 'dial', '“Lucky you’re quick”', '“Lucky.” He picks up the ball and goes to the other end.', 'He bounces the ball a little harder when you come in.', -1, 0)]},
  {id: 'pl-keeper', name: 'Golan', role: 'the goalkeeper', sex: 'm', kind: 'fiction', off: 9, from: 8, to: 24, at: 'training', motion: 'fold', look: L(S1, BR, SL, BK, {tall: true}),
    want: 'One person who remembers a save, and not the one that went in.', hands: 'Closes the straps of his gloves twice: left, right, then left again.', warms: 'Somebody standing behind his goal when it rains.', cools: '“That was yours.”',
    see: 'Golan, closing his gloves twice', title: 'Behind the goal', say: 'Left strap, right strap, left strap again. “Ninety minutes I talk and nobody answers. You stand behind the goal. You answer.”',
    picks: [k('answer', 'sit', 'Stand behind the goal and answer him', '“Man on your left.” “Seen him.” Nobody else hears any of it. He keeps a clean sheet.', 'He taps the post twice. Your place is behind it.', 2, 2),
      k('gloves', 'cloth', 'Ask to try the gloves on', 'They reach your elbows. They smell of rain and glue. You don’t want to give them back.', 'He throws you the old pair for a second, then wants them back.', 1, 1),
      k('yours', 'dial', '“That one was yours”', 'He looks at the goal for a long time. “They’re all mine.”', 'He does up his gloves with his back to you.', -1, -1)]},
  {id: 'pl-stopper', name: 'Nisim', role: 'the old centre-half', sex: 'm', kind: 'fiction', off: 19, from: 6, to: 28, at: 'cafe', motion: 'wait', look: L(S2, BK, BG, SL),
    want: 'To be asked about the training, never about the tackle.', hands: 'Holds a bottle by the neck and turns the label round with his thumb.', warms: 'A chair left for his bad knee.', cools: 'Boys who want to see the scar before they say hello.',
    see: 'Nisim, one leg up on a second chair', title: 'The second chair', say: 'The second chair is for the knee. “Fourteen years I stood on this street’s penalty spot. Now I need two chairs to drink one beer.”',
    picks: [k('chair', 'sit', 'Bring a third chair and sit', '“Three chairs. Now it’s a team meeting.” He tells you how to stand, not how to kick.', 'He pushes the third chair out with his good foot.', 2, 1),
      k('training', 'paper', 'Ask what training was like', 'Sand, stairs, and one ball between twenty. He is happy for an hour.', 'He draws the sand hill on the table with his finger.', 1, 2),
      k('scar', 'dial', 'Ask to see the scar', 'He rolls the trouser up, and down, without a word.', 'He pulls the trouser leg straight as you come in.', -1, 0)]},
  {id: 'bb-guard', name: 'Roy', role: 'the point guard', sex: 'm', kind: 'fiction', off: 3, from: 12, to: 30, at: 'court', motion: 'wait', look: L(S2, DK, CR, BK),
    want: 'The last ball, and somebody open to give it to.', hands: 'Dribbles with the hand he writes badly with.', warms: 'A man who cuts without being told.', cools: 'Applause for a pass nobody caught.',
    see: 'Roy, dribbling with the wrong hand', title: 'The wrong hand', say: 'He talks, and the ball goes on by itself. “The right hand is for people who watch. The left is for people who play. Cut.”',
    picks: [k('cut', 'hold', 'Cut to the basket', 'The ball is in your hands before you have looked for it. You miss. He passes to you again.', 'He tilts his head at the basket. You go.', 2, 1),
      k('left', 'dial', 'Try it with your wrong hand', 'It hits your shoe and rolls under the fence. “Good. Tomorrow, further.”', 'He rolls you the ball to your wrong side.', 1, 2),
      k('trick', 'rail', 'Ask for the pass behind the back', 'He does it. Nobody is there to catch it. He goes and gets it himself.', 'He shows you the ball, then hides it. No tricks today.', 0, -1)]},
  {id: 'bb-centre', name: 'Dwight', role: 'the centre who came from America', sex: 'm', kind: 'fiction', off: 12, from: 10, to: 24, at: 'court', motion: 'wait', look: L(S4, BK, NV, BK, {tall: true}),
    want: 'One evening in which nobody measures himself against him.', hands: 'Rests one hand on top of the backboard pole as if it were a friend’s shoulder.', warms: 'A word of his own language, said badly and on purpose.', cools: '“How tall are you?” before “Good evening”.',
    see: 'Dwight, ducking under a washing line', title: 'Two metres and a bit', say: '“Go on,” he says. “Ask me. Everybody asks.” Then, before you can: “Two metres and a bit. The bit is the hair.”',
    picks: [k('evening', 'give', '“Good evening”', 'He puts a hand on his heart. “Two years. You’re the first.” He says it back, in your language, almost right.', '“Good evening,” he says, slowly, and it is better every time.', 2, 2),
      k('food', 'cloth', 'Bring him home for Friday supper', 'He eats standing, then sitting, then seconds. Mum looks for a bigger plate all week.', 'He draws a very large plate in the air and laughs.', 2, 1),
      k('tall', 'rail', 'Stand back to back with him', 'You reach his elbow. He has done this in four countries.', 'He puts his elbow on your head, politely.', 0, 0)]},
  {id: 'bb-forward', name: 'Andre', role: 'the forward who stays in the air', sex: 'm', kind: 'fiction', off: 6, from: 12, to: 28, at: 'court', motion: 'wait', look: L(S4, BK, CR, BK, {tall: true}),
    want: 'A letter from home that asks about him and not about the score.', hands: 'Ties both laces again before he jumps, the left one twice.', warms: 'Somebody who asks how a word of his is said, and then says it.', cools: 'People who clap before he has jumped.',
    see: 'Andre, tying his left lace for the second time', title: 'From up there', say: '“Everybody asks how high,” he says. “Nobody asks what you see.” He pulls the lace tight. “Roofs. Washing. A kid who should be in school.”',
    picks: [k('look', 'rail', 'Ask him what else he sees', 'He goes up once more, just to look. “Your mother. On the balcony. Run.”', 'He jumps, looks, and shakes his head: nobody on the balcony.', 2, 1),
      k('letter', 'give', 'Take his letter to the post office', 'It has four stamps and a drawing of this court on the back. He asks you twice if it went.', 'He shows you the answer from home. Two lines. He knows them by heart.', 2, 2),
      k('clap', 'dial', 'Clap before he jumps', 'He stops, unties the lace, and starts the whole thing again.', 'He waits until your hands are still.', -1, 0)]},
  {id: 'bb-shooter', name: 'Sivan', role: 'the shooter from the women’s side', sex: 'f', kind: 'fiction', off: 1, from: 14, to: 36, at: 'court', motion: 'count', look: L(S2, DK, BG, BK),
    want: 'The hall’s lights left on for them too.', hands: 'Counts every shot out loud and starts again from zero when one misses.', warms: 'Somebody who rebounds and says nothing.', cools: '“Not bad, for a girl.”',
    see: 'Sivan, counting her shots out loud', title: 'From zero', say: '“Forty-one. Forty-two.” It hits the rim. She doesn’t swear. “Zero.” She looks at you. “They switch the lights off on us at eight. Are you staying or going?”',
    picks: [k('rebound', 'hold', 'Rebound for her until fifty', 'It takes until dark. At fifty she stops counting and shakes your hand.', 'She throws you the ball and says one number: yours to keep.', 2, 2),
      k('lights', 'rail', 'Go and ask who has the key to the lights', 'You come back with half an hour more. She uses all of it.', 'She points up at the lamps. Still on.', 1, 2),
      k('forgirl', 'dial', '“Not bad, for a girl”', 'She scores the next eleven without looking at you once.', 'She counts on. You are not in the count.', -2, -1)]},
]

/** the register's documented real people: no body, no meeting, no invented line; public record only, via the archive */
export const DOCUMENTED: readonly string[] = ['michel', 'shalom-tikva', 'shavit-elimelech', 'shaul-eisenberg', 'eli-tabib', 'ofer-yannay']
/** in the street already, by cast.ts (their beats are missions, talks and the two home scenes below) */
export const IN_STREET: readonly string[] = ['pogi', 'kobi', 'ofir', 'shopkeeper', 'neighbour', 'batya']
/** the source register, all 57 (02_CHARACTER_BIBLE.md "Canonical cast register") */
export const REGISTER: readonly string[] = ['pogi', 'kobi', 'rachel', 'ofir', 'amit', 'efi', 'keren', 'teacher', 'usher', 'vendor', 'yosef', 'neighbour', 'shopkeeper', 'barry', 'liron', 'crowd-aliza', 'melamed', 'michel', 'soko', 'shachor', 'freddy', 'crowd-dudu', 'crowd-limor', 'yaron', 'asaf', 'omer-hermesh', 'uli', 'batya', 'yonatan', 'melanie', 'dor', 'crowd-erez', 'crowd-inbal', 'crowd-lior', 'crowd-shani', 'crowd-noam', 'crowd-maya', 'metuki', 'roma', 'lina', 'nico', 'tamar', 'alex', 'michal', 'adam', 'shalom-tikva', 'shavit-elimelech', 'shaul-eisenberg', 'eli-tabib', 'ofer-yannay', 'fan-azoulay', 'fan-erez-haifa', 'shlomi-tattoo', 'yevgeny', 'neta-katamin', 'gur-katamin', 'veteran']

export const castEntry = (id: string): CastEntry | null => CAST_BOOK.find(c => c.id === id) ?? null
export const castSceneId = (id: string) => `cb-${id}`
export const affFlag = (id: string) => `aff:${id}`, trustFlag = (id: string) => `trust:${id}`

/** what a meeting place counts as for the scene engine (where the hero stands when it plays) */
const SCENE_AT: Record<CastPlace, SceneAt> = {kitchen: 'living', corner: 'corner', kiosk: 'kiosk', yard: 'court', court: 'court', barrier: 'barrier', cafe: 'corner', workshop: 'corner', ticket: 'corner', office: 'corner', media: 'corner', station: 'corner', business: 'corner', training: 'court', park: 'corner'}
/** each person's meeting, as a scene the host plays when he presses Use beside him (never triggered by place alone) */
export const CAST_SCENES: readonly Scene[] = CAST_BOOK.map(c => ({id: castSceneId(c.id), f: `CB:${c.id}`, from: c.from, to: c.to, at: SCENE_AT[c.at], picks: c.picks.map(q => ({id: q.id, icon: q.icon, fx: {}}))}))

/** the two neighbours' own beats (bible: Ilan before 2000, Batya after), played at home like the screenplay's scenes */
export const NEIGHBOUR_SCENES: readonly Scene[] = [
  {id: 'ilan-broadcast', f: 'CB:neighbour', from: 8, to: 21, at: 'living', matchday: true, picks: [{id: 'empty-chair', icon: 'sit', fx: {bond: ['neighbour', 1]}}, {id: 'close-window', icon: 'rail', fx: {bond: ['neighbour', 1]}}, {id: 'as-loud', icon: 'dial', fx: {}}]},
  {id: 'batya-pot', f: 'CB:batya', from: 38, to: 44, at: 'living', picks: [{id: 'empty-pot', icon: 'give', fx: {bond: ['neighbour', 1]}}, {id: 'half-truth', icon: 'hold', fx: {bond: ['neighbour', 2]}}, {id: 'recipe', icon: 'paper', fx: {bond: ['neighbour', 1], rep: 1}}]},
]

/** is he there now (the hero's age inside his window)? */
export const castHere = (c: CastEntry, age: number): boolean => age >= c.from && age <= c.to
/** what he does when you press Use beside him: the meeting once, then the gesture that remembers what you did */
export function castMeet(c: CastEntry, flags: Readonly<Record<string, unknown>>): {kind: 'scene'; scene: string} | {kind: 'gesture'; key: string} {
  const did = flags[`scene:${castSceneId(c.id)}`]
  if (typeof did !== 'string') return {kind: 'scene', scene: castSceneId(c.id)}
  // (an answer renamed since a save was made greets him as the first answer: never a missing line)
  return {kind: 'gesture', key: `hood.cb.${c.id}.stay.${c.picks.some(p => p.id === did) ? did : c.picks[0].id}`}
}
/** where you stand with him: two numbers, never one (bible: affection and trust) */
export const standing = (flags: Readonly<Record<string, unknown>>, id: string): {aff: number; trust: number} => ({aff: Number(flags[affFlag(id)] ?? 0) || 0, trust: Number(flags[trustFlag(id)] ?? 0) || 0})
/** the flags after a pick in his meeting */
export function afterPick(flags: Readonly<Record<string, string | number | boolean>>, id: string, pick: string): Record<string, string | number | boolean> {
  const c = castEntry(id), q = c?.picks.find(p => p.id === pick)
  if (!c || !q) return {...flags}
  const s = standing(flags, id)
  return {...flags, [affFlag(id)]: s.aff + q.aff, [trustFlag(id)]: s.trust + q.trust}
}

/** his name on this club: THE WORKER's on its club, the book's local name, or null (then his role) */
export function castBookName(club: string, c: CastEntry, word: (k: string) => string): string | null {
  if (!c.name) return null
  if (club === 'hapoel-tel-aviv') { const k = `hood.cast.name.${c.id}`, v = word(k); return v && v !== k ? v : c.name }
  if (c.kind === 'real') return null
  const key = `hood.cast.club.${club}.${c.id}`, v = word(key)
  return v && v !== key ? v : null
}

/** every word of the book, keyed as the scene engine and the glass read them */
export function castBookWords(): Record<string, string> {
  const out: Record<string, string> = {}
  for (const c of CAST_BOOK) {
    if (c.name) out[`hood.cast.name.${c.id}`] = c.name
    const s = `hood.scene.${castSceneId(c.id)}`
    out[`${s}.see`] = c.name && c.see.startsWith(c.name) ? `{name}${c.see.slice(c.name.length)}` : c.see; out[`${s}.kicker`] = c.name ? `{name} · ${c.role}` : cap(c.role); out[`${s}.title`] = c.title; out[`${s}.say`] = c.say
    for (const q of c.picks) { out[`${s}.${q.id}`] = q.label; out[`${s}.${q.id}.after`] = q.after; out[`hood.cb.${c.id}.stay.${q.id}`] = q.stay }
    out[`hood.cb.${c.id}.role`] = cap(c.role); out[`hood.cb.${c.id}.want`] = c.want; out[`hood.cb.${c.id}.hands`] = c.hands; out[`hood.cb.${c.id}.warms`] = c.warms; out[`hood.cb.${c.id}.cools`] = c.cools
  }
  Object.assign(out, {
    'hood.scene.ilan-broadcast.see': 'The wall to next door', 'hood.scene.ilan-broadcast.kicker': 'At home · next door', 'hood.scene.ilan-broadcast.title': 'Before the broadcast', 'hood.scene.ilan-broadcast.say': 'Next door wants a quiet Saturday — and stands at his window to read the score from the noise. He takes his watch off before he knocks on the wall.',
    'hood.scene.ilan-broadcast.empty-chair': 'Leave an empty chair for him', 'hood.scene.ilan-broadcast.empty-chair.after': 'He doesn’t come. The next evening you hear the match from his flat, very quietly.',
    'hood.scene.ilan-broadcast.close-window': 'Warn him, and close the window', 'hood.scene.ilan-broadcast.close-window.after': 'He nods on the stairs. A warning, he can live with.',
    'hood.scene.ilan-broadcast.as-loud': 'Turn it up as usual', 'hood.scene.ilan-broadcast.as-loud.after': 'Three knocks on the wall, the watch already off.',
    'hood.scene.batya-pot.see': 'Batya, at the door with a pot', 'hood.scene.batya-pot.kicker': 'At home · next door', 'hood.scene.batya-pot.title': 'Did he eat?', 'hood.scene.batya-pot.say': 'Batya calls her pots by the colour of the lid. This one is the green. “Did your father eat? Don’t lie to me.”',
    'hood.scene.batya-pot.empty-pot': 'Bring the pot back empty', 'hood.scene.batya-pot.empty-pot.after': 'She checks it like a referee. “Good. The green one comes back Thursday.”',
    'hood.scene.batya-pot.half-truth': 'Bring it half full, and tell her what really happened', 'hood.scene.batya-pot.half-truth.after': 'She sits down on the step. Then she laughs, and you both do.',
    'hood.scene.batya-pot.recipe': 'Ask for the recipe', 'hood.scene.batya-pot.recipe.after': '“So you can cook for him. Sit.” It takes an hour.',
    'hood.cb.met': 'Met', 'hood.cb.greet': 'Say hello to {name}', 'hood.cb.aff': 'Fondness {n}', 'hood.cb.trust': 'Trust {n}',
  })
  return out
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
