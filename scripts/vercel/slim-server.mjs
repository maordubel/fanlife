/**
 * Vercel only, after `next build` (31.12.2026, rule vercel-free-tier). The free plan gives a deployment 12 functions of 250 MB, and what
 * every page carries decides how many functions the site needs. Two things are done to the server's own files:
 *
 *  1. Without comments and spaces (esbuild, one file at a time, ~250 MB of memory). `serverMinification` is off there because webpack's
 *     minifier needs more memory than the free builder has.
 *  2. Large data once. webpack writes an imported JSON into a chunk per layer, as a string inside code: 199 MB of data that is 74 MB when
 *     each is kept once. Every one over 100 KB becomes a file of .next/server/data, read by the module that held it, and is added to the
 *     trace of every route that carries that chunk. Reading a file is also cheaper than compiling a string of it.
 */
import {createHash} from 'node:crypto'
import {mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {transformSync} from 'esbuild'

const LARGE = 100_000
/** the end of a string literal that starts at `i` (its quote), or -1; a template with ${ is not a plain string */
export function literalEnd(code, i) {
  const quote = code[i]
  for (let j = i + 1; j < code.length; j++) {
    if (code[j] === '\\') j++
    else if (code[j] === quote) return j + 1
    else if (quote === '`' && code[j] === '$' && code[j + 1] === '{') return -1
  }
  return -1
}
/** `code` with every large JSON.parse('…') reading a file instead; `keep(text)` stores the text and answers its path */
export function outOfCode(code, keep, large = LARGE) {
  let out = '', from = 0
  for (const m of code.matchAll(/JSON\.parse\((?=['"`])/g)) {
    const start = m.index + m[0].length
    if (m.index < from) continue
    const end = literalEnd(code, start)
    if (end < 0 || end - start < large || code[end] !== ')') continue
    const text = (0, eval)(code.slice(start, end))
    if (Buffer.from(text, 'utf8').toString('utf8') !== text) continue
    JSON.parse(text)
    out += code.slice(from, start) + `require("fs").readFileSync(__dirname+${JSON.stringify('/' + keep(text))},"utf8")`
    from = end
  }
  return out + code.slice(from)
}

function run(root = path.join('.next', 'server')) {
  const data = path.join(root, 'data'), held = new Map(), traces = []
  mkdirSync(data, {recursive: true})
  let before = 0, after = 0, files = 0
  const stored = new Map()
  const walk = (dir) => {
    for (const e of readdirSync(dir, {withFileTypes: true})) {
      const file = path.join(dir, e.name)
      if (e.isDirectory()) { if (file !== data) walk(file) }
      else if (e.name.endsWith('.nft.json')) traces.push(file)
      // the middleware runs at the edge, where there is no file to read
      else if (e.name.endsWith('.js') && !/middleware|edge/.test(path.relative(root, file))) {
        const src = readFileSync(file, 'utf8')
        const slim = transformSync(src, {minifyWhitespace: true, minifySyntax: true, legalComments: 'none', charset: 'utf8'}).code
        const mine = new Set()
        const code = outOfCode(slim, (text) => {
          const name = createHash('sha256').update(text).digest('hex').slice(0, 20) + '.json', to = path.join(data, name)
          if (!stored.has(name)) { writeFileSync(to, text); stored.set(name, Buffer.byteLength(text)) }
          mine.add(to)
          return path.relative(dir, to).split(path.sep).join('/')
        })
        if (mine.size) held.set(path.resolve(file), [...mine])
        before += src.length; after += code.length; files++
        writeFileSync(file, code)
      }
    }
  }
  walk(root)
  for (const trace of traces) {
    const t = JSON.parse(readFileSync(trace, 'utf8')), dir = path.dirname(trace), entry = path.resolve(trace.slice(0, -'.nft.json'.length))
    const more = new Set()
    for (const f of [entry, ...t.files.map((f) => path.resolve(dir, f))]) for (const d of held.get(f) ?? []) more.add(path.relative(dir, d).split(path.sep).join('/'))
    if (more.size) writeFileSync(trace, JSON.stringify({...t, files: [...new Set([...t.files, ...more])]}))
  }
  // a club page without its ready-made packs compiles the club from its sources on every wake: 13 s of processor instead of one (31.12.2026)
  const club = path.join(root, 'app', 'clubs', '[slug]', 'page.js.nft.json')
  const carried = JSON.parse(readFileSync(club, 'utf8')).files
  for (const file of ['content/compiled/manifest.json', 'content/compiled/celtic.json.gz', 'content/compiled/waves/celtic.json.gz'])
    if (!carried.some((f) => f.endsWith(file))) throw new Error(`slim-server: the club page does not carry ${file} (next.config.mjs, outputFileTracing)`)
  const mb = (n) => `${Math.round(n / 1e6)} MB`
  console.log(`slim-server: ${files} files, ${mb(before)} to ${mb(after)}; ${stored.size} data files, ${mb([...stored.values()].reduce((a, b) => a + b, 0))}`)
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) run()
