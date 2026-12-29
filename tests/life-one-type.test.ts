import {readdirSync, readFileSync, statSync} from 'node:fs'
import {join} from 'node:path'
import {describe, expect, it} from 'vitest'

/** Rule life-one-type: LIFE is set in two faces, named once on `.lgRoot`. A component that names a font of its own is how a headline ends up in another letter. */
const ROOT = 'components/clubs/life/hood'
const files = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.css') ? [p] : [] })
const VOICE = /var\(--lg-(head|body|film)\)|var\(--font-courier\)|inherit|monospace/

describe('one type through the whole game', () => {
  it('names a font only through the two voices (and the typewriter)', () => {
    const bad: string[] = []
    for (const f of files(ROOT)) {
      const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
      for (const m of css.matchAll(/(?<![-\w])font(?:-family)?:\s*([^;}]+)/g)) if (!VOICE.test(m[1]!) && !/^\s*(normal|none)\s*$/.test(m[1]!)) bad.push(`${f}: ${m[0]}`)
    }
    expect(bad).toEqual([])
  })
  it('keeps the films’ own lettering to the opening film', () => {
    expect(files(ROOT).filter(f => /font[^;}]*var\(--lg-film\)/.test(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')))).toEqual([join(ROOT, 'birth.module.css')])
    for (const f of ['anton-latin-400-normal', 'fira-sans-extra-condensed-greek-900-normal', 'noto-sans-hebrew-condensed-hebrew-800-normal']) expect(readFileSync('app/magazine.css', 'utf8')).toMatch(new RegExp(`'Film Head'[^}]*${f}`))
  })
  it('holds a headline to the poster face against the site rules, in every language', () => {
    const css = readFileSync(join(ROOT, 'hood.module.css'), 'utf8')
    expect(css).toMatch(/--lg-head: 'Life Latin Head', 'Weekly Greek Caps', 'Life Hebrew Head'/)
    expect(css).toMatch(/--mag-display: var\(--lg-head\)/)
    expect(css).toMatch(/\.lgRoot\.lgRoot :is\(h1, h2\) \{ font-family: var\(--lg-head\)/)
    expect(css).toMatch(/\.lgRoot \{[^}]*font-synthesis: none/) // no alphabet's weight or slant is faked
  })
  it('letters every canvas from lib/life/type.ts: the close-ups, the signs in the street, the boards and the shared pictures', () => {
    const code = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? code(p) : /\.tsx?$/.test(p) && p !== join('lib/life', 'type.ts') ? [p] : [] })
    const bad: string[] = []
    for (const f of [...code('lib/life'), ...code('components/clubs/life')]) for (const [i, line] of readFileSync(f, 'utf8').split('\n').entries()) {
      // a face named by hand, or a canvas font set to anything but the two makers (a face of the phone's own is another letter on every phone)
      if (/px ?["']?(Arial|Georgia|Impact|Anton|Oswald|Archivo|Heebo|Courier|monospace|sans-serif|serif|system-ui|'?Life |'?Weekly )/.test(line)) bad.push(`${f}:${i + 1}`)
      for (const m of line.matchAll(/\b(?:g|c|cg|fg|ctx|ruler|tx)\.font ?= ?([^;]+)/g)) if (!/^(i ?\? ?|endView ?\? ?)?(head|body)Font\(|^font\b|^f\(/.test(m[1]!)) bad.push(`${f}:${i + 1} ${m[1]!.slice(0, 60)}`)
    }
    expect(bad).toEqual([])
  })
})
