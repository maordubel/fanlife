// FAN LIFE's front door on Cloud Run (or a Space), behind a Cloudflare Worker (deploy/space/worker.js).
// HF routes by Host, so the Worker must send the Space's own host; it puts the visitor's host in X-Fanlife-Host.
// This front door gives that host back to Next (tenant hosts, metadata, server-action origin checks all read Host).
import { createHash } from 'node:crypto'
import { promises as fs } from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import path from 'node:path'
import { promisify } from 'node:util'
import zlib from 'node:zlib'
import { pathToFileURL } from 'node:url'
const UP = { host: '127.0.0.1', port: 3000 }
const KEY = process.env.FANLIFE_PROXY_KEY || ''
// A missing file is never cached: next.config gives /brand, /fonts, /ads a day-to-a-month max-age even on a 404, and the
// first Cloud Run bundle (11.11.2026) left browsers holding those 404s. One browser-cache clear per visitor drops them;
// the cookie name is the round, so a later round can clear again.
export const CLEAR = 'fl_cache_20261112'
export function fix(req, status, h) {
  if (status >= 400) h['cache-control'] = 'no-store'
  const page = req.method === 'GET' && String(req.headers.accept || '').includes('text/html')
  if (page && status < 400 && !String(req.headers.cookie || '').includes(`${CLEAR}=1`)) {
    h['clear-site-data'] = '"cache"'
    const own = h['set-cookie'] ? [].concat(h['set-cookie']) : []
    h['set-cookie'] = [...own, `${CLEAR}=1; Max-Age=31536000; Path=/; Secure; SameSite=Lax`]
  }
  return h
}
// ── The page shelf (13.11.2026) ──────────────────────────────────────────────────────────────────────────────────────
// Every public page is rendered on request and one render costs seconds of the instance's one CPU: sixteen at once took
// 80 s each, and a visitor's page plus the links Next prefetches is such a burst. A public page is the same for every
// visitor (the server reads the host, the path and ?lang — never a visitor's cookie), so a rendered page is kept on a
// shelf and answered from it: fresh for a minute, then still answered at once while one render refreshes it behind
// (rules 104, 105). Fifteen minutes since 25.12.2026 (five on 24.12): the renders behind took most of Google's free server time,
// and the visitor is answered from the shelf either way. A change the owner saves in the desk ages the whole shelf at once. Never the desk, an API, a signed page, a non-GET, the owner's own session, or a page that set a cookie.
export const FRESH_MS = 15 * 60_000
export const STALE_MS = 12 * 3600_000
const MAX_ENTRIES = 400
const MAX_BODY = 3 * 1024 * 1024
const NEVER = /^\/(api|master|_next|qa|auth|studio-cancel|final-whistle-render)(\/|$)/
const NOISE = /^(utm_[a-z]+|fbclid|gclid|mc_[a-z]+|ref)$/i
// A link-preview robot asks for a page with `Accept: */*` and a byte range (Facebook read the front page 183 times on 23.12.2026,
// a full render each time). It is a reader like any other: it gets the whole page from the shelf, which a range request allows.
const PREVIEW = /facebookexternalhit|facebot|meta-external|twitterbot|linkedinbot|whatsapp|telegrambot|slackbot|discordbot|pinterestbot/i
export const isPreview = (req) => PREVIEW.test(String(req.headers['user-agent'] || ''))
const RSC_HEADERS = ['rsc', 'next-router-prefetch', 'next-router-state-tree', 'next-url']
// Does this request want the page itself? A browser says text/html. A link checker, an uptime monitor, curl and many robots say only
// `Accept: */*` (or nothing) and get the same bytes from Next, so they read the same shelf (25.12.2026: each took a full render, 2-5 s
// of the free CPU, 20-30 s on a sleeping instance). A script's own fetch() also says */*, but its browser marks it Sec-Fetch-Dest: empty.
const wantsPage = (req) => {
  const accept = String(req.headers.accept || '').trim(), dest = String(req.headers['sec-fetch-dest'] || '')
  return accept.includes('text/html') || ((!accept || accept.includes('*/*')) && (!dest || dest === 'document'))
}
/** The shelf key of a request, or null when it must always reach the server. */
export function shelfKey(req) {
  const preview = isPreview(req)
  if (req.method !== 'GET' || (req.headers.range && !preview) || req.headers.authorization) return null
  const cookie = String(req.headers.cookie || '')
  if (cookie.includes('fan-life-admin=') || cookie.includes('fan-life-tester=')) return null
  let u
  try { u = new URL(req.url || '/', 'http://x') } catch { return null }
  if (NEVER.test(u.pathname) || /\.[a-zA-Z0-9]+$/.test(u.pathname)) return null
  for (const k of [...u.searchParams.keys()]) if (NOISE.test(k)) u.searchParams.delete(k)
  u.searchParams.sort()
  const kind = req.headers.rsc ? 'rsc' : preview || wantsPage(req) ? 'html' : 'other'
  if (kind === 'other') return null
  return [String(req.headers['x-fanlife-host'] || req.headers.host || ''), u.pathname, u.searchParams.toString(), kind, ...RSC_HEADERS.map((h) => String(req.headers[h] || ''))].join('\n')
}
/** May this answer go on the shelf? */
export function shelvable(status, h, bytes) {
  const type = String(h['content-type'] || '')
  return status === 200 && !h['set-cookie'] && bytes <= MAX_BODY && (type.includes('text/html') || type.includes('text/x-component'))
}
export function makeShelf(now = () => Date.now()) {
  const m = new Map()
  return {
    size: () => m.size,
    get(key) {
      const e = m.get(key)
      if (!e) return null
      const age = now() - e.at
      if (age > STALE_MS) { m.delete(key); return null }
      m.delete(key); m.set(key, e) // most recently used last
      return { ...e, state: age <= FRESH_MS ? 'hit' : 'stale' }
    },
    /** The owner changed something: every page is still answered at once, and rendered again behind its next visitor. */
    age() { for (const e of m.values()) e.at = Math.min(e.at, now() - FRESH_MS - 1) },
    put(key, status, headers, body) {
      m.delete(key)
      // kept twice: as rendered, and packed for every visitor whose browser (or edge) takes gzip
      m.set(key, { status, headers, body, gz: zlib.gzipSync(body, { level: 6 }), at: now() })
      while (m.size > MAX_ENTRIES) m.delete(m.keys().next().value)
    },
  }
}
// ── A page of a build whose files are gone (24.12.2026) ──────────────────────────────────────────────────────────────
// The edge keeps a page for 7 days. A deploy carries the older builds' files since 24.12.2026 (keep-static.mjs), but a page
// kept before that, or past its size cap, asks for a stylesheet and a webpack runtime that answer 404: no styles, no script.
// The runtime is the one file every page loads itself, so its 404 becomes a small script that waits until the edge has the
// new page (the visit already asked for it) and reloads into it. A redirect and not a 200: the Worker keeps every 200 under
// /_next/static for a day, and during a rollout the missing file can be the NEW build's, which must never be shadowed.
export const OLDER_PATH = '/fl-older-build.js'
const RUNTIME = /^\/_next\/static\/chunks\/webpack-[a-z0-9]+\.js$/
export const olderBuild = (method, url, status) => method === 'GET' && status === 404 && RUNTIME.test(String(url || '').split('?')[0])
export const OLDER_SCRIPT = `(function(){if(window.__flOlder)return;window.__flOlder=1;
var s=document.currentScript,file=((s&&s.src)||'').split('?')[0].split('/').pop();if(!file)return;
var k='fl_older',n=0,past=0;try{past=Number(sessionStorage.getItem(k))||0}catch(e){}if(past>=3)return;
var c=document.createElement('div');c.setAttribute('aria-busy','true');c.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#15130f url(/brand/fanlife/logo-192.webp) center/96px no-repeat';document.documentElement.appendChild(c);
function again(){if(++n<14)setTimeout(ask,1200);else c.remove()}
function ask(){fetch(location.href,{headers:{accept:'text/html'},credentials:'same-origin',cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){if(t.indexOf(file)>=0)return again();try{sessionStorage.setItem(k,String(past+1))}catch(e){}location.reload()}).catch(again)}
ask()})();`
// ── What never needs the site at all (25.12.2026, rule cloud-free-tier) ──────────────────────────────────────────────
// Every second a request is open is counted. A day's measure: scanners asking for `/.env` were given a rendered 404 page
// (up to 14 s each), a backlink robot read whole club pages, and eBay's notice of every closed account in the world went
// through Next. The front door answers them itself.
const SCAN = /(^|\/)\.(?!well-known(\/|$))[a-z_]|\.(php\d?|aspx?|jsp|cgi|sql|bak|ini|ya?ml)$|^\/(api\/)?(config|env|openapi|swagger|credentials|secrets)\.(js|json)$|^\/(wp-|wordpress|phpmyadmin|cgi-bin|actuator|vendor\/|(auth|rest|storage)\/v1(\/|$))/i
/** robots that send no visitors; robots.txt names the same ones (app/robots.ts) */
const REFUSED = /SERankingB|Bytespider|PetalBot|CCBot|AhrefsBot|SemrushBot|MJ12bot|DotBot|DataForSeoBot/i
export function refusal(req) {
  const p = String(req.url || '').split('?')[0]
  if (SCAN.test(p)) return 404
  return p !== '/robots.txt' && REFUSED.test(String(req.headers['user-agent'] || '')) ? 403 : 0
}
// eBay's notice: Next keeps the names of our own buyers, hashed, in this file (lib/shop/ebay/store.ts). A notice about
// anybody else is answered here; a possible buyer, a file older than ten minutes or an unreadable notice goes to Next.
export const EBAY_PATH = '/api/shop/ebay/deletion'
export const EBAY_FILE = '/tmp/fl-ebay-buyers.json'
export const nameHash = (s) => createHash('sha256').update(String(s)).digest('hex')
export function stranger(body, list, ageMs) {
  try {
    if (!Array.isArray(list) || !(ageMs >= 0 && ageMs < 600_000)) return false
    const d = JSON.parse(body).notification.data, who = [d.username, d.userId].filter((x) => typeof x === 'string' && x)
    return who.length > 0 && !who.some((w) => list.includes(nameHash(w)))
  } catch { return false }
}
async function isStranger(body) {
  try {
    const [st, text] = await Promise.all([fs.stat(EBAY_FILE), fs.readFile(EBAY_FILE, 'utf8')])
    return stranger(body, JSON.parse(text), Date.now() - st.mtimeMs)
  } catch { return false }
}
const read = (req, max) => new Promise((ok, no) => {
  const parts = []; let n = 0
  req.on('data', (c) => { n += c.length; if (n > max) no(new Error('too big')); else parts.push(c) })
  req.on('end', () => ok(Buffer.concat(parts))); req.on('error', no)
})
// The build's own browser files, straight from the disk: their names are content hashes. Packed once, kept while they are asked for.
const gzip = promisify(zlib.gzip)
const TYPES = { js: 'application/javascript; charset=UTF-8', css: 'text/css; charset=UTF-8', woff2: 'font/woff2', json: 'application/json; charset=UTF-8', map: 'application/json; charset=UTF-8' }
const packed = new Map()
let packedBytes = 0
export function staticFile(req, root = path.resolve('.next/static')) {
  if (req.method !== 'GET' || req.headers.range) return null
  let p
  try { p = decodeURIComponent(String(req.url || '').split('?')[0]) } catch { return null }
  if (!p.startsWith('/_next/static/') || p.includes('\0')) return null
  const file = path.resolve(root, p.slice('/_next/static/'.length)), type = TYPES[path.extname(file).slice(1)]
  return type && file.startsWith(root + path.sep) ? { file, type } : null
}
async function sendStatic(req, res, hit) {
  const text = hit.type !== TYPES.woff2, gz = text && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))
  let out = gz ? packed.get(hit.file) : null
  if (!out) {
    try { out = await fs.readFile(hit.file) } catch { return false }
    if (gz) {
      out = await gzip(out, { level: 6 })
      if (!packed.has(hit.file)) { packed.set(hit.file, out); packedBytes += out.length }
      while (packedBytes > 48 * 1048576) { const [k, v] = packed.entries().next().value; packed.delete(k); packedBytes -= v.length }
    }
  }
  res.writeHead(200, { 'content-type': hit.type, 'cache-control': 'public, max-age=31536000, immutable', ...(text ? { vary: 'Accept-Encoding' } : {}), ...(gz ? { 'content-encoding': 'gzip' } : {}), 'content-length': String(out.length) })
  res.end(out)
  return true
}
const shelf = makeShelf()
const renewing = new Map()
const HOP = ['content-length', 'content-encoding', 'transfer-encoding', 'connection', 'keep-alive']
const clean = (h) => { const o = { ...h }; for (const k of HOP) delete o[k]; return o }
function upstream(req) {
  const headers = { ...req.headers }
  const want = headers['x-fanlife-host']
  if (want && (!KEY || headers['x-fanlife-key'] === KEY)) {
    headers.host = want
    headers['x-forwarded-host'] = want
    headers['x-forwarded-proto'] = 'https'
  }
  delete headers['x-fanlife-key']
  return headers
}
/** One render behind a stale answer: at most one per page at a time, and a failure leaves the shelf as it was. */
function renew(key, req) {
  if (renewing.has(key)) return renewing.get(key)
  const run = new Promise((ok) => {
    const done = (body) => { renewing.delete(key); ok(body || null) }
    const headers = { ...upstream(req), 'accept-encoding': 'identity' }
    delete headers['if-none-match']; delete headers['if-modified-since']; delete headers.range
    const up = http.request({ ...UP, method: 'GET', path: req.url, headers }, (r) => {
      const parts = []; let n = 0
      r.on('data', (c) => { n += c.length; if (n <= MAX_BODY) parts.push(c) })
      r.on('end', () => {
        const body = Buffer.concat(parts), keep = shelvable(r.statusCode || 0, r.headers, n)
        if (keep) shelf.put(key, 200, clean(r.headers), body)
        done(keep ? body : null)
      })
      r.on('error', () => done())
    })
    up.setTimeout(180_000, () => up.destroy())
    up.on('error', () => done())
    up.end()
  })
  renewing.set(key, run)
  return run
}
// A new instance starts with an empty shelf, and its first visitors would pay for every render at once. So it lays the
// table itself: the front page, then every club page and door the front page links to (as linked, ?lang included), one at a time so a real visitor's request
// is never behind sixteen renders. The site host is the one visitors use (the Worker sends it as X-Fanlife-Host).
export const SITE_HOST = (() => { try { return new URL(process.env.NEXT_PUBLIC_SITE_URL || '').host } catch { return 'fanlife.dubelteam.com' } })() || 'fanlife.dubelteam.com'
export const warmList = (html) => [...new Set([...String(html).matchAll(/href="(\/(?:clubs\/[a-z0-9-]+(?:\?lang=[a-z-]{2,5})?|shop|market|our-games))"/g)].map((m) => m[1]))].slice(0, 40)
async function warm(onHome = () => {}) {
  const ask = (path) => {
    const req = { method: 'GET', url: path, headers: { host: SITE_HOST, 'x-forwarded-host': SITE_HOST, 'x-forwarded-proto': 'https', accept: 'text/html', 'user-agent': 'FanLife-FrontDoor/1.0 (warm)' } }
    const key = shelfKey(req)
    return key && !shelf.get(key) ? renew(key, req) : Promise.resolve(null)
  }
  try {
    const home = await ask('/')
    onHome()
    for (const p of home ? warmList(home.toString('utf8')) : []) await ask(p)
  } catch { /* the shelf fills on demand instead */ }
  onHome()
}
const server = http.createServer(async (req, res) => {
  if (String(req.url || '').split('?')[0] === OLDER_PATH) {
    res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' })
    res.end(OLDER_SCRIPT)
    return
  }
  const no = refusal(req)
  if (no) { req.resume(); res.writeHead(no, { 'content-type': 'text/plain', 'cache-control': 'no-store' }); res.end(no === 404 ? 'Not found' : 'Forbidden'); return }
  const asset = staticFile(req)
  if (asset && await sendStatic(req, res, asset)) return
  let sent = null
  if (req.method === 'POST' && String(req.url || '').split('?')[0] === EBAY_PATH) {
    try { sent = await read(req, 65536) } catch { res.writeHead(413); res.end(); return }
    if (await isStranger(sent.toString('utf8'))) { res.writeHead(204, { 'cache-control': 'no-store' }); res.end(); return }
  }
  const key = shelfKey(req)
  let kept = key ? shelf.get(key) : null
  // the page is being rendered right now (the table is still being laid, or another visitor asked first): join that
  // render instead of starting a second one on the same CPU
  if (key && !kept && renewing.has(key)) { await renewing.get(key); kept = shelf.get(key) }
  if (key && kept) {
    if (kept.state === 'stale') renew(key, req)
    const gz = /\bgzip\b/.test(String(req.headers['accept-encoding'] || '')), out = gz ? kept.gz : kept.body
    res.writeHead(kept.status, fix(req, kept.status, { ...kept.headers, ...(gz ? { 'content-encoding': 'gzip' } : {}), vary: 'Accept-Encoding', 'content-length': String(out.length), 'x-fanlife-shelf': kept.state }))
    res.end(out)
    return
  }
  const headers = upstream(req)
  // the first visitor of an unshelved page: the next ones join this render until it ends
  let settle = () => {}
  if (key) {
    headers['accept-encoding'] = 'identity'; delete headers['if-none-match']; delete headers['if-modified-since']; delete headers.range
    const run = new Promise((ok) => { settle = () => { if (renewing.get(key) === run) renewing.delete(key); ok(null) } })
    renewing.set(key, run)
    setTimeout(settle, 180_000).unref()
  }
  const up = http.request({ ...UP, method: req.method, path: req.url, headers }, (r) => {
    const status = r.statusCode || 502
    if (status < 400 && req.method !== 'GET' && req.method !== 'HEAD' && String(req.url).startsWith('/api/master/') && String(req.headers.cookie || '').includes('fan-life-admin=')) shelf.age()
    if (olderBuild(req.method, req.url, status)) {
      r.resume()
      res.writeHead(302, { location: OLDER_PATH, 'cache-control': 'no-store' })
      res.end()
      return
    }
    res.writeHead(status, fix(req, status, key ? { ...r.headers, 'x-fanlife-shelf': 'miss' } : { ...r.headers }))
    if (key && status === 200) {
      // the first visitor still gets the page as it streams; the same bytes go on the shelf when it ends whole
      const parts = []; let n = 0
      r.on('data', (c) => { n += c.length; if (n <= MAX_BODY) parts.push(c) })
      r.on('end', () => { if (shelvable(status, r.headers, n)) shelf.put(key, 200, clean(r.headers), Buffer.concat(parts)); settle() })
      r.on('error', settle)
    } else settle()
    r.pipe(res)
  })
  up.on('error', () => { settle(); if (!res.headersSent) res.writeHead(502); res.end('starting') })
  res.on('close', () => { if (!res.writableEnded) settle() })
  if (sent) up.end(sent); else req.pipe(up)
})
// open the door only once Next answers, so the platform's startup probe never routes a visitor to a cold server
const ready = () => new Promise((ok) => {
  const s = net.connect(UP.port, UP.host, () => { s.end(); ok(true) })
  s.on('error', () => ok(false))
})
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
for (let i = 0; i < 600 && !(await ready()); i++) await new Promise((r) => setTimeout(r, 100))
// Cloud Run gives a starting instance its CPU (boosted) but takes it away between requests, so the table is laid while
// starting: the door opens once the front page is on the shelf, or after twenty-five seconds at most; the other pages follow
// behind. On a deploy the old revision keeps serving meanwhile, so nobody waits for it.
await Promise.race([new Promise((ok) => { warm(ok) }), new Promise((ok) => setTimeout(ok, 25_000))])
server.listen(Number(process.env.PORT) || 7860, '0.0.0.0')
}
