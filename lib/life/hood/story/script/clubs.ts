/**
 * LIFE · the hood — the CLUB TREATMENTS of the owner's production screenplay (`LOCAL.*`, the master catalog's eleven
 * club-specific paths), each a side mission of the hood's loop that only its own club's life is offered (`track:<club>`,
 * the flag a life on that club starts with). A person gives it → two ways, always open → one complication → the last
 * word (the screenplay's "play and cut") → one last step → an aftermath.
 *
 * Data only, club-agnostic words: no club name, no date, no score, no real person here or in `words-clubs.ts`. The
 * scene's night reaches the screen only through the Fitter: the mission's `template` is fitted to the archive row the
 * club layer chose for it (`lib/clubs/life/local-nights.ts`); READY prints that row as recorded, anything else plays the
 * same mission as a personal chapter with no date and no score. The people are THE WORKER's roles (`CastWho`), named per
 * club by the cast layer (`cast-words.ts`, from the directors' book).
 *
 * The age: the catalog's year of the scene, less the hero's birth year on that club's track (the book's), never under
 * the life's first age; a club with no track in this repository takes rule 139's year. A scene with no year in the
 * catalog is lived as the child the screenplay shows. A scene before the life's first age (Petah Tikva's first visit) is
 * offered when the life opens, seen from the companion, and dated at his real age (`localNightAge`).
 */
import type {Mission} from '../types'
import {STAGES, type StageId} from '../types'
import type {Challenge} from '../challenge/table'
import {trackBorn, trackFlag} from '../tracks'
import type {Chapter} from './types'
import {get, go, owner, promise, sf, talk} from './types'

/** rule 139: the life's birth year where a club's track does not set one */
export const DEFAULT_BORN = 1978

export type LocalChapter = Omit<Chapter, 'after' | 'age'> & {
  /** the catalog's code (`LOCAL.OLY` …) */
  code: string
  /** the club, as its pack id */
  club: string
  /** the catalog's year of the scene (null: none given; `age` then says how old he is) */
  year: number | null
  /** only when `year` is null */
  age?: number
  /** under five: the scene is seen from the companion (his father), never as the hero's own memory */
  seen?: 'companion'
  /** the RUSH template the Fitter fits to the night the club layer chose (null: the scene stands on no match) */
  template: string | null
}

const s = (id: string, k: string) => `story.s.${id}.${k}`
const timed = (seconds: number): Challenge => ({kind: 'timed', clock: {reason: 'kickoff', seconds}})

export const LOCALS: readonly LocalChapter[] = [
  /* LOCAL.HTA — after the other whistle: the near pitch with Dad, or the far result on a friend's radio.
   * Approved by the owner as written (7.12.2026): the words never name the other match of that day. */
  {id: 'local-hta', code: 'LOCAL.HTA', club: 'hapoel-tel-aviv', year: 1998, template: 'kickoff-run', scenes: ['LOCAL.HTA'], giver: ['dad', 'dad'], place: 'ground', day: 'matchday', mood: 'slow', verbs: ['radio-dial', 'four-sightlines'], fail: 'missed-moment',
    ways: [
      {id: 'near', steps: [talk('dad', s('local-hta', 'near')), go('ground')], fx: [sf('LOCAL.HTA', 'saw', 'near'), {bond: 'dad', n: 1}]},
      {id: 'radio', steps: [go('ground'), talk('mate', s('local-hta', 'radio'))], fx: [sf('LOCAL.HTA', 'saw', 'radio'), {bond: 'mate', n: 1}], challenge: timed(90)},
    ],
    turn: [{id: 'ask', fx: [{bond: 'dad', n: 1}]}, {id: 'listen', fx: [{bond: 'mate', n: 1}]}],
    close: {who: 'mate', choices: [
      {id: 'scarf', fx: [{drop: 'scarf'}, owner('scarf', 'mate'), {bond: 'mate', n: 2}]},
      {id: 'sit', fx: [{bond: 'mate', n: 1}, {keep: 'other-whistle'}]}]},
    converge: talk('dad', s('local-hta', 'end')),
    aftermath: [{rep: 1}]},
  /* LOCAL.HPT — the man who hugged me: the first visit, a goal, a stranger's arms, a folded ticket at home. The hero is
   * about one (owner, 7.12.2026: born 1984 on this track), so the night is played from his father's arms: the companion's
   * view (rule: under five, the companion's point of view). It is offered when the life opens, and dated at his real age. */
  {id: 'local-hpt', code: 'LOCAL.HPT', club: 'hapoel-petah-tikva', year: 1985, seen: 'companion', template: 'first-step', scenes: ['LOCAL.HPT'], giver: ['dad', 'dad'], place: 'ground', day: 'matchday', mood: 'slow', verbs: ['find-my-people', 'who-was-there'], fail: 'none',
    ways: [
      {id: 'arms', steps: [talk('dad', s('local-hpt', 'arms')), go('ground')], fx: [{bond: 'dad', n: 1}]},
      {id: 'shoulders', steps: [go('ground'), talk('dad', s('local-hpt', 'shoulders'))], fx: [{bond: 'dad', n: 2}]},
    ],
    turn: [{id: 'hug-back', fx: [sf('LOCAL.HPT', 'hug', 'back')]}, {id: 'hold-on', fx: [sf('LOCAL.HPT', 'hug', 'held'), {bond: 'dad', n: 1}]}],
    close: {who: 'dad', choices: [
      {id: 'keep', fx: [{keep: 'hug-ticket'}]},
      {id: 'ask', fx: [{bond: 'dad', n: 1}, promise('next-home', 'made')]}]},
    converge: talk('dad', s('local-hpt', 'end')),
    aftermath: [{bond: 'dad', n: 1}]},
  /* LOCAL.PAO — the pencil from the away leg: two slips side by side, and the walk to the phone */
  {id: 'local-pao', code: 'LOCAL.PAO', club: 'panathinaikos', year: 1996, template: 'europe-night', scenes: ['LOCAL.PAO'], giver: ['mate', 'mate'], place: 'home', day: 'matchday', mood: 'slow', verbs: ['who-was-there', 'radio-dial'], fail: 'none',
    ways: [
      {id: 'align', steps: [get('home', 'paper'), talk('mate', s('local-pao', 'align'))], fx: [sf('LOCAL.PAO', 'way', 'align')]},
      {id: 'phone', steps: [go('corner'), talk('mate', s('local-pao', 'phone'))], fx: [sf('LOCAL.PAO', 'way', 'phone'), {bond: 'mate', n: 1}]},
    ],
    turn: [{id: 'ring', fx: [{bond: 'mate', n: 1}]}, {id: 'stay', fx: [{bond: 'mate', n: 2}]}],
    close: {who: 'mate', choices: [
      {id: 'wait', fx: [promise('tell-dad', 'made')]},
      {id: 'slip', fx: [owner('two-slips', 'mate'), {bond: 'mate', n: 1}]}]},
    converge: go('home'),
    aftermath: [{keep: 'two-slips'}]},
  /* LOCAL.AEK — enough room for two names: a report from the other city, a caption that keeps the visitor's credit */
  {id: 'local-aek', code: 'LOCAL.AEK', club: 'aek-athens', year: 1999, template: 'clipping-hunt', scenes: ['LOCAL.AEK'], giver: ['keren', 'neighbour'], place: 'home', day: 'any', mood: 'slow', verbs: ['who-was-there', 'fanzine-deadline'], fail: 'none',
    ways: [
      {id: 'small-pen', steps: [get('kiosk', 'paper'), talk('neighbour', s('local-aek', 'small-pen'))], fx: [sf('LOCAL.AEK', 'caption', 'both')]},
      {id: 'two-lines', steps: [go('school'), talk('neighbour', s('local-aek', 'two-lines'))], fx: [sf('LOCAL.AEK', 'caption', 'two-lines')]},
    ],
    turn: [{id: 'smaller', fx: [{bond: 'neighbour', n: 1}]}, {id: 'ask-first', fx: [{bond: 'neighbour', n: 2}]}],
    close: {who: 'keren', choices: [
      {id: 'both', fx: [{keep: 'caption-credit'}, {rep: 1}]},
      {id: 'private', fx: [owner('caption-credit', 'neighbour'), {bond: 'neighbour', n: 1}]}]},
    converge: talk('neighbour', s('local-aek', 'end')),
    aftermath: [{bond: 'neighbour', n: 1}]},
  /* LOCAL.OLY — the back of the receipt: the shoot-out counted at a stall while the queue keeps moving */
  {id: 'local-oly', code: 'LOCAL.OLY', club: 'olympiacos', year: 2009, template: 'cup-final-trip', scenes: ['LOCAL.OLY'], giver: ['kiosk', 'kiosk'], place: 'ground', day: 'matchday', mood: 'slow', verbs: ['penalty-wall', 'late-shift'], fail: 'missed-moment',
    ways: [
      // he takes the tray so the vendor can watch: helping somebody is never a way that can be missed
      {id: 'tray', steps: [get('kiosk', 'bag', 2), talk('kiosk', s('local-oly', 'tray'))], fx: [sf('LOCAL.OLY', 'way', 'tray'), {bond: 'kiosk', n: 2}]},
      {id: 'tally', steps: [go('ground'), talk('kiosk', s('local-oly', 'tally'))], fx: [sf('LOCAL.OLY', 'way', 'tally')], challenge: timed(90)},
    ],
    turn: [{id: 'swap', fx: [{bond: 'kiosk', n: 1}]}, {id: 'keep-count', fx: [{rep: 1}]}],
    close: {who: 'kiosk', choices: [
      {id: 'carry', fx: [{keep: 'receipt-tally'}]},
      {id: 'count', fx: [{keep: 'receipt-tally'}, owner('receipt-copy', 'kiosk')]}]},
    converge: talk('kiosk', s('local-oly', 'end')),
    aftermath: [{bond: 'kiosk', n: 1}]},
  /* LOCAL.CEL — the radio two doors down: half a sentence of news, and a customer asked in to hear the rest */
  {id: 'local-cel', code: 'LOCAL.CEL', club: 'celtic', year: 1994, template: null, scenes: ['LOCAL.CEL'], giver: ['kiosk', 'kiosk'], place: 'kiosk', day: 'any', mood: 'slow', verbs: ['radio-dial', 'who-was-there'], fail: 'none',
    ways: [
      {id: 'bulletin', steps: [go('kiosk'), talk('kiosk', s('local-cel', 'bulletin'))], fx: [sf('LOCAL.CEL', 'heard', 'bulletin')]},
      {id: 'invite', steps: [talk('neighbour', s('local-cel', 'invite')), go('kiosk')], fx: [sf('LOCAL.CEL', 'heard', 'together'), {bond: 'neighbour', n: 1}]},
    ],
    turn: [{id: 'half', fx: [{rep: 1}]}, {id: 'wait', fx: [{bond: 'kiosk', n: 1}]}],
    close: {who: 'kiosk', choices: [
      {id: 'stay', fx: [{bond: 'neighbour', n: 2}]},
      {id: 'confirm', fx: [{bond: 'kiosk', n: 1}, {keep: 'bulletin-note'}]}]},
    converge: talk('kiosk', s('local-cel', 'end')),
    aftermath: [{bond: 'kiosk', n: 1}]},
  /* LOCAL.STP — one extra print: two impressions lined up for somebody who worked through the game */
  {id: 'local-stp', code: 'LOCAL.STP', club: 'st-pauli', year: 2003, template: null, scenes: ['LOCAL.STP'], giver: ['mate', 'mate'], place: 'school', day: 'any', mood: 'slow', verbs: ['print-room', 'banner-crew'], fail: 'none',
    ways: [
      {id: 'ink', steps: [get('kiosk', 'paint'), talk('mate', s('local-stp', 'ink'))], fx: [sf('LOCAL.STP', 'way', 'ink')]},
      {id: 'paper', steps: [get('home', 'paper'), go('school')], fx: [sf('LOCAL.STP', 'way', 'paper')]},
    ],
    turn: [{id: 'again', fx: [{bond: 'mate', n: 1}]}, {id: 'leave-it', fx: [{rep: 1}]}],
    close: {who: 'mate', choices: [
      {id: 'gift', fx: [owner('crooked-print', 'mate'), {bond: 'mate', n: 2}]},
      {id: 'together', fx: [{keep: 'crooked-print'}, {bond: 'mate', n: 1}]}]},
    converge: talk('mate', s('local-stp', 'end')),
    aftermath: [{rep: 1}]},
  /* LOCAL.ZRI — the borrowed coat: a photo, two generations, a name written only under a face somebody knows */
  {id: 'local-zri', code: 'LOCAL.ZRI', club: 'zrinjski-mostar', year: null, age: 8, template: null, scenes: ['LOCAL.ZRI'], giver: ['elder', 'neighbour'], place: 'home', day: 'any', mood: 'slow', verbs: ['who-was-there', 'one-exposure'], fail: 'none',
    ways: [
      {id: 'slips', steps: [get('home', 'paper'), talk('neighbour', s('local-zri', 'slips'))], fx: [sf('LOCAL.ZRI', 'way', 'slips')]},
      {id: 'street', steps: [go('corner'), talk('neighbour', s('local-zri', 'street'))], fx: [sf('LOCAL.ZRI', 'way', 'street'), {rep: 1}]},
    ],
    turn: [{id: 'that-him', fx: [{bond: 'neighbour', n: 1}]}, {id: 'a-minute', fx: [{bond: 'neighbour', n: 2}]}],
    close: {who: 'elder', choices: [
      {id: 'sunday', fx: [promise('bring-photo', 'made')]},
      {id: 'record', fx: [{keep: 'coat-photo'}]}]},
    converge: talk('neighbour', s('local-zri', 'end')),
    aftermath: [{bond: 'neighbour', n: 1}]},
  /* LOCAL.DIN — the fixture with no score: a scorebox left empty, a hand held, a meeting kept */
  {id: 'local-din', code: 'LOCAL.DIN', club: 'dinamo-zagreb', year: 1990, template: null, scenes: ['LOCAL.DIN'], giver: ['dad', 'dad'], place: 'corner', day: 'matchday', mood: 'slow', verbs: ['find-my-people', 'four-journeys'], fail: 'none',
    ways: [
      {id: 'hand', steps: [talk('dad', s('local-din', 'hand')), go('corner')], fx: [{bond: 'dad', n: 2}]},
      {id: 'scarf', steps: [get('home', 'scarf'), go('corner')], fx: [sf('LOCAL.DIN', 'way', 'scarf')]},
    ],
    turn: [{id: 'empty', fx: [{bond: 'dad', n: 1}]}, {id: 'why', fx: [{bond: 'dad', n: 1}]}],
    close: {who: 'dad', choices: [
      {id: 'wait', fx: [{bond: 'mate', n: 1}]},
      {id: 'home', fx: [promise('meet-again', 'made')]}]},
    converge: talk('dad', s('local-din', 'end')),
    aftermath: [{keep: 'empty-scorebox'}]},
  /* LOCAL.PAR — the number in the margin: a lost away leg, a first-leg slip, and the tie read out before the neighbours do */
  {id: 'local-par', code: 'LOCAL.PAR', club: 'partizan-belgrade', year: 1989, template: 'europe-night', scenes: ['LOCAL.PAR'], giver: ['neighbour', 'neighbour'], place: 'home', day: 'any', mood: 'slow', verbs: ['who-was-there', 'radio-dial'], fail: 'none',
    ways: [
      {id: 'slip', steps: [get('home', 'paper'), talk('neighbour', s('local-par', 'slip'))], fx: [sf('LOCAL.PAR', 'way', 'slip')]},
      {id: 'turn-over', steps: [talk('mate', s('local-par', 'turn-over')), go('home')], fx: [sf('LOCAL.PAR', 'way', 'turn-over'), {bond: 'mate', n: 1}]},
    ],
    turn: [{id: 'explain', fx: [{bond: 'neighbour', n: 1}]}, {id: 'let-him', fx: [{bond: 'mate', n: 1}]}],
    close: {who: 'neighbour', choices: [
      {id: 'explain', fx: [{keep: 'margin-number'}, {bond: 'neighbour', n: 1}]},
      {id: 'pencil', fx: [owner('margin-number', 'mate'), {bond: 'mate', n: 2}]}]},
    converge: talk('neighbour', s('local-par', 'end')),
    aftermath: [{rep: 1}]},
  /* LOCAL.UNI — we moved the view: two photos, an old sightline found on a new terrace, a place Dad can find */
  {id: 'local-uni', code: 'LOCAL.UNI', club: 'union-berlin', year: 2008, template: null, scenes: ['LOCAL.UNI'], giver: ['mate', 'mate'], place: 'ground', day: 'any', mood: 'slow', verbs: ['four-sightlines', 'one-exposure'], fail: 'none',
    ways: [
      {id: 'photos', steps: [get('home', 'paper'), go('ground')], fx: [sf('LOCAL.UNI', 'way', 'photos')]},
      {id: 'ask', steps: [talk('mate', s('local-uni', 'ask')), go('ground')], fx: [sf('LOCAL.UNI', 'way', 'ask'), {bond: 'mate', n: 1}]},
    ],
    turn: [{id: 'mark', fx: [{bond: 'dad', n: 1}]}, {id: 'both', fx: [{bond: 'mate', n: 1}]}],
    close: {who: 'dad', choices: [
      {id: 'landmarks', fx: [{bond: 'dad', n: 2}]},
      {id: 'prints', fx: [{keep: 'two-views'}]}]},
    converge: talk('mate', s('local-uni', 'end')),
    aftermath: [{bond: 'mate', n: 1}]},
]

const stageAt = (age: number): StageId => (STAGES.find(x => age >= x.ages[0] && age <= x.ages[1]) ?? STAGES[STAGES.length - 1]!).id
/** the birth year a club's life is lived from (its track's, else rule 139's) */
export const localBorn = (club: string): number => trackBorn(club) ?? DEFAULT_BORN
/** how old he is in a club's scene */
export const localAge = (c: Pick<LocalChapter, 'club' | 'year' | 'age'>): number => c.year === null ? c.age ?? STAGES[0]!.ages[0] : Math.max(STAGES[0]!.ages[0], c.year - localBorn(c.club))
/** how old he really is on the scene's night (the Fitter's years; under the life's first age for a companion's scene) */
export const localNightAge = (c: Pick<LocalChapter, 'club' | 'year' | 'age'>): number => c.year === null ? localAge(c) : c.year - localBorn(c.club)
/** the scene's year is before the hero's birth on that club's track: it cannot be lived as dated (an owner decision) */
export const bornAfter = (c: Pick<LocalChapter, 'club' | 'year'>): boolean => c.year !== null && c.year < localBorn(c.club)

export function localMission(c: LocalChapter): Mission {
  const age = localAge(c)
  return {
    id: c.id, kind: 'side', stage: stageAt(age), age, giver: c.giver[1], place: c.place, day: c.day,
    needs: {has: [trackFlag(c.club)]},
    approaches: c.ways.map(w => ({id: w.id, steps: w.steps, effects: [...(w.fx ?? [])], ...(w.needs ? {needs: w.needs} : {})})),
    complication: {choices: c.turn.map(t => ({id: t.id, effects: t.fx ?? []}))},
    converge: c.converge, aftermath: c.aftermath, template: c.template, episode: null, shared: c.scenes,
    ...(c.close ? {close: {choices: c.close.choices.map(t => ({id: t.id, effects: t.fx ?? []}))}} : {}),
    fail: c.fail === 'none' ? {kind: 'none', words: ''} : {kind: c.fail, words: `story.miss.${c.id}`, hint: `story.miss.${c.id}.hint`},
  }
}

export const LOCAL_MISSIONS: readonly Mission[] = LOCALS.map(localMission)
export const LOCAL_CHALLENGES: Readonly<Record<string, Challenge>> = Object.fromEntries(LOCALS.flatMap(c => c.ways.flatMap(w => w.challenge ? [[`${c.id}/${w.id}`, w.challenge]] : [])))
/** a club's own treatments (none: the club has none in the catalog) */
export const localsOf = (club: string | null | undefined): LocalChapter[] => LOCALS.filter(c => c.club === club)
export const localOf = (id: string): LocalChapter | null => LOCALS.find(c => c.id === id) ?? null
/** who asks the last word of a club's scene */
export const localCloseWho = (id: string) => localOf(id)?.close?.who ?? null
