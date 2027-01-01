/**
 * בונים רק כשמשהו שהאתר מריץ השתנה — ה-Ignored Build Step של Vercel (22.9.2026).
 *
 * כל ZIP של דלתא שמועלה דרך GitHub הוא קומיט, וכל קומיט ל-main הוא פריסה מלאה: ~230MB של
 * קבצים סטטיים ועוד חבילת פונקציות, שנשמרים עם הפריסה. דלתא של עשרה ZIP-ים הייתה עשר פריסות,
 * והחשבון עבר את 10GB של Deployment Storage (Hobby), מה שעלול לחסום פריסות.
 *
 * הכלל כאן שמרני בכוונה: קומיט **נבנה** אם הוא נוגע בדבר אחד שהאתר מריץ או מגיש. הוא **מדולג**
 * רק כשכל הקבצים בו הם כאלה שהאתר לא קורא בכלל — מסמכים, בדיקות, סקריפטים, SQL, מקורות אמנות.
 * כשיש ספק — בונים. כש-git לא יודע לענות — בונים.
 *
 * Vercel: exit 0 = לדלג, exit 1 = לבנות.
 */
import { execSync } from 'node:child_process'

/**
 * Paths the server reads at runtime with fs (not imports), even though they look like tooling (audit F14, 7.10.2026):
 *  - scripts/master/local-bootstrap.sql — the evaluation database bootstrap (lib/master/evaluation-db.ts)
 *  - supabase/migrations — replayed by the evaluation database
 *  - research-staging / research-profiles / research-data — the control room's research files
 * A commit touching any of these always builds, before INERT is consulted.
 */
export const RUNTIME_READ = [
  /^scripts\/master\//,
  /^supabase\//,
  /^research-staging\//,
  /^research-profiles\//,
  /^research-data\//,
  /^scripts\/clubs\//, // the build's first step (npm run clubs:precompile)
  /^scripts\/football-stories\/comic\/(episodes\/|classified_manifest\.json)/, // the studio desk's CLASSIFIED tab (lib/stories/classified.ts)
]

/** Paths the running site never reads. Everything else builds. */
export const INERT = [
  /^docs\//,
  /^tests\//,
  /^scripts\//,
  /^brand\/source\//,
  /^data\/(reports|staging)\//,
  /^content\/raw\//,
  /^[^/]+\.md$/,
  /^CLAUDE\.md$/,
  /^\.github\//,
]

function changedFiles() {
  const base = process.env.VERCEL_GIT_PREVIOUS_SHA
  const range = base ? `${base} HEAD` : 'HEAD^ HEAD'
  return execSync(`git diff --name-only ${range}`, { encoding: 'utf8' })
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

export function decide(files) {
  if (files.length === 0) return { build: true, why: 'no file list — building to be safe' }
  const live = files.filter((file) => RUNTIME_READ.some((pattern) => pattern.test(file)) || !INERT.some((pattern) => pattern.test(file)))
  if (live.length > 0) return { build: true, why: `${live.length} file(s) the site runs, e.g. ${live[0]}` }
  return { build: false, why: `all ${files.length} changed file(s) are docs, tests, build-time scripts or sources` }
}

/** Each deployment stores about 1 GB, takes a build and empties the CDN's kept pages, so the site goes up once in six hours at most
 * (rule vercel-free-tier). A commit whose message says [deploy] goes up at once; a site that does not answer is always built. */
export const REST_H = 6
export function rests(version, message, now = Date.now()) {
  if (/\[deploy\]/i.test(message)) return false
  const age = now - Date.parse(version?.builtAt ?? '')
  return age >= 0 && age < REST_H * 3600_000
}
async function live() {
  try { return await (await fetch('https://fanlife.dubelteam.com/api/version', { signal: AbortSignal.timeout(15_000) })).json() } catch { return null }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let verdict
  try {
    verdict = decide(changedFiles())
  } catch (error) {
    verdict = { build: true, why: `git could not answer (${String(error).split('\n')[0]}) — building` }
  }
  if (verdict.build && rests(await live(), process.env.VERCEL_GIT_COMMIT_MESSAGE ?? '')) verdict = { build: false, why: `the live site is younger than ${REST_H} hours; the next merge after that takes this one up` }
  console.log(`should-build: ${verdict.build ? 'BUILD' : 'SKIP'} — ${verdict.why}`)
  process.exit(verdict.build ? 1 : 0)
}
