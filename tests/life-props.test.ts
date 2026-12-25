/**
 * LIFE · the things of the story (owner, 24.12.2026: "a check that goes word by word"): every kept thing and every carried one
 * has a drawing of its own, the thing a line names is found and drawn, and the list of what is still a word alone gets shorter.
 */
import * as React from 'react'
import {readFileSync, readdirSync} from 'node:fs'
import {renderToStaticMarkup} from 'react-dom/server'
import {beforeAll, describe, expect, it} from 'vitest'
import {GateTicket, KeepObject, LOOKS} from '@/components/clubs/life/hood/KeepObject'
import {ITEM_ART, KEEP_ART, bagArt, eraOf, eraFor, insertOf, keepArt, ticketNow, type Art} from '@/lib/life/hood/keepArt'
import {noteOfKeep} from '@/lib/life/hood/keepFrom'
import {DRAMAS, choiceKey, dramaFlag} from '@/lib/life/hood/story/drama'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {thingOfAnswer, thingOnCard, thingsOfBeats} from '@/lib/life/hood/saidThing'
import {fresh} from '@/components/clubs/life/hood/lately'
import {BRIDGES} from '@/lib/life/hood/entry'
import {TableCard} from '@/components/clubs/life/hood/TableCard'
import {EntryCard} from '@/components/clubs/life/hood/EntryCard'
import {cupboardOf, stubKept} from '@/lib/life/hood/cupboard'
import {gateTears} from '@/lib/life/hood/cinema'
import {cameNow, cameOf, keepKey, keepLook, keepYear} from '@/lib/life/hood/keepName'
import {signedKeepWords} from '@/lib/life/hood/story/drama/players'
import {newLife, resolve} from '@/lib/life/hood/story/director'
import {prepId, tableFlag} from '@/lib/life/hood/story/heist'
import {lifeSoFar} from '@/lib/life/hood/entry'
import {missionById} from '@/lib/life/hood/story'
import {enLine} from '@/lib/life/hood/saidThing'
import {STAGED} from '@/lib/life/hood/speech/staged'
import {THINGS, thingIn, thingsIn} from '@/lib/life/hood/thingWords'
import {OUT_JSON, countOf, propsReport, type Report} from '@/scripts/life/story/props'

;(globalThis as {React?: typeof React}).React = React
const svg = (art: Art, o: {id?: string; year?: number; row?: {date?: string; result?: string}} = {}) => renderToStaticMarkup(React.createElement(KeepObject, {art, id: o.id ?? 'x', size: 'l', year: o.year, row: o.row}))
const ids = (p: string) => Object.keys(STORY_WORDS).filter(k => k.startsWith(p)).map(k => k.slice(p.length))
const SRC = ['components/clubs/life/hood/KeepObject.tsx', 'components/clubs/life/hood/Indicators.tsx', 'components/clubs/life/hood/keep.module.css', 'lib/life/hood/keepArt.ts', 'lib/life/hood/keepFrom.ts', 'lib/life/hood/keepName.ts', 'lib/life/hood/saidThing.ts', 'lib/life/hood/thingWords.ts', ...readdirSync('components/clubs/life/hood/keep').map(f => `components/clubs/life/hood/keep/${f}`)]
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
    expect(svg(t, {year: 1986})).not.toBe(svg(t, {year: 2026}))
    // sold at a window and torn at a gate, so it is printed in every year: a code on a phone only where the story says so
    expect(svg(t, {year: 2026})).toBe(svg({...t, era: 'barcode'}, {year: 2026})); expect(eraFor(t, 2026)).toBe('barcode')
    expect(eraFor({...t, era: 'phone'}, 2024)).toBe('phone'); expect(eraFor({look: 'phone'}, 2024)).toBe('phone')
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
  it('never draws what the line says is not there', () => {
    const none = ['hood.ultra.friend.ask', 'story.m.no-ticket.offer', 'story.m.no-ticket-people.offer', 'story.m.f17-almost.aftermath', 'story.m.lost-ball.again', 'story.m.arc-a-drum.c', 'story.s.bio-music.soundcheck', 'story.s.f02-colour.leave', 'story.s.r-story-s2.detail', 'story.s.m01-frequency.window', 'dr.w-p04.c.3.l1', 'dr.w-u05.c.2.l1', 'story.m.r-comm-s1.c.help', 'dr.w-j01.c.2', 'dr.shani-my-photo.c.memory', 'story.m.photo-refusal.aftermath', 'story.m.md03-warmup.a.runner', 'dr.w-c06.c.2', 'dr.love-child.l1', 'story.m.f30-tickets.c', 'dr.limor-side-door.c.bluff']
    for (const k of none) { expect(enLine(k), k).toBeTruthy(); expect(thingIn(enLine(k)), `${k}: ${enLine(k)}`).toBeNull() }
    const only: Record<string, string[]> = {'story.s.no-ticket.radio': ['crate'], 'hood.say.mate.wait': ['scarf'], 'story.m.papers.offer': ['newspaper'], 'dr.usher-last-night.l0': ['coat'], 'story.m.the-banner.offer': ['banner']}
    for (const [k, want] of Object.entries(only)) expect(thingsIn(enLine(k)!).map(f => f.thing.id), k).toEqual(want)
  })
  it('reads on an iPhone before iOS 16.4: no pattern looks behind itself', () => {
    const walk = (d: string): string[] => readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${d}/${e.name}`] : [])
    expect([...walk('lib/life'), ...walk('components/clubs/life')].filter(f => /\(\?<[=!]/.test(readFileSync(f, 'utf8')))).toEqual([])
  })
  it('every thing in it is drawn', () => { expect(THINGS.filter(t => !t.art || !LOOKS.includes(t.art.look)).map(t => t.id)).toEqual([]) })
  it('a written beat holds out what it was given; a line shows a thing once', () => {
    const [k, beats] = Object.entries(STAGED).find(([, b]) => b.some(x => x.prop === 'ticket'))!, got = thingsOfBeats(k, beats)
    expect(got[beats.findIndex(b => b.prop === 'ticket')]!.id).toBe('ticket')
    for (const [line, b] of Object.entries(STAGED)) { const t = thingsOfBeats(line, b).flatMap(x => (x ? [x.id] : [])); expect(new Set(t).size, line).toBe(t.length) }
    expect(thingOfAnswer('story.m.no-ticket-money.a.coupon')!.art).toMatchObject({look: 'paper'})
  })
  it('beside the one thing that went in the Box, the other thing the line names, and never two drawings of one kind', () => {
    expect(insertOf(['first-stub'], 'The stub is in the Box and the scarf is on the hook.').map(x => x.art.look)).toEqual(['stub', 'scarf'])
    expect(insertOf(['first-stub'], 'The ticket in your pocket.').map(x => x.id)).toEqual(['first-stub'])
    expect(insertOf(['first-stub', 'scarf'], 'The radio on the shelf.')).toHaveLength(2)
  })
  it('a thing held out a moment ago is not held out again, by a voice, a talk or the narrator', () => {
    expect(fresh('qa-thing', 'one', 0)).toBe(true); expect(fresh('qa-thing', 'one', 10)).toBe(true)
    expect(fresh('qa-thing', 'two', 44_000)).toBe(false); expect(fresh('qa-thing', 'two', 46_000)).toBe(true)
  })
  it('his voice, a place seen for the first time and what a scene leaves show the thing they name', () => {
    for (const [k, id] of [['feel.cb.dads-shirt', 'shirt'], ['hood.reveal.home', 'radio'], ['hood.scene.the-mirror.see', 'scarf'], ['story.narr.act-child.1', 'radio']] as const) expect(thingOnCard(null, k)?.id, k).toBe(id)
  })
  it('a chapter is led into with the thing its bridge names, drawn', () => {
    const named = Object.keys(BRIDGES).map(id => enLine(`story.entry.bridge.${id}`)).filter((x): x is string => !!x && thingsIn(x).length > 0)
    expect(named.length).toBeGreaterThan(20)
    for (const x of named) expect(insertOf([], x), x).toHaveLength(1)
  })
  it('Dad’s list draws the thing of each question, and WHO YOU ARE the ticket he sleeps with', () => {
    const w = (k: string) => enLine(k) ?? k, noop = () => {}
    const list = renderToStaticMarkup(React.createElement(TableCard, {w, onPick: noop, onClose: noop, view: {night: 'qa', version: 'gate', why: 'story.heist.the-end.first', items: [{need: 'money', mission: 'qa', state: 'open', way: null, ways: [], lead: true}]} as never}))
    expect(list).toContain('data-look="ticket"')
    const who = renderToStaticMarkup(React.createElement(EntryCard, {w, crest: null, onGo: noop, view: {kind: 'who', kicker: {key: 'story.entry.who.kicker'}, name: 'x', lines: [{key: 'story.entry.who.line'}], go: 'story.entry.who.go'}}))
    expect(who).toContain('data-look="stub"')
  })
  it('a card shows what went in the Box first, and then the thing its line names', () => {
    expect(insertOf(['first-stub'], 'A radio on the sill.').map(x => x.id)).toEqual(['first-stub', 'radio'])
    expect(insertOf([], 'A radio on the sill.').map(x => x.id)).toEqual(['radio'])
    expect(insertOf([], 'Nobody spoke.')).toEqual([])
    // one thing under two names is one drawing: the postcard is "the card", the sheet that came home is "one sheet", a key on a string is one key
    for (const [id, line] of [['first-postcard', 'By post, two cards wait together.'], ['tifo-sheet', 'One sheet comes home with you.'], ['the-key', 'A key on a string. Heavier than it looks.']] as const) expect(insertOf([id], line), id).toHaveLength(1)
    expect(thingsIn('Whatever happened to the banner, one thread of it came home on your sleeve.')[0]?.thing.art).toMatchObject({v: 'theirs'})
    expect(insertOf(['spare-ticket'], 'Half a ticket stays in your pocket.')).toHaveLength(1)
    expect(thingsIn('He puts the needle down. The whole room knows this one.')).toEqual([])
    // a comparison is not a thing, nor is a promise for one day
    for (const x of ['I wore it like a medal.', 'Heavy as a box.', 'One day he will keep a ticket back for you.', 'he will give you the ball back.']) expect(thingsIn(x), x).toEqual([])
    expect(thingsIn('He plays with the ball like a man.').map(f => f.thing.id)).toEqual(['ball'])
    expect(thingsIn('It crackles, and then a roar comes out of it. I didn’t know a box could do that.')).toEqual([])
  })
})

describe('what somebody gave him in the street', () => {
  it('reaches the shelf with the note it came with, and an unknown one with no story', () => {
    const d = DRAMAS.find(x => x.choices.some(c => c.fx?.some(e => 'keep' in e)))!, c = d.choices.find(x => x.fx?.some(e => 'keep' in e))!, keep = c.fx!.flatMap(e => ('keep' in e ? [e.keep] : []))[0]!
    expect(noteOfKeep({[dramaFlag(d.id)]: c.id}, keep)).toBe(c.noteKey || `${choiceKey(d.id, c.id)}.note`)
    expect(noteOfKeep({}, keep)).toBeNull()
  })
})

describe('one name, one drawing and one year for a kept thing', () => {
  const known = (k: string) => k in STORY_WORDS
  it('writes down when it came and from which chapter, once, as the life was before the chapter closed', () => {
    const a = {age: 8, keeps: ['scarf'], done: ['first-noise'], flags: {}}
    expect(cameNow(a, {...a, age: 9, keeps: ['scarf', 'ticket'], done: ['first-noise', 'the-way-in']})).toEqual({'kept:ticket': '8:the-way-in'})
    expect(cameNow(a, {...a, keeps: ['scarf', 'x']})).toEqual({'kept:x': '8:'}); expect(cameNow(a, a)).toEqual({})
    expect(cameOf({'kept:x': '8:'}, 'x')).toEqual({age: 8, mission: ''}); expect(cameOf({}, 'x')).toBeNull()
  })
  it('a thing named while playing still has a name in a life opened again', () => {
    for (const id of ['gn-stub-some-night', 'gn-paper-some-night', 'w-shirt-x', 'w-photo-x', 'w-sticker-x', 'w-scarf-x']) { const k = keepKey(id, {}, known); expect(known(k), id).toBe(true); expect(keepLook(id, {}), id).not.toBeNull() }
    const card = {id: 'c:7', code: 'C–07', name: 'A Man', from: 1980, to: 1990, src: null, kit: null}
    expect(Object.values(signedKeepWords([card], {keeps: ['w-scarf-c-07', 'w-shirt-c-07'], flags: {'signed-shirt:c-07': '1984'}}))).toEqual(['Your scarf, signed by A Man', 'Your 1984 shirt, signed by A Man'])
  })
  it('is made in its own year: its night’s, or the year of the age it came at, and never the year it is looked at', () => {
    expect(keepYear('gn-stub-n', {flags: {'kept:gn-stub-n': '30:'}, born: 1978, nights: {n: 2000}})).toBe(2000)
    expect(keepYear('ticket', {flags: {'kept:ticket': '8:the-way-in'}, born: 1978})).toBe(1986)
    expect(keepYear('ticket', {flags: {}, born: 1978, age: 8})).toBe(1986); expect(keepYear('ticket', {flags: {}, born: 1978})).toBeNull()
  })
  it('the Box tells only of a chapter he lived', () => {
    const BORN = 1978, sources = [{keep: 'the-wall-piece', mission: 'a', age: 20}, {keep: 'the-wall-piece', mission: 'b', age: 30}]
    const of = (done: string[], flags = {}) => cupboardOf({things: null, born: BORN, age: 40, money: 0, keeps: ['the-wall-piece'], moments: {}, sources, done, flags, shirts: [], cards: [], stubs: []}).shelf[0]!
    expect(of(['b'])).toMatchObject({mission: 'b', age: 30, year: BORN + 30}); expect(of(['b', 'a'])).toMatchObject({mission: 'b'})
    expect(of([])).toMatchObject({mission: '', age: null, lineKey: null})
    expect(of(['a', 'b'], {'kept:the-wall-piece': '30:b'})).toMatchObject({mission: 'b', age: 30})
    expect(of(['a'], {'kept:the-wall-piece': '25:'})).toMatchObject({mission: '', age: 25, year: BORN + 25})
  })
})

describe('a stub is torn at a turnstile, or there is none', () => {
  const night = (flags: Record<string, string | boolean>) => resolve({...newLife(), age: 25, open: {id: 'the-promise', approach: 'the-promise'} as never, flags}).state
  const table = {[tableFlag('the-promise')]: true}
  it('the promise: two from inside, none at the gate, his mate’s from behind the counter', () => {
    const inside = night({...table, [`story:done:${prepId('the-promise', 'money')}`]: true, [`story:done:${prepId('the-promise', 'people')}`]: true}), gate = night(table), counter = night({...table, [`story:how:${prepId('the-promise', 'money')}`]: 'shift'})
    expect(inside.keeps).toContain('two-tickets'); expect(keepKey('two-tickets', inside.flags, () => true)).toBe('story.keep.two-tickets')
    expect(gate.keeps).not.toContain('two-tickets')
    expect(counter.keeps).toContain('two-tickets'); expect(keepKey('two-tickets', counter.flags, () => true)).toBe('story.kept.mates-stub'); expect(keepLook('two-tickets', counter.flags)).toEqual({look: 'stub', v: 'match'})
  })
  it('the first ticket, heard from outside, is whole, and the notebook pins no stub for that day', () => {
    const f = {'story:witness:the-way-in': 'heard-outside'}
    expect(keepLook('ticket', f)!.look).toBe('ticket'); expect(keepLook('ticket', {})!.look).toBe('stub')
    expect(lifeSoFar({done: ['the-way-in'], flags: {}}, missionById)[0]!.stub).toBe(true); expect(lifeSoFar({done: ['the-way-in'], flags: f}, missionById)[0]!.stub).toBe(false)
  })
  it('a night heard on the crate, or reached through the gap in the fence, tears nothing: no stub in the notebook or the Box', () => {
    const at = (id: string, way: string) => ({done: [id], flags: {[`story:how:${id}`]: way}})
    for (const [id, way, torn] of [['no-ticket', 'radio', false], ['no-ticket', 'fence', false], ['no-ticket', 'ask-dad', true], ['hta-sixteen-years', 'elsewhere', false], ['hta-sixteen-years', 'early', true]] as const) {
      expect(stubKept(missionById(id), at(id, way).flags), `${id}/${way}`).toBe(torn); const night = lifeSoFar(at(id, way), missionById)[0]; if (night) expect(night.stub, `${id}/${way}`).toBe(torn)
    }
  })
  it('a line is not drawn with another thing of the same name: a table’s cloth, the commentary box, the roof’s tape', () => {
    const ids = (k: string) => thingsIn(enLine(k)!).map(f => f.thing.id)
    expect(ids('story.m.m07-chalk.c.both')).not.toContain('banner'); expect(ids('story.m.hall-sixteen.a.the-week')).not.toContain('banner'); expect(ids('story.m.their-banner.c.leave-it')).not.toContain('banner')
    expect(ids('story.m.radio-late-sub.again')).not.toContain('box'); for (const c of ['hta', 'pao']) expect(ids(`story.m.${c}-the-roof.a.tape`)).toEqual(['sticky-tape'])
  })
  it('the gate tears the ticket whether or not anybody hears it, and only a beat that tears one silences the bar’s own tear', () => {
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), mixer = host.indexOf('if ((snd || capOn.current) && fno % 20 === 0) {'), torn = host.indexOf('const torn = tornAtGate(st)')
    expect(mixer).toBeGreaterThan(0); expect(torn).toBeGreaterThan(0); expect(torn).toBeLessThan(mixer)
    expect(gateTears('the-way-in')).toBe(true); expect(gateTears('hta-two-gates')).toBe(false); expect(gateTears('move-out')).toBe(false)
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
