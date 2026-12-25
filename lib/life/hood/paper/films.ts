/**
 * LIFE · the hood — THE 27 TRANSITIONS of the approved script (docs/life/direction/universal, the lines "גשר"), as films on
 * paper. Each belongs to the age it carries him INTO, in the order of the life. The full direction of each (why it cuts there,
 * the light, the sound, what is left out) is scripts/life/paper/direction.ts, printed to docs/life/direction/transitions.md.
 *
 * What a paper film may show: things any childhood, any crew, any house has. Never a match, a result, a real person or a
 * night; and a thing a life may not have (a ring, a child) only when this life has it (`if`, `needs`).
 * Coordinates are units: the picture is 390 across and about 700 safe, 0,0 is the middle of the beat, the line lies low.
 */
import type {Art, Look} from '../keepArt'
import type {Beat, Drawn, Move, Paper, Thing} from './engine'

type O = Partial<Pick<Thing, 'r' | 'in' | 'how' | 'run' | 'turns' | 'move' | 'out' | 'if' | 'unless'>>
const art = (look: Look, x: number, y: number, w: number, o: O & {v?: string; n?: number; wear?: Art['wear']} = {}): Thing => { const {v, n, wear, ...rest} = o; return {k: 'art', art: {look, ...(v ? {v} : {}), ...(n ? {n} : {}), ...(wear ? {wear} : {})}, x, y, w, ...rest} }
const print = (src: Extract<Thing, {k: 'print'}>['src'], x: number, y: number, w: number, r = -3, o: O = {}): Thing => ({k: 'print', src, x, y, w, r, ...o})
const cut = (src: Extract<Thing, {k: 'cut'}>['src'], x: number, y: number, w: number, o: O = {}): Thing => ({k: 'cut', src, x, y, w, ...o})
const d = (kind: Drawn, x: number, y: number, w: number, o: O & {n?: number; v?: string} = {}): Thing => ({k: 'drawn', d: kind, x, y, w, ...o})
/** the typed strip: low in the picture, one short line */
const say = (key: string, at = 0.55, y = 232, x = 0, r = -1.4): Thing => ({k: 'say', key, x, y, w: 344, r, in: at})
/** a hand's own writing, on a paper that is in the picture */
const pen = (key: string, x: number, y: number, w: number, at: number, r = -4): Thing => ({k: 'pen', key, x, y, w, r, in: at})
const roll = (x0: number, x1: number, t0: number, t1: number, turns: number, y = 0): readonly Move[] => [[t0, {x: x0}], [t1, {x: x1, r: turns * 360, y}]]
const beat = (dur: number, things: readonly Thing[], o: Omit<Beat, 'dur' | 'things'> = {}): Beat => ({dur, things, ...o})

export const PAPERS = {
  /** 1 · his father's empty hand, then his own with a coin in it, and the first errand */
  bread: {to: 6, cold: true, beats: [
    beat(2.3, [print('home-radio', 0, -196, 372, 3), cut('hand', 44, 96, 218, {r: -4}), art('coin', 50, 60, 84, {in: 0.9, how: 'down', r: 12})], {z: 1.08, push: 0.09, cues: [[1.15, 'coin']]}),
    beat(2.6, [cut('leaf', 0, -40, 372, {r: -2}), pen('film.paper.bread.1', 0, -44, 270, 0.6), art('coin', 122, 92, 80, {r: 200, in: 0.45, how: 'left'})], {go: {x: 430, y: 40}, z: 1.02, cues: [[0.45, 'page'], [1.0, 'coin']]}),
  ]},
  /** 3 · the orange ball of the hall rolls out of one year and is a coin by the time it stops, one short */
  'one-short': {to: 7, beats: [
    beat(2.9, [print('hall', 0, -96, 372, -2), cut('basketball', -150, 60, 128, {move: roll(-150, 330, 0.5, 2.1, 1.6, 72)}), say('film.paper.one-short.1', 0.5)], {z: 1, cues: [[0.55, 'bounce'], [0.95, 'bounce'], [1.3, 'bounce']]}),
    beat(3.3, [d('road', 0, 96, 520), art('coin', -210, 46, 104, {move: [[0.2, {x: -170}], [1.25, {x: 34, r: 560, y: 46}]]}), d('ink', 142, 46, 92, {in: 1.45, v: 'gap', how: 'fade'}), art('packet', 86, -128, 220, {r: 5}), say('film.paper.one-short.2', 1.2)], {go: {x: 520, y: 30}, cues: [[1.2, 'coin']]}),
  ]},
  /** 5 · the last lightning is a flash on the calendar; the paper is folded and the question asked */
  'take-me': {to: 8, beats: [
    beat(2.2, [d('calendar', 0, -40, 300, {in: 0.55, run: 1.4, n: 24, r: 2}), d('rain', 0, -40, 420, {run: 2.2})], {z: 1, wash: [{at: 0.35, dur: 0.35, kind: 'flash', a: 0.85}, {at: 0.85, dur: 0.3, kind: 'flash', a: 0.5}], cues: [[0.4, 'crew-drum'], [0.9, 'page'], [1.4, 'page']]}),
    beat(3.0, [cut('newspaper', 0, -70, 330, {r: -5, move: [[1.2, {r: 3, s: 0.9}]]}), say('film.paper.take-me.1', 0.35, 176, -14, -2), say('film.paper.take-me.2', 1.5, 246, 26, 1.6)], {go: {x: 460, y: 80}, cues: [[1.0, 'page'], [1.5, 'tick']]}),
    beat(2.0, [cut('child-hand', 0, -30, 330, {in: 0.1, how: 'up', r: 1})], {go: {x: 420, y: 60}, push: 0.1, cues: [[0.5, 'kick'], [1.0, 'kick']]}),
  ]},
  /** 6 · the newspaper's flash: a boy on two shoulders comes up in the tray, and lies on every desk by Monday */
  press: {to: 9, beats: [
    beat(2.3, [d('rail', 0, -206, 480), art('photo', 0, -56, 340, {v: 'crowd', r: -2, in: 0.35, how: 'fade'}), d('press', 0, -56, 340, {in: 0.5, run: 1.3, r: -2})], {z: 1.04, wash: [{at: 0.2, dur: 0.45, kind: 'flash', a: 1}], cues: [[0.2, 'flash'], [1.3, 'keep']]}),
    beat(3.1, [print('classroom', 0, -118, 372, 2), art('photo', -74, 66, 176, {v: 'crowd', in: 0.5, how: 'drop', r: -8}), art('photo', 92, 44, 150, {v: 'crowd', in: 0.85, how: 'drop', r: 9}), art('photo', 26, 116, 164, {v: 'crowd', in: 1.2, how: 'drop', r: 2}), say('film.paper.press.1', 0.75, 240)], {go: {x: 470, y: 40}, cues: [[0.5, 'page'], [0.85, 'page'], [1.2, 'page'], [1.7, 'schoolbell']]}),
  ]},
  /** 2 · one run through the seasons: the same road, the shoes a size up at every step */
  'one-run': {to: 10, beats: [
    beat(1.7, [d('road', 200, 70, 900), art('shoes', 0, 10, 150, {r: -7, in: 0.35, how: 'drop'}), d('lamp', 118, -196, 130, {v: 'sun'})], {z: 1.1, cues: [[0.4, 'kick']]}),
    beat(2.0, [d('road', 200, 70, 900), art('shoes', 0, 2, 190, {r: 5, in: 0.3, how: 'drop'}), d('rain', 0, -110, 420, {run: 1.5}), d('puddle', 20, 84, 260, {in: 0.42, run: 0.7}), say('film.paper.one-run.1', 0.2)], {go: {x: 400, y: 0}, z: 1.02, cues: [[0.35, 'kick'], [0.42, 'paint-dip']]}),
    beat(2.5, [d('road', 200, 70, 900), art('shoes', 0, -10, 238, {r: -4, in: 0.3, how: 'drop'}), say('film.paper.one-run.2', 0.5)], {go: {x: 400, y: 0}, z: 0.98, cues: [[0.35, 'kick']]}),
  ]},
  /** 4 · the torn shirt under the lamp: the needle goes through, the light fails, the thunder is first */
  mended: {to: 11, beats: [
    beat(3.0, [d('lamp', 0, -236, 300), cut('shirt', 0, 12, 350, {r: -3}), d('thread', 14, 40, 150, {in: 0.7, run: 1.7}), say('film.paper.mended.1', 0.5)], {z: 1.06, push: 0.12, wash: [{at: 2.25, dur: 0.16, kind: 'dark', a: 0.75}, {at: 2.55, dur: 0.45, kind: 'dark', a: 0.85, hold: true}], cues: [[0.8, 'tick'], [1.3, 'tick'], [1.8, 'tick'], [2.25, 'click'], [2.6, 'crew-drum']]}),
    beat(2.5, [print('room', 0, -120, 360, -3), cut('transistor', -20, 62, 260, {r: -4}), d('pulse', 86, -58, 130, {in: 0.3, run: 1.4, v: 'static'}), say('film.paper.mended.2', 0.55, 236)], {go: {x: 420, y: 120}, wash: [{at: 0, dur: 0.6, kind: 'dark', a: 0.55}], cues: [[0.5, 'static']]}),
  ]},
  /** 7 · one room in one take: the height on the door frame, a poster, a voice that breaks; one radio is two by the end */
  'one-room': {to: 12, beats: [
    beat(2.1, [print('room', 0, -40, 380, 0), d('jamb', -128, -30, 116, {in: 0.4, run: 1.4, n: 4})], {z: 1.04, cues: [[0.6, 'tick'], [1.0, 'tick'], [1.4, 'tick']]}),
    beat(2.5, [art('poster', 0, -56, 300, {in: 0.3, how: 'drop', r: -4}), say('film.paper.one-room.1', 0.45)], {go: {x: 370, y: -20}, cues: [[0.35, 'page']]}),
    beat(2.6, [cut('transistor', -84, -130, 210, {r: -5}), cut('boombox', 52, 66, 260, {r: 4, in: 0.65, how: 'right'}), d('pulse', 84, -190, 130, {in: 0.3, run: 1.7, v: 'static'}), say('film.paper.one-room.2', 0.6)], {go: {x: 400, y: 30}, cues: [[0.3, 'radio'], [0.95, 'static']]}),
  ]},
  /** 8 · the drum of the party is somebody knocking: a classroom, an exam, and under the desk a note */
  'today-note': {to: 13, beats: [
    beat(1.7, [cut('bigdrum', 0, -20, 320, {in: 0, how: 'set', move: [[0.5, {s: 1.05}], [0.62, {s: 1}], [0.9, {s: 1.05}], [1.02, {s: 1}]]}), d('tone', 0, -20, 360, {in: 0.42, run: 0.9, turns: 2})], {z: 1.05, cues: [[0.5, 'crew-drum'], [0.9, 'crew-drum'], [1.3, 'crew-drum']]}),
    beat(2.8, [print('classroom', 0, -70, 384, -2), d('door', 60, 0, 190, {in: 0.2, run: 1.0, turns: 3}), say('film.paper.today-note.1', 0.35)], {go: {x: 430, y: 20}, cues: [[0.35, 'door'], [0.65, 'door']]}),
    beat(2.2, [art('paper', 0, -50, 330, {v: 'page', r: 4}), cut('leaf', 26, 70, 260, {r: -8, in: 0.4, how: 'up'}), pen('film.paper.today-note.2', 26, 66, 190, 0.85, -10)], {go: {x: 380, y: 130}, z: 1.12, cues: [[0.45, 'page'], [1.0, 'tick']]}),
  ]},
  /** 9 · a drawer closes on one year and opens on an envelope with everybody's money in it */
  treasurer: {to: 14, beats: [
    beat(2.8, [d('drawer', 0, -20, 370, {in: 0.6, run: 0.7, v: 'shut'}), say('film.paper.treasurer.1', 0.35)], {z: 1.02, cues: [[1.1, 'door', 'seen']]}),
    beat(3.1, [d('drawer', 0, -20, 370, {in: 0.2, run: 0.8, v: 'open'}), cut('envelope', 0, -56, 268, {in: 0.85, how: 'up', r: -5}), art('coin', -92, 58, 70, {in: 1.15, how: 'down', r: 30}), art('coin', 84, 74, 62, {in: 1.35, how: 'down', r: -20}), art('coin', 16, 92, 58, {in: 1.55, how: 'down', r: 80}), say('film.paper.treasurer.2', 0.9)], {go: {x: 0, y: 560}, z: 1.05, cues: [[0.35, 'door', 'seen'], [1.2, 'coin'], [1.4, 'coin'], [1.6, 'coin']]}),
  ]},
  /** 10 · the microphone at the front of the bus; every bus further away, the voice lower */
  'bus-mic': {to: 15, beats: [
    beat(2.8, [print('team-bus', 0, -110, 384, 2), art('mic', 40, 52, 210, {in: 0.35, how: 'up', r: -8}), d('tone', -44, -4, 150, {in: 0.7, run: 1.2, turns: 2}), say('film.paper.bus-mic.1', 0.5)], {cues: [[0.2, 'bus'], [0.8, 'sing', 'seen']]}),
    beat(2.8, [art('map', 0, -92, 350, {v: 'road', r: -3}), cut('bus-seat', 0, 52, 290, {in: 0.35, how: 'up', r: -2}), say('film.paper.bus-mic.2', 0.55)], {go: {x: 500, y: 0}, cues: [[0.45, 'keep'], [2.0, 'whistle']]}),
  ]},
  /** 12 · the line goes dead and the dead tone is a horn: a helmet not yet closed, and it is now or not at all */
  'its-now': {to: 18, beats: [
    beat(2.5, [d('handset', 0, -70, 240, {in: 0.1, run: 2, turns: 2}), d('pulse', 0, 96, 330, {in: 0.3, run: 1.6, v: 'tone'}), say('film.paper.its-now.1', 0.45)], {z: 1.03, cues: [[0.4, 'tick'], [0.8, 'tick'], [1.2, 'tick']]}),
    beat(2.9, [d('road', 120, 90, 800), d('beam', -60, -60, 460, {in: 0.2, run: 0.5}), d('helmet', 40, -30, 230, {in: 0.45, how: 'left', r: -6}), say('film.paper.its-now.2', 0.65)], {go: {x: 560, y: 0}, wash: [{at: 0.15, dur: 0.4, kind: 'flash', a: 0.55}], cues: [[0.15, 'moto-horn'], [0.6, 'car']]}),
  ]},
  /** 11 · a plaster cast fills with names, season on season, and is cut; under it a platform before six, and a bag */
  platform: {to: 19, beats: [
    beat(2.7, [d('plaster', 0, -40, 360, {in: 0.4, run: 1.5, n: 9, r: -4}), say('film.paper.platform.1', 0.5)], {z: 1.05, cues: [[0.5, 'sticker'], [0.9, 'sticker'], [1.25, 'sticker'], [1.6, 'sticker'], [2.1, 'ticket-tear', 'seen']]}),
    beat(3.1, [print('bus', 0, -134, 372, -3), d('clock', -112, 32, 118, {in: 0, run: 1, v: 'dawn'}), cut('kitbag', 58, 84, 270, {in: 0.5, how: 'down'}), cut('scarf', 96, 34, 120, {in: 0.85, how: 'drop', r: 14, if: 'scarf'}), say('film.paper.platform.2', 0.8, 240)], {go: {x: 440, y: 140}, cues: [[0.7, 'keep'], [1.5, 'bus']]}),
  ]},
  /** 13 · a screw drops into the slipper by the bed; a boy ties his laces, and unties them, because of last time */
  laces: {to: 20, beats: [
    beat(2.0, [print('room', 0, -96, 372, 3), d('screw', 10, -230, 54, {in: 0.1, move: [[0.85, {y: 78, r: 740}]]}), d('slipper', 6, 104, 230, {r: -6})], {z: 1.02, cues: [[0.86, 'gear-fine']]}),
    beat(3.8, [art('shoes', 0, -20, 330, {r: -2}), d('laces', 0, -86, 150, {in: 0.5, run: 1.9}), say('film.paper.laces.1', 0.45, 196, -12), say('film.paper.laces.2', 1.75, 262, 20, 1.4)], {go: {x: 420, y: 60}, z: 1.06, cues: [[0.6, 'tick'], [1.6, 'tick']]}),
  ]},
  /** 16 · the screwdriver falls, rings, and is the stamp in a passport; tickets for the whole row */
  'whole-row': {to: 21, beats: [
    beat(2.8, [d('screw', -20, -250, 90, {in: 0.05, v: 'driver', move: [[0.7, {y: -30, r: 380}]], out: 0.72}), cut('passport', 0, 0, 250, {r: -5}), d('ink', -26, -24, 128, {in: 0.72, how: 'stamp', r: -14}), d('ink', 40, 66, 112, {in: 1.1, how: 'stamp', r: 18, v: 'square'}), say('film.paper.whole-row.1', 0.75, 236)], {z: 1.05, cues: [[0.72, 'stamp'], [1.1, 'stamp']]}),
    beat(2.9, [print('airport', 0, -110, 380, 2), cut('ticket', -78, 66, 200, {in: 0.35, how: 'drop', r: -10}), cut('ticket', 0, 40, 200, {in: 0.55, how: 'drop', r: 2}), cut('ticket', 78, 76, 200, {in: 0.75, how: 'drop', r: 16}), say('film.paper.whole-row.2', 0.7, 236)], {go: {x: 470, y: 50}, cues: [[0.4, 'card-flick'], [0.6, 'card-flick'], [0.8, 'card-flick']]}),
  ]},
  /** 15 · "after the season", he says, and a whole season goes by inside the silence, the receiver still in the hand */
  'after-the-season': {to: 22, beats: [
    beat(2.5, [d('handset', 0, -60, 260, {in: 0, run: 2.4, turns: 0.4}), say('film.paper.after-the-season.1', 0.4)], {z: 1.02, push: 0.1, cues: [[0.3, 'hush']]}),
    beat(3.0, [d('calendar', 0, -60, 310, {in: 0.2, run: 2.1, n: 35, v: 'leaves'}), d('handset', 128, 100, 130, {in: 0, run: 3, turns: 0.4, r: 24}), say('film.paper.after-the-season.2', 0.9)], {go: {x: 420, y: 40}, cues: [[0.4, 'page'], [0.8, 'page'], [1.2, 'page'], [1.6, 'page'], [2.0, 'page']]}),
  ]},
  /** 14 · wet clothes drip on the kitchen floor, and the drip is rain on the tin roof of the place he works */
  'tin-roof': {to: 23, beats: [
    beat(2.5, [print('kitchen', 0, -130, 372, -3), d('rail', 0, -178, 420), cut('shirt', -60, -78, 190, {r: 2}), d('drip', -58, 58, 60, {in: 0.2, run: 0.6, turns: 3}), d('puddle', -56, 126, 190, {in: 0.6, run: 1.4}), say('film.paper.tin-roof.1', 0.45)], {z: 1.05, cues: [[0.5, 'tick'], [1.1, 'tick'], [1.7, 'tick']]}),
    beat(2.8, [print('store', 0, -56, 384, 2), d('roof', 0, -208, 460), d('rain', 0, -270, 440, {run: 2.8}), art('bucket', 84, 92, 150, {in: 0.4, how: 'drop'}), d('drip', 86, 22, 50, {in: 0.6, run: 0.45, turns: 4}), say('film.paper.tin-roof.2', 0.5)], {go: {x: 0, y: 640}, z: 1, cues: [[0.4, 'paint-roll'], [0.9, 'tick'], [1.4, 'tick'], [1.9, 'tick']]}),
  ]},
  /** 17 · a measure runs out along the floor, the numbers are years, and it stops against a small box */
  'small-box': {to: 25, beats: [
    beat(2.6, [print('hall', 0, -110, 384, -2), d('measure', 60, 70, 620, {in: 0.35, run: 1.7}), say('film.paper.small-box.1', 0.5)], {z: 1.02, cues: [[0.4, 'paint-roll'], [1.2, 'paint-roll'], [2.0, 'click']]}),
    beat(3.2, [d('measure', -300, 70, 360, {in: 0, run: 0.01}), d('giftbox', 20, -10, 250, {in: 0.75, run: 0.7}), art('rings', 20, -46, 130, {in: 1.25, how: 'fade', if: 'love'}), art('ticket', 20, -48, 170, {v: 'match', in: 1.25, how: 'fade', r: -6, unless: 'love', n: 2}), say('film.paper.small-box.2', 0.9)], {go: {x: 560, y: 0}, z: 1.12, push: 0.12, cues: [[0.8, 'click'], [1.3, 'reveal']]}),
  ]},
  /** 18 · the old key goes into the new lock and does not turn; nights and nights, and it breaks before dawn */
  'new-lock': {to: 28, beats: [
    beat(2.9, [d('lock', 60, -30, 260), art('key', -120, -26, 210, {v: 'plain', move: [[0.55, {x: -44}], [0.85, {r: 7}], [1.0, {r: 0}], [1.2, {r: 8}], [1.35, {r: 0}]]}), say('film.paper.new-lock.1', 0.4)], {z: 1.05, cues: [[0.5, 'gear-slow'], [0.85, 'click'], [1.2, 'click']]}),
    beat(3.2, [d('calendar', 0, -110, 250, {in: 0.1, run: 1.5, n: 30, v: 'nights'}), d('clock', 0, 64, 150, {in: 0.2, run: 1.6, turns: 4, v: 'nights'}), say('film.paper.new-lock.2', 1.1)], {go: {x: 440, y: 40}, wash: [{at: 0, dur: 2.4, kind: 'dark', a: 0.35}], cues: [[0.4, 'tick'], [0.7, 'tick'], [1.0, 'tick'], [1.3, 'tick'], [1.85, 'clang']]}),
  ]},
  /** 19 · the dust comes down, and it is chalk: a line on the ground, another one, and somebody has brought a ball. No music */
  chalk: {to: 29, silent: true, beats: [
    beat(2.6, [d('dust', 0, -60, 460, {in: 0, run: 2.5}), say('film.paper.chalk.1', 0.7)], {z: 0.96, push: 0.03}),
    beat(3.2, [d('road', 0, 40, 620, {v: 'court'}), d('chalkline', -20, 20, 420, {in: 0.35, run: 0.9}), d('chalkline', 60, -90, 300, {in: 1.2, run: 0.7, v: 'arc'}), cut('basketball', -330, 100, 96, {move: roll(-330, 84, 1.7, 2.75, 1.4, 84)}), say('film.paper.chalk.2', 0.95)], {go: {x: 430, y: 90}, z: 1, cues: [[0.4, 'paint-roll'], [1.2, 'paint-roll'], [2.1, 'bounce'], [2.5, 'bounce']]}),
  ]},
  /** 22 · how to fold a paper in four, on a napkin; the napkin is a picture on the fridge, beside a diary with no empty row */
  napkin: {to: 31, beats: [
    beat(2.9, [art('paper', 0, -40, 330, {v: 'napkin'}), d('folds', 0, -40, 220, {in: 0.4, run: 1.5}), say('film.paper.napkin.1', 0.5)], {z: 1.05, cues: [[0.6, 'tick'], [1.0, 'tick'], [1.4, 'page']]}),
    beat(3.1, [print('home', 0, -130, 380, -2), d('scan', -56, 26, 210, {in: 0.45, how: 'drop', r: -5}), art('paper', 108, 40, 170, {v: 'fixtures', r: 6}), say('film.paper.napkin.2', 1.0, 236)], {go: {x: 430, y: 40}, z: 1.04, push: 0.12, cues: [[0.5, 'click'], [1.0, 'heart'], [1.8, 'heart']]}),
  ]},
  /** 20 · the telephone: "a bit tired, that's all". The lights of a ground go out, and the engine will not start */
  tired: {to: 32, beats: [
    beat(2.6, [cut('phone99', 0, -50, 210, {r: 6}), say('film.paper.tired.1', 0.5)], {z: 1.06, push: 0.08, cues: [[0.25, 'phone-text']]}),
    beat(1.7, [d('windows', 0, -40, 380, {in: 0.35, run: 1.1, v: 'floodlights'})], {go: {x: 420, y: -20}, wash: [{at: 0.5, dur: 1.2, kind: 'dark', a: 0.6, hold: true}], cues: [[0.4, 'clang'], [0.75, 'clang'], [1.1, 'clang']]}),
    beat(3.0, [cut('keys', 0, -40, 290, {move: [[0.5, {r: 16}], [0.8, {r: 0}], [1.1, {r: 18}], [1.4, {r: 0}]]}), d('tone', 0, -40, 300, {in: 0.5, run: 1, turns: 2}), say('film.paper.tired.2', 0.6)], {go: {x: 400, y: 90}, wash: [{at: 0, dur: 0.7, kind: 'dark', a: 0.5}], cues: [[0.5, 'gear-slow'], [1.1, 'gear-slow']]}),
  ]},
  /** 21 · the blue light of a telephone is the blue light of a room at night: the same quiet, his ticket under the cushion */
  'blue-light': {to: 33, beats: [
    beat(2.7, [cut('phone10', 0, -60, 210, {r: 6}), d('pulse', 0, 112, 320, {in: 0.3, run: 1.7, v: 'beep'}), say('film.paper.blue-light.1', 0.45)], {z: 1.04, wash: [{at: 0, dur: 2.7, kind: 'blue', a: 0.55, hold: true}], cues: [[0.5, 'tick'], [1.1, 'tick'], [1.7, 'tick']]}),
    beat(3.4, [cut('tv80', 0, -96, 330, {r: -2}), d('pulse', 0, -92, 190, {in: 0.1, run: 2, v: 'beep'}), cut('ticket', 30, 118, 190, {in: 1.15, how: 'right', r: -9}), say('film.paper.blue-light.2', 0.8, 236)], {go: {x: 420, y: 30}, push: 0.1, wash: [{at: 0, dur: 2.4, kind: 'blue', a: 0.5}], cues: [[0.5, 'tick'], [1.1, 'tick'], [1.25, 'page'], [1.7, 'tick']]}),
  ]},
  /** 23 · a child grows between the two posts of a door, a pencil line at a time, and the windows of the street go out */
  'pencil-door': {to: 38, beats: [
    beat(3.0, [print('home', 0, -80, 384, 1), d('jamb', 0, -30, 210, {in: 0.4, run: 2.0, n: 7, v: 'two'}), say('film.paper.pencil-door.1', 0.5)], {z: 1.02, push: 0.1, cues: [[0.6, 'tick'], [0.95, 'tick'], [1.3, 'tick'], [1.65, 'tick'], [2.0, 'tick']]}),
    beat(2.9, [d('windows', 0, -80, 384, {in: 0.3, run: 1.6}), cut('transistor', 0, 110, 190, {}), say('film.paper.pencil-door.2', 0.6, 240)], {go: {x: 440, y: 60}, wash: [{at: 0.4, dur: 2.5, kind: 'dark', a: 0.45, hold: true}], cues: [[0.3, 'static'], [0.8, 'click'], [1.2, 'click'], [1.6, 'click']]}),
  ]},
  /** 25 · the clock in the living room, ten minutes slow: he sets it, and sets it, and the two of them change places on the wall */
  'ten-slow': {to: 40, beats: [
    beat(2.9, [d('clock', 0, -60, 290, {in: 0.3, run: 2.1, turns: 3, v: 'set'}), say('film.paper.ten-slow.1', 0.4)], {z: 1.02, push: 0.08, cues: [[0.4, 'gear-fine'], [1.1, 'gear-fine'], [1.8, 'gear-fine']]}),
    beat(2.9, [cut('old', -86, -30, 190, {r: -2, move: [[2.4, {s: 0.93}]]}), cut('walk', 86, -30, 176, {in: 0.5, how: 'up', r: 2, move: [[0.96, {s: 1}], [2.4, {s: 1.1}]]}), say('film.paper.ten-slow.2', 0.7, 236)], {go: {x: 440, y: 40}, cues: [[0.6, 'kick'], [1.2, 'tick'], [1.7, 'tick']]}),
  ]},
  /** 24 · the last coin in the bucket rolls out, up a kerb, and stops at a shoe; he kneels, a double knot */
  'double-knot': {to: 43, beats: [
    beat(2.7, [art('bucket', -40, -50, 270, {move: [[0.5, {r: 0}], [1.0, {r: 62, x: -70, y: -20}]]}), art('coin', 40, 20, 74, {in: 0.9, how: 'fade', move: [[1.0, {x: 60, y: 44}], [2.2, {x: 320, y: 96, r: 700}]]}), d('road', 120, 130, 760), say('film.paper.double-knot.1', 0.5)], {z: 1.02, cues: [[0.9, 'coin'], [1.5, 'coin']]}),
    beat(2.9, [print('bootlaces', 0, -70, 384, 2), art('coin', -230, 118, 74, {move: [[0.8, {x: -112, y: 112, r: 420}]]}), say('film.paper.double-knot.2', 0.8)], {go: {x: 520, y: 20}, z: 1.08, push: 0.1, cues: [[0.8, 'coin'], [1.2, 'tick'], [1.8, 'tick'], [2.2, 'murmur']]}),
  ]},
  /** 26 · his old passport and his new one: the same face, more stamps, and a night path in a city they cannot say */
  'two-passports': {to: 48, beats: [
    beat(2.7, [cut('passport', -44, -30, 220, {r: -10}), cut('passport', 40, 6, 232, {r: 5, in: 0.55, how: 'drop'}), d('ink', 14, -36, 104, {in: 1.1, how: 'stamp', r: -10}), d('ink', 74, 30, 96, {in: 1.4, how: 'stamp', r: 16, v: 'square'}), d('ink', 6, 74, 92, {in: 1.7, how: 'stamp', r: 4}), say('film.paper.two-passports.1', 0.5, 240)], {z: 1.02, cues: [[0.6, 'page'], [1.1, 'stamp'], [1.4, 'stamp'], [1.7, 'stamp']]}),
    beat(3.1, [art('map', 0, -90, 376, {r: -2}), d('chalkline', 0, -110, 250, {in: 0.4, run: 1.5, v: 'path'}), cut('hug', 40, 60, 176, {in: 0.6, how: 'up', r: 2}), say('film.paper.two-passports.2', 0.8)], {go: {x: 450, y: 60}, wash: [{at: 0, dur: 3.1, kind: 'dark', a: 0.38, hold: true}], cues: [[0.5, 'after']]}),
  ]},
  /** 27 · a big palm, a small palm in it. Black. Two people breathing. "Hold tight." */
  'hold-tight': {to: 60, beats: [
    beat(2.8, [cut('hand', -10, -30, 300, {r: -5}), cut('hand', 24, 20, 170, {r: 8, in: 0.9, how: 'up'})], {z: 1.06, push: 0.16, cues: [[1.3, 'heart']]}),
    beat(3.0, [say('film.paper.hold-tight.1', 0.9, 0)], {go: {x: 0, y: 470}, z: 1.1, wash: [{at: 0, dur: 2.95, kind: 'black', a: 0.94}], cues: [[0.3, 'heart'], [1.2, 'heart'], [2.1, 'heart']]}),
  ]},
} as const satisfies Record<string, Paper>

export type PaperId = keyof typeof PAPERS
export const PAPER_IDS = Object.keys(PAPERS) as PaperId[]
export const paperOf = (id: PaperId): Paper => PAPERS[id]
/** what a life must hold for its film to be true of it: a child on the way, a child; the rest is every life's own */
const NEEDS: Partial<Record<PaperId, (has: (what: 'expecting' | 'child') => boolean) => boolean>> = {
  napkin: has => has('expecting') || has('child'), 'pencil-door': has => has('child') || has('expecting'), 'ten-slow': has => has('child') || has('expecting'), 'double-knot': has => has('child') || has('expecting'), 'two-passports': has => has('child') || has('expecting'),
}
/** the film that carries this life into this age, or null (the crane over the street is its age jump then) */
export const paperFor = (to: number, has: (what: 'expecting' | 'child') => boolean = () => true): PaperId | null => PAPER_IDS.find(id => !paperOf(id).cold && paperOf(id).to === to && (NEEDS[id]?.(has) ?? true)) ?? null
/** every word a film puts on the paper */
export const paperWords = (id: PaperId): string[] => paperOf(id).beats.flatMap(b => b.things.flatMap(t => (t.k === 'say' || t.k === 'pen' ? [t.key] : [])))
