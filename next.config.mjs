import { readFileSync } from 'node:fs'
/** Research files the control room reads with fs; the admin page and its API must ship the same dataset. */
export const RESEARCH_FILES = ['./research-data/**/*', './research-profiles/**/*', './research-staging/**/*', './research-reports/*.json']

/** Evaluation mode boots an in-process Postgres at runtime from these files (fs, not imports). */
export const EVALUATION_FILES = ['./scripts/master/local-bootstrap.sql', './supabase/migrations/*.sql']

/** On Vercel (since 31.12.2026) a public page is kept by the CDN, so the function runs once an hour a page at most, not once a visit
 * (rule vercel-free-tier). The key is what the server reads: host, path, query. Never: an API, the desk, auth, LIFE (the owner's
 * session opens it), a signed page, a file. A save in the desk drops the tag `page` (lib/master/durable.ts). */
export const NOT_KEPT = 'api|master|_next|qa|auth|studio-cancel|final-whistle-render|desk|control|life|me|book|go|telegram|clubs/[^/]+/life'
export const PAGE_KEPT = `/((?!(?:${NOT_KEPT})(?:/|$))(?!.*\\.[a-zA-Z0-9]+$).*)`
const kept = (s) => [{ key: 'Vercel-CDN-Cache-Control', value: `public, max-age=${s}, stale-while-revalidate=604800` }, { key: 'Vercel-Cache-Tag', value: 'page' }]
/** Pages of the record change with a deployment, which starts a new cache anyway. */
export const RECORD_KEPT = '/:at(archive|credits|back-pages|player|players|season|match|timeline|clubs/[^/]+/(?:archive|history|kit-archive|kits|memory|timeline|meetings|goal|lineup|xi))/:rest*'
const onVercel = !!process.env.VERCEL
const REFUSED = JSON.parse(readFileSync(new URL('./lib/seo/refused-robots.json', import.meta.url), 'utf8'))

/** @type {import('next').NextConfig} */
const nextConfig = {
  // FAN LEAGUE became LEGENDS MANAGER (owner, 12.10.2026); its test careers were cleared, so every old link lands at the new door
  // Robots that send no visitors are answered by the address book, before any code runs. Cloudflare stops them on fanlife.dubelteam.com, but
  // the clubs' own addresses go straight to Vercel: Meta's trainer read AEK's shop there, every filter of it (31.12.2026).
  async redirects() { return [{ source: '/:path((?!robots\\.txt$).*)', has: [{ type: 'header', key: 'user-agent', value: `.*(?:${REFUSED.join('|')}).*` }], destination: '/robots.txt', permanent: false }, { source: '/all-football/fan-league/:path*', destination: '/all-football/legends', permanent: false }, { source: '/all-football/fan-league', destination: '/all-football/legends', permanent: false }, { source: '/master/stories', destination: '/master/admin?section=studio', permanent: false }, { source: '/master/admin/director', destination: '/master/admin?section=life&view=director', permanent: false }, { source: '/sources', destination: '/credits', permanent: true }] },
  // Static art is large and names are not versioned: a day in the browser, a week stale-while-revalidate (a replaced file shows within a day).
  async headers() {
    const art = [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }]
    // LIFE's first game is tens of MB: a phone keeps it a month and asks behind the game whether a file changed (a 304, no download);
    // an address that carries its own version (?v=) never changes at all
    const game = [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=2592000' }]
    const versioned = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]
    const fonts = [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=604800' }]
    return [
      { source: '/life/(.*\\.(?:json|webp|png|jpg|glb|bin|mp3|m4a|ogg|wav|ktx2|mp4|webm|woff2|svg|js|wasm))', headers: game },
      { source: '/life/:path*', has: [{ type: 'query', key: 'v' }], headers: versioned },
      ...['kits', 'brand', 'legends', 'away', 'kit-archive', 'highlights', 'art', 'club-kits', 'crests', 'video', 'uss'].map((d) => ({ source: `/${d}/:path*`, headers: art })),
      { source: '/fonts/:path*', headers: fonts },
      ...(onVercel ? [{ source: PAGE_KEPT, headers: kept(3600) }, { source: RECORD_KEPT, headers: kept(86400) }] : []),
    ]
  },
  reactStrictMode: true,
  // every build's files carry its own id (?dpl=<sha>): a browser that once kept an error for a file (Cloudflare's
  // browser TTL put max-age=14400 on Cloud Run's 429, 16.12.2026) asks for the next build's files afresh, never the kept error
  ...(process.env.GITHUB_SHA ? { deploymentId: process.env.GITHUB_SHA.slice(0, 12) } : {}),
  // the commit this build serves (GET /api/version, the kept club gates, LIFE's freshness); on our own host the server is told
  ...(onVercel ? { env: { APP_SHA: (process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 12), BUILT_AT: new Date().toISOString() } } : {}),
  // our own host (deploy/space) runs the standalone server; Vercel builds as before
  ...(process.env.NEXT_OUTPUT === 'standalone' ? { output: 'standalone' } : {}),
  experimental: {
    serverComponentsExternalPackages: ['@electric-sql/pglite'], cpus: 2,
    ...(onVercel ? { webpackBuildWorker: true, cpus: 1, serverMinification: false, serverSourceMaps: false } : {}),
    // the control room reads research files at runtime (fs, not imports): ship them with the routes that read them.
    // Keys are picomatch globs matched against the route id, so the catch-all's brackets MUST be escaped —
    // an unescaped '[...action]' is a character class and matched nothing (audit F03, 7.10.2026).
    // Vercel: 250 MB a function and 12 functions on the free plan (rule vercel-free-tier). The packs travel gzipped, and sharp's
    // Alpine copy never runs there; a kit drawing (120 MB of them) is asked of the site itself. Every route has the project's one time limit (300 s): a limit of its own is a function of its own.
    outputFileTracingExcludes: {
      // an exclusion matches anywhere in the path ('*.json' also drops '*.json.gz') and beats every inclusion: never name content/compiled here
      ...(onVercel ? {'/**': ['./node_modules/@img/*linuxmusl*/**', './public/club-kits/*/svg/*.svg']} : {}),
      // every file of the daily waves is in content/compiled/waves; only the control room reads the folder itself
      '!/{master,api/master}/**': ['./research-data/daily-waves/**'],
    },
    outputFileTracingIncludes: {
      // the social plan's tick draws the kit picture with the vendored renderer (scripts/marketing/kit) and sharp
      '/api/marketing/tick': ['./scripts/marketing/kit/**', './scripts/marketing/meta-publish.mjs', './scripts/marketing/x-publish.mjs', './scripts/football-stories/channel/*/thumbnail*.jpg', './ecosystem/crests/**', './club-packs/*/identity.json', './public/crests/*.png', './public/club-kits/*/svg/**', './content/manual/kit-photos.json', './content/generated/kit-master.json', './public/kits/*.webp', './node_modules/sharp/**', './node_modules/@img/**', './node_modules/detect-libc/**', './node_modules/semver/**', './node_modules/qrcode/**', './node_modules/dijkstrajs/**', './node_modules/pngjs/**'],
      '/api/telegram/welcome-card': ['./app/magazine.css', './lib/og/fonts/archivo-latin-800.ttf', './public/brand/fanlife/logo-192.png', './public/brand/weekly/plates/cheer-line.webp'],
      // /credits reads every citation in content/manual and the album's face ledger with fs (lib/credits, 30.11.2026)
      '/credits': ['./content/manual/*.json', './content/generated/album-stickers.json', './content/generated/album-clubs.json'],
      '/master/admin': RESEARCH_FILES,
      '/api/master/\\[...action\\]': RESEARCH_FILES,
      '/api/evaluation/db': EVALUATION_FILES,
      '/api/evaluation/files': EVALUATION_FILES,
      '/api/track': EVALUATION_FILES,
      '/api/insight': EVALUATION_FILES,
      // pre-compiled club packs (lib/clubs/precompiled.ts): every route that may load a club reads them with fs
      // …and a club with no repository pack is compiled from its staged files (lib/research/staged, research desk 10.11.2026)
      '/**': ['./content/compiled/manifest.json', './content/compiled/**/*.gz', './research-staging/*/wave-*.json', './research-staging/*/ingest.json'],
      // the studio's catalog of what a film can be about (lib/stories/catalog.ts reads it with fs)
      '/api/master/stories/**': ['./content/generated/stories/*.json', './content/generated/stories-recommended.json', './scripts/football-stories/comic/classified_manifest.json', './scripts/football-stories/comic/episodes/*.json'],
    },
  },
  // The static kit archives live in public/kit-archive/<club>/index.html; Next serves exact file paths only, so the folder URLs are rewritten to their index.
  async rewrites() {
    return [
      { source: '/kit-archive', destination: '/kit-archive/index.html' },
      { source: '/kit-archive/:club', destination: '/kit-archive/:club/index.html' },
      { source: '/aek-kit-archive', destination: '/aek-kit-archive/index.html' },
      // LIFE as its own installed app (17.12.2026): /life/<club> is the game inside the app's scope (/life). Files under /life/ match first.
      { source: '/life/:club([a-z0-9-]+)', destination: '/clubs/:club/life' },
    ]
  },
  // Vercel's builder has 8 GB: no webpack cache in memory there (the build of 12.12.2026 was killed)
  ...(onVercel ? { webpack: (config) => { config.cache = false; config.parallelism = 20; return config } } : {}),
  poweredByHeader: false,
  // the pictures are webp already and Vercel's free month is 5,000 made pictures: there they are served as they are
  images: { formats: ['image/avif', 'image/webp'], unoptimized: onVercel },

  // ESLint runs in CI (`npm run lint`), not inside `next build`.
  //
  // Why: Vercel's sandboxed install blocks postinstall scripts, and
  // eslint-config-next depends on `unrs-resolver`, whose postinstall places a native
  // binary. Without it ESLint throws during the build — which is exactly the package
  // the deploy log warns about. The lint gate is not weakened, it just runs where its
  // dependencies actually install.
  eslint: { ignoreDuringBuilds: true },

  // Vercel's builder has 8 GB and the type check alone needs more; CI (`npm run typecheck`) is that gate, and only main is built there
  typescript: { ignoreBuildErrors: onVercel },
}

export default nextConfig
