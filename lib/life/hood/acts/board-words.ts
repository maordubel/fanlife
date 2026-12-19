/**
 * LIFE · the hood — the words the act boards PAINT on the canvas (touchBoards.ts, the radio dial, the sticker packet,
 * the chalk pieces). They used to be English literals inside the drawing code, so a Hebrew or Greek player read English
 * on the playfield. English here, written as it is painted (capitals where the board shouts); `i18n/he.json` and
 * `i18n/el.json` carry them. Looked up straight through `tr` (no import of the story words: the acts load first).
 */
import {tr} from '@/lib/life/hood/lang'

export const BOARD_WORDS: Record<string, string> = {
  // late-shift
  'story.act.board.shift.title': 'NIGHT SHIFT', 'story.act.board.shift.order': 'ORDER {n} / {all}', 'story.act.board.shift.slip': 'ORDER {n}',
  'story.act.board.shift.left': 'LEFT', 'story.act.board.shift.centre': 'CENTRE', 'story.act.board.shift.right': 'RIGHT',
  'story.act.board.shift.match': 'MATCH THE STAMP', 'story.act.board.shift.tally': '{filed} filed   /   {missed} missed',
  // tifo-mosaic
  'story.act.board.tifo.title': 'TERRACE PLAN', 'story.act.board.tifo.gust': 'GUST IN {n}s', 'story.act.board.tifo.wind': 'WIND {n}s',
  'story.act.board.tifo.copy': 'COPY', 'story.act.board.tifo.plan': 'THE PLAN', 'story.act.board.tifo.flips': 'FLIPS',
  // lost-child
  'story.act.board.lost.title': 'MATCHDAY SEARCH', 'story.act.board.lost.meta': 'ONE CHOICE', 'story.act.board.lost.friend': 'FRIEND', 'story.act.board.lost.vendor': 'VENDOR',
  'story.act.board.spot.stall': 'STALL', 'story.act.board.spot.gate': 'GATE', 'story.act.board.spot.steps': 'STEPS', 'story.act.board.spot.toilets': 'TOILETS',
  // four-sightlines
  'story.act.board.end.title': 'THE HOME END', 'story.act.board.end.swaps': '{n} SWAPS', 'story.act.board.end.blocked': 'BLOCKED', 'story.act.board.end.pitch': 'PITCH',
  // who-was-there
  'story.act.board.row.title': 'THE FRONT ROW', 'story.act.board.row.look': 'LOOK', 'story.act.board.row.recall': 'RECALL',
  'story.act.board.row.remember': 'Remember the order', 'story.act.board.row.who': 'Who stood here?',
  // crest-kit
  'story.act.board.kit.title': 'THE FIRST KIT', 'story.act.board.kit.crest': 'CREST', 'story.act.board.kit.radio': 'RADIO', 'story.act.board.kit.rack': 'RACK',
  'story.act.board.kit.squad': 'Pick the matchday squad', 'story.act.board.kit.silence': 'TAP TO SILENCE',
  'story.act.board.crest.wheel': 'WHEEL', 'story.act.board.crest.star': 'STAR', 'story.act.board.crest.hands': 'HANDS',
  // exhibition (and the things handed over in keepsake-give)
  'story.act.board.museum.title': 'CLUB MUSEUM', 'story.act.board.museum.home': 'Choose a permanent home',
  'story.act.board.thing.shirt': 'SHIRT', 'story.act.board.thing.scarf': 'SCARF', 'story.act.board.thing.ticket': 'TICKET', 'story.act.board.thing.badge': 'BADGE', 'story.act.board.thing.photo': 'PHOTO',
  // combo-two
  'story.act.board.combo.pass': 'PASS', 'story.act.board.combo.return': 'RETURN', 'story.act.board.combo.shoot': 'SHOOT',
  // leaflet-ledger
  'story.act.board.ledger.sent': 'REPLY SENT', 'story.act.board.ledger.none': 'NO REPLY', 'story.act.board.ledger.confirm': 'TAP TO CONFIRM',
  // crate-shift
  'story.act.board.crate.glass': 'GLASS', 'story.act.board.crate.cans': 'CANS',
  'story.act.board.crate.debt': 'DEBT', 'story.act.board.crate.shirt': 'SHIRT', 'story.act.board.crate.pocket': 'POCKET',
  // chalk-goal / cup-table: the pieces, and the one letter on a chalk counter
  'story.act.board.piece.scorer': 'SCORER', 'story.act.board.piece.defender': 'DEFENDER', 'story.act.board.piece.keeper': 'KEEPER', 'story.act.board.piece.ball': 'BALL',
  'story.act.board.piece.scorer.mark': 'S', 'story.act.board.piece.defender.mark': 'D', 'story.act.board.piece.keeper.mark': 'K',
  // radio-dial
  'story.act.board.radio.on': 'ON AIR', 'story.act.board.radio.hold': 'HOLD STEADY', 'story.act.board.radio.lift': 'LIFT AERIAL', 'story.act.board.radio.tune': 'FINE TUNE',
  // the sticker packet (album)
  'story.act.board.packet.football': 'FOOTBALL', 'story.act.board.packet.stickers': 'STICKERS',
}

/** a board word in the player's language (English when the table has none) */
export function boardWord(key: string, vars: Record<string, string | number> = {}): string {
  const s = tr(key) ?? BOARD_WORDS[key] ?? key
  return s.replace(/\{(\w+)\}/g, (_, k: string) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`))
}
