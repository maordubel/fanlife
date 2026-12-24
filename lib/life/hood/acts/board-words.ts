/**
 * LIFE · the hood — the words the scenes PAINT on the canvas (a sign, a stamp, the radio dial, the sticker packet,
 * the chalk pieces). They used to be English literals inside the drawing code, so a Hebrew or Greek player read English
 * on the playfield. English here, written as it is painted (capitals where the board shouts); `i18n/he.json` and
 * `i18n/el.json` carry them. Looked up straight through `tr` (no import of the story words: the acts load first).
 */
import {tr} from '@/lib/life/hood/lang'

export const BOARD_WORDS: Record<string, string> = {
  // lost-child: the four places
  'hood.board.spot.stall': 'STALL', 'hood.board.spot.gate': 'GATE', 'hood.board.spot.steps': 'STEPS', 'hood.board.spot.toilets': 'TOILETS',
  // leaflet-ledger
  'hood.board.ledger.sent': 'REPLY SENT', 'hood.board.ledger.none': 'NO REPLY',
  // chalk-goal / cup-table: the pieces, and the one letter on a chalk counter
  'hood.board.piece.scorer': 'SCORER', 'hood.board.piece.defender': 'DEFENDER', 'hood.board.piece.keeper': 'KEEPER', 'hood.board.piece.ball': 'BALL',
  'hood.board.piece.scorer.mark': 'S', 'hood.board.piece.defender.mark': 'D', 'hood.board.piece.keeper.mark': 'K',
  // radio-dial
  'hood.board.radio.on': 'ON AIR', 'hood.board.radio.hold': 'HOLD STEADY', 'hood.board.radio.lift': 'LIFT AERIAL', 'hood.board.radio.tune': 'FINE TUNE',
  // the sticker packet (album)
  'hood.board.packet.football': 'FOOTBALL', 'hood.board.packet.stickers': 'STICKERS',
}

/** a board word in the player's language (English when the table has none) */
export function boardWord(key: string, vars: Record<string, string | number> = {}): string {
  const s = tr(key) ?? BOARD_WORDS[key] ?? key
  return s.replace(/\{(\w+)\}/g, (_, k: string) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`))
}
