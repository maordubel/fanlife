/**
 * LIFE · the hood — the words the act boards PAINT on the canvas (touchBoards.ts, the radio dial, the sticker packet,
 * the chalk pieces). They used to be English literals inside the drawing code, so a Hebrew or Greek player read English
 * on the playfield. English here, written as it is painted (capitals where the board shouts); `i18n/he.json` and
 * `i18n/el.json` carry them. Looked up straight through `tr` (no import of the story words: the acts load first).
 */
import {tr} from '@/lib/life/hood/lang'

export const BOARD_WORDS: Record<string, string> = {
  // late-shift
  'hood.board.shift.title': 'NIGHT SHIFT', 'hood.board.shift.order': 'ORDER {n} / {all}', 'hood.board.shift.slip': 'ORDER {n}',
  'hood.board.shift.left': 'LEFT', 'hood.board.shift.centre': 'CENTRE', 'hood.board.shift.right': 'RIGHT',
  'hood.board.shift.match': 'MATCH THE STAMP', 'hood.board.shift.tally': '{filed} filed   /   {missed} missed',
  // tifo-mosaic
  'hood.board.tifo.title': 'TERRACE PLAN', 'hood.board.tifo.gust': 'GUST IN {n}s', 'hood.board.tifo.wind': 'WIND {n}s',
  'hood.board.tifo.copy': 'COPY', 'hood.board.tifo.plan': 'THE PLAN', 'hood.board.tifo.flips': 'FLIPS',
  // lost-child
  'hood.board.lost.title': 'MATCHDAY SEARCH', 'hood.board.lost.meta': 'ONE CHOICE', 'hood.board.lost.friend': 'FRIEND', 'hood.board.lost.vendor': 'VENDOR',
  'hood.board.spot.stall': 'STALL', 'hood.board.spot.gate': 'GATE', 'hood.board.spot.steps': 'STEPS', 'hood.board.spot.toilets': 'TOILETS',
  // four-sightlines
  'hood.board.end.title': 'THE HOME END', 'hood.board.end.swaps': '{n} SWAPS', 'hood.board.end.blocked': 'BLOCKED', 'hood.board.end.pitch': 'PITCH',
  // who-was-there
  'hood.board.row.title': 'THE FRONT ROW', 'hood.board.row.look': 'LOOK', 'hood.board.row.recall': 'RECALL',
  'hood.board.row.remember': 'Remember the order', 'hood.board.row.who': 'Who stood here?',
  // crest-kit
  'hood.board.kit.title': 'THE FIRST KIT', 'hood.board.kit.crest': 'CREST', 'hood.board.kit.radio': 'RADIO', 'hood.board.kit.rack': 'RACK',
  'hood.board.kit.squad': 'Pick the matchday squad', 'hood.board.kit.silence': 'TAP TO SILENCE',
  'hood.board.crest.wheel': 'WHEEL', 'hood.board.crest.star': 'STAR', 'hood.board.crest.hands': 'HANDS',
  // exhibition (and the things handed over in keepsake-give)
  'hood.board.museum.title': 'CLUB MUSEUM', 'hood.board.museum.home': 'Choose a permanent home',
  'hood.board.thing.shirt': 'SHIRT', 'hood.board.thing.scarf': 'SCARF', 'hood.board.thing.ticket': 'TICKET', 'hood.board.thing.badge': 'BADGE', 'hood.board.thing.photo': 'PHOTO',
  // combo-two
  'hood.board.combo.pass': 'PASS', 'hood.board.combo.return': 'RETURN', 'hood.board.combo.shoot': 'SHOOT',
  // leaflet-ledger
  'hood.board.ledger.sent': 'REPLY SENT', 'hood.board.ledger.none': 'NO REPLY', 'hood.board.ledger.confirm': 'TAP TO CONFIRM',
  // crate-shift
  'hood.board.crate.glass': 'GLASS', 'hood.board.crate.cans': 'CANS',
  'hood.board.crate.debt': 'DEBT', 'hood.board.crate.shirt': 'SHIRT', 'hood.board.crate.pocket': 'POCKET',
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
