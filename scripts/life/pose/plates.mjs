/**
 * LIFE · the four pictures the hand games are played on, taken in the game's own world (plates.ts; rule life-close-ups-are-ours).
 *
 *   node scripts/life/pose/plates.mjs [--raw <folder>] [--only radio,phone,table,cloth]
 *
 * One sheet, two by two, in the order `scenes/paint.ts → surface` reads it: the radio, the telephone, the table, the album's cloth.
 */
import {createHash} from 'node:crypto'; import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'; import {openBench} from './bench.mjs'
const W = 561, H = 701, IDS = ['radio', 'phone', 'table', 'cloth'], OUT = 'public/life/art/close-ups.webp', TABLE = 'lib/life/hood/acts/scenes/plates.ts'
const args = process.argv.slice(2), raw = args[0] === '--raw' ? args[1] : null, only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : IDS
const B = await openBench('plates.ts')
try { const parts = []; await B.page.setViewportSize({width: W * 2, height: H * 2})
  for (const id of raw ? only : IDS) { await B.page.evaluate(([id, w, h]) => window.__plate(id, w, h), [id, W * 2, H * 2]); const png = await B.page.locator('canvas').screenshot({type: 'png'})
    if (raw) { mkdirSync(raw, {recursive: true}); await sharp(png).jpeg({quality: 92}).toFile(path.join(raw, `plate-${id}.jpg`)); continue }
    parts.push({input: await sharp(png).resize(W, H).toBuffer(), left: (parts.length % 2) * W, top: (parts.length >> 1) * H}) }
  if (!raw) { const buf = await sharp({create: {width: W * 2, height: H * 2, channels: 3, background: '#222'}}).composite(parts).webp({quality: 86}).toBuffer(), hash = createHash('sha256').update(buf).digest('hex').slice(0, 8)
    writeFileSync(OUT, buf); writeFileSync(TABLE, readFileSync(TABLE, 'utf8').replace(/(CLOSE_UPS = '[^?]*\?v=)[0-9a-f]*/, `$1${hash}`)); console.log(OUT, buf.length, hash) }
} finally { await B.close?.() }
