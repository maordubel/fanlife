import {readdirSync, readFileSync} from 'node:fs'
import {describe, expect, it, vi} from 'vitest'
import {overFace, promptAt, rectsMeet} from '@/lib/life/hood/hud'
import {inkFor} from '@/lib/life/hood/shell'
import {clubLife} from '@/lib/clubs/life/pack'
import {loadClub} from '@/lib/clubs/resolver'

vi.mock('server-only', () => ({}))

/** LIFE's screens to the owner's target pictures (docs/rules/life-visual-target.md, sections 6 and 7) */
const DIR = 'components/clubs/life/hood/', css = (f: string) => readFileSync(DIR + f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }) as [number, number, number]; return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const ratio = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }

describe('the prompt beside the thing', () => {
  it('stands on the thing, clear of the edges, the mission card and the pill', () => {
    for (const [w, h] of [[390, 844], [360, 740], [1366, 768]] as const) for (const x of [2, w / 2, w - 2]) for (const y of [2, h / 2, h - 2]) {
      const p = promptAt({x, y, visible: true}, w, h)!, side = Math.min(120, w * 0.34)
      expect(p.x).toBeGreaterThanOrEqual(side); expect(p.x).toBeLessThanOrEqual(w - side)
      expect(p.y).toBeGreaterThanOrEqual(h * 0.27); expect(p.y).toBeLessThanOrEqual(h * 0.74)
    }
  })
  it('rests over the pill when the thing is behind him or off the glass', () => {
    expect(promptAt({x: 100, y: 100, visible: false}, 390, 844)).toBeNull()
    expect(promptAt({x: -5, y: 100, visible: true}, 390, 844)).toBeNull()
    expect(promptAt({x: 10, y: 10, visible: true}, 0, 0)).toBeNull()
  })
  it('never lies over a face, and does not flicker at its edge', () => {
    const head = {x: 180, y: 360, r: 55}, over = (x: number, y: number, was = false) => overFace({x, y}, 214, 48, [null, head], was)
    expect(over(244, 388)).toBe(true); expect(over(244, 300)).toBe(false); expect(over(244, 470)).toBe(false)
    expect(over(180, 298)).toBe(false); expect(over(180, 298, true)).toBe(true); expect(overFace({x: 180, y: 360}, 214, 48, [null])).toBe(false)
  })
})

describe('one thing at a time on the glass', () => {
  it('the mark at the side steps back from the prompt, and does not flicker at its edge', () => {
    const pill = {left: 100, right: 314, top: 300, bottom: 348}, tag = (right: number) => ({left: right - 120, right, top: 310, bottom: 334})
    expect(rectsMeet(tag(140), pill, 4)).toBe(true); expect(rectsMeet(tag(90), pill, 4)).toBe(false); expect(rectsMeet(tag(90), pill, 18)).toBe(true); expect(rectsMeet({...tag(200), top: 400, bottom: 424}, pill, 18)).toBe(false)
    expect(css('hood.module.css')).toMatch(/\.lgEdge\[data-on='true'\][^}]*}\s*\.lgEdge\[data-hush='true'\] \{ opacity: 0; }/)
  })
  it('what the street tells him waits while a game or a film is in front of him', () => {
    const host = readFileSync(DIR + 'HoodHost.tsx', 'utf8'), quiet = /const quiet = ([^\n]+)/.exec(host)![1]!
    for (const q of ['!actOpen.current', '!filmRef.current', '!playRef.current.plan']) expect(quiet).toContain(q)
    expect(host).toContain('useHoldLane(!!playAct)')
    for (const q of ['comfortFor({', 'dreamNews(', 'toldBy({']) expect(/if \(fno % \d+ === \d+ && (\w+)[^\n]*(?:\n[^\n]*)?$/.exec(host.slice(0, host.lastIndexOf(q)))?.[1], q).toBe('quiet')
  })
})

describe('the club’s ink on paper', () => {
  it('reads on the cream for the clubs that play', async () => {
    for (const id of ['hapoel-tel-aviv', 'panathinaikos']) {
      const c = await loadClub(id)
      expect(c, id).toBeTruthy()
      expect(ratio(inkFor(clubLife(c!.data).skin, id), '#f2e9d8'), id).toBeGreaterThanOrEqual(4.4)
    }
  })
})

describe('one family of screens', () => {
  it('the kit, the HUD, the talk and the stand use tokens and logical sides only', () => {
    for (const f of ['kit/kit.module.css', 'hud.module.css', 'talk.module.css', 'stand.module.css', 'objectAction.module.css']) {
      const s = css(f)
      expect(s, f).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i)
      expect(s, f).not.toMatch(/(?:^|[;{\s])(?:left|right|margin-left|margin-right|padding-left|padding-right)\s*:/)
      if (/animation|transition/.test(s)) expect(s, f).toContain('prefers-reduced-motion')
    }
  })
  it('the accent comes from the club, never a fixed red', () => { expect(css('hood.module.css')).toMatch(/--lg-club: var\(--lg-hot, var\(--lg-accent\)\)/) })
  it('a phone shows no key letters', () => {
    expect(css('hud.module.css')).toMatch(/\.hud kbd \{ display: none; \}/); expect(css('kit/kit.module.css')).toMatch(/\.key \{ display: none; \}/)
  })
  it('the talk has no Latin letters on its answers', () => { expect(readFileSync(DIR + 'Talk.tsx', 'utf8')).not.toMatch(/'A', 'B', 'C'/) })
  it('a control stands only when it can be used, and a phone’s card is a line, not a block', () => {
    const s = css('hud.module.css')
    expect(s).toMatch(/\.act\[data-state='locked'\] \{ display: none; \}/)
    expect(s).toMatch(/max-width: 899px\)[\s\S]*?\.stub \{ display: none; \}/)
  })
  it('the film’s bars never close on a street talk', () => { expect(readFileSync(DIR + 'HoodHost.tsx', 'utf8')).toMatch(/className=\{css\.lgBars\} data-on=\{screen === 'cutscene'\}/) })
})

describe('nothing in the interface flickers', () => {
  it('no grain or noise moves in any LIFE stylesheet', () => {
    const files = ['components/clubs/life', 'components/life'].flatMap(d => (readdirSync(d, {recursive: true}) as string[]).filter(f => f.endsWith('.css')).map(f => `${d}/${f}`))
    expect(files.length).toBeGreaterThan(20)
    const bad: string[] = []
    for (const f of files) {
      const s = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
      // a texture by its name, by its picture (feTurbulence, a dither of dots or lines) or by a pattern that is slid about
      for (const m of s.matchAll(/@keyframes\s+(\w+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) if (/grain|noise|dither|static/i.test(m[1]!)) bad.push(`${f} @keyframes ${m[1]}`)
      for (const m of s.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const moves = /animation(?:-name)?:\s*(?!none)/.test(m[2]!)
        if (moves && (/feTurbulence|repeating-radial-gradient/.test(m[2]!) || /grain|noise/i.test(m[1]!) || /animation[^;]*(?:grain|noise)/i.test(m[2]!))) bad.push(`${f} ${m[1]!.trim()}`)
      }
    }
    expect(bad).toEqual([])
  })
})
