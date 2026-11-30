/**
 * LIFE · the hood — THE SONG (the owner's report §5: "leading a chant: you start a call, listen for the answer, choose
 * when to bring the next block in … rhythm and listening"; the screenplay's R-TER: "somebody else starts the song when
 * you arrive late"). Pure.
 *
 * At the barrier, after kick-off, he may start the song. The beat swings on the glass and he keeps it: a press on EVERY
 * beat. Two beats kept in a row and the ones around him answer; two more and the rows behind come in; two more and the
 * whole end has it, and when he lowers his hand it goes on without him. A press off the beat, or a beat let go by,
 * breaks the run (not what has already joined). Three breaks and it dies away where it got to. It is rhythm, not aim:
 * one good press does nothing. Nothing is lost by a song that dies; the best he has led is kept.
 */
export const CHANT = {speed: 2.5, zone: 0.4, per: 2, blocks: 3, breaks: 3, from: 10} as const
export type Chant = {t0: number; /** the last beat he kept (its number), or −1 */ kept: number; /** beats kept in a row */ run: number; /** blocks singing: 0…3 */ blocks: number; breaks: number; over: boolean}
export type ChantEvent = {k: 'block'; n: number} | {k: 'break'; left: number} | {k: 'over'; blocks: number; carried: boolean}
export const CHANT_BEST = 'chant:best', chantFlag = (dayKey: string) => `chant:${dayKey}`

export const chantStart = (t: number): Chant => ({t0: t, kept: -1, run: 0, blocks: 0, breaks: 0, over: false})
/** the mark on the glass, −1 … 1: a beat is when it crosses the middle */
export const chantAim = (c: Chant, t: number): number => Math.cos((t - c.t0) * CHANT.speed)
/** which beat is nearest now (the crossings of the middle, counted from the first) */
export const beatNow = (c: Chant, t: number): number => Math.round((t - c.t0) * CHANT.speed / Math.PI - 0.5)
const broke = (c: Chant, ev: ChantEvent[]): Chant => { const breaks = c.breaks + 1, over = breaks >= CHANT.breaks; ev.push({k: 'break', left: CHANT.breaks - breaks}); if (over) ev.push({k: 'over', blocks: c.blocks, carried: false}); return {...c, run: 0, breaks, over} }

/** a press: on the beat it is kept (and a block may come in), off it the run breaks */
export function chantPress(c: Chant, t: number): {c: Chant; ev: ChantEvent[]} {
  const ev: ChantEvent[] = []; if (c.over) return {c, ev}
  const b = beatNow(c, t)
  if (Math.abs(chantAim(c, t)) >= CHANT.zone || b <= c.kept) return {c: broke(c, ev), ev}
  const run = b === c.kept + 1 || c.run === 0 ? c.run + 1 : 1
  let n: Chant = {...c, kept: b, run}
  if (run >= CHANT.per) { const blocks = n.blocks + 1; ev.push({k: 'block', n: blocks}); n = {...n, run: 0, blocks}
    if (blocks >= CHANT.blocks) { ev.push({k: 'over', blocks, carried: true}); n = {...n, over: true} } }
  return {c: n, ev}
}
/** time passing: a beat let go by in the middle of a run breaks it */
export function chantStep(c: Chant, t: number): {c: Chant; ev: ChantEvent[]} {
  const ev: ChantEvent[] = []
  if (c.over || c.run === 0 || beatNow(c, t) <= c.kept + 1 || Math.abs(chantAim(c, t)) < CHANT.zone) return {c, ev}
  return {c: broke({...c, kept: beatNow(c, t) - 1}, ev), ev}
}
/** he may start it: old enough, kick-off has been, and not yet sung this matchday */
export const canChant = (o: {age: number; kicked: boolean; flags: Readonly<Record<string, unknown>>; dayKey: string}): boolean => o.age >= CHANT.from && o.kicked && !o.flags[chantFlag(o.dayKey)]
