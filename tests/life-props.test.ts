/**
 * LIFE · the things of the story (owner, 24.12.2026: "a check that goes word by word"): every kept thing and every carried one
 * has a drawing of its own, the thing a line names is found and drawn, and the list of what is still a word alone gets shorter.
 */
import * as React from 'react'
import {readFileSync, readdirSync} from 'node:fs'
import {renderToStaticMarkup} from 'react-dom/server'
import {beforeAll, describe, expect, it} from 'vitest'
import {GateTicket, KeepObject, LOOKS} from '@/components/clubs/life/hood/KeepObject'
import {ITEM_ART, KEEP_ART, bagArt, eraOf, insertOf, keepArt, ticketNow, type Art} from '@/lib/life/hood/keepArt'
import {cameBy, noteOfKeep} from '@/lib/life/hood/keepFrom'
import {DRAMAS, choiceKey, dramaFlag} from '@/lib/life/hood/story/drama'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {thingOfAnswer, thingsOfBeats} from '@/lib/life/hood/saidThing'
import {STAGED} from '@/lib/life/hood/speech/staged'
import {THINGS, thingIn, thingsIn} from '@/lib/life/hood/thingWords'
import {OUT_JSON, countOf, propsReport, type Report} from '@/scripts/life/story/props'

;(globalThis as {React?: typeof React}).React = React
const svg = (art: Art, o: {id?: string; year?: number; row?: {date?: string; result?: string}} = {}) => renderToStaticMarkup(React.createElement(KeepObject, {art, id: o.id ?? 'x', size: 'l', year: o.year, row: o.row}))
const ids = (p: string) => Object.keys(STORY_WORDS).filter(k => k.startsWith(p)).map(k => k.slice(p.length))
const SRC = ['components/clubs/life/hood/KeepObject.tsx', 'components/clubs/life/hood/KeepArrived.tsx', 'components/clubs/life/hood/keep.module.css', 'lib/life/hood/keepArt.ts', 'lib/life/hood/keepFrom.ts', 'lib/life/hood/saidThing.ts', 'lib/life/hood/thingWords.ts', ...readdirSync('components/clubs/life/hood/keep').map(f => `components/clubs/life/hood/keep/${f}`)]
const code = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

describe('every thing he keeps or carries has its own drawing', () => {
  it('a row for every keep that has a name, and no row for a thing that is not there', () => {
    const named = ids('story.keep.')
    expect(named.filter(k => !KEEP_ART[k])).toEqual([])
    expect(Object.keys(KEEP_ART).filter(k => !named.includes(k))).toEqual([])
    expect(ids('story.item.').filter(k => !ITEM_ART[k])).toEqual([])
  })
  it('nothing falls back to one icon: a look exists for each, and no look carries the story', () => {
    const by = new Map<string, number>()
    for (const k of Object.keys(KEEP_ART)) { const a = keepArt(k)!; expect(LOOKS.includes(a.look), k).toBe(true); by.set(a.look, (by.get(a.look) ?? 0) + 1) }
    expect(by.size).toBeGreaterThan(35)
    expect(Math.max(...by.values())).toBeLessThan(Object.keys(KEEP_ART).length / 6)
    // a paper always says which paper it is
    expect(Object.keys(KEEP_ART).filter(k => keepArt(k)!.look === 'paper' && !keepArt(k)!.v)).toEqual([])
  })
  it('draws every one of them, and a thing nobody listed is null, never a ticket', () => {
    for (const k of [...Object.keys(KEEP_ART)]) expect(svg(keepArt(k)!, {id: k}), k).toContain('<svg')
    expect(keepArt('no-such-thing')).toBeNull(); expect(bagArt('keep:no-such-thing')).toBeNull()
  })
})

describe('the ticket', () => {
  it('is whole before the turnstile, a stub after it, nothing when he bought none', () => {
    expect(ticketNow({bought: false, through: false})).toBeNull()
    expect(ticketNow({bought: true, through: false})!.look).toBe('ticket')
    expect(ticketNow({bought: true, through: true})!.look).toBe('stub')
    const torn = renderToStaticMarkup(React.createElement(GateTicket, {torn: true}))
    expect(torn).toContain('data-half="start"'); expect(torn).toContain('data-half="end"')
  })
  it('is made the way its year made it', () => {
    expect([eraOf(1986), eraOf(2004), eraOf(2024)]).toEqual(['paper', 'barcode', 'phone'])
    const t: Art = {look: 'ticket', v: 'match'}
    expect(new Set([1986, 2004, 2024].map(year => svg(t, {year}))).size).toBe(3)
  })
  it('prints no word and no number of its own: a date and a result only from the row it is given', () => {
    const text = (s: string) => [...s.matchAll(/<text[^>]*>([^<]*)</g)].map(m => m[1])
    for (const look of ['ticket', 'stub'] as const) for (const year of [1986, 2004, 2024]) expect(text(svg({look, v: 'match'}, {year})), `${look} ${year}`).toEqual([])
    expect(text(svg({look: 'stub', v: 'match'}, {year: 1986, row: {date: '24.5.1986', result: '1:0'}})).sort()).toEqual(['1:0', '24.5.1986'])
    // a printed ticket never knew how it ended
    expect(text(svg({look: 'ticket', v: 'match'}, {year: 1986, row: {date: '24.5.1986', result: '1:0'}}))).not.toContain('1:0')
  })
})

describe('nobody else’s marks', () => {
  it('the drawings name no club, no sponsor, no crest, and take their colours from the club on screen', () => {
    for (const f of SRC) {
      const s = code(f)
      expect(s, f).not.toMatch(/hapoel|panathinaikos|maccabi|olympiacos|beitar|\bpao\b|\bhta\b|adidas|nike|panini/i)
      if (f.includes('/keep/') || f.endsWith('KeepObject.tsx')) expect(s, f).not.toMatch(/#[0-9a-f]{3,8}\b(?!')|(?<!\w)(?:gold|yellow)(?!\w)/i)
    }
  })
  it('names a picture of THE WORKER only by its class: universal anywhere, the Tel Aviv ones never here', () => {
    const cat = JSON.parse(readFileSync('lib/life/worker-art/catalog.json', 'utf8')) as Record<string, unknown>, all = JSON.stringify(cat)
    for (const f of SRC) { const s = code(f); expect(s, f).not.toMatch(/\/life\/worker\/tlv/); for (const m of s.matchAll(/\/life\/worker\/[\w/.-]+/g)) expect(all, `${f}: ${m[0]}`).toContain(m[0].split('/').pop()!) }
  })
})

describe('the word table', () => {
  it('knows a thing from the same word meaning something else', () => {
    const at = (s: string) => thingsIn(s).map(f => f.thing.id)
    expect(at('“Two tickets. One for you.”')).toContain('two-tickets')
    expect(at('Half the ticket stays with you: the stub.')).toContain('half-ticket')
    expect(at('He runs into the penalty box and out.')).not.toContain('box')
    expect(at('At the ticket office, the shutter is down.')).not.toContain('ticket')
    expect(thingIn('Nobody said a word on the way home.')).toBeNull()
  })
  it('every thing in it is drawn', () => { expect(THINGS.filter(t => !t.art || !LOOKS.includes(t.art.look)).map(t => t.id)).toEqual([]) })
  it('a written beat holds out what it was given; a line shows a thing once', () => {
    const [k, beats] = Object.entries(STAGED).find(([, b]) => b.some(x => x.prop === 'ticket'))!, got = thingsOfBeats(k, beats)
    expect(got[beats.findIndex(b => b.prop === 'ticket')]!.id).toBe('ticket')
    for (const [line, b] of Object.entries(STAGED)) { const t = thingsOfBeats(line, b).flatMap(x => (x ? [x.id] : [])); expect(new Set(t).size, line).toBe(t.length) }
    expect(thingOfAnswer('story.m.no-ticket-money.a.coupon')!.art).toMatchObject({look: 'paper'})
  })
  it('a card shows what went in the Box first, and otherwise the thing its line names', () => {
    expect(insertOf(['first-stub'], 'A radio on the sill.').map(x => x.id)).toEqual(['first-stub'])
    expect(insertOf([], 'A radio on the sill.').map(x => x.id)).toEqual(['radio'])
    expect(insertOf([], 'Nobody spoke.')).toEqual([])
  })
})

describe('what somebody gave him in the street', () => {
  it('reaches the shelf with the note it came with, and an unknown one with no story', () => {
    const d = DRAMAS.find(x => x.choices.some(c => c.fx?.some(e => 'keep' in e)))!, c = d.choices.find(x => x.fx?.some(e => 'keep' in e))!, keep = c.fx!.flatMap(e => ('keep' in e ? [e.keep] : []))[0]!
    expect(noteOfKeep({[dramaFlag(d.id)]: c.id}, keep)).toBe(c.noteKey || `${choiceKey(d.id, c.id)}.note`)
    expect(noteOfKeep({}, keep)).toBeNull()
  })
  it('is shown once, unless its mission’s card shows it, and a loaded life is not a pile of presents', () => {
    expect(cameBy(['a'], ['a', 'b', 'c'], k => k === 'c')).toEqual(['b'])
    expect(cameBy([], ['a', 'b', 'c', 'd', 'e'], () => false)).toEqual([])
  })
})

describe('the check itself', () => {
  let r: Report
  beforeAll(() => { r = propsReport() })
  const pinned = JSON.parse(readFileSync(OUT_JSON, 'utf8')) as {before: Record<string, number>; now: Record<string, number>; open: Record<string, number>}
  it('the list of words with no picture only gets shorter (run scripts/life/story/props.ts when it did)', () => {
    const worse = r.things.filter(t => t.nothing > (pinned.open[t.id] ?? 0)).map(t => `${t.id}: ${pinned.open[t.id] ?? 0} → ${t.nothing}`)
    expect(worse).toEqual([])
    expect(countOf(r).nothing).toBeLessThanOrEqual(pinned.now.nothing!)
    expect(countOf(r).nothing).toBeLessThan(r.before.nothing / 2)
  })
  it('no frequent word is left out in silence', () => { expect(r.residue).toEqual([]) })
  it('no kept thing with a name of its own is a word alone', () => { expect(r.pairs.filter(p => p.node.startsWith('story.keep') && p.how === 'nothing' && keepArt(p.node.split(' ')[1]!)?.look !== 'nothing')).toEqual([]) })
})
