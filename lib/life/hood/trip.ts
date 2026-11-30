/**
 * LIFE · the hood — THE AWAY LIST (the owner's report §5: "an away trip: you build the route, compare the price,
 * collect a friend and decide what to do when the coach fills up … budget, free seats and promises to people"; §8:
 * "one seat is left on the coach"). Pure.
 *
 * Once a year, in the week, the list for the away match is pinned up at the corner. Two decisions, with his own money
 * in his own pocket:
 *  1. THE WAY: the coach (cheap, and it fills), the train (dearer, room for everybody), or a lift in somebody's car
 *     (free, if somebody in the street thinks enough of him to offer).
 *  2. ONE PLACE SHORT: there is always one place too few, or one fare too many, and a mate he promised to wait for.
 *     Give his up or cover the other fare, take it and go alone, or both go by the later way.
 * Every pairing has its own arrival and its own person who remembers. Short of the fare, the tin covers him and he owes
 * a shift: nothing is refused. Going alone loses nothing: the mate listens at home and keeps him the paper.
 */
export const TRIP = {from: 16, to: 40, fare: {coach: 2, train: 3, lift: 0} as const, /** covering a mate's train fare */ cover: 1} as const
export type Way = 'coach' | 'train' | 'lift'
export type Seat = 'give' | 'take' | 'late'
export const WAYS: readonly Way[] = ['coach', 'train', 'lift'], SEATS: readonly Seat[] = ['give', 'take', 'late']
/** (the year's flag is `trip:a<age>`: nothing else may begin `trip:a`, for the counts read that prefix) */
export const tripFlag = (age: number) => `trip:a${age}`, TRIP_OWED = 'trip:owes-a-shift', TRIP_ARRIVED = 'away:arrived'
/** the list is up: old enough, a day in the week, no chapter open, not yet this year */
export const tripNow = (o: {age: number; matchday: boolean; busy: boolean; flags: Readonly<Record<string, unknown>>}): boolean =>
  o.age >= TRIP.from && o.age <= TRIP.to && !o.matchday && !o.busy && !o.flags[tripFlag(o.age)]
/** a lift is offered only by somebody who thinks enough of him */
export const liftOffered = (bonds: Readonly<Record<string, number | undefined>>): boolean => (bonds.neighbour ?? 0) >= 1 || (bonds.dad ?? 0) >= 2 || (bonds.kiosk ?? 0) >= 2
/** the ways he can choose today (the lift only when it is offered) */
export const waysOpen = (bonds: Readonly<Record<string, number | undefined>>): Way[] => WAYS.filter(x => x !== 'lift' || liftOffered(bonds))
export type TripEnd = {way: Way; seat: Seat; cost: number; /** the tin covered what his pocket could not */ owes: boolean; arrives: 'early' | 'late'; /** he kept his word to the mate */ kept: boolean; bond: number; rep: number; moneyAfter: number}
export function tripEnd(way: Way, seat: Seat, money: number): TripEnd {
  const cost = TRIP.fare[way] + (way === 'train' && seat === 'give' ? TRIP.cover : 0), owes = money < cost
  // by train, covering his fare puts both on the early one; every other way of keeping his word is the later way
  const arrives = seat === 'take' || (way === 'train' && seat === 'give') ? 'early' as const : 'late' as const
  return {way, seat, cost, owes, arrives, kept: seat !== 'take', bond: seat === 'give' ? 2 : seat === 'late' ? 1 : 0, rep: seat === 'take' ? 0 : 1, moneyAfter: Math.max(0, money - cost)}
}
export const tripKept = (way: Way, seat: Seat) => `${way}:${seat}`
/** every year he kept his word on the way (the one who gets the coach out: a host's mark) */
export const tripsKept = (flags: Readonly<Record<string, unknown>>): number => Object.entries(flags).filter(([k, v]) => k.startsWith('trip:a') && typeof v === 'string' && !v.endsWith(':take')).length
export const tripKeys = (): string[] => ['hood.trip.see', 'hood.trip.kicker', 'hood.trip.title', 'hood.trip.say', 'hood.trip.seat.kicker', 'hood.trip.owes', 'hood.trip.early', 'hood.trip.late',
  ...WAYS.flatMap(x => [`hood.trip.way.${x}`, `hood.trip.seat.title.${x}`, `hood.trip.seat.say.${x}`, ...SEATS.flatMap(q => [`hood.trip.seat.${x}.${q}`, `hood.trip.after.${x}.${q}`])])]
