import {readFileSync} from 'node:fs'
import * as React from 'react'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {describe, expect, it, vi} from 'vitest'
import {Sorry, type SorryWhy} from '@/components/clubs/life/hood/Sorry'
import {killedHere, markUp} from '@/lib/life/hood/spare'
import {BACK_MS, backKey, backWhy, noteBack, seesBack, takeBack} from '@/lib/life/hood/comeBack'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

vi.mock('@/components/clubs/life/hood/hood.module.css', () => ({default: new Proxy({}, {get: (_, k) => String(k)})}))
// (vitest's classic JSX runtime asks for React by name)
;(globalThis as {React?: typeof React}).React = React
const box = () => { const m = new Map<string, string>(); return {m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) }, removeItem: (k: string) => { m.delete(k) }} }
const page = (why: SorryWhy, k = 0.4, going = false, name = 'Noa') => renderToStaticMarkup(createElement(Sorry, {w: (key: string, x?: Record<string, string>) => key + (x?.name ?? ''), why, name, k, going, onGo: () => undefined, onLeave: () => undefined}))

describe('LIFE · sorry, we crashed (the backup, rule life-phone-card)', () => {
  it('one button, the way back, whatever happened; a way out only when the street could not be built', () => {
    for (const why of ['died', 'lost', 'err'] as const) { const h = page(why); expect(h).toContain('hood-sorry-go'); expect(h.includes('hood-boot-leave')).toBe(why === 'err') }
    expect(page('died')).toContain('hood.sorry.saved.nameNoa'); expect(page('died', 0.4, false, '')).toContain('hood.sorry.saved<')
  })
  it('the street is laid behind it: the bar says how far, and a press before it is ready is kept', () => {
    expect(page('died')).toContain('aria-valuenow="40"'); expect(page('died', 0.4, true)).toContain('hood.sorry.wait'); expect(page('died', 1, true)).toContain('hood.sorry.go'); expect(page('lost')).not.toContain('progressbar')
  })
  it('the note takes him straight in once, for this club and this moment only', () => {
    const s = box(); noteBack(s, 'a', 'crash', 1000); expect(takeBack(s, 'a', 2000)).toBe(true); expect(takeBack(s, 'a', 2000)).toBe(false)
    noteBack(s, 'a', 'crash', 1000); expect(takeBack(s, 'b', 2000)).toBe(false)
    noteBack(s, 'a', 'crash', 1000); expect(takeBack(s, 'a', 1001 + BACK_MS)).toBe(false)
    s.m.set(backKey, '{'); expect(takeBack(s, 'a')).toBe(false); expect(takeBack(null, 'a')).toBe(false)
  })
  it('a page the browser opened again after it was killed goes back to the game, not to the front door', () => {
    const s = box(); markUp(s, 'high', 'me'); expect(killedHere(s, 'me')).toBe(true); expect(killedHere(s, 'other')).toBe(false); expect(killedHere(s, '')).toBe(false); markUp(s, null, 'me'); expect(killedHere(s, 'me')).toBe(false)
    noteBack(s, 'a', 'crash', 1000); expect(seesBack(s, 'a', 2000)).toBe(true); expect(takeBack(s, 'a', 2000)).toBe(true); expect(seesBack(s, 'a', 2000)).toBe(false)
    expect(readFileSync('components/clubs/life/hood/HoodDoor.tsx', 'utf8')).toMatch(/killedHere\(store[^\n]+crashed: true/)
  })
  it('it is said in his language', () => { for (const d of [he, el] as Record<string, string>[]) for (const k of ['title', 'saved', 'saved.name', 'go', 'wait']) expect(d[`hood.sorry.${k}`]).toBeTruthy(); expect((he as Record<string, string>)['hood.sorry.title']).toBe('סליחה, קרסנו') })
  it('a killed page, a picture not given back and a street that failed all lead to it', () => {
    const h = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(h).toMatch(/if \(pressed \|\| \(on\.died && \(!launchChoice \|\| launchChoice\.crashed\)\)\) \{[^\n]+setSorry\('died'\)/); expect(h).toMatch(/setSorry\('lost'\) \}, LOST_MS\)/); expect(h).toMatch(/why=\{error \? 'err' : sorry!\}/); expect(h).toMatch(/noteBack\(sessionOf\(\), club\.id\); window\.location\.reload\(\)/)
  })
  it('a new picture quality is built on a page opened anew, and he is back in the same moment with no card and no word of a crash', () => {
    const s = box(); noteBack(s, 'a', 'same', 1000); expect(backWhy(s)).toBe('same'); expect(seesBack(s, 'a', 2000)).toBe(true); expect(takeBack(s, 'a', 2000)).toBe(true); expect(backWhy(s)).toBe('crash')
    const h = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(h).toMatch(/gpuDown \|\| !freshPage\.current\(\)\)\) setQualityEff\(wantQuality\)/); expect(h).toMatch(/if \(!persist\(true\)\) return false/); expect(h).toMatch(/noteBack\(sessionOf\(\), club\.id, 'same'\); window\.location\.reload\(\)/)
  })
})
