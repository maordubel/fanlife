/**
 * LIFE · CINEMA — every act (the mini-games) belongs to one of five families, and each family enters and leaves like
 * a cut of its own film (owner, 15.12.2026: "the arrival at a mini-game as a cinematic experience while playing").
 *
 *  · run     — Trainspotting: a speed ramp, the music slammed in, a freeze frame with one line when it is over
 *  · find    — City of God: a freeze on the thing to find, a fast zoom, slow motion on the find
 *  · hands   — Forrest Gump: a close-up and quiet, the object held up at the end
 *  · voice   — the stand opening up, the song coming in, a roar cut to silence at the end
 *  · record  — The Last Dance: an archive frame (a date stamp, a film edge), the other side's reaction at the end
 *
 * Pure data. The cut never waits on anything and never takes the controls: it plays over the act's first and last
 * moments (pointer events pass through it).
 */
import {plugAct, PLUGS} from '../acts3d/plugs'

export type Family = 'run' | 'find' | 'hands' | 'voice' | 'record'
export const FAMILIES: readonly Family[] = ['run', 'find', 'hands', 'voice', 'record']

const BY_ACT: Readonly<Record<string, Family>> = {
  // run
  'last-bus': 'run', 'platform-run': 'run', 'raid-slip': 'run', 'dads-pace': 'run', 'concourse-walk': 'run', 'four-journeys': 'run',
  'penalty-wall': 'run', 'tile-flick': 'run', 'first-touch': 'run', 'dust-trials': 'run', 'combo-two': 'run', 'street-football': 'run', 'ball-back': 'run', toss: 'run', rally: 'run', caps: 'run', moves: 'run', 'dads-hand': 'run', 'drive-dad': 'run', ride: 'run', hand: 'run', 'hold-result': 'run', mark: 'run', 'bus-fare': 'run', 'alley-run': 'run', 'storeroom-raid': 'run', 'convoy-ride': 'run', sneak: 'run', convoy: 'run', run: 'run', kick: 'run',
  'roof-run': 'run', roof: 'run',
  // find
  'coin-count': 'find', 'programme-hunt': 'find', 'lost-child': 'find', 'lost-scarf': 'find', 'find-my-people': 'find', 'spot-the-shirt': 'find',
  'gate-flare': 'find', 'kit-detective': 'find', 'shirt-memory': 'find', 'pocket-check': 'find', 'who-was-there': 'find', 'four-sightlines': 'find',
  // hands
  'drawer-pull': 'hands', 'packet-open': 'hands', 'cuff-roll': 'hands', 'keepsake-give': 'hands', 'shirt-rescue': 'hands', 'sticker-triangle': 'hands',
  'crest-kit': 'hands', 'banner-crew': 'hands', 'tifo-mosaic': 'hands', 'print-room': 'hands', 'cloth-roll': 'hands', 'mosaic-raise': 'hands', 'press-night': 'hands', cloth: 'hands', mosaic: 'hands', press: 'hands', 'one-taxi': 'hands', 'on-shoulders': 'hands', up: 'hands', 'bus-list': 'hands', bus: 'hands', cab: 'hands', 'stall-shift': 'hands', 'swap-wall': 'hands', 'shelter-shift': 'hands', stall: 'hands', swap: 'hands', paw: 'hands', 'chalk-goal': 'hands', carry: 'hands', rope: 'hands',
  // (loading crates by hand: “Recording.” over a van full of bottles said nothing, 30.12.2026)
  'late-shift': 'hands', 'crate-shift': 'hands',
  // voice
  'terrace-echo': 'voice', 'drum-tempo': 'voice', 'encore-beat': 'voice', 'march-walk': 'voice', 'derby-eve': 'voice', 'capo-lead': 'voice', capo: 'voice', march: 'voice', wake: 'voice', 'three-yeses': 'voice', chant: 'voice',
  // record
  'radio-dial': 'record', 'phone-call': 'record', 'touchline-mic': 'record', 'one-exposure': 'record', 'fanzine-deadline': 'record', 'leaflet-ledger': 'record',
  'ticket-desk': 'record', 'cup-table': 'record', 'guarantee-sign': 'record', exhibition: 'record',
}

/** the family of an act; an act nobody has filed plays as a close-up (hands), the quietest cut */
export const familyOf = (act: string | null | undefined): Family => (act && (BY_ACT[act] ?? plugAct(act)?.family)) || 'hands'
/** every act this file knows (the test holds it to the registry) */
export const FILED_ACTS: readonly string[] = [...Object.keys(BY_ACT), ...PLUGS.map(p => p.id)]

/** how long each cut holds the glass, in ms: the in-cut over the act's opening, the out-cut over its last beat */
export const CUT_IN_MS: Readonly<Record<Family, number>> = {run: 1300, find: 1400, hands: 1500, voice: 1400, record: 1500}
export const CUT_OUT_MS: Readonly<Record<Family, number>> = {run: 1500, find: 1300, hands: 1600, voice: 1400, record: 1500}
/** the sound each cut lands on (the game's own cue names) */
export const CUT_CUE: Readonly<Record<Family, {in: string; out: string}>> = {
  run: {in: 'swell', out: 'stamp-pass'}, find: {in: 'flash', out: 'stamp-new'}, hands: {in: 'page', out: 'box-lid'}, voice: {in: 'crowd', out: 'stamp-pass'}, record: {in: 'rewind', out: 'ledger'},
}
