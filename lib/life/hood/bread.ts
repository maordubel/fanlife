/**
 * LIFE · the hood — THE BREAD (the screenplay's opening, 3:00–5:00). Pure.
 *
 * The kiosk is folding up for the evening and a mate is holding him a place in the game. Mum wants a loaf. It is a
 * short errand with three ends, and none of them is a failure:
 *  · home with it in time;
 *  · the bag held at the court while he plays one more (the mate keeps it: he remembers);
 *  · too late: the shutter is half down, and the neighbour has kept him the end of a loaf for tomorrow, which is how
 *    he first comes to know her.
 * With no coin in his pocket the kiosk man writes it on the slate: a note of trust, and he remembers that too.
 * Once a week, while he is a boy. Walking away from it loses nothing.
 */
export const BREAD = {from: 7, to: 11, /** up to this age the first loaf is the chapter's */ first: 7, /** seconds from Mum's call until the shutter is half down */ shut: 150, /** how near the kiosk the loaf is his to ask for */ reach: 4}
export type BreadPhase = 'out' | 'bag'
export type Bread = {phase: BreadPhase; t0: number; /** the mate is holding the bag at the court */ held: boolean; /** it went on the slate */ slate: boolean}
export type BreadEnd = 'home' | 'held' | 'late'
export const breadFlag = (week: number) => `bread:w${week}`
/**
 * Mum calls after him as he steps out: a boy, a day that is not matchday, no chapter open, not yet this week. The first
 * loaf of his life is a chapter (`story/half-scarf.ts → half-a-loaf`), so while he is six or seven and it is still to
 * come she does not send him for one here too; at six it is the chapter and nothing else (she sent him for bread the
 * very evening after it, 29.12.2026), and from seven every week has its loaf.
 */
export const breadNow = (o: {age: number; week: number; matchday: boolean; busy: boolean; flags: Readonly<Record<string, unknown>>}): boolean =>
  o.age >= BREAD.from && o.age <= BREAD.to && (!!o.flags['story:done:half-a-loaf'] || o.age > BREAD.first) && !o.matchday && !o.busy && !o.flags[breadFlag(o.week)]
export const breadStart = (now: number): Bread => ({phase: 'out', t0: now, held: false, slate: false})
export const breadShut = (b: Bread, now: number) => now - b.t0 > BREAD.shut
/** how much of the evening is left before the shutter, 1 → 0 (the glass draws it) */
export const breadLeft = (b: Bread, now: number) => Math.max(0, Math.min(1, 1 - (now - b.t0) / BREAD.shut))
/** at the kiosk: the loaf, or the shutter */
export function breadAsk(b: Bread, now: number, money: number): {b: Bread | null; ev: 'loaf' | 'slate' | 'late'} {
  if (b.phase !== 'out') return {b, ev: b.slate ? 'slate' : 'loaf'}
  if (breadShut(b, now)) return {b: null, ev: 'late'}
  const slate = money < 1
  return {b: {...b, phase: 'bag', slate}, ev: slate ? 'slate' : 'loaf'}
}
/** he starts a game with the bag in his hand: the mate takes it */
export const breadHold = (b: Bread): Bread => b.phase === 'bag' ? {...b, held: true} : b
/** through the door with it */
export const breadHome = (b: Bread): BreadEnd | null => b.phase === 'bag' ? (b.held ? 'held' : 'home') : null
/** what each end leaves behind */
export const breadAfter = (end: BreadEnd, slate: boolean): {bonds: [who: 'dad' | 'mate' | 'kiosk' | 'neighbour', by: number][]; titleKey: string; subKey: string} => ({
  bonds: [...(end === 'late' ? [['neighbour', 1] as [who: 'neighbour', by: number]] : end === 'held' ? [['mate', 1] as [who: 'mate', by: number]] : [['dad', 1] as [who: 'dad', by: number]]), ...(slate && end !== 'late' ? [['kiosk', 1] as [who: 'kiosk', by: number]] : [])],
  titleKey: `hood.bread.${end}`, subKey: `hood.bread.${end}.sub`})
export const BREAD_KEYS = ['hood.bread.call', 'hood.bread.call.sub', 'hood.bread.use', 'hood.bread.loaf', 'hood.bread.loaf.sub', 'hood.bread.slate', 'hood.bread.slate.sub', 'hood.bread.hold', 'hood.bread.hold.sub', 'hood.bread.home', 'hood.bread.home.sub', 'hood.bread.held', 'hood.bread.held.sub', 'hood.bread.late', 'hood.bread.late.sub', 'hood.bread.label'] as const
