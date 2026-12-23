/**
 * The checked shirt's own picture on its card (`public/club-kits/<club>/svg/<id>.svg`), the one file every feature already draws:
 * the album, the gates, trivia, share cards, the shop and the films get the accurate shirt with nothing changed in them. The
 * drawing under it stays in the file with all its tagged layers, unseen, for whoever reads the layers. The owner's own drawing
 * is never covered. Safe to run again; `export-kit-svgs.mjs` runs it after every export.
 *   node scripts/kits/worn/cards.mjs [club …]
 */
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const OPEN = '<g data-worn="drawing" display="none">', SHOT = '</g><image data-worn="shot" ', IMG = f => `${SHOT}href="data:image/webp;base64,${readFileSync(f).toString('base64')}" x="6" y="25.5" width="328" height="289.3" preserveAspectRatio="xMidYMid meet"/></svg>`
/** the card without the picture */
export const bare = s => { const i = s.indexOf(OPEN); return i < 0 ? s : s.slice(0, i) + s.slice(i + OPEN.length, s.lastIndexOf(SHOT)) + '</svg>' }
export function dress(club) {
  const dir = `public/club-kits/worn/shot/${club}`, svgs = `public/club-kits/${club}/svg`; let n = 0
  if (!existsSync(svgs)) return 0
  const shots = new Set(existsSync(dir) ? readdirSync(dir).map(f => f.replace(/\.webp$/, '')) : [])
  for (const f of readdirSync(svgs)) { if (!f.endsWith('.svg')) continue
    const was = readFileSync(`${svgs}/${f}`, 'utf8'), id = f.slice(0, -4); let s = bare(was)
    if (shots.has(id) && s.includes('data-layer="')) { const at = s.indexOf('</title>') + 8, end = s.lastIndexOf('</svg>'); s = s.slice(0, at) + OPEN + s.slice(at, end) + IMG(`${dir}/${id}.webp`); n++ }
    if (s !== was) writeFileSync(`${svgs}/${f}`, s) }
  return n
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const clubs = process.argv.slice(2); for (const c of clubs.length ? clubs : readdirSync('public/club-kits')) { const n = dress(c); if (n) console.log(c, n, 'cards') }
  const {stamp} = await import('../stamp-kit-art-version.mjs'); console.log('kit art version', stamp())
}
