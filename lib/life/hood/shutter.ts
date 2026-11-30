/**
 * LIFE · the hood — THE CAMERA (the owner's report §5: "documenting a historic night: you choose where to stand and
 * when to press, and decide which frame to print … looking through the lens hides part of the stand"). Pure.
 *
 * In the stand or at the barrier, after kick-off, once the song is over or not his to start, he may lift the camera.
 * The end is building to something: the mark on the glass creeps toward the posts, with a false start or two, stays
 * between them for a breath, and is gone. There are three frames on the roll. It is anticipation, not aim and not
 * rhythm: a press too soon is arms half up, a press too late is the backs of heads. Then, at the table, he chooses
 * which ONE to print, and that is the picture the night keeps: where he stood is written under it.
 * Nothing is lost by a roll of early frames; a picture that missed the moment is still his angle on the night.
 */
export const SHUTTER = {from: 14, frames: 3, /** seconds from lifting the camera to the moment */ swell: 7, zone: 0.18} as const
export type FrameKind = 'early' | 'moment' | 'late'
export type Shutter = {t0: number; /** what each press caught, in order */ frames: FrameKind[]; over: boolean}
export type Angle = 'barrier' | 'stand'
export const frameFlag = (dayKey: string) => `frame:${dayKey}`, FRAMES_KEPT = 'frames:kept'
export const shutterStart = (t: number): Shutter => ({t0: t, frames: [], over: false})
/** the mark, −1 … 1: it comes up from the left with two false starts, is between the posts at the moment, and leaves to the right */
export function shutterAim(s: Shutter, t: number): number {
  const p = (t - s.t0) / SHUTTER.swell
  if (p >= 2) return 1
  if (p >= 1) return Math.min(1, (p - 1) * 2.4)
  // (the false starts die away as the moment comes: by p = 1 the mark is in the middle, and still)
  return Math.max(-1, Math.min(1, (p - 1) + 0.3 * Math.sin(p * 9.5) * (1 - p)))
}
export const frameAt = (aim: number): FrameKind => Math.abs(aim) < SHUTTER.zone ? 'moment' : aim < 0 ? 'early' : 'late'
/** a press takes a frame; the third closes the roll */
export function shutterPress(s: Shutter, t: number): Shutter {
  if (s.over) return s
  const frames = [...s.frames, frameAt(shutterAim(s, t))]
  return {...s, frames, over: frames.length >= SHUTTER.frames}
}
/** time passing: once the moment has long gone, the roll is closed with whatever is on it */
export const shutterStep = (s: Shutter, t: number): Shutter => !s.over && (t - s.t0) / SHUTTER.swell >= 2 ? {...s, over: true} : s
/** he may lift it: old enough, kick-off has been, and no picture printed from this matchday */
export const canShoot = (o: {age: number; kicked: boolean; flags: Readonly<Record<string, unknown>>; dayKey: string}): boolean => o.age >= SHUTTER.from && o.kicked && !o.flags[frameFlag(o.dayKey)]
/** what the printed frame is kept as: the kind, and where he stood */
export const printed = (kind: FrameKind, angle: Angle) => `${kind}:${angle}`
export const printedOf = (v: unknown): {kind: FrameKind; angle: Angle} | null => { const m = typeof v === 'string' ? /^(early|moment|late):(barrier|stand)$/.exec(v) : null; return m ? {kind: m[1] as FrameKind, angle: m[2] as Angle} : null }
/** every picture he has printed that caught the moment */
export const momentsKept = (flags: Readonly<Record<string, unknown>>): number => Object.entries(flags).filter(([k, v]) => k.startsWith('frame:') && printedOf(v)?.kind === 'moment').length
export const SHUTTER_KEYS = ['hood.frame.use', 'hood.frame.press', 'hood.frame.start', 'hood.frame.start.sub', 'hood.frame.label', 'hood.frame.took.early', 'hood.frame.took.moment', 'hood.frame.took.late', 'hood.frame.none', 'hood.frame.none.sub', 'hood.frame.kicker', 'hood.frame.title', 'hood.frame.say', 'hood.frame.early', 'hood.frame.moment', 'hood.frame.late', 'hood.frame.kept.early', 'hood.frame.kept.moment', 'hood.frame.kept.late', 'hood.frame.from.barrier', 'hood.frame.from.stand'] as const
