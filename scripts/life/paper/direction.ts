/** LIFE · the 27 transition films, written out as a director's script from the film data itself (films.ts is the source; this page
 *  never says anything the picture does not do). Run: node --import tsx scripts/life/paper/direction.ts → docs/life/direction/transitions.md */
import {readFileSync, writeFileSync} from 'node:fs'
import {CLOSE, DIVE, GLIDE, OPEN, paperCues, paperLength, type Thing} from '../../../lib/life/hood/paper/engine'
import {PAPER_IDS, paperOf} from '../../../lib/life/hood/paper/films'
import {PAPER_WORDS} from '../../../lib/life/hood/paper/words'
const HE = JSON.parse(readFileSync('lib/life/hood/i18n/he.json', 'utf8')) as Record<string, string>, EL = JSON.parse(readFileSync('lib/life/hood/i18n/el.json', 'utf8')) as Record<string, string>
const src = readFileSync('lib/life/hood/paper/films.ts', 'utf8')
const idea = (id: string) => new RegExp(`/\\*\\* \\d+ · ([^\\n]*?) \\*/\\n  '?${id}'?: \\{`).exec(src)?.[1] ?? ''
const s1 = (n: number) => n.toFixed(1).replace('.0', '') + ' s'
const HOW: Record<string, string> = {set: 'is there', drop: 'falls onto the paper', stamp: 'is stamped', left: 'slides in from the left', right: 'slides in from the right', up: 'comes up from below', down: 'comes down', fade: 'appears'}
const name = (t: Thing) => (t.k === 'print' ? `the print “${t.src}”` : t.k === 'cut' ? `the cut-out “${t.src}”` : t.k === 'art' ? `“${t.art.look}”${t.art.v ? ` (${t.art.v})` : ''}` : t.k === 'drawn' ? `the drawing “${t.d}”${t.v ? ` (${t.v})` : ''}, drawn over ${s1(t.run ?? 1)}${(t.turns ?? 1) > 1 ? `, ${t.turns} times` : ''}` : '')
const out = ['# LIFE · the 27 transition films: script and direction', '',
  'Written from the films themselves by `scripts/life/paper/direction.ts`; `tests/life-paper-films.test.ts` holds the two together.', '',
  '**The grammar of all of them.** One camera over one sheet of newsprint; nothing cuts. The film opens on the very frame he was playing in: a flash, and the picture is a print on the paper ' + `(${s1(OPEN)}). The camera glides (${s1(GLIDE)}) from place to place, never quite still. One thing to read at a time, typed. It ends going down (${s1(DIVE)}) into the print of the new year: he looks into the lens once more, turns to his street, and **the last frame of the film is the first frame of the game**, from the same lens. He has the stick the moment the paper is gone.`, '',
  'The club’s colour is a mask on every scarf and shirt. No film names a match, a result or a date. With less motion asked for, the same places are held pictures.', '']
PAPER_IDS.forEach((id, n) => { const f = paperOf(id); let t = f.cold ? 0 : OPEN
  out.push(`## ${n + 1} · ${id} · into age ${f.to} · ${s1(paperLength(f))}${f.silent ? ' · no music' : ''}`, '', `*${idea(id)}*`, '', f.cold ? '- **Opens** on the things themselves: there is no year before this one.' : `- **0 · Opens** on him, in the frame he was in: the flash, and the print of the old year lies on the sheet.`)
  f.beats.forEach((b, i) => { const z = b.z ?? 1, go = b.go ? Math.abs(b.go.x) > Math.abs(b.go.y) ? (b.go.x > 0 ? 'to the right' : 'to the left') : b.go.y > 0 ? 'down the sheet' : 'up the sheet' : ''
    out.push(`- **${s1(t)} · Beat ${i + 1}** (${s1(b.dur)}). Camera: ${i ? `glides ${go || 'on'}, ` : f.cold ? '' : 'glides down from the print, '}${z > 1.08 ? 'close' : z < 0.95 ? 'wide' : 'at reading distance'}, pushing in ${(b.push ?? 0.05) >= 0.1 ? 'hard' : 'slowly'}.`)
    for (const x of b.things) if (x.k === 'say' || x.k === 'pen') out.push(`  - ${x.k === 'say' ? 'Typed' : 'By hand'} at ${s1(x.in ?? 0)}: ${PAPER_WORDS[x.key]} · ${HE[x.key]} · ${EL[x.key]}`)
      else out.push(`  - ${name(x)} ${HOW[x.how ?? 'set']}${x.in ? ` at ${s1(x.in)}` : ''}${x.move ? ', and moves' : ''}${x.if ? ` (only in a life with ${x.if})` : ''}${x.unless ? ` (in a life without ${x.unless})` : ''}`)
    for (const w of b.wash ?? []) out.push(`  - Light: ${w.kind} at ${s1(w.at)}${w.hold ? ', held' : ''}`)
    t += b.dur })
  out.push(`- **${s1(t)} · Ends** (${s1(CLOSE)}): ${f.cold ? 'down into the first picture of Act One' : 'the print of the new year, his look into the lens, his turn, and the street is his'}.`, `- **Sound:** ${paperCues(f).map(c => `${c.cue} ${c.at.toFixed(1)}`).join(' · ')}`, '') })
export const page = out.join('\n')
if (process.argv[1]?.endsWith('direction.ts')) writeFileSync('docs/life/direction/transitions.md', page)
