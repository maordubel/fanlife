import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import heS from '@/lib/life/hood/i18n/speech.he.json'
import elS from '@/lib/life/hood/i18n/speech.el.json'
import before from '@/scripts/life/speech-backlog.json'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {DATA} from '@/lib/life/hood/story/drama/worker-talks.gen'
import {SPEECH_WORDS} from '@/lib/life/hood/speech/words'
import {ANSWERS, PASSES, spokenBy, STAGED, STAND_TALKS} from '@/lib/life/hood/speech/staged'
import {LINES} from '@/lib/life/hood/speech/staged-lines'
import {backlog} from '@/lib/life/hood/speech/audit'
import {beatsOf, fits, groupsOf, onGlass, paceMs, plain, runMs, snug, SPEECH, splitLine, wordsOf} from '@/lib/life/hood/speech/speech'
import {balloon, headRect, place, type Mouth, type Rect} from '@/lib/life/hood/speech/balloon'
import {cutTo, type Lens} from '@/lib/life/hood/speech/view'
import {sceneOf, seen, tellerSays} from '@/lib/life/hood/speech/teller'
import {saidHere, spotOf, TALK_AT} from '@/lib/life/hood/speech/where'
import {setWorker, WORKER_PLACES, workerFor} from '@/lib/life/hood/story/drama/worker'
import {ROOMS} from '@/lib/life/hood/places/home'
import {ourSide, talkView} from '@/lib/life/hood/speech/view'

const ALL: Record<string, string> = {...STORY_WORDS, ...HOOD_WORDS, ...DATA.words}
const LANGS: Record<string, Record<string, string>> = {en: SPEECH_WORDS, he: heS, el: elS}
const beats = [...Object.values(STAGED).flat(), ...Object.values(ANSWERS).flatMap(a => a.reply ?? [])]
const marks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(' ')

import {TURN_SHOTS} from '@/lib/life/hood/turns'

describe('LIFE · speech: a line is said, not read (rule life-speech)', () => {
  it('every beat fits a bubble in every language: eight words, two short lines', () => {
    for (const [lang, t] of Object.entries(LANGS)) for (const [k, v] of Object.entries(t)) expect(fits(v), `${lang} ${k}: ${v}`).toBe(true)
    for (const a of Object.values(ANSWERS)) for (const t of Object.values(LANGS)) expect(wordsOf(t[a.key]!), a.key).toBeLessThanOrEqual(SPEECH.answer)
  })
  it('every beat has its words in English, Hebrew and Greek with the same names in them, and no words are left over', () => {
    // (an act with nothing said over it, `still`, has no words: handover.ts)
    // (and a line said over a picture alone, table-turns.ts, is said by the film)
    const used = new Set([...beats.filter(b => !b.still).map(b => b.key!), ...(['turn-pair', 'turn-three', 'turn-give'] as const).flatMap(id => TURN_SHOTS[id].shots.map(q => q.caption!)), ...Object.values(ANSWERS).map(a => a.key)])
    expect([...used].filter(k => !(k in SPEECH_WORDS))).toEqual([]); expect(Object.keys(SPEECH_WORDS).filter(k => !used.has(k))).toEqual([])
    for (const k of Object.keys(SPEECH_WORDS)) for (const [l, t] of Object.entries(LANGS)) { expect(t[k], `${l} ${k}`).toBeTruthy(); expect(marks(t[k]!), `${l} ${k}`).toBe(marks(SPEECH_WORDS[k]!)); expect((t[k]!.match(/\*/g) ?? []).length % 2, `${l} ${k}`).toBe(0) }
  })
  it('a rewritten line stands on a line the script really has, and time only ever answers for a choice that is there', () => {
    for (const k of [...Object.keys(STAGED), ...Object.keys(ANSWERS)]) expect(ALL[k], k).toBeTruthy()
    for (const p of Object.values(PASSES)) expect(ANSWERS[p.to], p.to).toBeTruthy()
    for (const c of STAND_TALKS) expect(DATA.talks[c], c).toBeTruthy()
  })
  it('a conversation is not a speech: nobody holds the floor for four beats in a row', () => {
    for (const [k, bs] of Object.entries(STAGED)) for (let i = 3; i < bs.length; i++) expect(new Set(bs.slice(i - 3, i + 1).map(b => b.who)).size, k).toBeGreaterThan(1)
  })
  it('a story line in beats is said by whoever the script gives it to, and the teller tells what nobody says', () => {
    for (const [k, bs] of Object.entries(LINES)) {
      expect(new Set(bs.map(b => b.who)), k).toEqual(new Set([/^[“"]/.test(ALL[k]!) ? 'them' : 'n']))
      expect(bs.length, k).toBeGreaterThan(1)
      expect(spokenBy(bs, 'barry').some(b => b.who === 'them'), k).toBe(false)
    }
    expect(readFileSync('components/clubs/life/hood/Talk.tsx', 'utf8')).toMatch(/staged \? spokenBy\(staged, speaker\)/)
  })
  it('the answers never tell him which is right: no answer carries a mark, a colour or a warning', () => {
    for (const a of Object.values(ANSWERS)) expect(Object.keys(a).every(k => ['key', 'act', 'prop', 'as', 'reply'].includes(k))).toBe(true)
  })
  it('the lines still over the limit only ever get fewer (scripts/life/speech-audit.ts --write after a rewrite)', () => {
    const now = backlog({...HOOD_WORDS, ...STORY_WORDS, ...DATA.words}), was = before as Record<string, number>
    expect(Object.entries(now).filter(([c, n]) => n > (was[c] ?? 0)).map(([c, n]) => `${c}: ${n} (was ${was[c] ?? 0})`)).toEqual([])
  })
  it('a line that is not rewritten yet is still said in beats, with no word lost', () => {
    for (const v of Object.values({...HOOD_WORDS, ...STORY_WORDS, ...DATA.words}).filter(v => v.length > 40).slice(0, 4000)) {
      const p = splitLine(v); expect(p.join(' ').replace(/\s+/g, ' ')).toBe(v.trim().replace(/\s+/g, ' ')); for (const s of p) expect(snug(s) || !/\s/.test(s), s).toBe(true)
    }
    expect(beatsOf('dad', '“Two tickets on the table. Count them. Two. You’re coming with me today.”').map(b => b.text)).toEqual(['Two tickets on the table.', 'Count them. Two.', 'You’re coming with me today.'])
    expect(beatsOf('n', 'A door.')[0]!.as).toBe('aside')
  })
})

describe('LIFE · speech: pace', () => {
  it('a beat lasts as long as it takes to say, and the next voice may come in over it', () => {
    expect(paceMs('Higher.', {})).toBeGreaterThanOrEqual(SPEECH.min); expect(paceMs('one two three four five six seven eight', {})).toBeLessThanOrEqual(SPEECH.max)
    const say = (b: {text?: string}) => b.text!, a = {who: 'dad', text: 'Nobody queues round the back.'}
    expect(runMs([a, {who: 'hero', text: 'Why?', over: true}], say)).toBeLessThan(runMs([a, {who: 'hero', text: 'Why?'}], say))
    expect(onGlass([a, {who: 'hero', text: 'Why?', over: true}], 1)).toEqual([0, 1]); expect(onGlass([a, {who: 'hero', text: 'Why?'}], 1)).toEqual([1])
    expect(onGlass([{who: 'crowd', text: 'la', as: 'chant'}, a, a], 2)).toEqual([0, 2])
  })
  it('the key word lands on its own beat, glued to what it is glued to', () => {
    expect(groupsOf('You’ve got *arms*. Come here.').map(g => g.map(w => w.map(p => p.t).join('')).join(' '))).toEqual(['You’ve got', 'arms.', 'Come here.'])
    expect(groupsOf('נשאר ב*כיס*.').flat(2).filter(p => p.hard).map(p => p.t)).toEqual(['כיס'])
    for (const t of Object.values(LANGS)) for (const v of Object.values(t)) expect(groupsOf(v).flat().map(w => w.map(p => p.t).join('')).join(' ')).toBe(plain(v))
  })
})

describe('LIFE · speech: the bubble', () => {
  const view = {w: 390, h: 844}, safe = {t: 40, b: 40, l: 12, r: 12}, over = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  it('stands by its speaker, inside the picture, never over a face, at any two places in the street', () => {
    for (let i = 0; i < 400; i++) {
      const r = (k: number) => { const v = Math.sin(i * 91.7 + k * 13.3) * 9999; return v - Math.floor(v) }
      const m: Mouth = {x: 40 + r(1) * 310, y: 200 + r(2) * 400, r: 14 + r(3) * 30}, o: Mouth = {x: 40 + r(4) * 310, y: 200 + r(5) * 400, r: 14 + r(6) * 30}, size = {w: 90 + r(7) * 160, h: 44 + r(8) * 50}
      const p = place({mouth: m, size, view, safe, heads: [m, o]}), box = {x: p.x, y: p.y, ...size}
      expect(p.x).toBeGreaterThanOrEqual(12); expect(p.x + size.w).toBeLessThanOrEqual(378); expect(p.y).toBeGreaterThanOrEqual(40); expect(p.y + size.h).toBeLessThanOrEqual(804)
      expect(over(box, headRect(m)), `${i}`).toBe(false); expect(over(box, headRect(o)), `${i}`).toBe(false)
    }
  })
  it('a line on the edge of the picture stays where it is while it is being read, unless a face comes under it (31.12.2026)', () => {
    const o = {mouth: null, size: {w: 200, h: 70}, view: {w: 390, h: 844}, safe: {t: 60, b: 40, l: 12, r: 12}, last: 'dock-l' as const}
    expect(place({...o, heads: [], was: 80}).y).toBe(80); expect(place({...o, heads: [], was: null}).y).toBeGreaterThan(600); expect(place({...o, heads: [{x: 100, y: 110, r: 40}], was: 80}).y).not.toBe(80)
  })
  it('a voice with no mouth in the picture is docked to the edge it comes from', () => {
    const size = {w: 180, h: 70}, dad = place({mouth: null, size, view, safe, heads: []}), me = place({mouth: null, size, view, safe, heads: [], hero: true})
    expect(dad.slot).toBe('dock-l'); expect(dad.x).toBe(12); expect(me.slot).toBe('dock-r'); expect(place({mouth: {x: 520, y: 300, r: 20}, size, view, safe, heads: []}).slot).toBe('dock-r')
  })
  it('its tail points at the mouth', () => { const m = {x: 200, y: 420, r: 26}, p = place({mouth: m, size: {w: 160, h: 60}, view, safe, heads: [m]}); expect(p.slot).toBe('top'); expect(Math.abs(p.tail.ang)).toBeLessThan(0.2); expect(p.y + 60).toBeLessThan(m.y - m.r) })
  it('the teller is silent about what the picture shows, whoever is talking: no room he is not in, no hands, one line a scene', () => {
    const word = (k: string) => DATA.words[k] ?? '', ROOMS = /armchair|kitchen|ashtray|fridge|living room|on the bed|hallway|classroom|turnstile|on the bus|airport|the platform/i
    let kept = 0, waits = 0
    for (const [c, t] of Object.entries(DATA.talks)) for (const b of t.b) {
      const all = b.lines ?? [], out = tellerSays(all, word, null), told = out.filter(([w, k]) => w === 'n' && !/^[“"]|fictional/.test(word(k)))
      expect(out.filter(([w]) => w !== 'n'), c).toEqual(all.filter(([w]) => w !== 'n'))
      if (!all.some(([w]) => w !== 'n')) { waits += all.some(([, k]) => sceneOf(word(k)) !== undefined) ? 1 : 0; continue }
      expect(told.length, c).toBeLessThanOrEqual(1); kept += told.length
      for (const [, k] of told) expect(ROOMS.test(word(k)), `${c}: ${word(k)}`).toBe(false)
    }
    // the scenes nobody speaks in that tell of another place: the list to rewrite, and it only gets shorter
    expect(kept).toBeGreaterThan(20); expect(waits).toBeLessThanOrEqual(113)
    const chair = 'wk.kobi-morning|b7|l0', talk = [['n', chair], ['dad', 'x']] as const
    expect(tellerSays(talk, word, null)).toEqual([['dad', 'x']]); expect(seen('He folds the paper in half.')).toBe(true); expect(seen('She takes something out of her purse, puts it in your palm.')).toBe(false)
  })
  it('a line breaks where a person breathes, never on a preposition', () => {
    expect(splitLine("You'd vanish between people's legs in two seconds.")).toEqual(["You'd vanish between people's legs in two seconds."])
    expect(splitLine('Before the match it is already clear that two scoreboards matter tonight.').every(p => p.split(' ').length > 2)).toBe(true)
    expect(splitLine('He stubs the cigarette out in the ashtray and rests the paper on his knee.')).toEqual(['He stubs the cigarette out in the ashtray', 'and rests the paper on his knee.'])
    for (const t of Object.values(DATA.words)) { const ps = splitLine(t); ps.slice(0, -1).forEach(p => expect(p, t).not.toMatch(/(^|\s)(the|a|an|of|in|to|with|between|and|your|his|her)$/i)) }
  })
  it('the lens holds a face for two beats before it cuts, and an outside voice never moves it', () => {
    const run = (ws: ('hero' | 'other' | null)[]) => { let l: Lens | null = null; return ws.map((w, i) => (l = cutTo(l, `b${i}`, w)).on) }
    expect(run(['other', 'hero', 'other', 'hero', 'hero', 'other'])).toEqual(['other', 'other', 'other', 'hero', 'hero', 'other'])
    expect(run(['hero', null, null])).toEqual(['hero', 'hero', 'hero'])
    const l = cutTo(null, 'a', 'hero'); expect(cutTo(l, 'a', 'other')).toBe(l)
  })
  it('beside a second face a wide line goes to his chest or his side, never loose at the top of the picture', () => {
    const m = {x: 128, y: 470, r: 34}, o = {x: 262, y: 366, r: 38}, p = place({mouth: m, size: {w: 220, h: 46}, view, safe, heads: [m, o], hero: true})
    expect(p.slot.startsWith('dock')).toBe(false); expect(p.tail.len).toBeGreaterThan(0); expect(Math.abs(p.y - m.y)).toBeLessThan(160)
  })
  it('every voice has its own shape', () => { const v = (['talk', 'shout', 'thought', 'radio', 'phone'] as const).map(k => balloon(k, 180, 60)); expect(new Set(v).size).toBe(5); for (const d of v) { expect(d).toMatch(/^M.*Z$/); expect(d).not.toMatch(/NaN/) } })
})

describe('LIFE · speech: the picture follows the beat', () => {
  const node = {id: 'a', who: 'dad', line: 'x'} as never
  it('the lips are the speaker’s, the hero’s when it is his line, nobody’s for the radio', () => {
    const v = (who: string) => talkView('dad', node, {mood: 'warm'}, {who, beat: {who, as: 'shout', mood: 'laugh'}, ix: 1, staged: true}, true)
    expect([v('dad').speak, v('dad').mine]).toEqual([1, 0]); expect([v('hero').speak, v('hero').mine]).toEqual([0, 1]); expect([v('radio').speak, v('radio').mine]).toEqual([0, 0])
    expect(v('dad').mood).toBe('laugh'); expect(v('hero').mood).toBe('warm'); expect(v('dad').punch).toBeTruthy()
  })
  it('a guest from the other side does not wear the club’s edge', () => { expect(ourSide('dad')).toBe(true); expect(ourSide('fan-azoulay')).toBe(false); expect(ourSide('crowd')).toBe(false) })
})

describe('LIFE · speech: a line about a thing is said where the thing is', () => {
  const life = (age: number, flags: Record<string, unknown> = {}) => ({age, week: 1, day: 2, flags, money: 0, keeps: [], bonds: {dad: 0, mate: 0, kiosk: 0, neighbour: 0}}) as never
  it('every conversation that came over as “at home” has its own place, and that place is one the game can stand him in', () => {
    const at = Object.entries(DATA.talks).filter(([, t]) => t.giver === 'at:home').map(([c]) => c)
    expect(at.filter(c => !(c in TALK_AT))).toEqual([]); expect(Object.keys(TALK_AT).filter(c => !DATA.talks[c])).toEqual([])
    const known = new Set(['at:home', ...ROOMS.map(r => `at:home:${r}`), ...WORKER_PLACES.map(p => `at:${p}`)])
    expect(Object.entries(TALK_AT).filter(([, s]) => s !== null && !known.has(s))).toEqual([])
  })
  it('his bed is spoken of in his room, and nowhere else: not on the pavement by the door, not in the kitchen', () => {
    setWorker(DATA as never)
    const said = (who: string) => { const f = workerFor({who, club: 'hapoel-tel-aviv', state: life(6)}); return f?.conv ?? null }
    expect(said('at:home:room')).toBe('bed')
    for (const [c, t] of Object.entries(DATA.talks)) if (/\bbed\b|pillow/i.test(DATA.words[(t.b[0]!.lines ?? [])[0]?.[1] ?? ''] ?? '') && t.giver === 'at:home') expect(spotOf(c, t.giver), c).toBe('at:home:room')
    for (const r of ['hall', 'living', 'kitchen']) expect(spotOf(said(`at:home:${r}`) ?? '', 'x')).not.toBe('at:home:room')
    expect(saidHere('at:home:room', 'at:home')).toBe(false); expect(saidHere('at:home', 'at:home:kitchen')).toBe(true); expect(saidHere(null, 'at:home')).toBe(false)
  })
  it('the host asks what home holds only from a room of the flat', () => {
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(host).not.toMatch(/storyFor\('at:home'\)/); expect(host.match(/storyFor\('home'\)/g)).toHaveLength(1); expect(host).toMatch(/homeTalkRef\.current\(roomAt\(/)
  })
})
