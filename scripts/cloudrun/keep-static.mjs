// The previous builds' browser files stay reachable after a deploy (24.12.2026, rule front-door-shelf).
// The edge keeps a page for 7 days (EDGE_KEEP_S in deploy/space/worker.js) and answers it at once, so a page of an older
// build asks for that build's /_next/static files. A container that holds only its own build answers 404, and the visitor
// gets a page without its styles. The deploy therefore carries the older files along: their names are content hashes, so
// only what really changed is added.
//   node scripts/cloudrun/keep-static.mjs <.next/static of the new build> <kept folder, held in the Actions cache>
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

/** One day longer than the edge keeps a page. Counted from the last moment a build was live, not from when it was built. */
export const KEEP_MS = 8 * 86400_000

const list = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => relative(dir, join(e.parentPath ?? e.path, e.name)).split(sep).join('/')) : [])
const copy = (from, to) => { mkdirSync(dirname(to), { recursive: true }); copyFileSync(from, to) }

export function keepStatic(staticDir, keptDir, now = Date.now()) {
  const files = join(keptDir, 'files'), indexFile = join(keptDir, 'index.json')
  const { live = [], seen = {} } = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, 'utf8')) : {}
  // the build this deploy replaces was live until now, however long ago it was built
  for (const f of live) seen[f] = now
  const fresh = list(staticDir), mine = new Set(fresh)
  if (!fresh.length) throw new Error(`no build files in ${staticDir}`)
  const added = []
  let bytes = 0
  for (const f of Object.keys(seen)) {
    if (mine.has(f)) continue
    if (now - seen[f] > KEEP_MS || !existsSync(join(files, f))) { rmSync(join(files, f), { force: true }); delete seen[f]; continue }
    copy(join(files, f), join(staticDir, f))
    bytes += statSync(join(files, f)).size
    added.push(f)
  }
  for (const f of fresh) { copy(join(staticDir, f), join(files, f)); seen[f] = now }
  writeFileSync(indexFile, JSON.stringify({ live: fresh, seen }))
  // a file only the replaced build had: production must still answer it after this deploy
  const gone = live.filter((f) => !mine.has(f))
  return { build: fresh.length, added: added.length, bytes, probe: gone.find((f) => f.endsWith('.css')) ?? gone[0] ?? added[0] ?? '' }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = keepStatic(process.argv[2], process.argv[3])
  console.log(`::notice title=Older builds' files::${r.build} files in this build, ${r.added} kept from older builds (${(r.bytes / 1048576).toFixed(1)} MB)`)
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `probe=${r.probe}\n`)
}
