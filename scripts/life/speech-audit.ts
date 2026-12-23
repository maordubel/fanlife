/**
 * LIFE · every line somebody says that is longer than a bubble (rule life-speech), by conversation, longest list first.
 *   node --import tsx scripts/life/speech-audit.ts            the list
 *   node --import tsx scripts/life/speech-audit.ts --write    after a rewrite: the test's list, which may only shrink
 */
import {writeFileSync} from 'node:fs'
import {HOOD_WORDS} from '../../lib/life/hood/words'
import {STORY_WORDS} from '../../lib/life/hood/story/words'
import {DATA} from '../../lib/life/hood/story/drama/worker-talks.gen'
import {audit, backlog} from '../../lib/life/hood/speech/audit'

const words = {...HOOD_WORDS, ...STORY_WORDS, ...DATA.words}, rows = audit(words), left = backlog(words), n = Object.values(left).reduce((a, b) => a + b, 0)
if (process.argv.includes('--write')) writeFileSync(new URL('./speech-backlog.json', import.meta.url), JSON.stringify(left, null, 0).replace(/,"/g, ',\n"') + '\n')
else for (const [conv, k] of Object.entries(left).sort((a, b) => b[1] - a[1])) { console.log(`${k}\t${conv}`); if (process.argv.includes('--lines')) for (const r of rows) if (r.conv === conv && r.over && !r.staged) console.log(`\t${r.words}w ${r.chars}c\t${r.key}\t${r.text}`) }
console.log(`${rows.length} lines and answers in ${new Set(rows.map(r => r.conv)).size} conversations; ${rows.filter(r => r.staged).length} rewritten; ${n} over the limit in ${Object.keys(left).length} conversations`)
