import data from './studioData.json'

/** what the studio's packer (scripts/life/studio/objects/pack.mjs) says of every model it made */
export type StudioThing = {path: string; size: number[]; tris: number[]; plates?: {front?: number[]; rear?: number[]}; two?: boolean; paints?: string[]; from?: number; to?: number; share?: number; bus?: boolean}
export const STUDIO = data as Record<string, StudioThing>

/** the town a street stands in, for its plates and its mix */
export type FleetTown = 'tlv' | 'ath' | 'other'
export type FleetCar = {id: string; /** first and last year it is seen in a street */ from: number; to: number; /** how common beside the others */ share: number
  /** its sun-faded paints */ paints: readonly string[]; /** metres: width, length, height */ size: readonly number[]
  /** where the number plates hang: metres along the car (front is minus), height, lean in degrees */ plates: {front?: readonly number[]; rear?: readonly number[]}}

const all = Object.entries(STUDIO).filter(([, t]) => t.path.startsWith('vehicles/')).map(([id, t]): FleetCar & {bus: boolean} => ({id, bus: !!t.bus, from: t.from ?? 1960, to: t.to ?? 2030, share: t.share ?? 1, paints: t.paints ?? ['#e3e0d6'], size: t.size, plates: t.plates ?? {}}))
export const FLEET: readonly FleetCar[] = all.filter(c => !c.bus)
export const BUSES: readonly FleetCar[] = all.filter(c => c.bus)
/** the bus of a year */
export const busOf = (year: number | null | undefined): FleetCar | undefined => BUSES.find(b => (year ?? 1995) >= b.from && (year ?? 1995) <= b.to) ?? BUSES[BUSES.length - 1]
