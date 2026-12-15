/**
 * LIFE · the hood — SCENES: the screenplay's chapters as moments he walks into (the owner's screenplay, F01–F32). Pure.
 *
 * The hood's missions carry the arc of a life. The screenplay adds what a mission cannot: a small picture in a place he
 * already knows, at the age it belongs to, with three things his hands can do. A scene is never given to him: it is
 * THERE, in the room or on the court or at the barrier, and the glass says so in a few words when he stands by it. He
 * looks, or he walks past and it is still there next time, until he is too old for it. What he did is kept
 * (`scene:<id>`), the person it touched remembers, and nothing is ever lost by leaving one alone.
 *
 * Authored fiction: the four people of the hood, its places, no club, no date, no score, no real person. A real player
 * is only ever "a player who left".
 */
import type {GestureView} from './gesture'
import {STREET_ECHOES, STREET_SCENES, rareThisWeek} from './streetPeople'
import {CAST_SCENES, NEIGHBOUR_SCENES} from './castBook'

export type SceneAt = 'room' | 'living' | 'hall' | 'court' | 'barrier' | 'corner' | 'kiosk' | /** the swap wall in the school yard, with a double in his pocket (opened by the swap itself) */ 'wall' | /** beside the radio, the first evening the station comes in (opened by the dial itself) */ 'radio'
export type SceneEffect = {bond?: ['dad' | 'mate' | 'kiosk' | 'neighbour' | 'child', number]; rep?: number; money?: number; /** something that stays on the shelf (`streetPeople.ts`) */ keep?: string; /** a mark that stays (a mend that shows) */ flag?: [string, string | boolean]}
export type Scene = {id: string; /** the screenplay's chapter (F01–F32), or a beat of its opening ten minutes (O..), or one of its four directed scenes (S..), or the writer's own, closing a person the screenplay leaves open (N..) */ f: string; from: number; to: number; at: SceneAt; /** only while the street is walking to the ground */ matchday?: true; /** flags that must hold (the meeting before, an eye for a shirt) */ needs?: string[]; /** a street event: there only in its own weeks (`streetPeople.rareThisWeek`) */ rare?: true; picks: {id: string; icon: GestureView['picks'][number]['icon']; fx: SceneEffect}[]}

const p = (id: string, icon: Scene['picks'][number]['icon'], fx: SceneEffect = {}) => ({id, icon, fx})
export const SCENES: readonly Scene[] = [
  // the screenplay's opening (0:45): Mum asks whether the neighbours can hear ours as well. What he does with the radio decides who hears first.
  // (it is opened by the dial the first evening the station comes in, at whatever age that is; its years here only place its echo)
  {id: 'who-hears', f: 'O03', from: 6, to: 6, at: 'radio', picks: [p('lower', 'dial', {bond: ['dad', 1]}), p('window', 'rail', {bond: ['neighbour', 1], rep: 1}), p('chairs', 'sit', {bond: ['dad', 1], rep: 1})]},
  // the opening (5:00): the street begins to move one way, and somebody has dropped what he was carrying. Whoever he stops for will show him a way in.
  {id: 'what-fell', f: 'O06', from: 6, to: 8, at: 'corner', matchday: true, picks: [p('gather', 'paper', {bond: ['neighbour', 1], rep: 1}), p('with-mate', 'coat', {bond: ['mate', 1]}), p('home', 'hold', {bond: ['dad', 1]})]},
  // "three chairs": a night watched at home. A chair may be put out for somebody who has not said he will come, and there is a knock during the match.
  {id: 'the-knock', f: 'S03', from: 20, to: 29, at: 'living', matchday: true, picks: [p('third-chair', 'sit', {bond: ['neighbour', 1]}), p('get-up', 'coat', {bond: ['mate', 1]}), p('stay', 'hold', {bond: ['dad', 1]})]},
  {id: 'the-drawer', f: 'F01', from: 7, to: 8, at: 'living', picks: [p('ask', 'hold', {bond: ['dad', 1]}), p('slide', 'paper', {rep: 1}), p('leave', 'rail')]},
  {id: 'the-mirror', f: 'F02', from: 7, to: 9, at: 'room', picks: [p('tie-hers', 'knot', {bond: ['neighbour', 1]}), p('go', 'coat', {bond: ['mate', 1]}), p('her-end', 'hold', {bond: ['neighbour', 1], rep: 1})]},
  {id: 'one-more-round', f: 'F04', from: 9, to: 11, at: 'court', picks: [p('pass-last', 'give', {bond: ['mate', 1]}), p('take-it', 'cloth', {rep: 1}), p('bread', 'paper', {bond: ['kiosk', 1]})]},
  {id: 'the-table', f: 'F08', from: 14, to: 16, at: 'living', picks: [p('his-chair', 'sit', {bond: ['dad', 1]}), p('window', 'rail', {bond: ['mate', 1]}), p('as-it-is', 'paper')]},
  {id: 'my-place', f: 'F09', from: 16, to: 18, at: 'barrier', picks: [p('cross', 'coat', {bond: ['mate', 2]}), p('stay', 'hold', {bond: ['dad', 1]}), p('between', 'rail', {bond: ['dad', 1], rep: 1})]},
  {id: 'the-face', f: 'F12', from: 20, to: 23, at: 'room', picks: [p('down', 'paper'), p('turn', 'knot', {rep: 1}), p('leave', 'rail', {bond: ['dad', 1]})]},
  {id: 'the-last-box', f: 'F14', from: 24, to: 27, at: 'hall', picks: [p('radio', 'dial', {bond: ['dad', 1]}), p('shirt', 'cloth', {rep: 1}), p('next-door', 'give', {bond: ['neighbour', 2]})]},
  {id: 'almost', f: 'F17', from: 28, to: 31, at: 'barrier', picks: [p('help-fold', 'cloth', {bond: ['mate', 1]}), p('stay', 'rail', {rep: 1}), p('make-room', 'sit', {bond: ['mate', 2]})]},
  {id: 'the-photograph', f: 'F20', from: 34, to: 37, at: 'corner', picks: [p('swap', 'give', {bond: ['neighbour', 1]}), p('a-chair', 'sit', {bond: ['mate', 1]}), p('as-it-is', 'paper')]},
  {id: 'not-kept', f: 'F23', from: 40, to: 43, at: 'barrier', picks: [p('beside', 'hold', {rep: 1}), p('sightline', 'give', {rep: 2}), p('elsewhere', 'coat', {bond: ['mate', 1]})]},
  {id: 'three-way', f: 'F07', from: 10, to: 13, at: 'wall', picks: [p('now', 'give', {rep: 1}), p('him-first', 'hold', {bond: ['mate', 1]}), p('keep', 'paper')]},
  {id: 'the-day-after', f: 'F05', from: 10, to: 11, at: 'corner', picks: [p('his-shutter', 'cloth', {bond: ['mate', 1]}), p('a-drawing', 'paper', {bond: ['mate', 1], rep: 1}), p('keep-it', 'hold')]},
  {id: 'first-money', f: 'F13', from: 21, to: 23, at: 'kiosk', picks: [p('the-ticket', 'paper', {rep: 1}), p('the-meal', 'sit', {bond: ['neighbour', 2]}), p('half-each', 'give', {bond: ['kiosk', 1]})]},
  {id: 'the-diary', f: 'F18', from: 30, to: 33, at: 'living', picks: [p('move-mine', 'paper', {bond: ['child', 1]}), p('ask', 'hold', {bond: ['neighbour', 1]}), p('stay-in', 'sit', {bond: ['child', 2]})]},
  {id: 'the-shelf', f: 'F19', from: 32, to: 35, at: 'room', picks: [p('say-it', 'dial', {rep: 1}), p('lend-it', 'give', {bond: ['mate', 2]}), p('wear-it', 'cloth', {rep: 1})]},
  {id: 'here-it-was', f: 'F21', from: 36, to: 39, at: 'kiosk', picks: [p('the-mark', 'knot', {bond: ['mate', 1]}), p('ask-inside', 'hold', {bond: ['kiosk', 1]}), p('walk-round', 'coat', {rep: 1})]},
  {id: 'what-is-left', f: 'F22', from: 38, to: 41, at: 'hall', picks: [p('the-stub', 'paper', {bond: ['dad', 1]}), p('the-letter', 'knot', {bond: ['mate', 1]}), p('the-drawing', 'give', {bond: ['child', 1]})]},
  {id: 'one-evening', f: 'F26', from: 46, to: 48, at: 'corner', picks: [p('the-key', 'give', {bond: ['mate', 2]}), p('the-chairs', 'sit', {bond: ['neighbour', 1]}), p('alone', 'rail', {rep: 1})]},
  {id: 'plain-saturday', f: 'F25', from: 44, to: 48, at: 'court', picks: [p('last-first', 'give', {bond: ['mate', 1], rep: 1}), p('in-goal', 'hold', {bond: ['child', 1]}), p('the-bench', 'sit', {bond: ['neighbour', 1]})]},
  {id: 'the-window-shirt', f: 'F03', from: 9, to: 9, at: 'kiosk', picks: [p('a-shift', 'cloth', {bond: ['kiosk', 1]}), p('dads', 'coat', {bond: ['dad', 1]}), p('at-home', 'give', {rep: 1})]},
  {id: 'first-envelope', f: 'F06', from: 10, to: 12, at: 'kiosk', picks: [p('paste', 'paper'), p('beside-him', 'give', {bond: ['mate', 1], rep: 1}), p('pocket', 'hold')]},
  {id: 'the-way-back', f: 'F10', from: 19, to: 20, at: 'barrier', picks: [p('the-stall', 'rail', {rep: 1}), p('ask-mate', 'give', {bond: ['mate', 1]}), p('wait', 'hold', {bond: ['dad', 1]})]},
  {id: 'last-one-gone', f: 'F11', from: 19, to: 21, at: 'corner', picks: [p('walk-him', 'coat', {bond: ['mate', 2]}), p('squeeze-in', 'sit'), p('call-home', 'dial', {bond: ['dad', 1]})]},
  {id: 'counted-on', f: 'F15', from: 25, to: 27, at: 'kiosk', picks: [p('keep-word', 'hold', {bond: ['kiosk', 2]}), p('swap', 'give', {bond: ['mate', 1]}), p('ask-off', 'paper')]},
  {id: 'out-of-town', f: 'F16', from: 27, to: 29, at: 'corner', picks: [p('pin-it', 'knot', {bond: ['mate', 1]}), p('gather', 'coat', {rep: 1}), p('stay-contact', 'dial', {bond: ['neighbour', 1]})]},
  {id: 'from-home', f: 'F24', from: 42, to: 44, at: 'hall', picks: [p('open', 'paper', {bond: ['dad', 1]}), p('answer', 'dial', {bond: ['mate', 1]}), p('same-hour', 'sit', {bond: ['mate', 2]})]},
  {id: 'who-waits', f: 'F27', from: 46, to: 48, at: 'barrier', picks: [p('the-gate', 'coat', {rep: 1}), p('go-down', 'hold', {bond: ['dad', 2]}), p('wait-here', 'rail', {bond: ['dad', 1]})]},
  // F28–F31 are written for fifty to sixty; the hood's life ends at forty-eight, so they are there in its last years (F32 is the way home, gesture.ts)
  // the neighbour's last scene (the writer's pass): the kiosk gets its shutters, the mate his step, she gets her balcony
  {id: 'the-balcony', f: 'N01', from: 43, to: 45, at: 'corner', picks: [p('wave', 'rail', {bond: ['neighbour', 1]}), p('go-up', 'hold', {bond: ['neighbour', 2]}), p('leave-it', 'dial', {rep: 1})]},
  {id: 'someone-elses-first', f: 'F28', from: 45, to: 48, at: 'kiosk', picks: [p('let-him-lead', 'give', {bond: ['child', 2], rep: 1}), p('the-short-way', 'coat', {bond: ['child', 1]}), p('his-pace', 'hold', {bond: ['child', 1]})]},
  {id: 'the-open-page', f: 'F29', from: 45, to: 48, at: 'room', picks: [p('tell-it', 'dial', {rep: 1}), p('write-partly', 'paper', {rep: 1}), p('leave-it', 'give', {bond: ['child', 1]})]},
  {id: 'who-holds-them', f: 'F30', from: 45, to: 48, at: 'hall', picks: [p('in-his-hand', 'give', {bond: ['mate', 2]}), p('go-together', 'coat', {bond: ['mate', 1]}), p('your-place', 'sit', {bond: ['neighbour', 1]})]},
  {id: 'the-evening-chosen', f: 'F31', from: 45, to: 48, at: 'living', picks: [p('the-one-unseen', 'coat', {bond: ['mate', 2]}), p('the-one-always', 'sit', {bond: ['dad', 1], rep: 1}), p('both-doors', 'knot', {bond: ['neighbour', 1]})]},
]

/** the street's people and events (`streetPeople.ts`) are scenes too: after the screenplay's, so none of those moves */
export const ALL_SCENES: readonly Scene[] = [...SCENES, ...STREET_SCENES, ...NEIGHBOUR_SCENES]
export const sceneFlag = (id: string) => `scene:${id}`
/** the scene that is there for him now, where he stands (the first by age that he has not looked at), or null */
export function sceneAt(o: {age: number; at: readonly SceneAt[]; flags: Readonly<Record<string, unknown>>; /** a chapter is open: its own steps come first */ busy: boolean; matchday?: boolean; /** the week he is living (a rare event is there in its own weeks only) */ week?: number}): Scene | null {
  if (o.busy) return null
  return ALL_SCENES.find(s => o.age >= s.from && o.age <= s.to && o.at.includes(s.at) && (!s.matchday || !!o.matchday) && !o.flags[sceneFlag(s.id)] && (s.needs ?? []).every(f => !!o.flags[f]) && (!s.rare || rareThisWeek(s.id, o.week ?? 0))) ?? null
}
export const sceneView = (s: Scene): GestureView => ({id: 'scene', kickerKey: `hood.scene.${s.id}.kicker`, titleKey: `hood.scene.${s.id}.title`, sayKey: `hood.scene.${s.id}.say`, picks: s.picks.map(q => ({id: q.id, key: `hood.scene.${s.id}.${q.id}`, icon: q.icon}))})
/** (the cast book's meetings are played from beside the person, never by the place: castBook.ts → castMeet) */
export const sceneById = (id: string): Scene | null => ALL_SCENES.find(s => s.id === id) ?? CAST_SCENES.find(s => s.id === id) ?? null
/** every key a scene needs words for */
export const sceneKeys = (s: Scene): string[] => [`hood.scene.${s.id}.see`, `hood.scene.${s.id}.kicker`, `hood.scene.${s.id}.title`, `hood.scene.${s.id}.say`, ...s.picks.flatMap(q => [`hood.scene.${s.id}.${q.id}`, `hood.scene.${s.id}.${q.id}.after`])]

/**
 * ECHOES (the screenplay's second column: "the echo in later chapters"). What his hands did comes back, once, in a
 * place, when he is older: somebody looks for him at the gate, somebody has brought another chair. An echo is a line
 * said in the street; it asks nothing. `flag` is what was kept and `is` the gesture that earns it; `from` the age it
 * can first come back at.
 */
export type Echo = {id: string; flag: string; is: string; from: number; at: SceneAt}
export const ECHOES: readonly Echo[] = [
  {id: 'her-knot', flag: sceneFlag('the-mirror'), is: 'tie-hers', from: 10, at: 'barrier'},
  {id: 'crooked-knot', flag: sceneFlag('the-mirror'), is: 'go', from: 16, at: 'corner'},
  {id: 'at-the-wall', flag: sceneFlag('one-more-round'), is: 'pass-last', from: 12, at: 'court'},
  {id: 'return-game', flag: sceneFlag('one-more-round'), is: 'take-it', from: 12, at: 'court'},
  {id: 'another-chair', flag: sceneFlag('the-table'), is: 'window', from: 17, at: 'living'},
  {id: 'who-waited', flag: sceneFlag('my-place'), is: 'cross', from: 19, at: 'barrier'},
  {id: 'pale-square', flag: sceneFlag('the-face'), is: 'down', from: 30, at: 'room'},
  {id: 'folded-cloth', flag: sceneFlag('almost'), is: 'help-fold', from: 32, at: 'corner'},
  {id: 'kept-the-end', flag: 'longway', is: 'walk', from: 13, at: 'barrier'},
  {id: 'his-hand-again', flag: sceneFlag('the-drawer'), is: 'ask', from: 12, at: 'living'},
  {id: 'a-note-at-yours', flag: sceneFlag('the-day-after'), is: 'a-drawing', from: 13, at: 'hall'},
  {id: 'a-night-of-watching', flag: sceneFlag('first-money'), is: 'the-meal', from: 25, at: 'corner'},
  {id: 'lent-and-back', flag: sceneFlag('the-shelf'), is: 'lend-it', from: 37, at: 'corner'},
  {id: 'next-doors-shelf', flag: sceneFlag('the-last-box'), is: 'next-door', from: 29, at: 'hall'},
  {id: 'he-can-see', flag: sceneFlag('not-kept'), is: 'sightline', from: 44, at: 'barrier'},
  {id: 'a-ticket-back', flag: 'paper-to-mate', is: 'yes', from: 12, at: 'kiosk'},
  {id: 'three-chairs', flag: sceneFlag('the-knock'), is: 'third-chair', from: 30, at: 'living'},
  {id: 'a-way-in', flag: sceneFlag('what-fell'), is: 'gather', from: 9, at: 'barrier'},
  {id: 'through-the-wall', flag: sceneFlag('who-hears'), is: 'window', from: 7, at: 'hall'},
  {id: 'folded-sleeves', flag: sceneFlag('the-window-shirt'), is: 'dads', from: 10, at: 'barrier'},
  {id: 'who-has-yours', flag: sceneFlag('first-envelope'), is: 'beside-him', from: 13, at: 'court'},
  {id: 'on-his-map', flag: sceneFlag('the-way-back'), is: 'the-stall', from: 22, at: 'corner'},
  {id: 'the-change', flag: sceneFlag('last-one-gone'), is: 'walk-him', from: 22, at: 'kiosk'},
  {id: 'a-shift-back', flag: sceneFlag('counted-on'), is: 'keep-word', from: 28, at: 'kiosk'},
  {id: 'the-guide', flag: sceneFlag('out-of-town'), is: 'pin-it', from: 30, at: 'barrier'},
  {id: 'knows-your-voice', flag: sceneFlag('from-home'), is: 'answer', from: 45, at: 'corner'},
  // the writer's pass: the scenes that promised a return and had none (a scene of the last years, open to forty-eight, has no later)
  {id: 'the-hung-photo', flag: sceneFlag('the-photograph'), is: 'a-chair', from: 38, at: 'corner'},
  {id: 'next-door-hour', flag: sceneFlag('the-diary'), is: 'ask', from: 34, at: 'living'},
  {id: 'under-the-paint', flag: sceneFlag('here-it-was'), is: 'the-mark', from: 40, at: 'kiosk'},
  {id: 'how-it-finished', flag: sceneFlag('almost'), is: 'make-room', from: 32, at: 'barrier'},
  {id: 'a-reason-back', flag: sceneFlag('the-last-box'), is: 'radio', from: 28, at: 'hall'},
  {id: 'the-mend', flag: sceneFlag('the-shelf'), is: 'wear-it', from: 36, at: 'kiosk'},
]
export const echoFlag = (id: string) => `echo:${id}`
/** the echo that comes back to him here, now (never while a chapter is open, never twice), or null */
export function echoAt(o: {age: number; at: readonly SceneAt[]; flags: Readonly<Record<string, unknown>>; busy: boolean}): Echo | null {
  if (o.busy) return null
  return [...ECHOES, ...STREET_ECHOES].find(e => o.flags[e.flag] === e.is && o.age >= e.from && o.at.includes(e.at) && !o.flags[echoFlag(e.id)]) ?? null
}

/** F07, the three-way swap: what each gesture does with the double (album.ts) — `now` pastes a man he misses today;
 * `him-first` gives the double away and is owed one (the next swap is free, whenever he comes); `keep` changes nothing */
export const OWED_FLAG = 'album:owed'
