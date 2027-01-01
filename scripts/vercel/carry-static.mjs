/**
 * Vercel only, after `next build` (31.12.2026): a page that was open before the deployment keeps working after it.
 *
 * A phone keeps LIFE open for days, and that page asks for its own version's files of /_next/static when it reaches the next scene. A
 * deployment serves only its own, so the old page would meet a 404 (keeping the old version alive is Vercel's Skew Protection, a paid
 * switch: rule vercel-free-tier). So every build publishes the list of its files, /build-files.json, and the next build takes the files of
 * the last three days from the live site and serves them beside its own. The names are hashes of the content: two builds never disagree.
 * Nothing here stops a build: a file that does not come is left out.
 */
import {existsSync, mkdirSync, readdirSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'

export const KEEP_MS = 3 * 864e5, MOST_BYTES = 150e6
const SAFE = /^[A-Za-z0-9_\-./[\]()@~%]+$/
/** the builds that are still kept, newest first, each with safe relative names only */
export const kept = (list, now, keep = KEEP_MS) => (Array.isArray(list?.builds) ? list.builds : [])
  .filter((b) => b && Number.isFinite(b.at) && now - b.at < keep && Array.isArray(b.files))
  .map((b) => ({at: b.at, files: b.files.filter((f) => typeof f === 'string' && SAFE.test(f) && !f.split('/').includes('..') && !f.startsWith('/'))}))
  .sort((a, b) => b.at - a.at)

async function run(site = process.env.CARRY_FROM || 'https://fanlife.dubelteam.com', root = path.join('.next', 'static')) {
  const files = readdirSync(root, {recursive: true, withFileTypes: true}).filter((e) => e.isFile()).map((e) => path.relative(root, path.join(e.parentPath ?? e.path, e.name)).split(path.sep).join('/'))
  const now = Date.now()
  const get = (p) => fetch(`${site}${p}`, {cache: 'no-store', signal: AbortSignal.timeout(15_000)}).then((r) => (r.ok ? r : null)).catch(() => null)
  const old = kept(await (await get('/build-files.json'))?.json().catch(() => null), now)
  const want = [...new Set(old.flatMap((b) => b.files))].filter((f) => !existsSync(path.join(root, f)))
  let bytes = 0, came = 0
  const next = want.values()
  await Promise.all(Array.from({length: 12}, async () => {
    for (const f of next) {
      if (bytes > MOST_BYTES) return
      const r = await get('/_next/static/' + f.split('/').map(encodeURIComponent).join('/')); if (!r || /text\/html/.test(r.headers.get('content-type') ?? '')) continue
      const b = Buffer.from(await r.arrayBuffer().catch(() => new ArrayBuffer(0))); if (!b.length) continue
      const to = path.join(root, f); mkdirSync(path.dirname(to), {recursive: true}); writeFileSync(to, b); bytes += b.length; came++
    }
  }))
  writeFileSync(path.join('public', 'build-files.json'), JSON.stringify({builds: [{at: now, files}, ...old]}))
  console.log(`carry-static: ${files.length} files of this build, ${came} of ${want.length} from ${old.length} earlier build(s), ${Math.round(bytes / 1e6)} MB`)
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run().catch((e) => console.log(`carry-static: left out (${e?.message})`))
