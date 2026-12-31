/**
 * LIFE · the hood — A GAME IN EVERY WAY (owner, 14.12.2026: "a mission with a fun mini-game inside it, not plain running
 * errands; content, depth and story"). Before this, 875 ways of the written life and the club tracks were steps alone:
 * fetch a thing, reach a place, talk. Now every such way has its act. The thing he fetches is what he does something
 * with (the batteries go in the radio and he tunes it, the paint goes on the banner, the phonecard rings the number),
 * and the place he reaches is where the moment is played (the pitch is a kick, the ground is a terrace, the school is the
 * chalk board). The act opens right after the step that brings him to it, so the walk leads somewhere.
 *
 * The 48 chapters of the written life are chosen by hand, one game that is the chapter's own moment; the club tracks and
 * small jobs by what the way holds. A way that already plays (an act on one of its lines, a skill in the street, the
 * wall) keeps what it has. One act a mission, as before (`act:<mission>`). Pure and data only.
 */
import {WRITTEN_LATER} from './first-day'
import type {Mission, StoryStep} from './types'
import type {ActId} from './script/types'
import {CHALLENGES} from './challenge/table'
import {STOREROOM} from '../acts3d/sneak'
import {MOSAIC_RAISE} from '../acts3d/mosaic'
import {PRESS_NIGHT} from '../acts3d/press'
import {DADS_HAND} from '../acts3d/hand'
import {HOLD_RESULT} from '../acts3d/mark'
import {ONE_TAXI} from '../acts3d/cab'
import {BUS_LIST} from '../acts3d/bus'
import {DRIVE_DAD} from '../acts3d/drive'
import {ON_SHOULDERS} from '../acts3d/shoulders'
import {FACE_ID} from '../acts3d/face'
import {FLIGHT_ID} from '../acts3d/flight'
import {HUSH_ID} from '../acts3d/hush'
import {PANES_ID} from '../acts3d/panes'
import {LIFT_ID} from '../acts3d/lift'
import {PAPERS_ID} from '../acts3d/papers'
import {FOGGED_ID} from '../acts3d/fogged'
import {COLOURS_ID} from '../acts3d/colours'
import {EAR_ID} from '../acts3d/ear'
import {PATCH_ID} from '../acts3d/patch'
import {WASH_ID} from '../acts3d/wash'
import {THRONG_ID} from '../acts3d/throng'
import {TURN_ID} from '../acts3d/turn'
import {actAfterSay} from './script'
import {byOf, giverById} from './givers'
import {actFits, actStage, placeOfAct, placeSet, type ActStage, type SetId} from '../acts/stage'
import {HTA_SCENE_ACTS, MD_SCENE_ACTS} from './matchday-day'
import {SPREAD} from './way-acts-spread'
import {lineActs} from './way-acts-hand'
import {arrivalLine} from './title-night'
import {isSprayWall} from './tracks/wall'

export type WayAct = {act: ActId; /** the index in the way's steps after which it opens */ at: number; v?: string}

/** the night on the roof (acts3d/roof.ts): the chapter's own game, no other way plays it */
const ROOF_RUN = 'roof-run' as unknown as ActId
/** where the display and the print are the whole of the way, and his mate is beside him: played in the world, with his own design (`acts3d/{mosaic,press}.ts`) */
export const IN_FULL: Readonly<Record<string, ActId>> = {'the-end/carry': MOSAIC_RAISE, 'stand-through-it/with-dad': MOSAIC_RAISE, 'r-ter-s3/carry-it-in': MOSAIC_RAISE, 'r-ter-s4/the-tunnel': MOSAIC_RAISE, 'the-arts-page/print-room': PRESS_NIGHT, 'the-bucket/the-banner': PRESS_NIGHT,
  // the old place comes apart one bolt at a time, and the van takes three
  'the-new-gate/a-piece-of-the-old': TURN_ID as unknown as ActId,
  // the first morning at work, and the only bus on time is theirs: he rides it, at the back, with nothing said
  'the-only-bus/board': FACE_ID as unknown as ActId,
  // the bundle is in his arms and the street is asleep: every papers round is the round itself, and never the same morning
  'papers/round': PAPERS_ID as unknown as ActId}
const LEVEL_ID = 'eye-level' // (acts3d/level.ts)
const FREE_ID = 'is-it-free' // (acts3d/free.ts)
/** the wave of the hands (acts3d/{hand,cab,mark}.ts): each opens on the line of whoever asks for it (`say`), or where he gets to (`go`), in the variant of that year */
export const IN_FULL_AT: Readonly<Record<string, {act: ActId; v?: string} & ({say: string; go?: never; get?: never} | {go: string; say?: never; get?: never} | {get: string; say?: never; go?: never})>> = {
  // the old flat games of his childhood, played in the street (acts3d/{stack,wash,tin}.ts): each opens when what he was sent for is in his hands (`get`: the last thing he fetches there)
  'six-short/crates': {act: 'crate-shift', get: 'kiosk', v: 'kiosk'}, 'six-short/bottles': {act: 'crate-shift', get: 'kiosk', v: 'empties'}, 'pay-back/work': {act: 'crate-shift', get: 'kiosk', v: 'kiosk'}, 'f03-window/crates': {act: 'crate-shift', get: 'kiosk', v: 'kiosk'},
  'no-ticket/radio': {act: 'crate-shift', say: 'story.s.no-ticket.radio', v: 'seat'}, 'the-shutters/help-clear': {act: 'crate-shift', get: 'kiosk', v: 'his'},
  'six-short/car': {act: WASH_ID as unknown as ActId, get: 'home'},
  'first-noise/kiosk-first': {act: 'coin-count', get: 'kiosk', v: 'batteries'}, 'radio-check/batteries': {act: 'coin-count', get: 'kiosk', v: 'batteries'}, 'pay-back/coin': {act: 'coin-count', go: 'kiosk', v: 'one'},
  // (acts3d/{drawer,packet,free}.ts) four coins out of the kitchen drawer; three things in Dad's, in their order; three packets nobody has looked into; and a scarf that holds a place
  'the-window/pay': {act: 'drawer-pull', say: 'story.s.the-window.pay', v: 'pay'}, 'the-box/his-first': {act: 'drawer-pull', say: 'story.s.the-box.dad-first', v: 'box'},
  'missing-square/packets': {act: 'packet-open', say: 'story.s.missing-square.kiosk', v: 'packets'},
  // (acts3d/{post,ring,lines}.ts) the short cut to kick-off is the game itself and lets him out at the pitch; everybody in the yard wants what somebody else has; and the little one asks whether you can see
  'the-way-in/short-cut': {act: 'platform-run', say: 'story.s.the-way-in.mate', v: 'kickoff'}, 'missing-square/swap': {act: 'sticker-triangle', say: 'story.s.missing-square.mate', v: 'album'}, 'lead-the-way/the-pitch': {act: 'four-sightlines', go: 'pitch', v: 'little'},
  'her-seat/ahead': {act: FREE_ID as unknown as ActId, go: 'ground', v: 'hers'},
  'md18-way-out/pace': {act: DADS_HAND, say: 'story.s.md18-way-out.pace'}, 'm22-dads-pace/walk': {act: DADS_HAND, say: 'story.s.m22-dads-pace.walk', v: 'old'}, 'm22-dads-pace/wait': {act: DADS_HAND, say: 'story.s.m22-dads-pace.walk', v: 'old'},
  'loyal-taxi/pool-it': {act: ONE_TAXI, say: 'story.s.loyal-taxi.pool'}, 'md23-defend/track': {act: HOLD_RESULT, say: 'story.s.md23-defend.track'},
  'their-first/shoulders': {act: ON_SHOULDERS, say: 'story.s.their-first.dad'}, 'dads-last-away/drive-him': {act: DRIVE_DAD, say: 'story.s.dads-last-away.drive'}, 'the-coach/the-list': {act: BUS_LIST, say: 'story.s.the-coach.mate'},
  // the climb begins on the word of whoever stays below, never on the roll of tape
  'hta-the-roof/ladder': {act: ROOF_RUN, say: 'story.s.hta-the-roof.ladder'}, 'hta-the-roof/tape': {act: ROOF_RUN, say: 'story.s.hta-the-roof.tape'},
  // through the gap behind the pitch and under the stand: not a word while they pass (he is through it first, and only then under them)
  // he has his dad's scarf, and the batteries are on the corner: race you
  'first-noise/scarf-first': {act: 'last-bus', say: 'story.s.first-noise.mate', v: 'street'},
  // everybody said Monday, and he is the only one: at the gate, alone or on Ofir's three
  'monday-colours/open': {act: COLOURS_ID as unknown as ActId, go: 'school'}, 'monday-colours/under': {act: COLOURS_ID as unknown as ActId, go: 'school', v: 'under'},
  // the neighbour's window (acts3d/patch.ts): he comes back from the kiosk with the tape, and the box is waiting
  'the-window/own-up': {act: PATCH_ID as unknown as ActId, go: 'home'},
  // the small one's own match, at the hour of his: with a wire in one ear, or without
  'their-saturday/radio-in-one-ear': {act: EAR_ID as unknown as ActId, go: 'pitch'}, 'their-saturday/go-to-theirs': {act: EAR_ID as unknown as ActId, go: 'pitch', v: 'side'},
  'no-ticket/fence': {act: HUSH_ID as unknown as ActId, go: 'pitch', v: 'board'},
  // the approved script's own evenings (half-scarf.ts): the running is in the game, and it starts on the word that sends him
  'half-a-loaf/the-yards': {act: FLIGHT_ID as unknown as ActId, say: 'story.s.half-a-loaf.yards', v: 'yards'}, 'wrong-shirt/inside-out': {act: THRONG_ID as unknown as ActId, say: 'story.s.wrong-shirt.inside-out', v: 'against-day'},
  'wrong-shirt/as-it-is': {act: FLIGHT_ID as unknown as ActId, say: 'story.s.wrong-shirt.as-it-is', v: 'their-street'},
  'the-photo/after-it': {act: FLIGHT_ID as unknown as ActId, say: 'story.s.the-photo.after-it', v: 'catch'}, 'good-tickets/after-him': {act: FLIGHT_ID as unknown as ActId, say: 'story.s.good-tickets.after-him', v: 'market'},
  'other-half/sit-down': {act: HUSH_ID as unknown as ActId, say: 'story.s.other-half.sit-down', v: 'scarf'}, 'rubber-band/sit': {act: HUSH_ID as unknown as ActId, say: 'story.s.rubber-band.sit', v: 'ofir'},
  // “Bigger? How much bigger?”: he is on the table already, and the class comes in from the corridor
  'f05-after/bigger': {act: FLIGHT_ID as unknown as ActId, say: 'story.s.f05-after.bigger', v: 'retell'},
  // the first goal he is inside of: the whole end moves, and he is as high as a coat; a year on he is late back to his step, and between them stand a hundred backs
  // and on his father's arms he is over all of it: let go, and he flies (at the ground, wherever his father said it)
  'md08-goal/arms': {act: LIFT_ID as unknown as ActId, go: 'ground'},
  'md08-goal/crowd': {act: THRONG_ID as unknown as ActId, say: 'story.s.md08-goal.crowd', v: 'legs'}, 'md12-back/wait': {act: THRONG_ID as unknown as ActId, say: 'story.s.md12-back.wait', v: 'rows'},
  // the last bus of an away night: through their crowd as it comes the other way
  'm10-rival-bus/crowd': {act: THRONG_ID as unknown as ActId, say: 'story.s.m10-rival-bus.crowd', v: 'against'},
  // he shouts, he walks slowly, and they come after him and not after the banner
  'their-banner/the-decoy': {act: FLIGHT_ID as unknown as ActId, say: 'story.s.their-banner.mate', v: 'bait'},
  // nobody is asked anything in his father's car, and the ride is the talk: he gets in and sits, or says nothing at all and it is Dad who begins
  'ul07-dads-car/sit': {act: FOGGED_ID as unknown as ActId, say: 'story.s.ul07-dads-car.sit'}, 'ul07-dads-car/quiet': {act: FOGGED_ID as unknown as ActId, go: 'corner', v: 'his'},
  // the approved script's grown nights (grown-nights.ts): his friend's walk in a happy city, the coin in the drum, the week before
  // the gate, a small hall from its first wall to its third night, a lamp by a small bed, the full row, and Dad in another city
  'happy-city/the-walk': {act: FLIGHT_ID as unknown as ActId, say: 'story.s.happy-city.walk', v: 'crowd'}, 'lent-drum/by-ear': {act: FLIGHT_ID as unknown as ActId, say: 'story.s.lent-drum.by-ear', v: 'sound'},
  'forty-people/all-of-it': {act: PANES_ID as unknown as ActId, say: 'story.s.forty-people.all-of-it', v: 'four'}, 'our-own-wall/hang-it': {act: TURN_ID as unknown as ActId, say: 'story.s.our-own-wall.hang-it', v: 'up'},
  'wet-socks/by-hand': {act: TURN_ID as unknown as ActId, say: 'story.s.wet-socks.by-hand', v: 'leak'}, 'until-morning/all-three': {act: PANES_ID as unknown as ActId, say: 'story.s.until-morning.all-three', v: 'night'},
  'the-small-lamp/beside-the-bed': {act: FACE_ID as unknown as ActId, say: 'story.s.the-small-lamp.bed', v: 'awake'}, 'one-more-seat/all-of-them': {act: PANES_ID as unknown as ActId, say: 'story.s.one-more-seat.all-of-them', v: 'row'},
  'count-them-back/in-front': {act: LEVEL_ID as unknown as ActId, say: 'story.s.count-them-back.in-front', v: 'third'},
  // the twelve lives (lives-nights.ts): the tin and the drum of one cup day, a phone box, a night bus, the envelope under the board,
  // the man who finds the little one, a bag emptied, a microphone covered, a ring of keys
  'a-third-short/who-stood-where': {act: 'who-was-there', say: 'story.s.a-third-short.where', v: 'room'}, 'two-minutes/take-the-drum': {act: 'drum-tempo', say: 'story.s.two-minutes.drum', v: 'hold-back'},
  'one-phone-box/read-it-out': {act: 'fanzine-deadline', say: 'story.s.one-phone-box.read', v: 'dictate'}, 'the-back-seat/four-lines': {act: 'encore-beat', say: 'story.s.the-back-seat.lines', v: 'words'},
  'under-the-board/open-it': {act: 'packet-open', say: 'story.s.under-the-board.open', v: 'envelope'}, 'under-the-board/hold-it-out': {act: 'keepsake-give', say: 'story.s.under-the-board.hold', v: 'envelope'},
  'this-ones-on-me/your-scarf': {act: 'keepsake-give', say: 'story.s.this-ones-on-me.him', v: 'scarf'}, 'bag-under-the-bed/empty-it': {act: 'pocket-check', say: 'story.s.bag-under-the-bed.empty', v: 'unpack'},
  'forty-seconds/say-nothing': {act: 'touchline-mic', say: 'story.s.forty-seconds.nothing', v: 'silence'}, 'seventeen-keys/all-of-them': {act: 'keepsake-give', say: 'story.s.seventeen-keys.all', v: 'keys'},
  // and five on roads that were written before: four voices on one dial, a match called by ear, a shoe two sizes too big, a megaphone
  // held out behind, a line left for a name
  'radio-clean-channel/the-mic': {act: 'radio-dial', say: 'story.s.radio-clean-channel.channel', v: 'sources'}, 'player-live/the-runner': {act: 'chalk-goal', go: 'pitch', v: 'fog'},
  'coach-rotate/the-shy-one': {act: 'lost-scarf', say: 'story.s.coach-rotate.shy', v: 'lace'}, 'r-ter-s4/the-sign': {act: 'keepsake-give', go: 'ground', v: 'megaphone'}, 'r-create-s4/the-pitch-side': {act: 'guarantee-sign', say: 'story.s.r-create-s4.sign', v: 'nameless'},
  // the short cut comes out in the middle of everybody: a small hand in his, and then only heads
  'their-first/the-short-cut': {act: LEVEL_ID as unknown as ActId, go: 'pitch', v: 'father'},
  // the owner in pencil: the bank, the dressing room, the press, seven days; and a kiosk with one buyer too few
  'r-owner-s3/the-shutter': {act: PANES_ID as unknown as ActId, say: 'story.s.r-owner-s3.week', v: 'week'}, 'the-shutters/the-third-buyer': {act: FACE_ID as unknown as ActId, say: 'story.s.the-shutters.buyer', v: 'bluff'},
  // three times a seat was kept for him, and tonight all three want him again
  'life-three-chairs/the-chairs': {act: PANES_ID as unknown as ActId, say: 'story.s.life-three-chairs.chairs'},
  // across the city among the other colours, the scarf under a coat: nothing may show on his face
  'pao-other-side/with-him': {act: FACE_ID as unknown as ActId, say: 'story.s.pao-other-side.with-him'},
  'pao-the-roof/ladder': {act: ROOF_RUN, say: 'story.s.pao-the-roof.ladder'}, 'pao-the-roof/tape': {act: ROOF_RUN, say: 'story.s.pao-the-roof.tape'},
}
/** the chapters of the written life: the game that is that chapter's moment (a way's own entry beats the chapter's) */
export const CHAPTER_ACTS: Readonly<Record<string, ActId | Readonly<Record<string, ActId>>>> = {
  // the batteries paid for at the window, the scarf tied, the noise through the neighbour's wall is echoed (audit 21.12.2026)
  'first-noise': {'kiosk-first': 'coin-count', 'scarf-first': 'last-bus', 'next-door': 'terrace-echo'}, 'the-way-in': 'pocket-check', 'six-short': 'crate-shift', 'monday-colours': 'sticker-triangle', 'the-window': 'shirt-rescue',
  'her-seat': 'four-sightlines', 'lead-the-way': 'platform-run', 'the-banner': 'banner-crew',
  'no-ticket': {fence: 'four-sightlines', 'ask-dad': 'phone-call', radio: 'radio-dial'},
  'the-box': {'his-first': 'drawer-pull', gather: 'keepsake-give', 'walk-it': 'four-journeys'}, 'know-in-time': {'kiosk-radio': 'radio-dial', 'phone-box': 'phone-call', 'next-door': 'radio-dial', 'the-dial': 'radio-dial'},
  'first-away': {'pack-the-bag': 'pocket-check', 'the-crew': 'find-my-people', 'dads-blessing': 'dads-pace', 'start-the-song': 'terrace-echo'},
  'dads-hero': 'chalk-goal', 'too-dear': 'coin-count', 'the-end': 'tifo-mosaic', 'the-road': 'four-journeys', 'the-room': 'fanzine-deadline',
  'the-same-step': 'find-my-people', 'stand-through-it': 'terrace-echo', 'the-only-bus': {board: 'bus-fare', refuse: 'platform-run', 'another-way': 'platform-run'}, 'the-steps': 'lost-scarf',
  'own-seat': 'ticket-desk', 'away-abroad': 'concourse-walk', 'the-drift': 'phone-call', 'their-banner': {'the-storeroom': STOREROOM, 'the-decoy': 'chalk-goal', 'the-long-way': 'banner-crew'},
  'the-coach': 'three-yeses', 'the-vote': {'count-hands': 'who-was-there', 'the-leaflet': 'leaflet-ledger', 'the-speech': 'fanzine-deadline'}, 'the-far-job': 'keepsake-give', 'sunday-table': 'dads-pace', 'just-there': 'terrace-echo', 'the-promise': 'phone-call',
  'the-calendar': 'kit-detective', 'the-new-gate': 'concourse-walk', 'the-news': 'radio-dial', 'arms-up': 'cuff-roll',
  'their-first': 'four-sightlines', 'dads-last-away': 'dads-pace', 
  'the-empty-seat': 'keepsake-give', 'dads-cupboard': {'his-shirts': 'shirt-memory', 'his-stubs': 'drawer-pull', 'his-night': 'drawer-pull'}, 'the-bucket': 'coin-count', 'nobody-went-home': 'encore-beat',
  'no-reserved-place': 'find-my-people', 'handed-on': 'keepsake-give', 'the-key': 'three-yeses', 
  'the-way-home': 'dads-pace',
  // growing up (grownup.ts): until the car is driven on the street's own roads (lib/life/hood/drive), each lesson plays its own
  // game (owner, 19.12.2026, ledger question 6): the cockpit drill in the empty car park, Dad's pace on the street, the lights'
  // timing, the theory at the desk, the routes of the test, and the four mirrors that failed him, on the retest
  'drive-car-park': 'pocket-check', 'drive-the-street': 'dads-pace', 'drive-the-lights': 'platform-run', 'drive-the-theory': 'chalk-goal',
  'drive-the-test': 'four-journeys', 'drive-the-retest': 'pocket-check', 'drive-own-car': 'coin-count',
  // GOLD EXTRA: Amit's arts page (teen.ts)
  'the-arts-page': {'read-it': 'programme-hunt', 'print-room': 'print-room', 'sign-it': 'fanzine-deadline'},
  // the Hapoel canon stations (rule life-playable-screenplay; owner, 20.12.2026: story → mission → its own game → the football):
  // each way plays the moment it is (the note shown at the hall door, the till counted, the 18:30 run, Dad's pace through
  // Gate 7, the drum behind the goal at Gate 5, the radio far away). The pilots keep what they have.
  'hta-another-home': {'the-note': 'ticket-desk', broom: 'shirt-rescue', 'the-door': 'terrace-echo'},
  'hta-cup-stall': {'hand-it-over': 'last-bus', 'close-it': 'crate-shift', 'tv-with-dad': 'programme-hunt'},
  'hta-sixteen-years': {'stand-with-him': 'four-sightlines', early: 'ticket-desk', 'dads-car': 'dads-pace', elsewhere: 'radio-dial'},
  'hta-four-days': {crowd: 'find-my-people', 'the-steps': 'four-sightlines'},
  'hta-the-double': {'gate-7': 'dads-pace', 'gate-5': 'drum-tempo'},
  // the first station of Panathinaikos, heard on the radio at home (`cinema/nights.ts`): Dad draws the circle on a fresh
  // page and the goals are written as they come over the radio, or the neighbour's circle is copied (`tracks/scenes.ts`)
  // the storm, one radio, the last aerial: whoever he goes up with, the night is the roof (acts3d/roof.ts)
  'hta-the-roof': {ladder: ROOF_RUN, tape: ROOF_RUN}, 'pao-the-roof': {ladder: ROOF_RUN, tape: ROOF_RUN},
  'pao-circle': {'start-again': 'radio-dial', copy: 'chalk-goal'},
  'move-out': 'pocket-check', 'move-up-square': 'drawer-pull', 'move-up-across': 'drawer-pull', 'move-down': 'coin-count',
  // every match scene plays a game of the match itself (owner decision 21.12.2026, rule life-matchday-day A): the matchday
  // chain's own activity where HAND_ACTS below chose none for a way (a fallback), the two Hapoel stations' moments
  ...MD_SCENE_ACTS, ...HTA_SCENE_ACTS,
}
/* what a moment on the terrace is, for the hand lists below: watching it, answering it, moving through it, finding someone */
// (watching a match is not picking the real shirt off a rail, nor holding somebody's microphone)
const WATCH: readonly ActId[] = ['four-sightlines', 'find-my-people', 'programme-hunt']
const ANSWER: readonly ActId[] = ['terrace-echo', 'encore-beat', 'lost-scarf', 'banner-crew']
const MOVE: readonly ActId[] = ['concourse-walk', 'dads-pace', 'find-my-people', 'platform-run', 'four-journeys']
const FIND: readonly ActId[] = ['find-my-people', 'concourse-walk', 'spot-the-shirt']
const RECALL: readonly ActId[] = ['who-was-there', 'ticket-desk', 'kit-detective', 'programme-hunt']
const BALL: readonly ActId[] = ['first-touch', 'dust-trials', 'penalty-wall', 'street-football', 'tile-flick', 'chalk-goal']
const l = (...xs: (ActId | readonly ActId[])[]): readonly ActId[] => [...new Set(xs.flat())]
/**
 * the games chosen by hand way by way, in order of fit: the GOLD matchday modules (MD01–MD24, `script/modules.ts`;
 * audit 21.12.2026: "the ball sits on the spot" played a drawer and a cuff) and four chapters of the written life: each way's games in the order they fit the moment it is (the view at
 * kick-off, the roar at the goal, the clap at the whistle, the walk out beside Dad, the paper next morning, the boots on
 * the pitch). The first that is not played in the nodes around it is played (`way-acts-spread.ts`); a way that already
 * plays (a skill on the terrace) keeps it.
 */
export const HAND_ACTS: Readonly<Record<string, Readonly<Record<string, readonly ActId[]>>>> = {
  // the promise: the pair is counted out at the kiosk's counter; the mate is rung from the phone with a card
  'the-promise': {'the-final': ['coin-count']},
  'the-promise-people': {ring: ['phone-call']},
  'md01-turnstile': {wait: ['dads-pace', 'concourse-walk', 'find-my-people'], help: ['pocket-check', 'find-my-people']},
  'md02-green': {stop: ['concourse-walk', 'four-sightlines'] /* (he has stopped on the steps, and everybody behind him wants past) */, friend: l(FIND, 'spot-the-shirt')},
  // (watch the pitch: the end counts the kick-off in; hold steady: his scarf level while everybody jumps; the gap: he calls it on three; challenge/table.ts)
  'md05-kickoff': {dad: ['four-sightlines'] /* (a face between the heads; it was a photograph of four children) */, terrace: ['terrace-echo', 'encore-beat']},
  'md08-goal': {crowd: ['find-my-people', 'four-sightlines']},
  'md16-whistle': {clap: ['drum-tempo'], together: l('concourse-walk', 'dads-pace', MOVE), quiet: ['who-was-there', 'four-sightlines']},
  'md18-way-out': {friends: l('four-journeys', 'platform-run', MOVE), meet: ['find-my-people', 'dads-pace']},
  'md19-morning': {read: ['programme-hunt', 'fanzine-deadline'], listen: ['radio-dial'], draw: ['chalk-goal']},
  'md03-warmup': {runner: ['find-my-people', 'four-sightlines'], pattern: ['tifo-mosaic'], keeper: ['programme-hunt']},
  'md04-response': {scarf: l('lost-scarf', 'banner-crew', ANSWER), listen: l('terrace-echo', 'encore-beat', ANSWER)},
  'md11-halftime': {stay: ['programme-hunt', 'four-sightlines'], buy: ['coin-count', 'late-shift', 'crate-shift'], concourse: ['find-my-people']},
  'md12-back': {wait: ['find-my-people', 'concourse-walk']},
  // (ask: his mate is already telling him how it went, so nobody has to be found: they walk up together while he tells it)
  'md07-flag': {shift: ['four-sightlines', 'one-exposure'], ask: ['concourse-walk']},
  'md15-last-stretch': {stay: l('encore-beat', ANSWER, WATCH), help: ['four-sightlines', 'find-my-people'], early: l('platform-run', 'four-journeys', 'phone-call', MOVE)},
  'md06-run': {track: ['four-sightlines', 'find-my-people', 'concourse-walk'] /* eyes that follow somebody; a page is not a pitch, nor a rail of shirts */, share: l('find-my-people', ANSWER)},
  'md09-argument': {tiles: ['kit-detective', 'programme-hunt', 'touchline-mic', 'ticket-desk'], unsure: l('ticket-desk', RECALL), hear: ['four-sightlines', 'find-my-people']},
  'md10-other-end': {listen: l('terrace-echo', ANSWER), pitch: l('four-sightlines', WATCH)},
  'md13-board': {number: ['ticket-desk'] /* what is written up there, and what the row only says */, sheet: l('programme-hunt', RECALL), unknown: ['four-sightlines', 'find-my-people']},
  'md17-photo': {frame: ['one-exposure'], own: ['one-exposure'], away: l('terrace-echo', ANSWER)},
  'md14-three-rows': {hand: l('terrace-echo', ANSWER), watch: l('banner-crew', ANSWER, WATCH)},
  'md20-bench': {warm: l('dust-trials', BALL), shape: l('chalk-goal', BALL), kit: ['kit-detective', 'spot-the-shirt', 'shirt-memory']},
  'md21-first-touch': {return: ['combo-two'], turn: ['dust-trials', 'first-touch']},
  'md22-three-passes': {keep: ['dust-trials', 'street-football'], shot: ['penalty-wall', 'street-football', 'first-touch']},
  'md23-defend': {cut: ['dust-trials', 'first-touch'], cover: ['dust-trials', 'chalk-goal']},
  'md24-shirt-after': {return: ['shirt-memory', 'keepsake-give', 'pocket-check'], log: ['programme-hunt', 'kit-detective'], ask: ['keepsake-give', 'shirt-memory', 'pocket-check']},
  // chapters of the written life whose one game came back within three nodes of the same game (audit 21.12.2026)
  'missing-square': {swap: ['sticker-triangle'], packets: ['packet-open', 'coin-count'], 'play-for-it': ['tile-flick', 'penalty-wall']},
  'the-armchair': {'sit-with-dad': ['radio-dial', 'cuff-roll'], 'read-it-later': ['coin-count', 'late-shift'], 'bring-the-little-one': ['keepsake-give', 'shirt-memory']},
  'their-saturday': {'swap-with-dad': ['three-yeses', 'keepsake-give']},
  // ways the spread had filled from the place's pool with a game the moment is not (review 21.12.2026)
  'f02-colour': {wear: ['lost-scarf'], carry: ['find-my-people', 'keepsake-give']},
  'own-seat': {'next-to-dad': ['dads-pace', 'keepsake-give'], 'with-the-crew': ['find-my-people', 'ticket-desk', 'terrace-echo']},
  'drive-car-park': {'the-manual': ['programme-hunt', 'drawer-pull', 'fanzine-deadline']},
  'her-seat': {sandwiches: ['coin-count', 'pocket-check', 'late-shift']},
  'f01-drawer': {spoon: ['drawer-pull']},
  'bio-hall': {'the-ball': ['keepsake-give']},
  'fen-busy-line': {tune: ['radio-dial'], 'own-up': ['phone-call', 'three-yeses']},
  // three walls that are not the one sprayed at the corner (mini-games wave 0): the yard watched from the side, the ball
  // on the school wall that cools the two of them down, and asking at home before the paint
  'open-wall': {watch: ['chalk-goal', 'four-sightlines', 'spot-the-shirt']},
  'm11-wall': {cool: ['penalty-wall', 'tile-flick']},
  'home-red-wall': {'ask-first': ['three-yeses', 'phone-call', 'pocket-check']},
  'oly-unfold': {screen: ['spot-the-shirt', 'four-sightlines'], corridor: ['terrace-echo', 'encore-beat'], phone: ['phone-call']},
  'who-holds-the-tickets': {'hand-them-out': ['three-yeses', 'ticket-desk'], 'the-young-one': ['keepsake-give', 'ticket-desk'], 'meet-at-the-corner': ['find-my-people', 'platform-run']},
}

/**
 * the street's own small missions whose moment IS a game (Wave 4, item 12): the ball found, or the one short at the pitch,
 * is a kick-about with the mate in goal. It opens after the way's own step (the ball found), or, with `at`, when he reaches
 * that place (the pitch, not the school gate on the way). `or`: the other ball games of the same yard, for the days he plays
 * again before he has done anything else (`fresh-act.ts`): never a game without a ball.
 */
export const STORY_MINIS: Readonly<Record<string, {act: ActId; at?: string; or: readonly ActId[]}>> = {'lost-ball': {act: 'street-football', or: ['penalty-wall']}, kickabout: {act: 'street-football', at: 'pitch', or: ['penalty-wall', 'first-touch']}}
/** a chapter's act that is a card act plays this variant of it */
const CHAPTER_VARIANT: Readonly<Record<string, string>> = {'the-calendar': 'tasks'}

/** what a thing he fetches is for: the games it can open, the first that fits */
const BY_ITEM: Readonly<Record<string, readonly ActId[]>> = {
  battery: ['radio-dial'], bag: ['pocket-check'], cloth: ['banner-crew', 'tifo-mosaic', 'cuff-roll'], bottle: ['crate-shift'], ticket: ['ticket-desk'],
  scarf: ['lost-scarf'], sticker: ['packet-open', 'sticker-triangle'], tape: ['tifo-mosaic'], sandwich: ['three-yeses', 'pocket-check'],
  paint: ['banner-crew', 'print-room'], coin: ['coin-count'], money: ['coin-count'], paper: ['fanzine-deadline', 'print-room', 'programme-hunt'],
  scissors: ['programme-hunt'], phonecard: ['phone-call'], tin: ['coin-count'], glue: ['sticker-triangle'], shoes: ['lost-scarf'], roll: ['tifo-mosaic'],
}
/** what a place is for, when he goes there with nothing in his hands */
const BY_PLACE: Readonly<Record<string, readonly ActId[]>> = {
  pitch: ['first-touch', 'penalty-wall', 'dust-trials'], school: ['chalk-goal', 'spot-the-shirt', 'sticker-triangle'],
  ground: ['terrace-echo', 'find-my-people', 'four-sightlines', 'encore-beat'], corner: ['four-journeys', 'banner-crew', 'platform-run'],
  home: ['drawer-pull', 'radio-dial', 'phone-call'], kiosk: ['coin-count', 'spot-the-shirt', 'kit-detective'],
}
/** a way that is a word with somebody: what that person does with him */
const BY_WHO: Readonly<Record<string, readonly ActId[]>> = {
  dad: ['radio-dial', 'dads-pace', 'chalk-goal'], mate: ['first-touch', 'penalty-wall', 'terrace-echo'], kiosk: ['coin-count', 'spot-the-shirt'],
  neighbour: ['keepsake-give', 'drawer-pull'], elder: ['programme-hunt', 'keepsake-give', 'drawer-pull'],
}

/** a fixed pick from a list by the mission's name (the same life always plays the same game; neighbours differ) */
const pickOf = <T>(list: readonly T[], key: string): T => { let h = 0; for (const c of key) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return list[h % list.length]! }

/** a way that already plays: an act on one of its lines, a skill in the street, or the wall */
function alreadyPlays(m: Pick<Mission, 'id'>, approach: {id: string; steps: readonly StoryStep[]}): boolean {
  // (the first day tells its morning and its afternoon, and nothing is played over them: only the errand between the two has a small game of the street, before the aerial, first-day.ts)
  if (WRITTEN_LATER.includes(m.id)) return true
  if (isSprayWall(m.id)) return true
  if (CHALLENGES[`${m.id}/${approach.id}`]?.kind === 'play') return true
  return approach.steps.some(s => s.do === 'talk' && !!actAfterSay(s.say))
}

/** the place a step is played at: where he reached or fetched; a word is said where the mission is */
const stepPlace = (m: Pick<Mission, 'place'>, s: StoryStep): string => (s.do === 'talk' ? m.place : s.at)

/**
 * The game a way plays, and after which of its steps it opens (null: the way plays already, or has no steps).
 * A word with the one who asks plays a game of HIS world (owner, 19.12.2026: "every character in the mini-games too":
 * Amit the fanzine, the ultras the banner and the drum, Efi the hall; `givers.ts → acts`).
 * The game is played where it is true (`acts/stage.ts → actFits`, owner 19.12.2026: "the right background, the right
 * room"): a chapter's own game opens at the first step whose place fits it; a way's game is the first of its candidates
 * that fits the step's place. When none fits, the way keeps what it had (a game is never lost for want of a room).
 */
export function wayAct(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'>, approachId: string): WayAct | null {
  const b = wayActBase(m, approachId, byOf(m))
  if (!b) return null
  const spread = SPREAD[`${m.id}/${approachId}`], full = IN_FULL[`${m.id}/${approachId}`]
  if (full) return {act: full, at: b.at}
  const mine = IN_FULL_AT[`${m.id}/${approachId}`], own = mine ? m.approaches.find(x => x.id === approachId)!.steps : []
  // (a thing he fetches in two rounds at one place is all in his hands after the last of them)
  const at = !mine ? -1 : mine.get ? own.map(st => st.do === 'collect' && st.at === mine.get).lastIndexOf(true) : own.findIndex(st => (mine.say ? st.do === 'talk' && st.say === mine.say : st.do === 'reach' && st.at === mine.go))
  if (mine && at >= 0) return {act: mine.act, at, ...(mine.v ? {v: mine.v} : {})}
  return {act: spread && b.pool.includes(spread) ? spread : b.act, at: b.at, ...(b.v ? {v: b.v} : {})}
}
/** the same, as the body that carries it would play it, before the spread (the asker's map is generated from this: no loop) */
export const bodyWayAct = (m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'>, approachId: string): WayAct | null => {
  const b = wayActBase(m, approachId, m.giver)
  return b ? {act: b.act, at: b.at, ...(b.v ? {v: b.v} : {})} : null
}

/**
 * The games a place can stand in for when the way's own game was just played (audit 21.12.2026: the same game three nodes
 * running): what is true on that set, in the order it fits best. Never a game that is one chapter's own (the raid, the
 * lost child, the guarantee), and never the recall of who was there as a filler (it is played only where that is the question).
 */
/** the arcs' own games: played where an arc or a scene writes them, never as another way's stand-in */
export const ARC_GAMES: ReadonlySet<ActId> = new Set<ActId>(['exhibition', 'leaflet-ledger', 'combo-two', 'drum-tempo'])
export const SPREAD_POOL: Readonly<Partial<Record<SetId, readonly ActId[]>>> = {
  home: ['drawer-pull', 'radio-dial', 'phone-call', 'pocket-check', 'lost-scarf', 'cuff-roll', 'keepsake-give', 'shirt-memory', 'ticket-desk', 'fanzine-deadline', 'programme-hunt', 'chalk-goal', 'coin-count', 'tifo-mosaic'],
  flat: ['drawer-pull', 'radio-dial', 'phone-call', 'pocket-check', 'cuff-roll', 'keepsake-give', 'shirt-memory', 'ticket-desk', 'fanzine-deadline', 'cup-table', 'coin-count'],
  kiosk: ['coin-count', 'spot-the-shirt', 'kit-detective', 'packet-open', 'three-yeses', 'programme-hunt', 'crate-shift', 'late-shift', 'phone-call', 'shirt-memory'],
  school: ['chalk-goal', 'sticker-triangle', 'tile-flick', 'spot-the-shirt', 'fanzine-deadline', 'print-room', 'kit-detective', 'three-yeses', 'tifo-mosaic', 'street-football'],
  pitch: ['first-touch', 'penalty-wall', 'dust-trials', 'street-football', 'chalk-goal', 'touchline-mic', 'four-sightlines'],
  ground: ['terrace-echo', 'find-my-people', 'four-sightlines', 'encore-beat', 'concourse-walk', 'banner-crew', 'tifo-mosaic', 'spot-the-shirt', 'touchline-mic', 'lost-scarf', 'programme-hunt'],
  corner: ['four-journeys', 'platform-run', 'banner-crew', 'dads-pace', 'find-my-people', 'phone-call', 'bus-fare', 'spot-the-shirt', 'street-football', 'cup-table'],
  street: ['dads-pace', 'four-journeys', 'platform-run', 'find-my-people', 'street-football', 'bus-fare', 'phone-call', 'spot-the-shirt'],
  bus: ['four-journeys', 'platform-run', 'last-bus', 'bus-fare', 'phone-call', 'find-my-people', 'pocket-check'],
  hall: ['find-my-people', 'encore-beat', 'chalk-goal', 'drawer-pull', 'print-room', 'tifo-mosaic', 'fanzine-deadline'],
  shop: ['kit-detective', 'spot-the-shirt', 'shirt-memory', 'coin-count', 'crate-shift', 'three-yeses'],
  office: ['phone-call', 'fanzine-deadline', 'ticket-desk', 'drawer-pull', 'print-room', 'three-yeses', 'coin-count'],
  workshop: ['print-room', 'tifo-mosaic', 'fanzine-deadline', 'drawer-pull', 'banner-crew'],
  cafe: ['cup-table', 'phone-call', 'coin-count', 'three-yeses', 'fanzine-deadline'],
}

/**
 * The recall of who was there is played only where that is the question (audit 21.12.2026: it was the filler of 39 nodes):
 * the ways and lines below, the screenplay's chapters and the cards as written. A way anywhere else gives it up for the next
 * game of its pool (`way-acts-spread.ts`); a line elsewhere was rewritten to the game its moment is.
 */
export const WHO_WAS_THERE: ReadonlySet<string> = new Set(['ul09-split/neutral', 'a-third-short/who-stood-where',
  'md16-whistle/quiet', 'the-vote/count-hands', 'cel-folding-chair/stand-here', 'old-photo/look',
  'line:story.s.last-away.hand', 'line:story.s.crowd-the-work.sleeve', 'line:story.s.r-reg-s2.argue',
])

/** the way's game before the spread, and the games it may play instead (`pool`, the first is its own; one: it is fixed) */
export type WayActBase = WayAct & {pool: readonly ActId[]}
const uniq = <T>(l: readonly T[]): T[] => [...new Set(l)]
export function wayActBase(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'>, approachId: string, by: string = byOf(m)): WayActBase | null {
  const a = m.approaches.find(x => x.id === approachId)
  if (!a || !a.steps.length || alreadyPlays(m, a)) return null
  const steps = a.steps
  // the step the game belongs to: the first thing fetched, else the first place reached, else the first word
  const ci = steps.findIndex(s => s.do === 'collect'), ri = steps.findIndex(s => s.do === 'reach'), ti = steps.findIndex(s => s.do === 'talk')
  const at = ci >= 0 ? ci : ri >= 0 ? ri : ti
  // a chosen game opens when all he was sent for is in his hands (the paint AND the cloth), never between the two
  let all = at
  while (ci >= 0 && steps[all + 1]?.do === 'collect') all++
  const mini = STORY_MINIS[m.id]
  // the same order of preference (fetched, reached, said), for the first step whose place the game is true in
  const order = [...steps.keys()].sort((x, y) => rank(steps[x]!) - rank(steps[y]!) || x - y)
  const setAt = (i: number) => placeSet(stepPlace(m, steps[i]!))
  const fitOf = (act: ActId, from: number) => (actFits(act, setAt(from)) ? from : order.find(i => actFits(act, setAt(i))) ?? from)
  if (mini) { const pi = mini.at ? steps.findIndex(s => s.do === 'reach' && s.at === mini.at) : -1, i = pi >= 0 ? pi : fitOf(mini.act, at); return {act: mini.act, at: i, pool: [mini.act]} }
  const firstWay = m.approaches.find(x => x.steps.length && !alreadyPlays(m, x))?.id === approachId
  // a way chosen by hand beats its chapter's one game
  const hand = HAND_ACTS[m.id]?.[approachId] ?? lineActs(m.id, approachId)
  if (hand?.length) {
    // the hand's choices only, in their order, where they are true (never a game the hand did not choose)
    const where = fitOf(hand[0]!, all), fits = hand.filter(x => actFits(x, setAt(where)))
    return {act: fits[0] ?? hand[0]!, at: where, pool: fits.length ? fits : [hand[0]!]}
  }
  const own = CHAPTER_ACTS[m.id]
  if (own) {
    const act = typeof own === 'string' ? own : own[approachId] ?? Object.values(own)[0]!
    const v = CHAPTER_VARIANT[m.id], where = fitOf(act, all)
    // the chapter's one game is played on its first way; its other ways play another (audit 21.12.2026: three ways, one
    // game): what the way itself holds, else what is true where it opens (`way-acts-spread.ts` chooses)
    const pool = typeof own === 'string' && !firstWay
      ? uniq([act, ...[...(plainOf(m, a, steps, at, by)?.pool ?? []), ...(SPREAD_POOL[setAt(where) ?? 'home'] ?? [])].filter(x => !ARC_GAMES.has(x))]).filter(x => actFits(x, setAt(where)))
      : [act]
    return {act, at: where, pool: pool.length ? pool : [act], ...(v ? {v} : {})}
  }
  return plainOf(m, a, steps, at, by)
}

/** a way's game by what it holds: the asker's own games, else the thing fetched, the place reached, the one he talks to */
function plainOf(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'>, a: {id: string; steps: readonly StoryStep[]}, steps: readonly StoryStep[], at: number, by: string): WayActBase | null {
  const approachId = a.id, step = steps[at]!
  const order = [...steps.keys()].sort((x, y) => rank(steps[x]!) - rank(steps[y]!) || x - y)
  const setAt = (i: number) => placeSet(stepPlace(m, steps[i]!))
  const firstWay = m.approaches.find(x => x.steps.length && !alreadyPlays(m, x))?.id === approachId
  const key = `${m.id}/${approachId}`
  // a cast person who asks plays his own game on the first way that plays (every mission he asks carries one of his
  // games); on the other ways, a word with the body that carries it is a word with him
  const g = by !== m.giver ? giverById(by) : null
  const asker = g && ((g.kind === 'cast' && firstWay) || (step.do === 'talk' && step.who === m.giver)) ? g.acts : undefined
  const plain = step.do === 'collect' ? BY_ITEM[step.item] : step.do === 'reach' ? BY_PLACE[step.at] : BY_WHO[step.who] ?? BY_WHO[m.giver]
  const fitsIn = (l: readonly ActId[], i: number) => l.filter(x => actFits(x, setAt(i)))
  // the asker's own game, when one of his games is true somewhere on this way; else the way's own list (Amit's print room
  // never opens on a school step: the school step plays what a school step plays)
  const askerFits = !!asker?.length && steps.some((_, i) => fitsIn(asker, i).length > 0)
  const list = askerFits ? asker : plain ?? asker
  if (!list?.length) return null
  const fitsAt = (i: number) => fitsIn(list, i)
  // none of its games is true where the thing is fetched: it opens at the next step where one is (the tape goes on at home)
  const where = fitsAt(at).length ? at : order.find(i => fitsAt(i).length) ?? at, fits = fitsAt(where)
  const act = pickOf(fits.length ? fits : list, key)
  // what it may play instead: the rest of its own games, then what is true on that set
  const more = fitsIn(SPREAD_POOL[setAt(where) ?? 'home'] ?? [], where)
  return {act, at: where, pool: uniq([act, ...[...fits, ...more].filter(x => !ARC_GAMES.has(x))])}
}
const rank = (s: StoryStep): number => (s.do === 'collect' ? 0 : s.do === 'reach' ? 1 : 2)

/** the game that opens now: the way's game, when the step just done is the one it belongs to */
export function wayActNow(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'> | null, approachId: string | undefined, doneIx: number): WayAct | null {
  if (!m || !approachId) return null
  const w = wayAct(m, approachId)
  return w && w.at === doneIx ? w : null
}

/**
 * The game a step's line opens when the talk it is said in ends: the line's own act, else the way's game when that line
 * is the step it belongs to. The same when the line is said as he says yes (`run.ts → acceptJob`: a way whose first step
 * is a word with the giver beside him), so a way that starts with a word still opens its game (audit 21.12.2026).
 */
export function wordAct(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'> | null, approachId: string | undefined, say: string | null | undefined): ActId | null {
  const own = actAfterSay(say)
  if (own || !say || !m || !approachId) return own
  const ix = m.approaches.find(x => x.id === approachId)?.steps.findIndex(st => st.do === 'talk' && st.say === say) ?? -1
  return ix >= 0 ? wayActNow(m, approachId, ix)?.act ?? null : null
}

/**
 * The game a talk's end opens (HoodHost → endTalk): a way whose company meets him at the ground (title-night.ts →
 * arrivalLine) plays its game after the line said there, never after the invitation at home; every other way as `wordAct`.
 */
export function gameAfterTalk(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'> | null, approachId: string | undefined, say: string | null | undefined): ActId | null {
  const arr = arrivalLine(m, approachId)
  if (!arr) return wordAct(m, approachId, say)
  return m && approachId && say === arr ? wayAct(m, approachId)?.act ?? null : null
}

/**
 * The step a way's own game opens after (its own game, or a line's act), counted from its first: the mission's turn never
 * comes before it (`turnStep`, rule life-mini-games-hand 34). Null when it opens with the way's first step,
 * or when the way ends with it.
 */
export function opensAt(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'>, approachId: string): number | null {
  const way = m.approaches.find(x => x.id === approachId); if (!way) return null
  const said = way.steps.findIndex(s => s.do === 'talk' && actAfterSay(s.say) !== null), at = wayAct(m, approachId)?.at ?? said
  return at > 0 && at + 1 < way.steps.length + (way.stays ? 0 : 1) ? at : null
}

/**
 * The turn of a mission is written for the place his way arrives at: the gate, the corner, the door with his finger on the
 * bell. It is asked when only the way's end is ahead of him. These are the ones written for the road before the way's last
 * line (that line answers the turn, or comes after it), a mission or one way of it.
 */
export const TURN_ON_THE_WAY: ReadonlySet<string> = new Set([
  'the-promise', // the police line is on the road; the wrong gate comes after it
  'too-dear', // the coins are counted at the coach door; the far gate comes after the ride
  'hta-cup-stall', // the queue is at the stall he is leaving
  'md18-way-out', // he loses his father in the push before he finds him by the lamp post
  'f03-window', 'organiser-shift/ask-her', 'cup-static/next-door', 'away-the-list/both-riders', 'fanzine-proof/show-the-proof',
  'fanzine-letter/the-page', 'fanzine-letter/the-letter', 'coach-rotate/the-shy-one', 'ata-the-window/whistle', 'loyal-taxi/the-cafe',
  // he is still where the question finds him: at the gate, on the stairs, at the bell; the way's last step is what he does about it
  'f06-envelope/buy', 'f20-picture/pose', 'f30-tickets/home', 'm06-double-knot/bolt', 'm09-wind/run', 'm09-wind/deputy', 'hall-small-to-sew/stencil',
  'home-the-seat/move-a-step', 'doc-rebuild/shoes-and-ticket', 'kit-dry-top/the-peg', 'ul08-loud-one/repair', 'badge-duty/the-desk',
  'aek-leaves-early/leave-with-him', 'oly-dont-throw/let-him', 'f10-way/stay', 'f15-trusted/later', 'f26-one-evening/not', 'm01-frequency/yard',
  'm12-paycheck/dad', 'm22-dads-pace/the-cab', 'md12-back/seat', 'md15-last-stretch/early', 'ul01-wrong-song/move', 'ul05-banner/own-design', 'zri-the-coat',
  // his way has a line that answers it already: asked as near to that line as it can be, until the way has a turn of its own (the script's)
  'aek-other-room/now', 'aek-return-it/tear', 'oly-unfold/corridor', 'ata-dont-throw/unfold', 'stp-ink-runs/skip-letter', 'par-after-the-lead/rub-out',
  'fen-busy-line/own-up', 'raj-stamp/by-hand', 'raj-after-a-loss/let-dad', 'raj-changed-hand/record', 'zri-through-the-window/ask', 'zri-which-cup/friend-shows',
  'home-a-sentence/say-it-now', 'draw-the-window/the-holder', 'intl-scarf/the-shift-lead', 'r-story-s3/ask-someone', 'local-uni/ask', 'found-morning/trained-hand',
  'r-comm-s3/open-the-tin', 'move-down/the-mates-sofa',
])
/**
 * The turns that happen in the ground itself: the queue closing round him at the gate, the crew waving across the terrace, no
 * step that is his yet, a small hand on his sleeve under the noise. A night lived inside has one step more, the rail
 * (`job.ts → barrierSpot`), and these are asked between the two: he has arrived. The small chapters of the matchday the same
 * (`job.ts → climbs`). A night lived outside asks them where it always did, before its last step.
 */
export const TURN_INSIDE: ReadonlySet<string> = new Set(['the-way-in', 'the-same-step', 'the-new-gate', 'their-first'])
/** the turn is asked past the gate (a chapter's, or a club's own night that says so: story/lived.ts) */
export const asksInside = (m: Pick<Mission, 'id' | 'lived'>): boolean => TURN_INSIDE.has(m.id) || m.lived?.turn === 'gate'
/** the step after which a way's turn is asked, of the `steps` the way is written with, its end counted (never before its game) */
export function turnStep(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'>, approachId: string, steps: number): number {
  const last = Math.max(0, steps - 2), early = TURN_ON_THE_WAY.has(m.id) || TURN_ON_THE_WAY.has(`${m.id}/${approachId}`)
  return Math.min(last, Math.max(opensAt(m, approachId) ?? 0, early ? last - 1 : last))
}

/** the variant the way's game plays in (a card act opened by a chapter of the written life) */
/** the version an answer opens when it is itself the going (`call.ts → TURN_ACTS`), by mission */
export const TURN_V: Readonly<Record<string, {act: string; v: string}>> = {
  'nobody-went-home': {act: 'eye-level', v: 'late'}, 'half-a-loaf': {act: HUSH_ID, v: 'kitchen'}, 'wrong-shirt': {act: HUSH_ID, v: 'dad'},
}
export function wayActVariant(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place'> | null, approachId: string | undefined, act: ActId): string | undefined {
  if (!m || !approachId) return undefined
  const w = wayAct(m, approachId)
  const t = TURN_V[m.id]
  return w?.act === act ? w.v : t?.act === act ? t.v : undefined
}

/**
 * Where the act that opens now is played (`acts/stage.ts`): the place of the step it belongs to (the way's own game at
 * its step, a line's act where that line is said), else the mission's place; then the set, the room and the picture for
 * this club and year. A drama or the QA stand with no mission plays it in its own room.
 */
export function wayStage(m: Pick<Mission, 'id' | 'approaches' | 'giver' | 'place' | 'converge'> | null, approachId: string | undefined, act: string, club: string, year: number | null): ActStage {
  const w = m && approachId ? wayAct(m, approachId) : null
  const steps = m?.approaches.find(x => x.id === approachId)?.steps ?? []
  const said = steps.findIndex(s => s.do === 'talk' && actAfterSay(s.say) === act)
  const at = w?.act === act ? w.at : said >= 0 ? said : null
  return actStage({act, place: m ? placeOfAct(m, approachId, at) : null, year, club})
}

/** he has chosen a way in the talk, and the game belongs to that way: the choice was his yes (rule life-one-yes). The call
 *  (`call.ts`) is for a moment nobody has asked him about yet: the end's megaphone, a drama, a mission with no way chosen */
export const saidYes = (o: {mission: string; plan: string | null}): boolean => { const [mid, ap] = (o.plan ?? '').split('/'); return mid === o.mission && !!ap }
