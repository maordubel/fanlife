import {readdirSync, readFileSync, statSync} from 'node:fs'
import {join} from 'node:path'
import {describe, expect, it} from 'vitest'

/** Rule life-one-type: LIFE is set in two faces, named once on `.lgRoot`. A component that names a font of its own is how a headline ends up in another letter. */
const ROOT = 'components/clubs/life/hood'
const files = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.css') ? [p] : [] })
const VOICE = /var\(--lg-(head|body)\)|var\(--font-courier\)|inherit|monospace/

describe('one type through the whole game', () => {
  it('names a font only through the two voices (and the typewriter)', () => {
    const bad: string[] = []
    for (const f of files(ROOT)) {
      const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
      for (const m of css.matchAll(/(?<![-\w])font(?:-family)?:\s*([^;}]+)/g)) if (!VOICE.test(m[1]!) && !/^\s*(normal|none)\s*$/.test(m[1]!)) bad.push(`${f}: ${m[0]}`)
    }
    expect(bad).toEqual([])
  })
  it('holds a headline to the poster face against the site rules, in every language', () => {
    const css = readFileSync(join(ROOT, 'hood.module.css'), 'utf8')
    expect(css).toMatch(/--lg-head: 'Life Latin Head', 'Weekly Greek Caps', 'Life Hebrew Head'/)
    expect(css).toMatch(/--mag-display: var\(--lg-head\)/)
    expect(css).toMatch(/\.lgRoot\.lgRoot :is\(h1, h2\) \{ font-family: var\(--lg-head\)/)
    expect(css).toMatch(/data-lang='he'\] \{ font-synthesis: none/)
  })
})
