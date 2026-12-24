import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {describe, expect, it} from 'vitest'
import {def3d, IN_WORLD, isInWorld} from '@/lib/life/hood/acts3d'
import {ACTS3D_WORDS} from '@/lib/life/hood/acts3d/words'
import {actCard, cardReady, HELP_ACTS} from '@/lib/life/hood/help/guide'
import {ACTS} from '@/lib/life/hood/story/script/types'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {HOOD_WORDS} from '@/lib/life/hood/words'

/** the mini-games' words in the three languages: one key set, the house's marks, numbers that hold at 0 and 1, and a help card about the game as it is now */
const ACT = /^story\.act(3d)?\./
const only = (m: Record<string, string>) => Object.fromEntries(Object.entries(m).filter(([k]) => ACT.test(k)))
const file = (l: string) => JSON.parse(readFileSync(join(process.cwd(), `lib/life/hood/i18n/${l}.json`), 'utf8')) as Record<string, string>
const RAW = {he: file('he'), el: file('el')}
const L: Record<string, Record<string, string>> = {en: only(STORY_WORDS), he: only(RAW.he), el: only(RAW.el)}
const rows = (langs: string[]) => langs.flatMap(l => Object.entries(L[l]!).map(([k, s]) => ({at: `${l} ${k}`, s})))

describe('the words of the mini-games', () => {
  it('the three languages hold the same keys', () => {
    const en = Object.keys(L.en!).sort()
    for (const l of ['he', 'el']) { const have = L[l]!; expect(en.filter(k => !have[k]), `${l} is missing`).toEqual([]); expect(Object.keys(have).filter(k => !(k in L.en!)), `${l} is left over`).toEqual([]) }
  })
  it('no em dash in any language, and no typewriter quote in Hebrew or Greek', () => {
    expect(rows(['en', 'he', 'el']).filter(r => r.s.includes('—')).map(r => r.at)).toEqual([])
    expect(rows(['he', 'el']).filter(r => /['"]/.test(r.s)).map(r => `${r.at}: ${r.s}`)).toEqual([])
  })
  it('a number on the end screen is a label with its count, so 0 and 1 read right', () => {
    const keys = [...['ticket-desk', 'kit-detective', 'sticker-triangle', 'packet-open', 'drawer-pull'].map(a => `story.act.${a}.stat`),
      ...['paw', 'hand', 'hand.lost', 'hand.old', 'moves', 'stall', 'capo', 'swap', 'rope', 'march', 'march.dad', 'press'].map(k => `story.act3d.stat.${k}`)]
    const bad: string[] = []
    for (const l of ['en', 'he', 'el']) for (const k of keys) {
      const s = L[l]![k]
      if (!s) { bad.push(`${l} ${k}: absent`); continue }
      for (const m of s.matchAll(/\{\w+\}/g)) { const before = s.slice(0, m.index), after = s.slice(m.index + m[0].length); if (!/(: | of | מתוך | από )$/.test(before) && !/^%/.test(after)) bad.push(`${l} ${k}: ${s}`) }
    }
    expect(bad).toEqual([])
  })
  it('two counts of mistakes are said the same way', () => { for (const l of ['en', 'he', 'el']) expect(L[l]!['story.act.ticket-desk.stat'], l).toBe(L[l]!['story.act.kit-detective.stat']) })
})

describe('Pause → Help says the game of today', () => {
  const words = (l: string) => { const m: Record<string, string> = l === 'en' ? {...HOOD_WORDS, ...STORY_WORDS} : RAW[l as 'he' | 'el']; return (k: string) => m[k] ?? k }
  it('has one card for every challenge, the ones in the street too', () => {
    const w = words('en')
    expect(new Set(HELP_ACTS).size).toBe(HELP_ACTS.length)
    for (const id of [...ACTS, ...IN_WORLD]) if (id !== 'four-journeys') expect(HELP_ACTS).toContain(id)
    const titles = HELP_ACTS.map(id => actCard(id, w, true).title)
    expect(titles.filter((t, i) => titles.indexOf(t) !== i)).toEqual([])
    expect(HELP_ACTS.filter(id => `story.act.${id}.title` in STORY_WORDS && !cardReady(actCard(id, w, true)))).toEqual([])
  })
  it('a game in the street brings its own goal and its own way, in every language', () => {
    for (const l of ['en', 'he', 'el']) { const w = words(l)
      for (const id of HELP_ACTS.filter(a => isInWorld(a) && `story.act3d.do.${a}` in ACTS3D_WORDS && !!RAW.he[`story.act3d.do.${a}`])) {
        const c = actCard(id, w, true)
        expect(c.what, `${l} ${id}`).toBe(w(`story.act3d.do.${id}`)); expect(c.how, `${l} ${id}`).toBe(`${w(`story.act.${id}.touch`)} ${w(`story.act.${id}.detail`)}`)
        if (def3d(id).kind === 'run') expect(c.title, l).toBe(w('story.act3d.title.run'))
      } }
  })
  it('the old line that taught the flat games is gone', () => { for (const l of ['en', 'he', 'el']) expect(Object.keys(L[l]!).filter(k => /^story\.act\.(?!shell\.).+\.how$/.test(k)), l).toEqual([]) })
})
