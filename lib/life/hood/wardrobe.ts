/**
 * LIFE · the hood — THE WARDROBE (owner, 30.11.2026: "let the user CHOOSE what to wear from his own wardrobe; football
 * supporters have a lucky shirt; an inner collection, exactly like collecting the stickers").
 *
 * Pure. His shirts are a collection: each one is a real season of the club's kit archive (`things.kits`) and he owns it
 * through the life itself, never from the shop's shelf of everything and never a season from his future:
 *   first    the shirt of the chapter at seven (the old `shirt` keep);
 *   window   the new season's shirt of scene the-window-shirt (nine);
 *   dads     an older season out of Dad's wardrobe, once, when the bond with Dad is deep enough;
 *   bought   a season bought at the kiosk with his own money (cupboard.ts, the rail);
 *   given    a shirt a chapter gives (flag `shirt:<year>`).
 * State is flags only (they are saved with the life): `shirt:<year>` how a season came, `wear:year` the one he chose,
 * `lucky:year` the one lucky shirt (his choice, never made for him), `retired:<year>`, and the record of a shirt's nights
 * `shirtnight:<year>:<mission>` = won | drew | lost, written ONLY for a night he has lived (the spoiler gate says so).
 * The lucky shirt changes no result (results are history): it changes what people say and what he feels.
 * No timers, no streaks, no daily reward: nothing here punishes not playing.
 */
import {ON_TOP, WEAR_PRINT, wornPrint} from './shopWear'
import {SHIRT_PRICE} from './slip'
import {kitOfYear, yearOf, type HoodThings, type KitThing} from './things'

export type How = 'first' | 'window' | 'dads' | 'bought' | 'given' | /** a shirt he owns for real, worn from the Swap Room (swapRoom.ts) */ 'real'
export type Outcome = 'won' | 'drew' | 'lost'
export type Flags = Readonly<Record<string, string | number | boolean>>
export type WardState = {born: number | null | undefined; age: number; /** the old `shirt` keep: the first shirt */ keeps: readonly string[]; flags: Flags; bonds: Readonly<Record<string, number>>; /** the seasons bought at the kiosk (the cupboard's own list) */ bought: readonly number[]}
export type Owned = KitThing & {how: How; worn: boolean; lucky: boolean; retired: boolean; record: {won: number; drew: number; lost: number}}
export type WardrobeView = {owned: Owned[]; /** seasons he has lived and does not own: outlines */ missing: KitThing[]; lived: number; mine: number; worn: number | null; lucky: number | null}

export const FIRST_AT = 7, WINDOW_AT = 9, DADS_BOND = 5, DADS_AGE = 12
export const WEAR = 'wear:year', LUCKY = 'lucky:year'
export const shirtFlag = (y: number) => `shirt:${y}`, retiredFlag = (y: number) => `retired:${y}`, nightFlag = (y: number, m: string) => `shirtnight:${y}:${m}`

/** every season he owns and how it came to him; a season past the year he has reached is never his */
export function ownedHow(things: HoodThings | null | undefined, s: WardState): Map<number, How> {
  const out = new Map<number, How>(), now = yearOf(s.born, s.age)
  if (now === null || !things?.kits.length) return out
  const add = (k: KitThing | null, how: How) => { if (k && k.year <= now && !out.has(k.year)) out.set(k.year, how) }
  if (s.keeps.includes('shirt')) add(kitOfYear(things, yearOf(s.born, FIRST_AT)), 'first')
  if (s.flags['scene:the-window-shirt']) add(kitOfYear(things, yearOf(s.born, WINDOW_AT)), 'window')
  for (const y of s.bought) add(things.kits.find(k => k.year === y) ?? null, 'bought')
  if ((s.bonds.dad ?? 0) >= DADS_BOND && s.age >= DADS_AGE && out.size) { const early = kitOfYear(things, (s.born as number) + 2); if (early && early.year < (s.born as number) + FIRST_AT) add(early, 'dads') }
  for (const k of things.kits) if (s.flags[shirtFlag(k.year)]) add(k, s.flags[shirtFlag(k.year)] === 'real' ? 'real' : 'given')
  return out
}

export const recordOf = (flags: Flags, year: number) => { const r = {won: 0, drew: 0, lost: 0}; const p = `shirtnight:${year}:`; for (const [k, v] of Object.entries(flags)) if (k.startsWith(p) && (v === 'won' || v === 'drew' || v === 'lost')) r[v]++; return r }

export function wardrobe(things: HoodThings | null | undefined, s: WardState): WardrobeView {
  const how = ownedHow(things, s), now = yearOf(s.born, s.age), from = yearOf(s.born, FIRST_AT)
  const kits = (things?.kits ?? []).filter(k => k.year <= (now ?? -1))
  const lucky = typeof s.flags[LUCKY] === 'number' && how.has(s.flags[LUCKY] as number) ? s.flags[LUCKY] as number : null
  const keep = kits.filter(k => how.has(k.year)).map(k => k.year)
  const open = keep.filter(y => !s.flags[retiredFlag(y)])
  const chosen = typeof s.flags[WEAR] === 'number' && open.includes(s.flags[WEAR] as number) ? s.flags[WEAR] as number : null
  // something of the FAN LIFE store's or a street top on him: the season's shirt is in the cupboard (shopWear.ts)
  const worn = wornPrint(s.flags) || s.flags[ON_TOP] ? null : chosen ?? (open.length ? Math.max(...open) : null)
  const owned: Owned[] = kits.filter(k => how.has(k.year)).map(k => ({...k, how: how.get(k.year)!, worn: k.year === worn, lucky: k.year === lucky, retired: !!s.flags[retiredFlag(k.year)], record: recordOf(s.flags, k.year)}))
  const lived = kits.filter(k => from !== null && k.year >= from)
  return {owned, missing: lived.filter(k => !how.has(k.year)), lived: new Set([...lived.map(k => k.year), ...keep]).size, mine: keep.length, worn, lucky}
}
/** the season he wears now (null before he has a shirt) */
export const worn = (things: HoodThings | null | undefined, s: WardState): number | null => wardrobe(things, s).worn

const set = (flags: Flags, k: string, v: string | number | boolean): Record<string, string | number | boolean> => ({...flags, [k]: v})
const without = (flags: Flags, k: string) => { const o = {...flags}; delete o[k]; return o }
/** a tap puts a shirt on (only one he owns and has not put in the Box) */
export function chooseShirt(things: HoodThings | null | undefined, s: WardState, year: number): Flags {
  const w = wardrobe(things, s); return w.owned.some(o => o.year === year && !o.retired) ? without(without(set(s.flags, WEAR, year), WEAR_PRINT), ON_TOP) : s.flags
}
/** one lucky shirt at a time; null lets it go. Only his own shirts, only by his hand. */
export function setLucky(things: HoodThings | null | undefined, s: WardState, year: number | null): Flags {
  if (year === null) return without(s.flags, LUCKY)
  return wardrobe(things, s).owned.some(o => o.year === year && !o.retired) ? set(s.flags, LUCKY, year) : s.flags
}
/** the shirt has had its day: into the Box (never worn, never lucky while it is there); he may wear it again */
export function retireShirt(things: HoodThings | null | undefined, s: WardState, year: number): Flags {
  if (!wardrobe(things, s).owned.some(o => o.year === year)) return s.flags
  let f: Flags = set(s.flags, retiredFlag(year), true)
  if (f[LUCKY] === year) f = without(f, LUCKY)
  if (f[WEAR] === year) f = without(f, WEAR)
  return f
}
export const wearAgain = (s: WardState, year: number): Flags => without(s.flags, retiredFlag(year))

/** how a night ended for the club, from the archive's own scoreline; null when the archive did not read it with certainty */
export const outcomeOf = (m: {us: 'home' | 'away'; homeGoals: number; awayGoals: number} | null | undefined): Outcome | null => {
  if (!m) return null
  const us = m.us === 'home' ? m.homeGoals : m.awayGoals, them = m.us === 'home' ? m.awayGoals : m.homeGoals
  return us > them ? 'won' : us < them ? 'lost' : 'drew'
}
/** the night joins the worn shirt's record, only when he has LIVED it (`lived`: the spoiler gate says result) and only once */
export function recordNight(flags: Flags, o: {year: number | null; mission: string; outcome: Outcome | null; lived: boolean}): Flags {
  if (o.year === null || !o.outcome || !o.lived || flags[nightFlag(o.year, o.mission)]) return flags
  return set(flags, nightFlag(o.year, o.mission), o.outcome)
}

/**
 * What people say about the lucky shirt (house voice: short, concrete). `turn` when he turns up in it on a matchday;
 * `after` the night he has just lived in it. Null unless the worn shirt IS the lucky one. A different mouth each time:
 * Dad and the mate take turns by how many nights it has seen.
 */
export function luckyLine(w: WardrobeView, o: {when: 'turn'} | {when: 'after'; outcome: Outcome}): string | null {
  const l = w.owned.find(x => x.lucky && x.worn); if (!l) return null
  const n = l.record.won + l.record.drew + l.record.lost, who = n % 2 === 0 ? 'dad' : 'mate'
  return o.when === 'turn' ? `hood.lucky.turn.${who}` : `hood.lucky.${o.outcome}.${who}`
}

export type KioskWindow = {kit: KitThing; price: number; can: boolean; /** held for him until this story day */ until?: number}
/**
 * The shirt in the kiosk's window this week: one season he has lived and does not own (they take turns by the week, so
 * the window changes without a clock to beat). He can buy it with the money he has, at the game's price, never on credit.
 * Null before his first shirt, or when he owns every season he has lived.
 */
export function kioskWindow(things: HoodThings | null | undefined, s: WardState, money: number, week: number, day?: number): KioskWindow | null {
  if (!s.keeps.includes('shirt')) return null
  const m = wardrobe(things, s).missing; if (!m.length) return null
  // a shirt held for him at the counter stays in the window until its day (GOLD G04: "I can keep it until Thursday")
  const r = reservation(s, week, day), held = r ? m.find(k => k.year === r.year) : null
  return {kit: held ?? m[Math.abs(week) % m.length]!, price: SHIRT_PRICE, can: money >= SHIRT_PRICE, ...(held && r ? {until: r.until} : {})}
}

/** the shirt held for him at the counter: flags `reserve:year` and `reserve:until` (a story day, week·7 + day); gone once that day has passed */
export const RESERVE = 'reserve:year', RESERVE_UNTIL = 'reserve:until', RESERVE_DAYS = 3
export const storyDay = (week: number, day: number): number => week * 7 + day
export function reservation(s: Pick<WardState, 'flags'>, week: number, day?: number): {year: number; until: number} | null {
  const y = s.flags[RESERVE], u = s.flags[RESERVE_UNTIL]
  if (typeof y !== 'number' || typeof u !== 'number') return null
  return day === undefined || storyDay(week, day) <= u ? {year: y, until: u} : null
}
/** hold the window's shirt for a few days when he is short: one hold at a time, never a debt (the flags to set) */
export function reserveShirt(things: HoodThings | null | undefined, s: WardState, money: number, week: number, day: number, year: number): Record<string, number> | null {
  const w = kioskWindow(things, s, money, week, day)
  if (!w || w.kit.year !== year || w.can || reservation(s, week, day)) return null
  return {[RESERVE]: year, [RESERVE_UNTIL]: storyDay(week, day) + RESERVE_DAYS}
}
/** buying the window's season: it joins what he has bought (the wardrobe reads it as `bought`); null when it is not in the window or he is short */
export function buyAtKiosk(things: HoodThings | null | undefined, s: WardState, money: number, week: number, year: number, day?: number): {bought: number[]; money: number} | null {
  const w = kioskWindow(things, s, money, week, day)
  if (!w || w.kit.year !== year || !w.can) return null
  return {bought: [...s.bought, year].sort((a, b) => a - b), money: money - w.price}
}
