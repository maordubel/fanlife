/**
 * LIFE · THE OPENING FILM, the timeline (owner, 29.12.2026: "this is the opening film I want, in exactly this style: with the
 * birth, the walk with the pram, the scarf laid on the baby's pram"; and "every club gets its own ground in the background of
 * the walk, a scarf in its own colours"). The year he is born, a cot in the low sun, his father and mother; the pram; the
 * scarf over its hood; the walk under the ground; five years on, up in the air in the stand; a crest on a kitchen table.
 * Pure: when each picture is on and which words lie on it. Nothing in it names a club, a town, a year or a person: they come
 * from the club (`BirthFacts`). The pictures are `rush-render/birth.ts`.
 */
export type BirthShot = 'name' | 'cot' | 'asleep' | 'lane' | 'pram' | 'scarf' | 'walk' | 'walk-near' | 'ground' | 'stand' | 'table' | 'window' | 'land'
/** a title: which words, from when to when in the film (seconds), and how it lies on the picture */
export type BirthTitle = {k: 'club' | 'born' | 'place' | 'family' | 'arrived' | 'already' | 'five' | 'games' | 'love' | 'now'; from: number; to: number; as: 'huge' | 'year' | 'line' | 'top' | 'centre'}
export const BIRTH_SHOTS: readonly {id: BirthShot; dur: number}[] = [
  {id: 'name', dur: 1.1}, {id: 'cot', dur: 2.6}, {id: 'asleep', dur: 1.8}, {id: 'lane', dur: 2.2}, {id: 'pram', dur: 1.9}, {id: 'scarf', dur: 2.5}, {id: 'walk', dur: 2.3},
  {id: 'walk-near', dur: 1.7}, {id: 'ground', dur: 3.4}, {id: 'stand', dur: 2.6}, {id: 'table', dur: 1.9}, {id: 'window', dur: 3.4},
  // (not filmed: the game's own street, live. The lens has gone out through his window and comes down on him where the player takes over)
  {id: 'land', dur: 6.2},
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
/** how much of the film is the clip: the rest is the game itself */
export const birthClipEnd = (): number => S('land')
export const BIRTH_TITLES: readonly BirthTitle[] = [
  {k: 'club', from: 0, to: 1.15, as: 'huge'}, {k: 'born', from: 0.35, to: S('cot') + 0.8, as: 'year'}, {k: 'place', from: S('cot') + 1, to: S('lane') - 0.2, as: 'top'},
  {k: 'family', from: S('lane') + 0.15, to: S('pram') - 0.05, as: 'line'}, {k: 'arrived', from: S('pram') + 0.2, to: S('scarf') - 0.1, as: 'top'}, {k: 'already', from: S('scarf') + 0.3, to: S('walk-near'), as: 'line'},
  {k: 'five', from: S('stand') - 0.5, to: S('stand') + 0.7, as: 'year'}, {k: 'games', from: S('stand') + 0.8, to: S('window') - 0.1, as: 'line'}, {k: 'love', from: S('window') + 0.25, to: S('window') + 2.45, as: 'line'}, {k: 'now', from: S('land') + 0.9, to: S('land') + 4.6, as: 'top'},
]
export const birthTitles = (t: number): BirthTitle[] => BIRTH_TITLES.filter(x => t >= x.from && t < x.to)
/** black over the picture (0 … 1): up from it at the first cot, into the lane, the pram and the stand. It does not end in black: it ends in the game */
export function birthDark(t: number): number {
  const up = (at: number, d: number) => (t < at ? 0 : 1 - Math.min(1, (t - at) / d)), down = (at: number, d: number) => (t >= at ? 0 : Math.max(0, 1 - (at - t) / d))
  if (t < S('cot')) return 1
  return Math.max(up(S('cot'), 0.5), up(S('asleep'), 0.4), up(S('pram'), 0.45), down(S('stand'), 0.55), up(S('stand'), 0.25))
}
/** the evening light in the glass (0 … 1): it fills the picture as the lens goes out through the window, and the city is under it as it clears */
export function birthLight(t: number): number { const u = t - S('land'), q = u < 0 ? 1 + u / 0.75 : 1 - u / 1.15, k = Math.max(0, Math.min(1, q)); return k * k * (3 - 2 * k) }
/** the clubs whose film is filmed (`scripts/life/film/opening/render.mjs`), a tall and a wide one each. A club that is not here opens its lives without one */
export const BIRTH_CLIPS: readonly string[] = ['hapoel-tel-aviv', 'panathinaikos']
export const birthClip = (club: string, tall: boolean): {src: string; still: string} => { const f = `/life/film/opening/${club}-${tall ? 'tall' : 'wide'}`; return {src: `${f}.mp4`, still: `${f}.jpg`} }
/** the owner's own track under it: from its sixth second, so its drums come in on the cut into the stand; it is let go over the last words */
export const BIRTH_TRACK = 'steps-to-the-terrace' as const
export const birthScore = (t: number): {track: typeof BIRTH_TRACK; from: number; level: number} | null => { const end = birthLength(); return t < 0 || t >= end ? null : {track: BIRTH_TRACK, from: 6, level: +(0.9 * Math.min(1, 0.25 + t / 0.8, Math.max(0.03, (end - t) / 3.4))).toFixed(2)} }
/** the words of the film in the player's language: `w` is the game's own word, the names are the ones this life uses */
export function birthWords(o: {club: string; clubName: string; town: string; hero: string; dad: string; mum: string; /** (a club with no year on file shows none) */ born: number | null; w: (k: string, v?: Record<string, string>) => string}): Record<BirthTitle['k'], string> {
  const own = (k: string, or: string) => { const v = o.w(k); return v && v !== k ? v : or }, club = own(`hood.birth.club.${o.club}`, o.clubName), v = {club, hero: o.hero, dad: o.dad, mum: o.mum}
  return {club, place: own(`hood.birth.place.${o.club}`, o.town), born: o.born === null ? '' : String(o.born), five: o.born === null ? '' : String(o.born + 5), family: o.w('hood.birth.family', v), arrived: o.w('hood.birth.arrived', v), already: o.w('hood.birth.already'), games: o.w('hood.birth.games', v), love: o.w('hood.birth.love', v), now: o.w('hood.birth.now')}
}
/** what the film is told of the club: its colours and marks, its town, its years and its people's names */
export type BirthFacts = {club: string; name: string; p: string; s: string; crest: string | null; town: 'tlv' | 'ath'; sea: boolean; place: string; born: number; dad: string; mum: string; hero: string}
