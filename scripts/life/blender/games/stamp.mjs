/**
 * LIFE · the people of a game's crowd are the cast's own, and stay the newest of them (docs/rules/life-games-one-cast.md).
 * The far crowd, the walkers, the near bodies and the studio's figures are baked from `public/life/assets/cast`; this writes
 * down which bodies they were baked from. `tests/life-games-one-cast.test.ts` goes red when a body changed and the crowd did not.
 *   node scripts/life/blender/games/stamp.mjs     (last step of the bake: pose.mjs, build.py crowd walk, near.mjs, pack.mjs)
 */
import crypto from 'node:crypto'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url'
export const CAST = 'public/life/assets/cast', STAMP = 'scripts/life/blender/games/cast-stamp.json'
const BODIES = [...['80s', '00s', '20s'].flatMap(e => ['man', 'teen', 'older'].map(b => `look-fan-${b}-${e}`)), 'look-mother', 'boy', 'girl']
/** every body a baked picture was made from, with the bytes it had */
export function castNow() {
  const own = Object.values(JSON.parse(fs.readFileSync('scripts/life/blender/games/figures.json', 'utf8'))).flat().map(x => x[0])
  const files = [...BODIES.map(b => `${b}-lod1.glb`), ...BODIES.map(b => `${b}.glb`), ...own.map(b => `${b}.glb`)]
  return Object.fromEntries([...new Set(files)].sort().map(f => [f, crypto.createHash('sha1').update(fs.readFileSync(`${CAST}/${f}`)).digest('hex').slice(0, 12)]))
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { fs.writeFileSync(STAMP, `${JSON.stringify(castNow(), null, 1)}\n`); console.log('stamped', Object.keys(castNow()).length) }
