/**
 * LIFE · THE OPENING FILM, the timeline (owner, 29.12.2026: "this is the opening film I want, in exactly this style: with the
 * birth, the walk with the pram, the scarf laid on the baby's pram"; and "every club gets its own ground in the background of
 * the walk, a scarf in its own colours"). The year he is born, a cot in the low sun, his father and mother; the pram; the
 * scarf over its hood; the walk under the ground; five years on, up in the air in the stand; a crest on a kitchen table.
 * Pure: when each picture is on and which words lie on it. Nothing in it names a club, a town, a year or a person: they come
 * from the club (`BirthFacts`). The pictures are `rush-render/birth.ts`.
 */
export type BirthShot = 'name' | 'cot' | 'asleep' | 'lane' | 'pram' | 'scarf' | 'walk' | 'walk-near' | 'ground' | 'stand' | 'table' | 'window' | 'yours'
/** a title: which words, from when to when in the film (seconds), and how it lies on the picture */
export type BirthTitle = {k: 'club' | 'born' | 'place' | 'family' | 'arrived' | 'already' | 'five' | 'games' | 'love' | 'now'; from: number; to: number; as: 'huge' | 'year' | 'line' | 'top' | 'centre'}
export const BIRTH_SHOTS: readonly {id: BirthShot; dur: number}[] = [
  {id: 'name', dur: 1.1}, {id: 'cot', dur: 2.6}, {id: 'asleep', dur: 1.8}, {id: 'lane', dur: 2.2}, {id: 'pram', dur: 1.9}, {id: 'scarf', dur: 2.5}, {id: 'walk', dur: 2.3},
  {id: 'walk-near', dur: 1.7}, {id: 'ground', dur: 3.4}, {id: 'stand', dur: 2.6}, {id: 'table', dur: 1.9}, {id: 'window', dur: 1.7}, {id: 'yours', dur: 3.6},
]
export const birthLength = (): number => BIRTH_SHOTS.reduce((n, s) => n + s.dur, 0)
export const birthStart = (id: BirthShot): number => { let t = 0; for (const s of BIRTH_SHOTS) { if (s.id === id) return t; t += s.dur } return t }
export function birthAt(t: number): {i: number; id: BirthShot; sec: number; k: number; dur: number} {
  let i = 0, t0 = 0
  while (i < BIRTH_SHOTS.length - 1 && t >= t0 + BIRTH_SHOTS[i]!.dur) { t0 += BIRTH_SHOTS[i]!.dur; i++ }
  const s = BIRTH_SHOTS[i]!, sec = Math.max(0, Math.min(s.dur, t - t0))
  return {i, id: s.id, sec, k: sec / s.dur, dur: s.dur}
}
const S = birthStart
export const BIRTH_TITLES: readonly BirthTitle[] = [
  {k: 'club', from: 0, to: 1.15, as: 'huge'}, {k: 'born', from: 0.35, to: S('cot') + 0.8, as: 'year'}, {k: 'place', from: S('cot') + 1, to: S('lane') - 0.2, as: 'top'},
  {k: 'family', from: S('lane') + 0.15, to: S('pram') - 0.05, as: 'line'}, {k: 'arrived', from: S('pram') + 0.2, to: S('scarf') - 0.1, as: 'top'}, {k: 'already', from: S('scarf') + 0.3, to: S('walk-near'), as: 'line'},
  {k: 'five', from: S('stand') - 0.5, to: S('stand') + 0.7, as: 'year'}, {k: 'games', from: S('stand') + 0.8, to: S('window') + 0.2, as: 'line'}, {k: 'love', from: S('yours') + 0.15, to: S('yours') + 1.75, as: 'centre'}, {k: 'now', from: S('yours') + 1.95, to: S('yours') + 3.6, as: 'centre'},
]
export const birthTitles = (t: number): BirthTitle[] => BIRTH_TITLES.filter(x => t >= x.from && t < x.to)
/** black over the picture (0 … 1): up from it at the first cot, into the lane, the pram and the stand, down before the last words */
export function birthDark(t: number): number {
  const up = (at: number, d: number) => (t < at ? 0 : 1 - Math.min(1, (t - at) / d)), down = (at: number, d: number) => (t >= at ? 0 : Math.max(0, 1 - (at - t) / d))
  if (t < S('cot') || t >= S('yours')) return 1
  return Math.max(up(S('cot'), 0.5), up(S('asleep'), 0.4), up(S('pram'), 0.45), down(S('stand'), 0.55), up(S('stand'), 0.25), down(S('yours'), 0.35))
}
/** what the film is told of the club: its colours and marks, its town, its years and its people's names */
export type BirthFacts = {club: string; name: string; p: string; s: string; crest: string | null; town: 'tlv' | 'ath'; sea: boolean; place: string; born: number; dad: string; mum: string; hero: string}
