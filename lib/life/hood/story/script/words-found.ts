/**
 * LIFE · the hood — the words of FAMEND and FOUND.01–03 and their two acts (round 3). English source, our own short game
 * words: the screenplay's lines stay with the owner. No year, no score, no club name, no real person.
 */
type Ch = {title: string; offer: string; again: string; done: string; a: Record<string, string>; c: string; cc: Record<string, string>; z: string; zz: Record<string, string>; after: string; s?: Record<string, string>}
const ch = (id: string, w: Ch): Record<string, string> => ({
  [`story.m.${id}.title`]: w.title, [`story.m.${id}.offer`]: w.offer, [`story.m.${id}.again`]: w.again, [`story.m.${id}.done`]: w.done,
  ...Object.fromEntries(Object.entries(w.a).map(([k, v]) => [`story.m.${id}.a.${k}`, v])),
  [`story.m.${id}.c`]: w.c, ...Object.fromEntries(Object.entries(w.cc).map(([k, v]) => [`story.m.${id}.c.${k}`, v])),
  [`story.m.${id}.z`]: w.z, ...Object.fromEntries(Object.entries(w.zz).map(([k, v]) => [`story.m.${id}.z.${k}`, v])),
  [`story.m.${id}.aftermath`]: w.after,
  ...Object.fromEntries(Object.entries(w.s ?? {}).map(([k, v]) => [`story.s.${id}.${k}`, v])),
})

export const FOUND_WORDS: Record<string, string> = {
  ...ch('famend-door', {title: 'A seat for Dad', offer: '“Coat’s on. I’ll wait at the corner. Don’t forget the tickets. Don’t forget me.”', again: '“The corner. Tickets. Me.”', done: '“Ready when you are.”',
    a: {'check-twice': 'Check your pockets twice', 'travel-light': 'Travel light'},
    c: 'At the door, somebody is waiting to see you off.', cc: {'take-it': 'Take what they hand you', 'leave-it': 'Leave it with them', 'a-word': 'Just a word, and go'},
    z: 'At the corner, Dad, coat buttoned wrong.', zz: {ready: '“Ready.” Fix his button', 'one-look': 'One more look back at the house'},
    after: 'Two of you at the corner, both too early. He looks back once at the street. So do you.',
    s: {check: '“Keys. Tickets. The card. Then whatever else. Check twice.”', light: '“Light, then. Keys, tickets, the card. Nothing that rattles.”', end: '“You held the door for me once. My turn.”'}}),
  'story.m.famend-door.c.trainee': 'At the door, your trainee holds out the boots you lent: polished, even under the mud.',
  'story.m.famend-door.c.partner': 'At the door, the calendar comes off the hook: “Ring when you get there. Before the song.”',
  'story.m.famend-door.c.child': 'At the door, the little one holds out the album: “Is Grandad nervous? About you holding the tickets?”',
  'story.m.famend-door.c.alone': 'At the door, nobody. Keys. Tickets. The house is quiet, and that is all right.',
  'story.keep.door-token': 'What you were handed at the door', 'story.promise.bring-it-back': 'Bring it back with a story',
  'story.mem.famend.token': 'The thing from the door is still in your coat. You will bring it back with a story.',
  'story.mem.famend.light': 'You travelled light: keys, tickets, him.',

  ...ch('found-morning', {title: 'The hall before the signature', offer: '“{efi} says be at the hall at seven and try the floor. Then we’ll see who it belongs to.”', again: '“The hall. Seven. The floor.”', done: '“Keep the key till tomorrow. That’s when it’s useful.”',
    a: {shutters: 'Take the shutters', chairs: 'Carry the chairs in', 'trained-hand': 'Bring the helper you trained'},
    c: 'Seven, and the one who was meant to open has not come.', cc: {'a-real-yes': 'Find a real yes from somebody', 'open-it-yourself': 'Open it yourself', 'wait-for-efi': 'Wait for {efi}'},
    z: '{efi}, at the door with the key: stay to the end, or go before the relief?', zz: {'finish-and-hand-back': 'Finish, and hand back the key', 'leave-before-relief': 'Go before the relief comes'},
    after: 'The hall opened this morning because somebody said yes.',
    s: {shutters: '“Shutters first. They stick at the middle. Lift together.”', trained: '“You taught me the chairs. I can open.”', end: '“They asked if the hall is ours. I said: try the floor.”'}}),
  'story.m.found-morning.offer.hall': '“{efi} says you stack chairs better than anyone he knows. The hall, at seven.”',
  'story.m.found-morning.offer.ball': '“{efi} still talks about a kid with an orange ball at the hall door. That was you. The hall, at seven.”',
  'story.m.found-morning.offer.notice': '“You put the notice up when nobody else would. {efi} noticed. The hall, at seven.”',
  'story.miss.found-morning': 'A chair slid off the pile at the hall door.', 'story.miss.found-morning.hint': '“Four at a time. The floor will wait.”',

  ...ch('found-yeses', {title: 'Three people who said yes', offer: '“A table, three jobs and a day to register. Everyone wants the meeting. Who can open on Tuesday?”', again: '“The table. Three yeses.”', done: '“Three yeses in actual ink.”',
    a: {'the-table': 'Sit at the table and ask', 'one-by-one': 'Ask each one on their own'},
    c: 'The money. Who keeps it, and where?', cc: {'separate-cashbook': 'A separate cashbook, open to all', 'one-tin': 'One tin, one trusted hand', 'ask-the-room': 'Ask the room to decide'},
    z: 'The page is ready. Your name on it?', zz: {sign: 'Sign it', witness: 'Be a witness, not the name'},
    after: 'Names, jobs, evenings. Nobody was talked into it; everyone said yes.',
    s: {table: '“Write down who can do Tuesday. Then who can do the rest.”', cashbook: '“The book stays open. Anyone can read it. That’s the rule.”', end: '“Registration’s tomorrow. Bring a pen that works.”'}}),
  'story.mem.found.three': 'Three yeses, each on the right evening. Nobody had to be asked twice.',
  'story.mem.found.short': 'One evening stayed empty. Somebody said: I’ll come to training, don’t put me down for Tuesday.',

  ...ch('found-whistle', {title: 'The first whistle', offer: '“Training’s booked. Sixteen shirts, no more. Who tells them we’re open?”', again: '“The hall. The first session.”', done: '“They brought a ball. They knew.”',
    a: {'the-kit': 'Check the kit is the real set', 'the-team-sheet': 'Put the team sheet on the door', 'turn-the-key': 'Turn the key yourself'},
    c: 'The first lot are in. The floor is wet, and someone is standing on the centre spot.', cc: {'the-mop': 'Find the mop', 'give-the-key': 'Give the key to someone who will open every week', 'off-the-spot': 'Move him off the spot, laughing'},
    z: '{efi} holds out the whistle.', zz: {'blow-it': 'Blow it', 'hand-it-on': 'Hand it to the youngest'},
    after: 'A hall, a key, sixteen shirts and a whistle. A club, because people said yes.',
    s: {kit: '“Sixteen. Check them. A copy gets one thing wrong.”', key: '“Your key. You kept it. Open up.”', end: '“Nobody can take that signature away. Now, the mop.”'}}),
  'story.mem.found.chair': 'You kept the key and the mop. The chair is a job, every week.',
  'story.mem.found.signature': 'The key went to somebody who opens every week. Your name stays on the page.',
  'story.keep.hall-key': 'The hall key', 'story.keep.three-yeses-in-ink': 'Three yeses, in ink', 'story.keep.the-first-whistle': 'The first whistle', 'story.promise.open-tuesday': 'Open the hall on Tuesday',

  /* the two acts */
  'story.act.pocket-check.title': 'The door', 'story.act.pocket-check.goal': 'Keys, two tickets, the card', 'story.act.pocket-check.goal.fourth': 'One place left in the pocket', 'story.act.pocket-check.how': 'Drag what you need into the coat pocket. Tap a thing in the pocket to take it out.',
  'story.act.pocket-check.hint': '“Keys. Tickets. Right.”', 'story.act.pocket-check.tap': 'Next thing', 'story.act.pocket-check.meter': 'Packed', 'story.act.pocket-check.scene': 'A hall table and a coat by the door',
  'story.act.three-yeses.title': 'The table', 'story.act.three-yeses.goal': 'A yes for every job', 'story.act.three-yeses.goal.ask': 'Who is free that evening?', 'story.act.three-yeses.how': 'Drag a job to a person. They say yes only if their evening fits.',
  'story.act.three-yeses.hint': '“Look at the dots. Tuesday first.”', 'story.act.three-yeses.tap': 'Ask the right one', 'story.act.three-yeses.meter': 'Yeses', 'story.act.three-yeses.scene': 'A table with three jobs and three volunteers',
}
