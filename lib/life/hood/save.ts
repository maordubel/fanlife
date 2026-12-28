/**
 * LIFE · the hood — save, continue and settings (pure encode/decode; storage is passed in and every touch is guarded).
 * One save per club, namespaced by the club id. A browser without storage (private mode, blocked, full) is never an error:
 * every function answers "nothing saved" and the game plays on.
 */
import {doorReturn, nearestOpen, openGround} from '../rush/sim'
import type {HoodRun, JobState} from './run'
import type {PlaceId} from './types'
import {inVenue, VENUES, type VenueId} from './places/venue'
import {newLife} from './story/director'
import {ROUTES, STAGES, type StoryState} from './story/types'
import {readBinds} from './keymap'
import {PACE_LAYOUT} from './story/pace'

/** the story's own part of a save: the director's state, and where the open mission stands in the street */
export type StorySave = {state: StoryState; /** the open mission's approach, as `mission/approach` */ plan: string | null; /** the complication's answer, once given */ choice: string | null}
export type HoodSave = {v: 1; name: string; job: JobState; step: number; got: boolean[]; x: number; z: number; /** which way he faced (absent in older saves: he faces up the street) */ heading?: number; t: number; waypoint: PlaceId | null; wear: boolean; /** absent in a save from before the story: such a save starts the story at its beginning */ story?: StorySave; /** the street's clock, minutes of the day (absent in a save from before the day turned: it opens on the matchday afternoon) */ clock?: number; /** THE ALBUM's stickers found in the street, by id, in the order found */ cards?: string[]; /** the kit years bought off the kiosk rail (cupboard.ts) */ shirts?: number[]; /** the same shirts by their kit-index id (kitIds.ts): the id holds when the archive is re-cut */ kits?: string[]; /** the story day of the last slip filled in (slip.ts) */ slip?: string; /** the city cut this was saved on (district/level.ts CITY_LAYOUT; absent in a save from before) */ lay?: number; /** when this copy was written (ms since 1970): a tie-break between devices (cloud.ts) */ at?: number; /** the cloud revision this copy last agreed with (0: never synced) */ rev?: number; /** the life as it stood before the decision now being played (story/miss.ts): Try again puts it back */ miss?: MissSnap; /** the step layout `step` counts in (story/pace.ts → PACE_LAYOUT; absent: an older save, read by its `at`) */ pace?: number}
/** the snapshot taken before a decision that can be missed: the mission, and the whole save as it stood (never itself holding a snapshot) */
export type MissSnap = {mission: string; at: HoodSave}
export type HoodSettings = {sound: boolean; invert: boolean; quality: 'lite' | 'high' | null; reduced: boolean; /** the score's volume, 0..1 (music.ts): off, low or normal */ music: number; /** keep the screen awake while playing (lifecycle.ts, wake.ts) */ keepAwake: boolean; /** the performance meter over the game (perf.ts) */ perf?: boolean; /** story sounds as words, sound on or off (soundCaption.ts); absent: on */ captions?: boolean; /** his own keys (keymap.ts) */ keys?: import('./keymap').KeyBinds; /** the narrator and the characters' voices (voice.ts); absent: on */ voices?: boolean; /** the language of the texts on the screen (lang.ts); absent: the club's own */ lang?: import('./lang').Lang}
export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const DEFAULT_SETTINGS: HoodSettings = {sound: true, invert: false, quality: null, reduced: false, music: 0.8, keepAwake: true, captions: true}
/** the three music steps the settings offer */
export const MUSIC_STEPS = {off: 0, low: 0.45, full: 0.8} as const
export const saveKey = (clubId: string): string => `fanlife.life.hood.v1.${clubId}`
export const settingsKey = 'fanlife.life.hood.settings.v1'
/** the street's own places, each once (a place added to PlaceId and not here fails to compile); the neighbourhood's come from VENUES */
const STREET_PLACES: Record<Exclude<PlaceId, VenueId>, true> = {home: true, kiosk: true, corner: true, school: true, pitch: true, ground: true, hall: true, 'club-store': true, 'fanlife-store': true}
/** every place a saved waypoint may name (derived, never a hand copy: audit 21.12.2026) */
export const SAVE_PLACES: readonly string[] = [...Object.keys(STREET_PLACES), ...VENUES]

/** the browser's storage, or null where it is missing or refuses */
export function browserStore(): Store | null {
  try { const s = window.localStorage; s.getItem('x'); return s } catch { return null }
}

const num = (v: unknown, d: number) => typeof v === 'number' && Number.isFinite(v) ? v : d
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const strs = (v: unknown, max = 64) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, max) : []

/** a stored story, or null when it is not one (a garbled story never breaks the save: the life starts again) */
export function parseStory(v: unknown): StorySave | null {
  if (!isObj(v) || !isObj(v.state)) return null
  const o = v.state, base = newLife()
  if (o.v !== 1) return null
  const flags: StoryState['flags'] = {}
  if (isObj(o.flags)) for (const [k, x] of Object.entries(o.flags)) if (typeof x === 'string' || typeof x === 'number' || typeof x === 'boolean') flags[k] = x
  const bonds: StoryState['bonds'] = {}
  if (isObj(o.bonds)) for (const [k, x] of Object.entries(o.bonds)) if (typeof x === 'number' && Number.isFinite(x)) bonds[k] = x
  const times: StoryState['times'] = {}
  if (isObj(o.times)) for (const [k, x] of Object.entries(o.times)) if (typeof x === 'number' && Number.isFinite(x)) times[k] = Math.max(0, Math.floor(x))
  const open = isObj(o.open) && typeof o.open.id === 'string' && typeof o.open.approach === 'string' ? {id: o.open.id, approach: o.open.approach} : null
  const state: StoryState = {
    v: 1, age: Math.max(6, Math.min(STAGES[STAGES.length - 1]!.ages[1], Math.floor(num(o.age, base.age)))), week: Math.max(1, Math.floor(num(o.week, 1))), day: Math.max(0, Math.min(6, Math.floor(num(o.day, base.day)))),
    money: Math.max(0, num(o.money, 0)), rep: num(o.rep, 0), flags, bonds, /* (a whole life keeps more than sixty things and lives more than two hundred: a cut here lost the last of them) */ keeps: strs(o.keeps, 1024), done: strs(o.done, 4096), times, open,
    route: ROUTES.includes(o.route as StoryState['route']) ? o.route as StoryState['route'] : 'family',
  }
  return {state, plan: typeof v.plan === 'string' ? v.plan : null, choice: typeof v.choice === 'string' ? v.choice : null}
}

export function parseSave(raw: string | null): HoodSave | null {
  if (!raw) return null
  try {
    const o = JSON.parse(raw) as Partial<HoodSave>
    if (!o || o.v !== 1 || (o.job !== 'idle' && o.job !== 'active' && o.job !== 'done')) return null
    return {
      v: 1, name: typeof o.name === 'string' ? o.name.slice(0, 14) : '', job: o.job, step: Math.max(0, Math.floor(num(o.step, 0))),
      got: Array.isArray(o.got) ? o.got.map(Boolean).slice(0, 1024) : [], x: num(o.x, 0), z: num(o.z, 0), t: Math.max(0, num(o.t, 0)),
      waypoint: typeof o.waypoint === 'string' && SAVE_PLACES.includes(o.waypoint) ? o.waypoint as PlaceId : null, wear: o.wear !== false,
      ...(o.story !== undefined ? (() => { const st = parseStory(o.story); return st ? {story: st} : {} })() : {}),
      ...(typeof o.clock === 'number' && Number.isFinite(o.clock) ? {clock: ((o.clock % 1440) + 1440) % 1440} : {}),
      ...(Array.isArray(o.kits) ? {kits: [...new Set(strs(o.kits, 200).filter(x => x.length <= 120))]} : {}),
      ...(Array.isArray(o.shirts) ? {shirts: [...new Set(o.shirts.filter((x): x is number => Number.isInteger(x) && x > 1850 && x < 2200))].slice(0, 200)} : {}),
      ...(typeof o.slip === 'string' && /^w\d{1,4}d\d$/.test(o.slip) ? {slip: o.slip} : {}),
      ...(typeof o.lay === 'number' && Number.isInteger(o.lay) && o.lay > 0 ? {lay: o.lay} : {}),
      ...(typeof o.at === 'number' && Number.isFinite(o.at) && o.at > 0 ? {at: Math.floor(o.at)} : {}),
      ...(typeof o.rev === 'number' && Number.isInteger(o.rev) && o.rev >= 0 ? {rev: o.rev} : {}),
      ...(typeof o.pace === 'number' && Number.isInteger(o.pace) && o.pace > 0 ? {pace: o.pace} : {}),
      ...(isObj(o.miss) && typeof o.miss.mission === 'string' && /^[a-z0-9-]{1,60}$/.test(o.miss.mission) ? (() => { const at = parseSave(JSON.stringify({...(o.miss.at as object), miss: undefined})); return at ? {miss: {mission: o.miss.mission as string, at}} : {} })() : {}),
      ...(Array.isArray(o.cards) ? {cards: [...new Set(o.cards.filter((x): x is string => typeof x === 'string' && /^[a-z0-9-]{2,60}:(?:\d{1,3}|p:[a-z0-9_-]{1,80})(?:@\d{4})?$/.test(x)))].slice(0, 600)} : {}),
    }
  } catch { return null }
}

/** the last good copy before the newest (GOLD bible §22: keep the last two good snapshots) */
export const prevKey = (clubId: string): string => `${saveKey(clubId)}.prev`
/** a short checksum of a save's body: a copy cut short by a full disk or a killed tab is not taken for a life */
export function checksum(body: string): string {
  let h = 2166136261
  for (let i = 0; i < body.length; i++) { h ^= body.charCodeAt(i); h = Math.imul(h, 16777619) }
  return (h >>> 0).toString(36)
}
const seal = (save: HoodSave): string => { const body = JSON.stringify(save); return JSON.stringify({sum: checksum(body), body}) }
/** a stored copy: a sealed one is checked; an older plain one (before the seal) is read as it is */
function unseal(raw: string | null): HoodSave | null {
  if (!raw) return null
  try {
    const o = JSON.parse(raw) as {sum?: unknown; body?: unknown}
    if (o && typeof o.sum === 'string' && typeof o.body === 'string') return checksum(o.body) === o.sum ? parseSave(o.body) : null
  } catch { return null }
  return parseSave(raw)
}

/** the newest good copy; when it is damaged, the one before it */
export function readSave(store: Store | null, clubId: string): HoodSave | null {
  try { return store ? unseal(store.getItem(saveKey(clubId))) ?? unseal(store.getItem(prevKey(clubId))) : null } catch { return null }
}
/** true only when the copy was really written: never a false "saved" (the old good copy is kept as the one before) */
export function writeSave(store: Store | null, clubId: string, save: HoodSave): boolean {
  try {
    if (!store) return false
    const cur = store.getItem(saveKey(clubId))
    if (cur && unseal(cur)) { try { store.setItem(prevKey(clubId), cur) } catch { /* the newest still goes first */ } }
    const raw = seal(save)
    store.setItem(saveKey(clubId), raw)
    return store.getItem(saveKey(clubId)) === raw
  } catch { return false }
}
/** the copy before the newest, on its own (U30 Load previous save) */
export function readPrev(store: Store | null, clubId: string): HoodSave | null {
  try { return store ? unseal(store.getItem(prevKey(clubId))) : null } catch { return null }
}
/** a life is open in a tab: set while he plays, cleared when he leaves through the menu. Still set at launch means the
 *  last session was cut off (a killed tab, a closed app): the title offers U30, Resume or Load previous save */
export const openKey = (clubId: string): string => `${saveKey(clubId)}.open`
export function markOpen(store: Store | null, clubId: string, on: boolean): void { try { if (on) store?.setItem(openKey(clubId), '1'); else store?.removeItem(openKey(clubId)) } catch { /* nothing */ } }
export function wasCutOff(store: Store | null, clubId: string): boolean { try { return store?.getItem(openKey(clubId)) === '1' && !!readPrev(store, clubId) } catch { return false } }
/** put the copy before the newest back as the newest (the newest is kept as the one before, nothing is lost) */
export function restorePrev(store: Store | null, clubId: string): HoodSave | null {
  try { if (!store) return null; const cur = store.getItem(saveKey(clubId)), prev = store.getItem(prevKey(clubId)); if (!prev || !unseal(prev)) return null
    store.setItem(saveKey(clubId), prev); if (cur) store.setItem(prevKey(clubId), cur); return unseal(prev) } catch { return null }
}
export function clearSave(store: Store | null, clubId: string): void { try { store?.removeItem(saveKey(clubId)); store?.removeItem(prevKey(clubId)); store?.removeItem(openKey(clubId)) } catch { /* nothing to clear */ } }

export function readSettings(store: Store | null): HoodSettings {
  try {
    const o = JSON.parse(store?.getItem(settingsKey) ?? 'null') as Partial<HoodSettings> | null
    if (!o) return {...DEFAULT_SETTINGS}
    return {sound: o.sound !== false, invert: o.invert === true, quality: o.quality === 'lite' || o.quality === 'high' ? o.quality : null, reduced: o.reduced === true, music: typeof o.music === 'number' && Number.isFinite(o.music) ? Math.max(0, Math.min(1, o.music)) : DEFAULT_SETTINGS.music, keepAwake: o.keepAwake !== false, perf: o.perf === true, captions: o.captions !== false, keys: readBinds((o as {keys?: unknown}).keys), voices: o.voices !== false, ...((l => l === 'en' || l === 'he' || l === 'el' ? {lang: l as import('./lang').Lang} : {}))((o as {lang?: unknown}).lang)}
  } catch { return {...DEFAULT_SETTINGS} }
}
export function writeSettings(store: Store | null, s: HoodSettings): void { try { store?.setItem(settingsKey, JSON.stringify(s)) } catch { /* not saved */ } }

export function snapshot(run: HoodRun, name: string, waypoint: PlaceId | null, wear: boolean, story?: StorySave, clock?: number, cards?: readonly string[], more?: {shirts?: readonly number[]; kits?: readonly string[]; slip?: string | null; miss?: MissSnap | null}): HoodSave {
  const {sim} = run
  return {v: 1, name, job: run.job, step: sim.step, got: [...sim.got], x: sim.x, z: sim.z, heading: Math.round(sim.heading * 1000) / 1000, t: sim.t, waypoint, wear, ...(story ? {story} : {}), ...(typeof clock === 'number' ? {clock: Math.round(clock * 10) / 10} : {}), ...(cards?.length ? {cards: [...cards]} : {}), ...(more?.shirts?.length ? {shirts: [...more.shirts]} : {}), ...(more?.kits?.length ? {kits: [...more.kits]} : {}), ...(more?.slip ? {slip: more.slip} : {}), ...(more?.miss ? {miss: more.miss} : {}), ...(run.level?.hood?.city?.layout ? {lay: run.level.hood.city.layout} : {}), pace: PACE_LAYOUT, at: Date.now()}
}

/** just inside a place's front, beside its door: at its door (a front is a wall since 24.12.2026, and a chair may close the corner behind it) */
function offTheFront({sim, level}: HoodRun): void {
  const v = Object.values(level.hood?.venues ?? {}).find(q => q && !q.rooms[0]?.open && inVenue(q, sim.x, sim.z) && (sim.z - q.frontZ) * q.dir < 2.5)
  if (v && openGround(level, v.door.x, v.door.z + v.dir)) { sim.x = v.door.x; sim.z = v.door.z + v.dir }
}
/** a life saved in a home before homes had their time (hood/homesShown.ts) wakes on its step: the door is somebody else's until the story comes to it */
export function outOfShut({sim, level}: HoodRun, shut: ReadonlySet<string>): void {
  for (const id of shut) { const v = level.hood?.venues?.[id as VenueId]
    if (v && inVenue(v, sim.x, sim.z)) { const at = doorReturn(level, {door: v.door, face: {x: 0, z: -v.dir}}); sim.x = at.x; sim.z = at.z; sim.heading = Math.atan2(0, -v.dir); return } }
}

/** put a saved life back into a fresh run; a save that no longer fits the level restores only what fits */
export function restore(run: HoodRun, s: HoodSave): void {
  const {sim, level} = run, n = level.steps.length
  run.job = s.job
  const j = level.hood!.jobs[0]
  sim.step = s.job === 'idle' || s.job === 'done' || !j ? n : Math.min(Math.max(s.step, j.from), n - 1)
  sim.got = sim.got.map((_, i) => !!s.got[i])
  const b = level.bounds
  if (s.x >= b.x0 && s.x <= b.x1 && s.z >= b.z0 && s.z <= b.z1) {
    // Older layouts stored absolute positions. Resolve once before the first camera frame, on every level: the made-up
    // street moves its blocks too (fast-check, tests/life-model-save.test.ts, found an old save inside one).
    // Keep the fresh spawn if only a distant road (possibly across the city) fits.
    // A plan this layout set beside its street (district/level.ts → moved) carries a save that stood in its old lot along
    // with it, so he is still in the same room; where the carried spot is not open, he steps out of that room's door.
    const was = s.lay === level.hood?.city?.layout ? undefined : level.hood?.city?.moved?.find(m => s.x >= m.lot.x0 && s.x <= m.lot.x1 && s.z >= m.lot.z0 && s.z <= m.lot.z1)
    if (was) {
      const to = {x: s.x + was.dx, z: s.z + was.dz}
      const at = openGround(level, to.x, to.z) ? to : doorReturn(level, was)
      sim.x = at.x; sim.z = at.z; offTheFront(run)
      if (typeof s.heading === 'number' && Number.isFinite(s.heading)) sim.heading = s.heading
      sim.t = s.t
      return
    }
    const pos = nearestOpen(level, s.x, s.z, 8)
    if (pos && Math.hypot(pos.x - s.x, pos.z - s.z) <= 8 &&
        pos.x >= b.x0 && pos.x <= b.x1 && pos.z >= b.z0 && pos.z <= b.z1) {
      sim.x = pos.x; sim.z = pos.z
      offTheFront(run)
    }
  }
  if (typeof s.heading === 'number' && Number.isFinite(s.heading)) sim.heading = s.heading
  sim.t = s.t
}
