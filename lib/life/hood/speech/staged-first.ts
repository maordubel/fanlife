/**
 * LIFE · the hood — THE FIRST MINUTES, DIRECTED (owner, 25.12.2026: "meetings with characters, scripted and directed, a full
 * experience … the opening more inviting, flowing, rhythmic and sweeping, with a hook in several places"; rule life-first-minutes).
 *
 * The street's first eight meetings: the wall, the dead radio, the loaf, the voice on the dial, the big boy's left side, the shirt in
 * the window, the drawer and the scarf on the chair. Each one opens on somebody busy with something of his own, is played face to face in short beats, and its last beat
 * leaves a question that the NEXT chapter answers (`HOOKS`). The script's nodes, choices and effects are untouched.
 */
import type {Beat} from './speech'
import type {Answer} from './staged'

const b = (who: string, key: string, o: Partial<Beat> = {}): Beat => ({who, key: `sp.${key}`, ...o})

export const FIRST: Readonly<Record<string, readonly Beat[]>> = {
  /* the wall (OPEN.04): one short, and he is the one */
  'story.m.open-wall.offer': [b('mate', 'wall.1', {as: 'shout', mood: 'laugh', gesture: 'wave'}), b('hero', 'wall.2', {shot: 'close'}), b('mate', 'wall.3', {mood: 'smile', gesture: 'point', shot: 'two'})],
  'story.s.open-wall.pass': [b('mate', 'wall.pass.1', {mood: 'warm', gesture: 'point'}), b('hero', 'wall.pass.2', {}), b('mate', 'wall.pass.3', {as: 'whisper', mood: 'smile', gesture: 'nod'})],
  'story.s.open-wall.shoot': [b('mate', 'wall.shoot.1', {as: 'whisper', mood: 'neutral', gesture: 'point'}), b('hero', 'wall.shoot.2', {}), b('mate', 'wall.shoot.3', {mood: 'smile'})],
  /* turns that are seen before they are asked (turns.ts) */
  'story.m.the-wall.c': [b('n', 'note.turn.1', {as: 'aside'}), b('n', 'note.turn.2', {as: 'aside'})],
  'story.m.monday-colours.c': [b('n', 'stare.turn.1', {as: 'aside'}), b('n', 'stare.turn.2', {as: 'aside'})],
  'story.m.lead-the-way.c': [b('n', 'small.turn.1', {as: 'aside'}), b('n', 'small.turn.2', {as: 'aside'})],
  'story.m.know-in-time.c': [b('n', 'two.turn.1', {as: 'aside'}), b('n', 'two.turn.2', {as: 'aside'}), b('n', 'two.turn.3', {as: 'aside'})],
  'story.m.the-window.c': [b('n', 'window.turn.1', {as: 'aside'}), b('n', 'window.turn.2', {as: 'aside'})],
  'story.m.no-ticket.c': [b('n', 'stub.turn.1', {as: 'aside'}), b('n', 'stub.turn.2', {as: 'aside'})],
  'story.m.open-wall.c': [b('n', 'wall.turn.1', {as: 'aside'}), b('n', 'wall.turn.2', {as: 'aside'}), b('n', 'wall.turn.3', {as: 'aside', shot: 'close'})],
  // the hook: whose scarf is that
  'story.s.open-wall.end': [b('mate', 'wall.end.1', {mood: 'laugh', gesture: 'shoulder'}), b('hero', 'wall.end.2', {shot: 'close'}), b('mate', 'wall.end.3', {mood: 'proud', gesture: 'nod', shot: 'two'}), b('mate', 'wall.end.4', {as: 'whisper', mood: 'worried', gesture: 'point'})],

  /* the first noise (S1E1), the middle of his first day: the radio is dead, and Dad does not go without his scarf */
  'story.m.first-noise.offer': [b('dad', 'noise.1', {as: 'shout', mood: 'worried', gesture: 'shrug', prop: 'radio'}), b('hero', 'noise.2', {}), b('dad', 'noise.3', {mood: 'worried', gesture: 'nod'}), b('hero', 'noise.4', {as: 'whisper', shot: 'close'}), b('dad', 'noise.5', {mood: 'neutral', gesture: 'point', shot: 'two'}), b('dad', 'noise.6', {mood: 'warm', gesture: 'shoulder'})],
  'story.s.first-noise.mate': [b('mate', 'noise.mate.1', {as: 'shout', mood: 'proud', gesture: 'cheer'}), b('hero', 'noise.mate.2', {}), b('mate', 'noise.mate.3', {mood: 'smile', gesture: 'give', prop: 'scarf'}), b('mate', 'noise.mate.4', {mood: 'proud', gesture: 'scarfOn', shot: 'close'})],
  // the hook: something in the kiosk's window is his size
  'story.s.first-noise.kiosk': [b('kiosk', 'noise.kiosk.1', {mood: 'neutral', gesture: 'nod'}), b('kiosk', 'noise.kiosk.2', {as: 'whisper', mood: 'warm'}), b('hero', 'noise.kiosk.3', {shot: 'close'}), b('kiosk', 'noise.kiosk.4', {mood: 'laugh', gesture: 'wave', shot: 'two'})],
  'story.s.first-noise.neighbour': [b('neighbour', 'noise.next.1', {mood: 'proud', gesture: 'nod'}), b('hero', 'noise.next.2', {}), b('neighbour', 'noise.next.3', {mood: 'smile', gesture: 'open'}), b('neighbour', 'noise.next.4', {mood: 'laugh', gesture: 'cheer'})],
  'story.m.first-noise.c': [b('n', 'noise.turn.1', {as: 'aside'}), b('n', 'noise.turn.2', {as: 'aside', shot: 'close'})],
  'story.s.first-noise.dad': [b('hero', 'noise.dad.1', {}), b('dad', 'noise.dad.2', {mood: 'warm'}), b('hero', 'noise.dad.3', {shot: 'close'}), b('dad', 'noise.dad.4', {as: 'whisper', mood: 'worried', gesture: 'nod', shot: 'two'})],

  /* the shirt in the window (S1E2): he has been caught counting */
  'story.m.six-short.offer': [b('kiosk', 'six.1', {mood: 'warm', gesture: 'point'}), b('hero', 'six.2', {shot: 'close'}), b('kiosk', 'six.3', {mood: 'neutral', gesture: 'open', shot: 'two', prop: 'coin'}), b('hero', 'six.4', {}), b('kiosk', 'six.5', {as: 'whisper', mood: 'smile', gesture: 'nod'})],
  'story.s.six-short.kiosk': [b('kiosk', 'six.done.1', {mood: 'surprised', gesture: 'nod'}), b('kiosk', 'six.done.2', {mood: 'smile', gesture: 'give', prop: 'coin'})],
  'story.s.six-short.neighbour': [b('neighbour', 'six.car.1', {mood: 'surprised', gesture: 'shrug'}), b('hero', 'six.car.2', {}), b('neighbour', 'six.car.3', {mood: 'laugh', gesture: 'point'})],
  'story.s.six-short.neighbour.paid': [b('neighbour', 'six.paid.1', {mood: 'surprised', gesture: 'open'}), b('hero', 'six.paid.2', {}), b('neighbour', 'six.paid.3', {mood: 'laugh', gesture: 'give', prop: 'coin'})],
  'story.m.six-short.c': [b('n', 'six.turn.1', {as: 'aside'}), b('n', 'six.turn.2', {as: 'aside', shot: 'close'})],
  // the hook: there is something in a drawer at home
  // two small errands that were only told what to do: each opens on what is missing first (30.12.2026)
  'story.m.old-photo.offer': [b('them', 'old-photo.offer.1', {mood: 'smile'}), b('hero', 'old-photo.offer.2', {}), b('them', 'old-photo.offer.3', {mood: 'warm', gesture: 'point'}), b('them', 'old-photo.offer.4', {as: 'whisper', mood: 'smile', gesture: 'nod', shot: 'two'})],
  'story.m.lost-ball.offer': [b('them', 'lost-ball.offer.1', {mood: 'worried', gesture: 'open'}), b('hero', 'lost-ball.offer.2', {}), b('them', 'lost-ball.offer.3', {mood: 'neutral', gesture: 'point'}), b('them', 'lost-ball.offer.4', {mood: 'worried', shot: 'two'})],
  'story.s.six-short.shirt': [b('kiosk', 'six.shirt.1', {mood: 'proud'}), b('hero', 'six.shirt.2', {shot: 'close'}), b('kiosk', 'six.shirt.3', {mood: 'smile', gesture: 'ruffle', shot: 'two'}), b('kiosk', 'six.shirt.4', {as: 'whisper', mood: 'smile', gesture: 'nod'})],

  /* the drawer (F01): it will not open, and he will not say why he wants it to */
  'story.m.f01-drawer.offer': [b('dad', 'drawer.1', {mood: 'worried', gesture: 'shrug'}), b('hero', 'drawer.2', {}), b('dad', 'drawer.3', {as: 'whisper', mood: 'smile', gesture: 'open'})],
  'story.s.f01-drawer.pull': [b('dad', 'drawer.pull.1', {mood: 'neutral', gesture: 'nod'}), b('hero', 'drawer.pull.2', {cut: true}), b('dad', 'drawer.pull.3', {as: 'shout', over: true, mood: 'laugh'})],
  'story.s.f01-drawer.spoon': [b('dad', 'drawer.spoon.1', {mood: 'surprised', gesture: 'shrug'}), b('hero', 'drawer.spoon.2', {}), b('dad', 'drawer.spoon.3', {mood: 'laugh', gesture: 'ruffle'})],
  'story.m.f01-drawer.c': [b('n', 'drawer.turn.1', {as: 'aside'}), b('n', 'drawer.turn.2', {as: 'aside', shot: 'close'})],
  'story.s.f01-drawer.end': [b('dad', 'drawer.end.1', {as: 'whisper', mood: 'warm'}), b('hero', 'drawer.end.2', {shot: 'close'}), b('dad', 'drawer.end.3', {as: 'whisper', mood: 'smile', gesture: 'shoulder', shot: 'two'})],

  /* the scarf on the chair (F02): nobody tells him anything */
  'story.m.f02-colour.offer': [b('dad', 'chair.1', {mood: 'neutral'}), b('hero', 'chair.2', {}), b('dad', 'chair.3', {mood: 'warm', gesture: 'point'}), b('dad', 'chair.4', {mood: 'smile', gesture: 'shrug'})],
  'story.s.f02-colour.carry': [b('mate', 'chair.carry.1', {mood: 'surprised', gesture: 'point'}), b('hero', 'chair.carry.2', {}), b('mate', 'chair.carry.3', {mood: 'smile', gesture: 'nod'})],
  'story.s.f02-colour.leave': [b('mate', 'chair.leave.1', {mood: 'surprised', gesture: 'open'}), b('hero', 'chair.leave.2', {}), b('mate', 'chair.leave.3', {mood: 'laugh', gesture: 'shrug'})],

  /* the loaf (chapter 2): straight there, straight back, and they are on the fence again */
  'story.m.half-a-loaf.offer': [b('them', 'loaf.1', {mood: 'warm', gesture: 'give', prop: 'coin'}), b('hero', 'loaf.2', {cut: true}), b('them', 'loaf.3', {over: true, mood: 'neutral', gesture: 'point'}), b('them', 'loaf.4', {as: 'whisper', mood: 'worried', gesture: 'nod'})],
  'story.s.half-a-loaf.yards': [b('mate', 'loaf.yards.1', {as: 'whisper', mood: 'worried', gesture: 'point', prop: 'ball'}), b('hero', 'loaf.yards.2', {shot: 'close'}), b('mate', 'loaf.yards.3', {as: 'shout', mood: 'laugh', shot: 'two'})],
  'story.s.half-a-loaf.road': [b('mate', 'loaf.road.1', {mood: 'smile', gesture: 'point'}), b('hero', 'loaf.road.2', {shot: 'close'}), b('mate', 'loaf.road.3', {mood: 'laugh', gesture: 'shrug', shot: 'two'})],
  /* the voice on the dial (M01): the football is at the very end of the news, and then the set is Mum's */
  'story.m.m01-frequency.offer': [b('dad', 'freq.1', {as: 'whisper', mood: 'worried', gesture: 'nod', prop: 'radio'}), b('hero', 'freq.2', {}), b('dad', 'freq.3', {as: 'whisper', mood: 'smile', gesture: 'point'}), b('dad', 'freq.4', {as: 'whisper', mood: 'worried', gesture: 'shrug'})],
  'story.s.m01-frequency.dial': [b('dad', 'freq.dial.1', {as: 'whisper', mood: 'worried', gesture: 'open'}), b('hero', 'freq.dial.2', {shot: 'close'}), b('dad', 'freq.dial.3', {as: 'whisper', mood: 'surprised', shot: 'two'})],
  'story.s.m01-frequency.window': [b('dad', 'freq.window.1', {mood: 'neutral', gesture: 'point'}), b('hero', 'freq.window.2', {}), b('dad', 'freq.window.3', {as: 'whisper', mood: 'worried', gesture: 'nod'})],
  'story.s.m01-frequency.yard': [b('mate', 'freq.yard.1', {as: 'shout', mood: 'laugh', gesture: 'wave'}), b('hero', 'freq.yard.2', {shot: 'close'}), b('mate', 'freq.yard.3', {mood: 'laugh', gesture: 'point', shot: 'two'})],
  'story.s.m01-frequency.end': [b('dad', 'freq.end.1', {as: 'whisper', mood: 'smile', gesture: 'nod'}), b('hero', 'freq.end.2', {}), b('dad', 'freq.end.3', {as: 'whisper', mood: 'surprised', gesture: 'point', shot: 'two'})],
  /* one down in the yard (M02): everybody knows who scored, and nobody knows how to stop him */
  'story.m.m02-left-foot.offer': [b('mate', 'left.1', {as: 'shout', mood: 'worried', gesture: 'wave'}), b('hero', 'left.2', {}), b('mate', 'left.3', {mood: 'worried', gesture: 'point'}), b('mate', 'left.4', {as: 'whisper', mood: 'smile', gesture: 'nod', shot: 'close'})],
  'story.s.m02-left-foot.thread': [b('mate', 'left.thread.1', {as: 'whisper', mood: 'worried', gesture: 'nod'}), b('hero', 'left.thread.2', {cut: true}), b('mate', 'left.thread.3', {as: 'shout', over: true, mood: 'laugh', gesture: 'point'})],
  'story.s.m02-left-foot.shoot': [b('mate', 'left.shoot.1', {as: 'whisper', mood: 'neutral', gesture: 'point'}), b('hero', 'left.shoot.2', {shot: 'close'}), b('mate', 'left.shoot.3', {mood: 'laugh', shot: 'two'})],
  'story.s.m02-left-foot.end': [b('mate', 'left.end.1', {mood: 'surprised', gesture: 'point'}), b('hero', 'left.end.2', {shot: 'close'}), b('mate', 'left.end.3', {mood: 'laugh', gesture: 'shoulder', shot: 'two'})],
  /* the news (M01), and who has come to hear them; the knot on the stairs (M06) */
  'story.m.m01-frequency.c': [b('n', 'freq.turn.1', {as: 'aside'}), b('n', 'freq.turn.2', {as: 'aside', shot: 'close'})],
  'story.m.m06-double-knot.c': [b('n', 'knot.turn.1', {as: 'aside'}), b('n', 'knot.turn.2', {as: 'aside', shot: 'close'})],
  'story.m.f02-colour.c': [b('mate', 'chair.turn.1', {mood: 'smile', gesture: 'point', shot: 'close'})],
  /* the big one again (M02), and a boy who shows him where */
  'story.m.m02-left-foot.c': [b('n', 'left.turn.1', {as: 'aside'}), b('n', 'left.turn.2', {as: 'aside', shot: 'close'})],
  'story.m.half-a-loaf.c': [b('n', 'loaf.turn.1', {as: 'aside'}), b('n', 'loaf.turn.2', {as: 'aside', shot: 'close'})],
}

export const FIRST_ANSWERS: Readonly<Record<string, Answer>> = {
  'story.m.open-wall.a.pass': {key: 'sp.wall.a.pass', reply: [b('mate', 'wall.a.pass.r', {mood: 'surprised', gesture: 'shrug'})]},
  'story.m.open-wall.a.shoot': {key: 'sp.wall.a.shoot', reply: [b('mate', 'wall.a.shoot.r', {mood: 'laugh'})]},
  'story.m.open-wall.a.watch': {key: 'sp.wall.a.watch', reply: [b('mate', 'wall.a.watch.r', {as: 'whisper', mood: 'worried', gesture: 'point'})]},
  'story.m.first-noise.a.kiosk-first': {key: 'sp.noise.a.kiosk', reply: [b('dad', 'noise.a.kiosk.r', {mood: 'proud', gesture: 'thumb'})]},
  'story.m.first-noise.a.scarf-first': {key: 'sp.noise.a.scarf', reply: [b('dad', 'noise.a.scarf.r', {mood: 'laugh', gesture: 'ruffle'})]},
  'story.m.first-noise.a.next-door': {key: 'sp.noise.a.next', reply: [b('dad', 'noise.a.next.r', {as: 'whisper', mood: 'worried', gesture: 'point'})]},
  'story.m.six-short.a.crates': {key: 'sp.six.a.crates', reply: [b('kiosk', 'six.a.crates.r', {as: 'whisper', mood: 'smile', gesture: 'point'})]},
  'story.m.six-short.a.car': {key: 'sp.six.a.car', reply: [b('kiosk', 'six.a.car.r', {mood: 'laugh', gesture: 'shrug'})]},
  'story.m.six-short.a.bottles': {key: 'sp.six.a.bottles', reply: [b('kiosk', 'six.a.bottles.r', {mood: 'smile', gesture: 'thumb'})]},
  'story.m.f01-drawer.a.pull': {key: 'sp.drawer.a.pull', act: 'give'},
  'story.m.f01-drawer.a.spoon': {key: 'sp.drawer.a.spoon', reply: [b('dad', 'drawer.a.spoon.r', {mood: 'worried', gesture: 'nod'})]},
  'story.m.f01-drawer.a.play': {key: 'sp.drawer.a.play', reply: [b('dad', 'drawer.a.play.r', {mood: 'smile', gesture: 'thumb'})]},
  'story.m.f02-colour.a.wear': {key: 'sp.chair.a.wear', reply: [b('dad', 'chair.a.wear.r', {mood: 'proud'})]},
  'story.m.f02-colour.a.carry': {key: 'sp.chair.a.carry', reply: [b('dad', 'chair.a.carry.r', {mood: 'warm', gesture: 'nod'})]},
  'story.m.f02-colour.a.leave': {key: 'sp.chair.a.leave', reply: [b('dad', 'chair.a.leave.r', {mood: 'smile', gesture: 'shrug'})]},
  'story.m.m01-frequency.a.dial': {key: 'sp.freq.a.dial', reply: [b('dad', 'freq.a.dial.r', {as: 'whisper', mood: 'worried', gesture: 'nod'})]},
  'story.m.m01-frequency.a.window': {key: 'sp.freq.a.window', reply: [b('dad', 'freq.a.window.r', {mood: 'worried', gesture: 'point'})]},
  'story.m.m01-frequency.a.yard': {key: 'sp.freq.a.yard', reply: [b('dad', 'freq.a.yard.r', {mood: 'smile', gesture: 'wave'})]},
  'story.m.m02-left-foot.a.thread': {key: 'sp.left.a.thread', reply: [b('mate', 'left.a.thread.r', {mood: 'proud', gesture: 'thumb'})]},
  'story.m.m02-left-foot.a.shoot': {key: 'sp.left.a.shoot', reply: [b('mate', 'left.a.shoot.r', {mood: 'surprised', gesture: 'shrug'})]},
  'story.m.m02-left-foot.a.wall': {key: 'sp.left.a.wall', reply: [b('mate', 'left.a.wall.r', {mood: 'worried', gesture: 'nod'})]},
  'story.m.half-a-loaf.a.the-yards': {key: 'sp.loaf.a.yards'},
  'story.m.half-a-loaf.a.the-road': {key: 'sp.loaf.a.road', reply: [b('them', 'loaf.a.road.r', {mood: 'worried', gesture: 'shrug'})]},
}

/** what each meeting leaves open, and the chapter that answers it: the last word said → the first word of the next */
export const HOOKS: Readonly<Record<string, string>> = {
  'sp.wall.end.4': 'half-a-loaf', 'sp.noise.kiosk.4': 'six-short', 'sp.six.shirt.4': 'f01-drawer', 'sp.drawer.end.3': 'f02-colour', 'sp.loaf.4': 'half-a-loaf',
}
