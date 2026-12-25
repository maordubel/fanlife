/**
 * LIFE · Ussishkin — the numbers Blender builds from. One source: `lib/life/hood/places/hall.ts` (the envelope, the
 * banks, the fixtures, the supporter's seat). The game walks on the same numbers, so the mesh and the collision agree.
 *
 *   node --import tsx scripts/life/blender/ussishkin/plan.ts     → scripts/life/blender/ussishkin/plan.json
 *   node --import tsx scripts/life/blender/ussishkin/plan.ts --seats <file>   also writes every seat (render_pairs.py)
 *
 * `tests/life-ussishkin-asset.test.ts` holds the JSON to this generator: a changed plan without a rebuilt mesh fails.
 */
import {writeFileSync} from 'node:fs'
import {HALL, HALL_FIXTURES, HALL_LOBBY, HALL_SHELL, HALL_STANDS, S1_LETTERS, SEAT, SEAT_VIEW, seatBowl} from '../../../../lib/life/hood/places/hall'
import {S2_BOARDS, S2_BOARD_V} from '../../../../lib/life/hood/places/hallAds'
import {hallSeats} from '../../../../lib/life/hood/places/hallSeats'

export function ussishkinPlan() {
  return {
    note: 'Generated from lib/life/hood/places/hall.ts by scripts/life/blender/ussishkin/plan.ts. Bowl frame: u along the court (E2 -, E1 +), v across (S2 -, S1 +), y up; metres.',
    hall: HALL, shell: HALL_SHELL, stands: HALL_STANDS, fixtures: HALL_FIXTURES, lobby: HALL_LOBBY, letters: S1_LETTERS,
    s2Boards: S2_BOARDS.map(b => ({...b, v: S2_BOARD_V})),
    court: {u0: -14, u1: 14, v0: -7.5, v1: 7.5}, seat: {...SEAT, ...seatBowl()}, seatView: SEAT_VIEW,
  }
}

if (process.argv[1]?.endsWith('plan.ts')) {
  writeFileSync(new URL('./plan.json', import.meta.url), JSON.stringify(ussishkinPlan(), null, 1) + '\n')
  console.log('plan.json written')
  const i = process.argv.indexOf('--seats')
  if (i > 0) { const seats = hallSeats(); writeFileSync(process.argv[i + 1]!, JSON.stringify(seats)); console.log('seats', seats.length) }
}
