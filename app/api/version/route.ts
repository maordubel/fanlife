/**
 * GET /api/version — the commit the live site serves (audit 14.12, P0-05: one SHA for build, CI and production). The
 * build on Vercel writes APP_SHA and BUILT_AT (next.config.mjs); anything else (a dev server) answers null. Never cached.
 */
export const dynamic = 'force-dynamic'

export function GET(): Response {
  return Response.json({sha: process.env.APP_SHA || null, builtAt: process.env.BUILT_AT || null}, {headers: {'Cache-Control': 'no-store, max-age=0'}})
}
