/**
 * LIFE · the hood — THE STREET'S YEARS (owner, 1.12.2026 15:59: "get as close as possible in realism and feeling to THE
 * WORKER's pictures, small details included: e-scooters do not belong in the 1980s; an 80s bus must feel different from
 * a 2000s bus"). One registry of every thing the street shows that belongs to some years and not others, and the kit a
 * year gets. Every dressing in `rush-render/look/*` that places such a thing asks `streetKit(year)` and tags what it
 * built with `userData.era = <id>`; `tests/life-hood-era.test.ts` holds the kit to the registry and the QA probe
 * `window.__hoodEra()` walks the built scene. General history only, never a club fact. Pure.
 *
 * The people's clothes and hair by year are the people's own (`lib/life/hood/looks.ts`); they may read `mayShow` too.
 */

export type EraKind = 'vehicle' | 'phone' | 'roof' | 'wall' | 'sign' | 'light' | 'furniture' | 'detail' | 'wares'
/** a thing of the street: the first year it may be seen, the last (null: still about) */
export type StreetThing = {id: string; kind: EraKind; from: number; to: number | null}

const T = (id: string, kind: EraKind, from: number, to: number | null = null): StreetThing => ({id, kind, from, to})
export const STREET_THINGS: Readonly<Record<string, StreetThing>> = Object.fromEntries([
  // buses: the 80s high-floor box (flat front, round lamps, roof vents, steps up), the squarer 90s one, the low-floor
  // rounded 2000s one, the 2010s one with its LED destination band and roof air-conditioning pod
  T('bus-80s', 'vehicle', 1974, 1996), T('bus-90s', 'vehicle', 1988, 2008), T('bus-00s', 'vehicle', 1999, null), T('bus-10s', 'vehicle', 2010, null),
  // two wheels: a bicycle always; the kick scooter from 2000; e-scooters (owner: "around 2010") and shared bikes later;
  // the two-stroke moped until about 2010, the four-stroke scooter-moped always
  T('car-boxy', 'vehicle', 1965, 2005), T('car-round', 'vehicle', 1992),
  T('bicycle', 'vehicle', 1900), T('kick-scooter', 'vehicle', 2000), T('e-scooter', 'vehicle', 2010), T('shared-bike', 'vehicle', 2011),
  T('moped-two-stroke', 'vehicle', 1960, 2010), T('scooter-moped', 'vehicle', 1950), T('motorbike', 'vehicle', 1950),
  // phones on the street, and in hands
  T('phone-box', 'phone', 1950, 2005), T('payphone', 'phone', 1950, 2010), T('mobile', 'phone', 1997), T('smartphone', 'phone', 2007),
  // the roofs and the walls
  T('tv-aerial', 'roof', 1960, 2012), T('satellite-dish', 'roof', 1996), T('ac-window', 'wall', 1975, 2005), T('ac-split', 'wall', 1995),
  T('graffiti-brush', 'wall', 1960, 1995), T('graffiti-tag', 'wall', 1988), T('graffiti-stencil', 'wall', 2004),
  T('poster-paste', 'wall', 1900), T('poster-screen', 'wall', 2015),
  // shop signs and the light they give
  T('sign-painted', 'sign', 1900, 2000), T('sign-neon', 'sign', 1950, 2008), T('sign-lightbox', 'sign', 1975), T('sign-led', 'sign', 2010),
  T('lamp-sodium-low', 'light', 1960, 1998), T('lamp-sodium-high', 'light', 1990, 2015), T('lamp-led', 'light', 2012), T('tube-fluorescent', 'light', 1955),
  // what stands on the pavement
  T('bin-drum', 'furniture', 1950, 1998), T('bin-wheelie', 'furniture', 1995), T('bin-street', 'furniture', 1950),
  T('chair-wood', 'furniture', 1900, 1995), T('chair-monobloc', 'furniture', 1985),
  T('shelter-concrete', 'furniture', 1960, 2005), T('shelter-glass', 'furniture', 1995), T('stop-display-led', 'furniture', 2010),
  T('news-rack', 'detail', 1950, 2015), T('crate-wood', 'detail', 1900, 1982), T('crate-plastic', 'detail', 1970),
  // the kiosk's goods and boxes
  T('freezer-round', 'wares', 1955, 1996), T('freezer-box', 'wares', 1990), T('fridge-glass', 'wares', 2000),
  T('bottles-glass', 'wares', 1900), T('bottles-plastic', 'wares', 1988), T('cans', 'wares', 1975), T('phonecards', 'wares', 1990, 2008), T('topup', 'wares', 2000),
].map(t => [t.id, t]))

/** the year a street with no known year stands in: today */
export const TODAY = 2026
export const yearOr = (year: number | null | undefined): number => typeof year === 'number' ? year : TODAY
/** may the street of this year show this thing (unknown ids may never be shown) */
export function mayShow(id: string, year: number | null | undefined): boolean {
  const t = STREET_THINGS[id]; if (!t) return false
  const y = yearOr(year); return y >= t.from && (t.to === null || y <= t.to)
}
/** the first of these the year allows (the newest first: a street shows what was new and still about) */
const first = (year: number | null | undefined, ...ids: string[]): string => ids.find(i => mayShow(i, year)) ?? ids[ids.length - 1]!

export type StreetKit = {
  year: number
  bus: 'bus-80s' | 'bus-90s' | 'bus-00s' | 'bus-10s'
  /** the parked cars' silhouette: the three-box saloon before the mid 90s, the rounded one after */ car: 'car-boxy' | 'car-round'
  /** what is parked along the wall: e-scooters, or a bicycle before them */ parked: 'e-scooter' | 'bicycle'
  moped: 'moped-two-stroke' | 'scooter-moped'
  phone: 'phone-box' | 'payphone' | null
  aerials: boolean; dishes: boolean
  ac: 'ac-split' | 'ac-window' | null; /** how often a window has its unit (rare in the 80s) */ acRate: number
  graffiti: 'graffiti-stencil' | 'graffiti-tag' | 'graffiti-brush'
  sign: 'sign-led' | 'sign-lightbox' | 'sign-neon'
  lamp: 'lamp-led' | 'lamp-sodium-high' | 'lamp-sodium-low'
  bin: 'bin-wheelie' | 'bin-drum'
  chair: 'chair-monobloc' | 'chair-wood'
  crate: 'crate-plastic' | 'crate-wood'
  shelter: 'shelter-glass' | 'shelter-concrete'
  newsRack: boolean
  freezer: 'freezer-round' | 'freezer-box'; fridge: boolean
  bottles: 'bottles-plastic' | 'bottles-glass'
  /** every id the kit puts in the street (the test holds each to its years) */
  ids: string[]
}

export function streetKit(year: number | null | undefined): StreetKit {
  const y = yearOr(year)
  const k = {
    year: y,
    bus: first(y, 'bus-10s', 'bus-00s', 'bus-90s', 'bus-80s') as StreetKit['bus'],
    car: (y < 1995 ? 'car-boxy' : 'car-round') as StreetKit['car'],
    parked: (mayShow('e-scooter', y) ? 'e-scooter' : 'bicycle') as StreetKit['parked'],
    moped: first(y, 'moped-two-stroke', 'scooter-moped') as StreetKit['moped'],
    phone: (mayShow('phone-box', y) && y < 1992 ? 'phone-box' : mayShow('payphone', y) ? 'payphone' : null) as StreetKit['phone'],
    aerials: mayShow('tv-aerial', y), dishes: mayShow('satellite-dish', y),
    ac: (mayShow('ac-split', y) ? 'ac-split' : mayShow('ac-window', y) ? 'ac-window' : null) as StreetKit['ac'],
    acRate: y < 1985 ? 0.04 : y < 1995 ? 0.12 : y < 2005 ? 0.28 : 0.42,
    graffiti: first(y, 'graffiti-stencil', 'graffiti-tag', 'graffiti-brush') as StreetKit['graffiti'],
    sign: first(y, 'sign-led', 'sign-lightbox', 'sign-neon') as StreetKit['sign'],
    lamp: first(y, 'lamp-led', 'lamp-sodium-high', 'lamp-sodium-low') as StreetKit['lamp'],
    bin: first(y, 'bin-wheelie', 'bin-drum') as StreetKit['bin'],
    chair: first(y, 'chair-monobloc', 'chair-wood') as StreetKit['chair'],
    crate: first(y, 'crate-plastic', 'crate-wood') as StreetKit['crate'],
    shelter: first(y, 'shelter-glass', 'shelter-concrete') as StreetKit['shelter'],
    newsRack: mayShow('news-rack', y),
    freezer: (y < 1996 ? 'freezer-round' : 'freezer-box') as StreetKit['freezer'], fridge: mayShow('fridge-glass', y),
    bottles: (y < 1992 ? 'bottles-glass' : 'bottles-plastic') as StreetKit['bottles'],
  }
  const ids = [k.bus, k.car, k.parked, k.moped, k.graffiti, k.sign, k.lamp, k.bin, k.chair, k.crate, k.shelter, k.freezer, k.bottles, 'tube-fluorescent', 'bicycle', 'poster-paste', 'bin-street',
    ...(k.phone ? [k.phone] : []), ...(k.aerials ? ['tv-aerial'] : []), ...(k.dishes ? ['satellite-dish'] : []), ...(k.ac ? [k.ac] : []), ...(k.newsRack ? ['news-rack'] : []), ...(k.fridge ? ['fridge-glass'] : [])]
  return {...k, ids: [...new Set(ids)]}
}

/**
 * The grade of a year, measured off THE WORKER's plates of the same places and closed against the 3D frame in numbers
 * (mean luminance, R−B warmth, luminance std, saturation; `docs/life/places-from-the-worker.md`). The street plates of
 * the 80s and 90s read .44 / −.02 / .17 / .18 in their middle third; the 3D street at 12:30 read .43 / −.03 / .23 / .15:
 * as bright, a touch cool, too contrasty and a little grey. The 2010s plates are brighter, cooler and flatter in colour.
 * `warm` multiplies red and divides blue, `sat` scales the grade's saturation, `con` its S-curve (below 1: softer),
 * `lift` raises the blacks (haze). Applied in the stage's grade pass.
 */
export type EraGrade = {warm: number; sat: number; con: number; lift: number}
export function eraGrade(year: number | null | undefined): EraGrade {
  const y = yearOr(year)
  return y < 1990 ? {warm: 1.03, sat: 1.1, con: 0.86, lift: 0.012} : y < 2000 ? {warm: 1.02, sat: 1.08, con: 0.88, lift: 0.009} : y < 2010 ? {warm: 1.01, sat: 1.04, con: 0.92, lift: 0.005} : {warm: 0.985, sat: 0.98, con: 0.95, lift: 0.003}
}
