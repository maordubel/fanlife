/**
 * THE WORKER's conversations in Hebrew, for the other clubs that play them (`worker-talks.gen` `ported`): the original line
 * with its people taken out of their names (`{dad}`, `{mate}`…) and its shekels turned into the hood's coins, exactly as the
 * English port did. What the rules cannot carry is written by hand in `port-he.hand.json`.
 *   node --import tsx scripts/life/lang/port-he.ts            writes lib/life/hood/i18n/worker.port.he.json
 *   node --import tsx scripts/life/lang/port-he.ts --missing  lists what still needs a hand
 */
import {existsSync, readFileSync, writeFileSync} from 'node:fs'
import {DATA} from '@/lib/life/hood/story/drama/worker-talks.gen'
import he from '@/lib/life/hood/i18n/worker.he.json'

const H = he as Record<string, string>, D = DATA as unknown as {words: Record<string, string>; ported: Record<string, string>}
const HAND = 'scripts/life/lang/port-he.hand.json', hand: Record<string, string> = existsSync(HAND) ? JSON.parse(readFileSync(HAND, 'utf8')) : {}
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]!).sort().join()
const NAMES: [string, string, string][] = [['קובי', 'Kobi', 'dad'], ['רחל', 'Rachel', 'mum'], ['אופיר', 'Ofir', 'mate'], ['רפי', 'Rafi', 'kiosk'], ['פוגי', 'Pogi', 'hero'], ['אפי', 'Efi', 'efi'], ['עמית', 'Amit', 'amit'], ['קרן', 'Keren', 'keren'], ['אילן', 'Ilan', 'neighbour'], ['בתיה', 'Batya', 'neighbour'], ['בתיה', 'Batia', 'neighbour']]
const L = 'א-ת'
/** a name with the letters Hebrew hangs on it (ול{dad}, ש{mate}) */
const named = (h: string) => NAMES.reduce((s, [n, , id]) => s.replace(new RegExp(`(^|[^${L}])([ושלמבהכ]{0,3})${n}(?![${L}])`, 'g'), `$1$2{${id}}`), h)
const namedEn = (e: string) => NAMES.reduce((s, [, n, id]) => s.replace(new RegExp(`\\b${n}\\b`, 'g'), `{${id}}`), e)
const coins = (h: string, ported: string) => {
  const ns = [...ported.matchAll(/(\d+) coins?/g)].map(m => +m[1]!); let i = 0
  return h.replace(/(\d+)\s*₪/g, (_, d: string) => { const n = ns[i++] ?? +d; return n === 1 ? 'מטבע אחד' : `${n} מטבעות` }).replace(/שקלים/g, 'מטבעות').replace(/שקל אחד/g, 'מטבע אחד').replace(/שקל(?![א-ת])/g, 'מטבע').replace(/((?:[א-ת]+ים|מאה|\d\d+) )מטבע(?![א-ת])/g, '$1מטבעות')
}
const money = (e: string) => e.replace(/\b(a )?(?:shekels?|coins?)\b/gi, '$').replace(/\d+/g, '#')
const out: Record<string, string> = {}, missing: string[][] = []
for (const [k, p] of Object.entries(D.ported)) {
  if (hand[k]) { out[k] = hand[k]!; continue }
  if (!H[k]) continue
  const h = coins(named(H[k]!), p), same = money(namedEn(D.words[k]!)).replace(/^\$/, 'A $') === money(p).replace(/^\$/, 'A $')
  if (same && holes(h) === holes(p)) out[k] = h; else missing.push([k, p, D.words[k]!, H[k]!])
}
if (process.argv.includes('--missing')) for (const m of missing) console.log(JSON.stringify(m))
else { writeFileSync('lib/life/hood/i18n/worker.port.he.json', '{\n' + Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n'); console.log(Object.keys(out).length, 'lines ·', missing.length, 'need a hand') }
