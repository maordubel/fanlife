/**
 * LIFE · the hood — the entry's words (`lib/life/hood/entry.ts`): who he is, the first hints, the chapter card's stamp,
 * the bridge beats that open a chapter, the previously card and the life so far. English source. No date, no score, no
 * club name and no real person: `{club}`, `{town}` and `{year}` arrive from the pack and the Fitter.
 */
export const ENTRY_WORDS: Record<string, string> = {
  // who you are
  'story.entry.who.kicker': 'Chapter one · The morning after',
  'story.entry.who.when': 'Age {age} · {year} · {town}', 'story.entry.who.where': 'Age {age} · {town}', 'story.entry.who.age': 'Age {age}',
  'story.entry.who.family': 'Dad is {dad}. Mum is {mum}. The club is {club}, and it always was.', 'story.entry.who.club': 'The club is {club}, and it always was.',
  'story.entry.who.line': 'Last night you saw it from his shoulders. This morning the ticket is still in your fist.',
  'story.entry.who.go': 'Wake up',
  // the first goal, one hint at a time
  'story.entry.call': '“{name}! Come here a second.”', 'story.entry.call.sub': 'Dad, from the front step',
  'story.entry.hint.walk.touch': 'Drag your left thumb to walk', 'story.entry.hint.walk.keys': 'Arrow keys or WASD to walk',
  'story.entry.hint.out': 'Dad is out on the front step. Through the door.', 'story.entry.hint.go': 'Follow the arrow to Dad',
  'story.entry.hint.talk.touch': 'Tap Talk', 'story.entry.hint.talk.keys': 'Press E to talk',
  'story.entry.hint.done': 'That’s it. The street is yours.',
  // the chapter card's stamp
  'story.entry.stamp.full': 'Age {age} · {year} · {town}', 'story.entry.stamp.year': 'Age {age} · {year}', 'story.entry.stamp.town': 'Age {age} · {town}', 'story.entry.stamp.age': 'Age {age}',
  'story.entry.changed': 'What changed',
  // the bridge beats: why a chapter opens (a voice, a note, the phone, the paper on the table)
  'story.entry.bridge.open-radio': 'Dad, from the living room: “{name}! Three stations, all rain. Come here.”',
  'story.entry.bridge.open-wall': 'A ball against the wall outside. Again. Somebody is counting goals out loud.',
  'story.entry.bridge.first-noise': 'Matchday. The radio on the sideboard is dead, and Dad keeps looking at it.',
  'story.entry.bridge.f01-drawer': 'Dad is on his knees by the drawer in the bedroom, swearing at it quietly.',
  'story.entry.bridge.six-short': 'A shirt has gone up in the kiosk window. You have counted your coins twice.',
  'story.entry.bridge.f02-colour': 'Mum has left a scarf on the chair by the door. It is not hers.',
  'story.entry.bridge.the-way-in': 'Two tickets on the kitchen table, under the salt. Nobody has said a word about them.',
  'story.entry.bridge.monday-colours': '{mate} at the school gate: “Monday. Everyone in colours.”',
  'story.entry.bridge.the-window': 'A crash two doors down, then the kind of quiet the whole street can hear.',
  'story.entry.bridge.f03-window': 'The kiosk has the new shirt in the window. Yours is getting short in the sleeve.',
  'story.entry.bridge.f04-round': 'Dad is lacing his shoes by the door. “Twenty minutes. Coming?”',
  'story.entry.bridge.missing-square': '{mate} has the album open on the wall. One square is still empty.',
  'story.entry.bridge.f05-after': 'The morning after, the whole school wants to know where you were.',
  'story.entry.bridge.f06-envelope': 'A new box of packets on the kiosk counter, still in its plastic.',
  'story.entry.bridge.her-seat': 'The phone in the hall. Dad has an extra shift, and the match is today.',
  'story.entry.bridge.f07-holder': 'Word at school: somebody three classrooms down has the square.',
  'story.entry.bridge.lead-the-way': 'A small child on the corner, staring at the scarves going past.',
  'story.entry.bridge.the-banner': 'An old sheet in the cupboard, and {mate} with an idea and no paint.',
  'story.entry.bridge.no-ticket': 'The paper on the table says sold out. Dad reads it twice.',
  'story.entry.bridge.the-box': 'Dad brings a box down from the top of the cupboard and blows the dust off it.',
  'story.entry.bridge.the-wall': 'The older lot are on the corner wall again. One of them nods at you.',
  'story.entry.bridge.know-in-time': 'Dad rings from work: “Whatever happens tonight, you tell me first.”',
  'story.entry.bridge.first-away': 'A coach timetable on the fridge, the dawn one circled twice.',
  'story.entry.bridge.dads-hero': 'The young lot at the kiosk are arguing about a name on the wall.',
  'story.entry.bridge.f08-table': 'A new boy in your class, in the other colours, eating alone.',
  'story.entry.bridge.too-dear': 'The price is in the paper. It is more than you have ever held.',
  'story.entry.bridge.the-end': 'Rolls of paper stacked in {mate}’s hall. Hundreds of them.',
  'story.entry.bridge.the-road': 'A list going round the corner: names for the next coach.',
  'story.entry.bridge.the-room': 'A notice on the school hall door: supporters’ meeting, everyone welcome.',
  'story.entry.bridge.the-same-step': 'Dad at the door with his scarf on: “Same step as always. This once.”',
  'story.entry.bridge.f09-place': 'Dad is already walking up. “The usual spot.”',
  'story.entry.bridge.stand-through-it': 'Dad lays two scarves on the table. “To the end tonight. All of it.”',
  'story.entry.bridge.f10-way': 'A coach with one seat left, and nobody on it knows the way.',
  'story.entry.bridge.the-only-bus': 'A letter on the table: your first job starts tomorrow.',
  'story.entry.bridge.the-steps': 'The phone, late: {mate} has not been home since last week.',
  'story.entry.bridge.f11-last': 'The last bus has gone. The bench is cold.',
  'story.entry.bridge.own-seat': 'Season cards in the kiosk window, and your own wages in your pocket.',
  'story.entry.bridge.f12-face': 'A new poster on the kiosk wall. Everyone knows more about him than you now.',
  // the bridge beat's kicker: how the chapter reached him
  'story.entry.how.dad': 'Dad', 'story.entry.how.mum': 'Mum', 'story.entry.how.mate': 'Your mate', 'story.entry.how.note': 'A note on the table', 'story.entry.how.phone': 'The phone in the hall', 'story.entry.how.paper': 'The paper', 'story.entry.how.street': 'In the street', 'story.entry.how.radio': 'The radio',
  // a life continued
  'story.entry.prev.kicker': 'Previously', 'story.entry.prev.line': '{title} · age {age}', 'story.entry.prev.now': 'Now: age {age}', 'story.entry.prev.go': 'Carry on',
  // the notebook: the life so far
  'story.entry.life.title': 'Your life so far', 'story.entry.life.none': 'Nothing yet. It starts this morning.', 'story.entry.life.age': 'Age {age}', 'story.entry.life.ground': 'At the ground', 'story.entry.life.n': '{n} chapters',
  // the room says who he is (read by the renderer as the sign's letters only)
  'story.entry.room.door': '{name}’s room',
  // the same event, met a second time (remember.ts): the scarf and the shirt are already his
  'story.mem.f02-colour.offer.scarf': '“It’s cold out. Your scarf is on the chair, where you left it.”',
  'story.mem.f03-window.offer.shirt': '“New season, new shirt in the window. Yours is short in the sleeve. It’s six. Count it.”',
}
