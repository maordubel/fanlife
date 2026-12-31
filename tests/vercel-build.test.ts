import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

// @ts-expect-error — a plain .mjs script, imported for its decision function
import { decide, rests } from '../scripts/vercel/should-build.mjs'
// @ts-expect-error — a plain .mjs script
import { outOfCode } from '../scripts/vercel/slim-server.mjs'
// @ts-expect-error — a plain .mjs script
import { kept } from '../scripts/vercel/carry-static.mjs'

/**
 * Vercel's Ignored Build Step (22.9.2026): a commit is skipped ONLY when every file in it is
 * something the running site never reads. The storage it saves is real; a skipped build that
 * should have shipped is worse, so every doubt builds.
 */
const ROOT = join(__dirname, '..')

describe('Vercel stays on its free plan (31.12.2026, rule vercel-free-tier)', () => {
  it('only main is deployed', () => {
    const config = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8')) as { git: { deploymentEnabled: Record<string, boolean> } }
    expect(config.git.deploymentEnabled).toEqual({ main: true, '*': false, '**': false })
  })

  it('no route has a time limit of its own: each one would be another of the 12 functions', () => {
    const own = (readdirSync(join(ROOT, 'app'), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && /export const maxDuration/.test(readFileSync(join(ROOT, 'app', f), 'utf8')))
    expect(own).toEqual([])
  })

  it('large data leaves the code whole: every letter, quote and line break of it', () => {
    const data = JSON.stringify({ name: "Ολυμπιακός 'הפועל' \"x\" `y` ${z} \\ \n", rows: Array.from({ length: 50 }, (_, i) => i) })
    for (const lit of [JSON.stringify(data), `'${data.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`]) {
      let text = ''
      const code = outOfCode(`a=JSON.parse(${lit});b=JSON.parse('{"small":1}')`, (t: string) => { text = t; return '../data/x.json' }, 100)
      expect(text).toBe(data)
      expect(code).toBe(`a=JSON.parse(require("fs").readFileSync(__dirname+"/../data/x.json","utf8"));b=JSON.parse('{"small":1}')`)
    }
  })

  it('a page left open finds its own files for three days, and no name leads out of the folder', () => {
    const now = 1e12, day = 864e5
    expect(kept({ builds: [{ at: now - 4 * day, files: ['a.js'] }, { at: now - day, files: ['chunks/b.js', '../../x', '/etc/x', 'chunks/app/clubs/[slug]/life/page-1.js', 3] }] }, now)).toEqual([{ at: now - day, files: ['chunks/b.js', 'chunks/app/clubs/[slug]/life/page-1.js'] }])
    expect(kept(null, now)).toEqual([])
  })

  it('no page carries the club packs as text', () => {
    const config = readFileSync(join(ROOT, 'next.config.mjs'), 'utf8')
    expect(config).toContain("'./content/compiled/**/*.gz'")
    // an exclusion of '*.json' also drops '*.json.gz' and the manifest: every club was compiled again on every wake (31.12.2026)
    expect(config.slice(config.indexOf('outputFileTracingExcludes:'), config.indexOf('outputFileTracingIncludes:'))).not.toContain("'./content/compiled")
    expect(config).not.toMatch(/Includes: \{[\s\S]*'\.\/content\/compiled\/\*\.json'/)
  })

  it('the site goes up once in six hours at most; [deploy] and a silent site go up at once', () => {
    const now = Date.parse('2026-12-31T12:00:00Z'), young = { builtAt: '2026-12-31T10:00:00Z' }
    expect(rests(young, 'a change', now)).toBe(true)
    expect(rests(young, 'a change [deploy]', now)).toBe(false)
    expect(rests({ builtAt: '2026-12-31T05:00:00Z' }, 'a change', now)).toBe(false)
    expect(rests(null, 'a change', now)).toBe(false)
  })

  it('public pages are kept by the CDN; the desk, the APIs, LIFE and the visitor\'s own pages never are', async () => {
    // @ts-expect-error — a plain .mjs config
    const { PAGE_KEPT, RECORD_KEPT } = await import('../next.config.mjs')
    const { pathToRegexp } = (await import('node:module')).createRequire(join(ROOT, 'package.json'))('next/dist/compiled/path-to-regexp')
    const page = pathToRegexp(PAGE_KEPT) as RegExp, record = pathToRegexp(RECORD_KEPT) as RegExp
    for (const p of ['/', '/clubs/celtic', '/market', '/market/item/3', '/memory', '/clubs/celtic/memory']) expect(page.test(p), p).toBe(true)
    for (const p of ['/api/version', '/master/admin', '/life', '/clubs/celtic/life', '/clubs/celtic/life/athens', '/me', '/me/file', '/auth/callback', '/book/order/2', '/sitemap.xml', '/studio-cancel']) {
      expect(page.test(p), p).toBe(false)
      expect(record.test(p), p).toBe(false)
    }
    for (const p of ['/archive', '/clubs/al-ahly/kit-archive', '/clubs/celtic/memory']) expect(record.test(p), p).toBe(true)
  })
})

describe('should-build — the Ignored Build Step', () => {
  it('is wired in vercel.json', () => {
    const config = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8')) as { ignoreCommand?: string }
    expect(config.ignoreCommand).toBe('node scripts/vercel/should-build.mjs')
  })

  it('skips a commit of docs, tests, build-time scripts and art sources only', () => {
    expect(decide(['docs/14-portal-identity.md', 'tests/kit.test.ts', 'scripts/brand/art.py']).build).toBe(false)
    expect(decide(['brand/source/crests-2026-09-22/keter-black.png', 'CLAUDE.md']).build).toBe(false)
  })

  it('F14: builds when a file the server reads at runtime with fs changes', () => {
    for (const runtime of ['scripts/master/local-bootstrap.sql', 'supabase/migrations/20260928090000_worker_events_taxonomy.sql', 'research-staging/aek-athens/manifest.json', 'research-profiles/celtic.json', 'research-data/aek-athens/archive-docs.json']) {
      expect(decide(['docs/a.md', runtime]).build, runtime).toBe(true)
      expect(decide([runtime]).build, runtime).toBe(true)
    }
    // docs and tests alone still skip
    expect(decide(['docs/a.md', 'tests/x.test.ts']).build).toBe(false)
  })

  it('F14: every path the server reads with fs is outside the skip list', () => {
    const src = readFileSync(join(ROOT, 'lib/master/evaluation-db.ts'), 'utf8')
    for (const p of ['scripts/master/local-bootstrap.sql', 'supabase/migrations']) {
      expect(src.includes(p), p).toBe(true)
      expect(decide([`${p.replace(/\/$/, '')}${p.endsWith('.sql') ? '' : '/x.sql'}`]).build, p).toBe(true)
    }
  })

  it('builds the moment one file is something the site runs or serves', () => {
    for (const live of ['app/page.tsx', 'lib/kit/crestMarks.ts', 'components/ui/Badge.tsx', 'public/brand/crests/keter-color.png', 'content/manual/matches.json', 'messages/he.json', 'package.json', 'vercel.json', 'next.config.mjs']) {
      expect(decide(['docs/a.md', live]).build, live).toBe(true)
    }
  })

  it('builds when it cannot tell', () => {
    expect(decide([]).build).toBe(true)
  })

  it('never lets the running site import from a path it skips', () => {
    // If app/, components/ or lib/ ever import from scripts/, data/ or content/raw/, a commit
    // that changes only that file would be skipped and the site would ship stale.
    for (const dir of ['app', 'components', 'lib']) {
      const out = require('node:child_process').execSync(
        `grep -rlE "from ['\\"](@/(scripts|data|content/raw)|\\.\\./+(scripts|data)/)" ${dir} || true`,
        { cwd: ROOT, encoding: 'utf8' },
      ) as string
      expect(out.trim(), dir).toBe('')
    }
  })

  it('signs with a key the live site has: every signing key falls back to the service key (31.12.2026)', () => {
    // /archive failed on Vercel: two features named only a key nobody had set there
    for (const file of ['lib/kit/unlock.ts', 'lib/game/royal-rumble.ts', 'lib/game/blind-cow/token.ts', 'lib/clubs/kit-unlock.ts', 'lib/clubs/memory-deck.ts', 'lib/challenges/seal.ts'])
      expect(readFileSync(join(ROOT, file), 'utf8'), file).toMatch(/signingKey\(\[[^\]]*process\.env\.SUPABASE_SERVICE_ROLE_KEY\]/)
  })

  it('turns away robots that send no visitors before any code runs, and keeps search and link previews (31.12.2026)', async () => {
    // @ts-expect-error the settings file is plain JavaScript and carries no types
    const config = (await import('../next.config.mjs')).default as { redirects: () => Promise<{ destination: string; has?: { key: string; value: string }[] }[]> }
    const rule = (await config.redirects()).find((r) => r.destination === '/robots.txt')!
    const refused = (ua: string) => new RegExp(`^${rule.has![0]!.value}$`).test(ua)
    expect(refused('Mozilla/5.0 Chrome/159.0.0.0 Safari/537.36 (compatible; meta-externalagent/1.1 (+https://developers.facebook.com/docs))')).toBe(true)
    for (const ua of ['facebookexternalhit/1.1', 'Mozilla/5.0 (compatible; Googlebot/2.1)', 'Mozilla/5.0 (compatible; bingbot/2.0)', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1', 'Vercelbot', 'node']) expect(refused(ua), ua).toBe(false)
  })
})
