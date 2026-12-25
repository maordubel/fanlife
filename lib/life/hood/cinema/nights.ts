/**
 * LIFE · CINEMA — the real nights as films (the screenplay book "LIFE — The Films", the owner's plan of 15.12.2026).
 * Every club track station and every club treatment (LOCAL) that stands on a match has a night, played live by our own
 * engine (rule life-films-live). Four kinds:
 *
 *  · stand  — he is at the ground: the staged CINE film `night` (the climb, the breath, the match, the goal or the goal
 *             against, the whistle, the walk home), at his age, with the person who gave him the night;
 *  · radio  — he hears it in a room: the radio, the street holding its breath, the street going up (or quiet);
 *  · screen — he watches it with others: one screen, too many people, a chair turned;
 *  · line   — he lives it on a telephone: two places, one night, a voice a second ahead.
 *
 * Pure data. What the film may say of the night is the spoiler gate's and the Fitter's (cine/night.ts, spoiler.ts): a
 * score or a date only from the archive row, after the night is lived.
 */
export type NightKind = 'stand' | 'radio' | 'screen' | 'line'

/** by mission id: how its night is lived (stations and treatments with no match moment have none) */
export const NIGHT_KIND: Readonly<Record<string, NightKind>> = {
  // Hapoel Petah Tikva
  'hpt-scarf': 'radio', 'hpt-final': 'stand', 'hpt-clippings': 'radio', 'hpt-rotterdam': 'radio', 'hpt-but-we-won': 'stand', 'local-hpt': 'stand',
  // AEK Athens
  'aek-empty-side': 'stand', 'aek-other-room': 'radio', 'aek-leaves-early': 'stand', 'aek-return-it': 'stand', 'aek-six-results': 'screen',
  // Panathinaikos
  'pao-circle': 'radio', 'pao-the-roof': 'radio', 'pao-first-to-see': 'stand', 'pao-the-chair': 'screen', 'pao-dads-seat': 'stand', 'pao-other-side': 'stand', 'pao-first-look': 'stand', 'pao-call-me': 'line', 'pao-same-coat': 'stand', 'local-pao': 'screen',
  // Olympiacos
  'oly-fold': 'stand', 'oly-dont-throw': 'stand', 'oly-unfold': 'screen', 'oly-may-slot': 'screen', 'oly-hands-up': 'stand', 'local-oly': 'radio',
  // Atalanta
  'ata-first-page': 'stand', 'ata-other-city': 'line', 'ata-the-window': 'line', 'ata-dont-throw': 'screen', 'ata-third-drawing': 'stand',
  // Celtic
  'cel-folding-chair': 'stand', 'cel-two-names': 'stand', 'cel-postcard': 'line', 'cel-way-home': 'stand', 'local-cel': 'radio',
  // St. Pauli
  'stp-backwards': 'stand', 'stp-ink-runs': 'radio', 'stp-low-window': 'stand', 'stp-black-card': 'radio', 'stp-next-hands': 'stand',
  // Partizan
  'par-chalk': 'stand', 'par-empty-side': 'radio', 'par-when-to-cheer': 'radio', 'par-after-the-lead': 'radio', 'par-you-explain': 'stand', 'local-par': 'radio',
  // Fenerbahçe
  'fen-busy-line': 'radio', 'fen-agreed-ring': 'stand', 'fen-side-a': 'radio', 'fen-breaths': 'line', 'fen-dads-side': 'radio', 'fen-unsent': 'line',
  // Raja
  'raj-stamp': 'stand', 'raj-empty-bench': 'stand', 'raj-two-sides': 'line', 'raj-after-a-loss': 'screen', 'raj-changed-hand': 'screen',
  // Zrinjski
  'zri-through-the-window': 'radio', 'zri-six-marks': 'screen', 'zri-which-cup': 'radio', 'zri-the-coat': 'stand', 'zri-two-witnesses': 'screen',
  // Hapoel Tel Aviv
  'hta-the-roof': 'radio', 'hta-how-many': 'stand', 'hta-cup-stall': 'radio', 'hta-two-gates': 'stand', 'hta-sixteen-years': 'stand', 'hta-four-days': 'stand', 'hta-the-double': 'stand', 'local-hta': 'stand',
}

/** the night film a mission plays when it is lived (null: it stands on no match) */
export const nightKindOf = (mission: string): NightKind | null => NIGHT_KIND[mission] ?? null

/** a night went against us, as the archive row records it (a row with no match is not a loss) */
export function lostNight(night: {match?: {homeGoals: number; awayGoals: number; us: 'home' | 'away'} | null} | null | undefined): boolean {
  const m = night?.match
  if (!m) return false
  const us = m.us === 'home' ? m.homeGoals : m.awayGoals, them = m.us === 'home' ? m.awayGoals : m.homeGoals
  return us < them
}
