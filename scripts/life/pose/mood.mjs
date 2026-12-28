/**
 * LIFE · the mood cuts on a bench (hood/mood.ts): every so many tenths of a film, through its own lens, on one sheet.
 *   node scripts/life/pose/mood.mjs <out.jpg> later-mavro|later-sunny [--every 0.25] [--size 300x640] [--ink "#00693c"] [--dusk 1]
 */
import {writeFileSync} from 'node:fs'
import {openBench} from './bench.mjs'

const args = process.argv.slice(2), opt = {}, names = []
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i]; else names.push(args[i])
const [out, id] = names; if (!out || !id) { console.error('usage: mood.mjs <out.jpg> <film>'); process.exit(2) }
const [w, h] = (opt.size || '300x640').split('x').map(Number), B = await openBench('mood.ts')
try { console.log(await B.page.evaluate(o => window.__mood.run(o), {id, w, h, ink: opt.ink || null, every: Number(opt.every || 0.25), dusk: !!opt.dusk}))
  writeFileSync(out, Buffer.from((await B.page.evaluate(() => window.__sheet)).split(',')[1], 'base64')) } finally { await B.close() }
