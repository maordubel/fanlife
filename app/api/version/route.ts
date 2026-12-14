/**
 * GET /api/version — the commit the live site serves (audit 14.12, P0-05: one SHA for build, CI and production). The
 * deploy workflow sets APP_SHA on the Cloud Run revision; anything else (a dev server) answers null. Never cached.
 */
export const dynamic = 'force-dynamic'

export function GET(): Response {
  return Response.json({sha: process.env.APP_SHA ?? null}, {headers: {'Cache-Control': 'no-store, max-age=0'}})
}
