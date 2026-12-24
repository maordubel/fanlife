/**
 * LIFE · the story — THE FLAGS NOBODY READS: every key a mini-game writes to a life, against every place the story reads
 * one. A key that is written and never read is a memory nobody has; the list is the story's shopping list.
 *   node --import tsx scripts/life/story/flags-unread.ts
 */
import {readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs'
import path from 'node:path'

const files = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = path.join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [] })
const text = (p: string) => readFileSync(p, 'utf8'), prose = (p: string) => /words|spread|i18n/.test(p)
const games = [...files('lib/life/hood/acts'), ...files('lib/life/hood/acts3d')].filter(p => !prose(p))
const readers = [...files('lib/life/hood/story'), ...files('components/clubs/life/hood')].filter(p => !prose(p)).map(text).join('\n')
const by = new Map<string, string[]>()
let all = 0
for (const p of games) for (const m of text(p).matchAll(/['"`]((?:script|act|crowd|hand):[\w:.-]+)['"`]\s*\]?\s*:/g)) { all++; const k = m[1]!; if (!readers.includes(k)) { const f = path.basename(p); by.set(f, [...new Set([...(by.get(f) ?? []), k])]) } }
const n = [...by.values()].flat().length
writeFileSync('docs/life/court/flags-unread.md', `# What the games remember and nobody asks about\n\nWritten by \`node --import tsx scripts/life/story/flags-unread.ts\`. ${n} of ${all} keys are written by a game and read by no line of the story. Each is a chance for somebody to say "I saw what you did".\n\n| Game file | Keys |\n|---|---|\n${[...by].sort(([a], [b]) => (a < b ? -1 : 1)).map(([f, k]) => `| \`${f}\` | ${k.map(x => `\`${x}\``).join(' · ')} |`).join('\n')}\n`)
console.log(`${n} of ${all} keys nobody reads`)
