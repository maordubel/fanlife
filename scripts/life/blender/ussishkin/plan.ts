/**
 * LIFE · Ussishkin — the numbers Blender builds from. One source: `lib/life/hood/places/hall.ts` (the envelope, the
 * banks, the fixtures, the supporter's seat). The game walks on the same numbers, so the mesh and the collision agree.
 *
 *   node --import tsx scripts/life/blender/ussishkin/plan.ts     → scripts/life/blender/ussishkin/plan.json
 *
 * `tests/life-ussishkin-asset.test.ts` holds the JSON to this generator: a changed plan without a rebuilt mesh fails.
 */
import {writeFileSync} from 'node:fs'
import {HALL, HALL_FIXTURES, HALL_SHELL, HALL_STANDS, SEAT, SEAT_VIEW, seatBowl} from '../../../../lib/life/hood/places/hall'

export function ussishkinPlan() {
  return {
    note: 'Generated from lib/life/hood/places/hall.ts by scripts/life/blender/ussishkin/plan.ts. Bowl frame: u along the court (E2 -, E1 +), v across (S2 -, S1 +), y up; metres.',
    hall: HALL, shell: HALL_SHELL, stands: HALL_STANDS, fixtures: HALL_FIXTURES,
    court: {u0: -14, u1: 14, v0: -7.5, v1: 7.5}, seat: {...SEAT, ...seatBowl()}, seatView: SEAT_VIEW,
  }
}

if (process.argv[1]?.endsWith('plan.ts')) {
  writeFileSync(new URL('./plan.json', import.meta.url), JSON.stringify(ussishkinPlan(), null, 1) + '\n')
  console.log('plan.json written')
}
