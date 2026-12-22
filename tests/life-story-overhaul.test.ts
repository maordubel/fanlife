/**
 * LIFE · the story overhaul (22.12.2026): what a life was given comes back, two people never say one line, a big night
 * asks for its own things, and the person who gave the job can always say the next step in a whole line.
 */
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {LIFE_MISSIONS} from '@/lib/life/hood/story/stages'
import {STORY_WORDS as W} from '@/lib/life/hood/story/words'
import {afterLines, remembered} from '@/lib/life/hood/story/remember'
import {CLUB_THINGS, LOCAL_SEEN, PAYOFF_AFTER, WALL_SEEN} from '@/lib/life/hood/story/payoff'
import {WALLS, wallId} from '@/lib/life/hood/story/tracks/wall'
import {TRACKS, stationId, trackFlag} from '@/lib/life/hood/story/tracks'
import {HEISTS, NEEDS, PREP_WAY_IDS, mondayId, prepId, tableFlag, wasOf} from '@/lib/life/hood/story/heist'
import {applyEffects, newLife, resolve, SKIP} from '@/lib/life/hood/story/director'
import {reminderKey} from '@/lib/life/hood/story/play'
import {END_LINES, acceptVoice, endVoice} from '@/lib/life/hood/story/feel/voice'
import {joinChant, newTerrace, terraceFlags} from '@/lib/life/hood/terrace'
import {NIGHT_WORDS} from '@/lib/life/hood/story/night-words'
import {PAYOFF_WORDS} from '@/lib/life/hood/story/payoff-words'
import {carryOn, failOf, witnessFlag} from '@/lib/life/hood/story/miss'
import {contextOf} from '@/scripts/life/master/build'
import {loadClubBase} from '@/lib/clubs/resolver'
import {englishClub} from '@/lib/clubs/english'
import {rushView} from '@/lib/clubs/life/rush'
import {kindsOf, sideOf} from '@/lib/life/rush/archive'
import type {Mission, StoryState} from '@/lib/life/hood/story/types'

const byId = new Map(LIFE_MISSIONS.map(m => [m.id, m]))
const life = (o: Partial<StoryState> = {}): StoryState => ({...newLife(), ...o})

/** the Hapoel stations are written on another open branch; the two ways left there may only shrink */
const TWO_MOUTHS = ['hta-cup-stall/hand-it-over', 'hta-four-days/crowd']

describe('one line, one mouth', () => {
  it('no way has two people saying the same words', () => {
    const bad: string[] = []
    for (const m of LIFE_MISSIONS) for (const a of m.approaches) {
      const said = new Map<string, string>()
      for (const s of [...a.steps, m.converge]) if (s.do === 'talk' && s.say) {
        const t = W[s.say] ?? s.say, by = said.get(t)
        if (by !== undefined && by !== s.who) bad.push(`${m.id}/${a.id}`)
        said.set(t, s.who)
      }
    }
    expect(bad.filter(x => !TWO_MOUTHS.includes(x))).toEqual([])
  })
})

describe('what comes back', () => {
  it('every payoff stands on a real mission and has its words', () => {
    for (const p of PAYOFF_AFTER) { expect(byId.has(p.mission), p.mission).toBe(true); expect(W[p.key], p.key).toBeTruthy() }
  })
  it('the wall of every club is talked about on a later card, by how he left it, and again at the end', () => {
    expect(Object.keys(WALL_SEEN).sort()).toEqual(Object.keys(WALLS).sort())
    for (const [key, on] of Object.entries(WALL_SEEN)) {
      const wall = byId.get(wallId(key))!, seen = byId.get(on)!
      expect(seen.age, key).toBeGreaterThanOrEqual(wall.age)
      for (const v of ['shape', 'bare']) {
        const s = life({flags: {[`track:${wallId(key)}`]: v}})
        expect(afterLines(s, on)).toContain(`story.pay.wall.${v}`)
        expect(afterLines(s, 'f31-chosen')).toContain(`story.pay.wall.${v}.late`)
      }
      expect(afterLines(life(), on).some(k => k.startsWith('story.pay.wall'))).toBe(false)
    }
  })
  it('the club chapter’s own turn, taken for real, is said back on a later card of the same club', () => {
    for (const [id, l] of Object.entries(LOCAL_SEEN)) {
      const m = byId.get(id)!, on = byId.get(l.on)!
      expect(on.age, id).toBeGreaterThanOrEqual(m.age)
      expect(m.complication!.choices.map(c => c.id).sort()).toEqual([...l.turns].sort())
      for (const c of m.complication!.choices) {
        const after = resolve({...life({age: m.age}), open: {id, approach: m.approaches[0]!.id}}, c.id).state
        expect(afterLines(after, l.on), `${id}/${c.id}`).toContain(`story.pay.${id}.${c.id}`)
      }
    }
  })
  it('the club’s things are ones that club’s own track gives, by the age they are shown', () => {
    for (const t of TRACKS) {
      const things = CLUB_THINGS[t.key]
      if (!things) continue
      const given = (k: string, by: number) => t.stations.some(s => s.keep === k && byId.get(stationId(t, s))!.age <= by)
      expect(given(things.pocket, byId.get('f16-bigger')!.age), `${t.key} pocket`).toBe(true)
      expect(given(things.box, byId.get('f29-open-page')!.age), `${t.key} box`).toBe(true)
      const show = life({keeps: [things.pocket], flags: {'story:met:f16-bigger': 'show'}})
      expect(afterLines(show, 'f16-bigger')).toEqual([`story.pay.f16.${t.key}`])
      // (the chalk is in the box only of the boy who hid it)
      expect(afterLines(life({keeps: [things.box], flags: t.key === 'par' ? {'track:par-after-the-lead': 'chalk-hidden'} : {}}), 'f29-open-page')).toEqual([`story.pay.f29.${t.key}`])
    }
  })
  it('the last sticker and the end he led are remembered around later matches', () => {
    const sq = byId.get('m04-last-square')!
    const said = sq.complication!.choices.map(c => afterLines(resolve({...life({age: sq.age}), open: {id: sq.id, approach: 'flick'}}, c.id).state, 'f10-way').filter(k => k.startsWith('story.pay.square')))
    expect(said.every(x => x.length === 1)).toBe(true); expect(new Set(said.flat()).size).toBe(sq.complication!.choices.length)
    const t = newTerrace(); joinChant(t); t.done = 'full'
    const led = life({flags: terraceFlags(t, 'x')})
    expect(afterLines(led, 'f17-almost')).toContain('story.pay.led'); expect(afterLines(led, 'f28-their-first')).toContain('story.pay.led.late')
    expect(afterLines(life(), 'f17-almost')).not.toContain('story.pay.led')
  })
  it('the stranger at the stop answers each of the three turns differently', () => {
    const say = (v: string) => afterLines(life({keeps: ['folded-ticket'], flags: {'story:met:f16-bigger': v}}), 'f16-bigger')[0]
    expect(new Set(['show', 'ask', 'group'].map(say)).size).toBe(3)
  })
})

describe('every big night has its own table and its own Monday', () => {
  const own = HEISTS.filter(h => h.night !== 'the-promise')
  it('no two nights ask for the same thing in the same words', () => {
    for (const n of NEEDS) { const t = own.map(h => W[`story.m.${prepId(h.night, n)}.offer`]!); expect(new Set(t).size, n).toBe(own.length) }
    for (const k of ['offer', 'aftermath']) { const t = own.map(h => W[`story.m.${mondayId(h.night)}.${k}`]!); expect(new Set(t).size, k).toBe(own.length) }
  })
  it('a Monday is a promise he let slip, never “you weren’t there” to someone who may have come', () => {
    for (const h of own) expect(W[`story.m.${mondayId(h.night)}.offer`]).not.toMatch(/weren’t there/)
  })
  it('the card after a prep says the way he solved it', () => {
    for (const h of HEISTS) for (const n of NEEDS) {
      const m = byId.get(prepId(h.night, n))!, lines = m.approaches.map(a => remembered(life({flags: {[`story:how:${m.id}`]: a.id}}), `story.m.${m.id}.aftermath`))
      expect(new Set(lines).size, m.id).toBe(m.approaches.length)
      for (const l of lines) expect(W[l], l).toBeTruthy()
    }
  })
})

describe('the next step is always said', () => {
  it('no reminder from a person is only a place or a thing', () => {
    const words = (k: string) => W[k]!.split(/\s+/).length
    const short = LIFE_MISSIONS.filter(m => W[`story.m.${m.id}.offer`]?.startsWith('“')).filter((m: Mission) => words(reminderKey(life(), m.id)) <= 2).map(m => m.id)
    expect(short).toEqual([])
    expect(reminderKey(life(), 'pao-dads-seat')).toBe('story.m.pao-dads-seat.offer')
    expect(reminderKey(life(), 'aek-return-it')).toBe('story.m.aek-return-it.again')
  })
  it('the chapter he is carried through says whose eyes these are', () => {
    const m = byId.get('local-hpt')!
    expect(acceptVoice(life({flags: {[trackFlag('hapoel-petah-tikva')]: true}}), m, new Set())).toBe('feel.v.local-hpt.accept')
  })
  it('the plain ending is not the same words after every job', () => {
    const m = byId.get('radio-aerial')!
    for (const slip of [false, true]) {
      const all = Array.from({length: END_LINES}, (_, i) => endVoice(m, slip, i))
      expect(new Set(all.map(k => W[k])).size).toBe(END_LINES)
      expect(endVoice(m, slip, END_LINES)).toBe(all[0])
    }
  })
})

describe('Hebrew and Greek say the new lines too', () => {
  it('every new key is translated, and carries the names its English carries', () => {
    const dict = (l: string): Record<string, string> => JSON.parse(readFileSync(`lib/life/hood/i18n/${l}.json`, 'utf8'))
    const keys = Object.keys(W).filter(k => k.startsWith('story.pay.') || /^story\.m\.[a-z-]+-(money|people|thing|monday)\.(offer|aftermath)$/.test(k))
    for (const l of ['he', 'el']) { const d = dict(l); expect(keys.filter(k => !d[k])).toEqual([])
      const names = (t: string) => [...new Set(t.match(/\{\w+\}/g) ?? [])].sort().join()
      expect(keys.filter(k => names(d[k]!) !== names(W[k]!))).toEqual([]) }
  })
})

/* ── WHAT A LINE CLAIMS (independent review of the overhaul, 22.12.2026) ──────────────────────────────────────────────
 * A line that says he was there, travelled, refused or still has a thing is true only on some lives. Every line the
 * overhaul wrote stands in this table with what it claims about the save (an empty list: read, and it claims nothing).
 * Then every combination is lived for real and every line that shows is held against its claims. A line written into
 * these modules without a row here fails. Rewriting a line means reading its row again. */
type Is = (s: StoryState) => boolean
type Claim = [says: string, holds: Is]
const is = (f: string, ...v: unknown[]): Is => s => v.includes(s.flags[f])
const not = (c: Is): Is => s => !c(s)
const holds = (k: string): Is => s => s.keeps.includes(k)
const present = (id: string): Claim => ['he was there for it', s => s.flags[witnessFlag(id)] === undefined]
/** the lives on which the thing left his hands: what the station's own lines told him (tracks/scenes.ts) */
const LEFT_HIM: Readonly<Record<string, Is>> = {
  oly: s => is('track:oly-fold', 'give')(s) || is('track:oly-dont-throw', 'swap')(s) || is('track:oly-dont-throw:way', 'old-ticket')(s),
  hpt: is('track:hpt-final:way', 'tickets'), aek: s => is('track:aek-return-it', 'halves')(s) || is('track:aek-return-it:way', 'tear')(s),
  ata: is('track:ata-dont-throw', 'give-back'), par: is('track:par-after-the-lead', 'chalk-back'),
}
/** the pocket thing went in halves before he meets the stranger at 27 (the box one is found at 54: two different moments) */
const TORN_BY_THEN: Readonly<Record<string, Is>> = {aek: s => is('track:aek-return-it', 'halves')(s) || is('track:aek-return-it:way', 'tear')(s)}
const CLAIMS: Record<string, Claim[]> = {
  'story.pay.led': [['he led the end', is('terrace:led', 'yes')], present('f17-almost')],
  'story.pay.led.late': [['he led the end', is('terrace:led', 'yes')], present('f28-their-first')],
  'story.pay.f15.made': [['he did the work', is('script:F15:way', 'own', 'partner')]],
  'story.pay.f15.handed': [['he handed it back', is('script:F15:way', 'handed')]],
  'story.pay.f16.ask': [['he asked', is('story:met:f16-bigger', 'ask')]],
  'story.pay.f16.group': [['he stayed with his lot', is('story:met:f16-bigger', 'group')]],
  'story.pay.square.kid': [['the kid got it', is('script:F06:last', 'kid')]],
  'story.pay.square.given': [['the mate got it', is('script:F06:last', 'given')]],
  'story.pay.square.kept': [['he kept it', is('script:F06:last', 'kept')], ['the kid went without', not(is('script:F06:last', 'kid'))]],
  ...Object.fromEntries(Object.entries(CLUB_THINGS).flatMap(([k, t]) => [
    [`story.pay.f16.${k}`, [['he has it on him', holds(t.pocket)], ['it is whole', not(TORN_BY_THEN[k] ?? (() => false))], ['he showed it', is('story:met:f16-bigger', 'show')]]],
    ...(t.torn ? [[t.torn.key, [['he has half of it', TORN_BY_THEN[k]!], ['he showed it', is('story:met:f16-bigger', 'show')]]]] : []),
    [`story.pay.f29.${k}`, [['it is in his box', holds(t.box)], ['it never left him', not(LEFT_HIM[k] ?? (() => false))], ['the box was opened', not(is('script:F29:start', 'closed'))]]],
  ])),
  ...Object.fromEntries(Object.entries(LOCAL_SEEN).flatMap(([id, l]) => l.turns.map(v => [`story.pay.${id}.${v}`, [[`he chose ${v}`, is(`story:met:${id}`, v)]]]))),
  ...Object.fromEntries(['shape', 'bare'].flatMap(v => ['', '.late'].map(x => [`story.pay.wall.${v}${x}`, [[`he left it ${v}`, (s: StoryState) => Object.keys(WALLS).some(k => s.flags[`track:${wallId(k)}`] === v)]]]))),
  ...Object.fromEntries(['won', 'lost', 'bent'].map(v => [`story.mem.card.flick.${v}`, [[`the flick was ${v}`, is('script:F08:flick', v)]]])),
  ...Object.fromEntries([['hpt-but-we-won', 'lead'], ['pao-first-look', 'front-place'], ['ata-the-window', 'whistle'], ['stp-next-hands', 'sign']].map(([id, way]) => [`story.m.${id}.aftermath.way.${way}`, [[`he went by ${way}`, is(`track:${id}:way`, way)], present(id!)]])),
  // (which prep it is, the run knows: the way must be the one taken on the card being shown)
  ...Object.fromEntries(NEEDS.flatMap(n => PREP_WAY_IDS[n].map(w => [`story.pay.prep.${w}`, [[`he did it by ${w}`, (s: StoryState) => HEISTS.some(h => s.flags[`story:how:${prepId(h.night, n)}`] === w)]]]))),
}
/** read, one by one: they claim nothing about where he was, who came with him or what he still has */
const CLAIM_NOTHING = [
  ...['the-way-in', 'no-ticket', 'first-away', 'too-dear', 'the-end', 'away-abroad', 'the-new-gate', 'nobody-went-home'].flatMap(n => [...NEEDS.map(x => `story.m.${n}-${x}.offer`).filter(k => !['story.m.first-away-people.offer', 'story.m.first-away-thing.offer'].includes(k) && !k.startsWith('story.m.away-abroad-')), `story.m.${n}-monday.offer`, `story.m.${n}-monday.aftermath`]),
  'feel.v.local-hpt.accept', ...['clean', 'slip'].flatMap(k => [2, 3, 4].map(i => `feel.v.${k}.${i}`)),
  ...['f14-evening', 'f15-trusted', 'f16-bigger', 'f18-diary', 'f22-left', 'f24-elsewhere', 'f25-ordinary', 'f30-tickets', 'f31-chosen'].flatMap(id => ['offer', 'again', 'done', 'aftermath'].map(x => `story.m.${id}.${x}`)),
  'story.m.ul04-shove.done', 'story.m.ul05-banner.done', 'story.m.m04-last-square.offer', 'story.m.fen-unsent.offer',
  // the stations' own asks, turns and second voices: said while the scene is on, about what is in front of him
  'story.m.aek-return-it.c', 'story.m.aek-return-it.offer', 'story.m.aek-six-results.again', 'story.m.aek-six-results.offer', 'story.m.cel-folding-chair.c',
  'story.m.cel-two-names.again', 'story.m.cel-two-names.offer', 'story.m.f14-evening.c', 'story.m.f15-trusted.c', 'story.m.f16-bigger.c', 
  'story.m.f31-chosen.c', 'story.m.fen-agreed-ring.again', 'story.m.fen-dads-side.again', 'story.m.fen-dads-side.offer',
  'story.m.md05-kickoff.title', 'story.m.par-after-the-lead.again', 'story.m.par-chalk.again',
  'story.m.par-chalk.offer', 'story.m.par-when-to-cheer.c', 'story.m.par-when-to-cheer.c.mark-it',
  'story.m.par-when-to-cheer.c.say-it', 'story.m.raj-empty-bench.c', 'story.m.raj-empty-bench.c.leave-early', 'story.m.raj-empty-bench.c.to-the-end',
  'story.m.raj-stamp.again', 'story.m.stp-backwards.again', 'story.m.stp-backwards.offer', 'story.m.stp-black-card.again',
  'story.m.stp-black-card.c.keep-whole', 'story.m.stp-black-card.c.two-postcards', 'story.m.stp-black-card.offer', 'story.m.stp-next-hands.c',
  'story.m.stp-next-hands.c.down-now', 'story.m.stp-next-hands.c.up-now', 'story.m.zri-six-marks.again', 'story.m.zri-six-marks.offer', 'story.m.zri-two-witnesses.c',
  'story.m.zri-two-witnesses.c.no-verdict', 'story.m.zri-two-witnesses.c.settle-it', 'story.m.zri-which-cup.again', 'story.m.zri-which-cup.c',
  'story.m.zri-which-cup.c.patch-it', 'story.m.zri-which-cup.c.turn-the-seam', 'story.m.zri-which-cup.offer', 'story.s.ata-the-window.whistle.neighbour',
  'story.s.cel-postcard.record', 'story.s.cel-postcard.record.dad', 'story.s.cel-two-names.pair.mate', 'story.s.cel-way-home.ask-three.mate',
  'story.s.fen-breaths.between-kicks', 'story.s.fen-breaths.between-kicks.mate', 'story.s.m04-last-square.flick', 'story.s.oly-may-slot.swap-evening.mate',
  'story.s.oly-unfold.screen.mate', 'story.s.raj-changed-hand.record.kiosk', 'story.s.raj-two-sides.relay.neighbour', 'story.s.zri-two-witnesses.a-line-each',
  'story.s.zri-two-witnesses.a-line-each.neighbour',
]

/* ── ROUND, PLACE AND FIRST TIME (second review, 22.12.2026) ─────────────────────────────────────────────────────────
 * One shared line is said in twelve lives, and each stands on its own archive night. A line that names a round (a final,
 * a semi), a place (abroad, away, a home game, a train, over there) or a first time may not sit in the list above as
 * "claims nothing". Every such line of the whole story, not only the overhaul's, stands here with what it says, and is
 * held against the night (and the earlier visits) of every club that has one. `about` is a line that is not about this
 * life's match at all, read, with its reason. */
const ROUND = /\b(?:semi|quarter)(?:-?finals?)?\b|\bfinals?\b(?! (?:whistle|proof|score|heat|sticker))/i
const PLACE = /\babroad\b|\bover there\b|\bpassports?\b|\bborder\b|\bforeign\b|\banother country\b|\btrains?\b|\bto sleep on\b|\b(?:the|an|your|their) away\b(?! (?:shirt|seat))|\baway (?:end|games?|trip|match|days?|leg|night|list|one|tickets?|bus|defeat)\b|\b(?:real|first) away\b|\bhome (?:game|match|leg|end|tie)\b/i
const FIRST = /\bfirst (?:time|match|game|away|night|visit)\b|\bnever been\b|\bnever seen (?:it|a match)\b/i
const guarded = (t: string): boolean => ROUND.test(t) || PLACE.test(t) || FIRST.test(t)
type Said = 'final' | 'before-final' | 'away' | 'abroad' | 'home' | 'first-inside' | 'first-away'
/** a final whose own row names only the competition: the match that decided the 2023/24 UEFA Europa League (Dublin) */
const RECORDED_FINAL: ReadonlySet<string> = new Set(['2024-05-22'])
/** the lines about a night, by the scene whose night it is */
const SAID: Readonly<Record<string, readonly [Said, string]>> = {
  ...Object.fromEntries(['story.m.first-away-thing.offer', 'story.heist.first-away.word', 'story.miss.first-away'].map(k => [k, ['away', 'first-away']])),
  ...Object.fromEntries(['story.m.first-away.offer', 'story.s.first-away.mate', 'story.m.first-away-people.offer', 'story.s1.S1E5.tease'].map(k => [k, ['first-away', 'first-away']])),
  ...Object.fromEntries(['story.m.away-abroad.offer', 'story.m.away-abroad.again', 'story.m.away-abroad.done', 'story.heist.away-abroad.word', 'story.heist.away-abroad.first', 'story.s.heist.away-abroad.road',
    'story.m.away-abroad-money.offer', 'story.m.away-abroad-people.offer', 'story.m.away-abroad-thing.offer'].map(k => [k, ['abroad', 'away-abroad']])),
  ...Object.fromEntries(['story.m.dads-last-away.offer', 'story.m.dads-last-away.again', 'story.gold.the-armchair.let-him'].map(k => [k, ['away', 'dads-last-away']])),
  ...Object.fromEntries(['story.s.the-promise.neighbour', 'story.heist.the-promise.word', 'story.m.the-calendar.offer.club', 'story.m.the-calendar.offer.both'].map(k => [k, ['final', 'the-promise']])),
  'story.m.the-banner.offer': ['home', 'the-banner'], 'story.m.m24-two-tickets.title': ['away', 'dads-last-away'],
  // the clubs' own stations
  'story.pay.f16.pao': ['final', 'pao-first-look'], 'story.m.pao-first-look.offer': ['final', 'pao-first-look'], 'story.m.pao-first-look.aftermath.way.front-place': ['final', 'pao-first-look'], 'story.keep.cup-final-ticket': ['final', 'pao-first-look'],
  'story.pay.f29.hpt': ['final', 'hpt-final'], 'story.keep.final-stub': ['final', 'hpt-final'], 'story.m.hpt-but-we-won.offer': ['final', 'hpt-final'], 'story.m.hpt-but-we-won.again': ['final', 'hpt-final'],
  'story.m.hpt-scarf.done': ['before-final', 'hpt-scarf'], 'story.s.hpt-scarf.end': ['before-final', 'hpt-scarf'], 'story.keep.home-leg-ticket': ['home', 'hpt-but-we-won'], 'feel.cb.hpt-clippings.paste-one': ['away', 'hpt-rotterdam'],
  'story.m.oly-hands-up.offer': ['final', 'oly-hands-up'], 'story.m.oly-hands-up.again': ['final', 'oly-hands-up'], 'story.m.oly-fold.offer': ['first-inside', 'oly-fold'],
  'story.m.aek-empty-side.offer': ['away', 'aek-other-room'], 'story.m.aek-empty-side.c.keep-pencil': ['away', 'aek-other-room'],
  'feel.cb.pao-circle.keep-page': ['away', 'pao-circle'], 'story.track.panathinaikos.link': ['away', 'pao-circle'], 'story.keep.away-note': ['away', 'pao-circle'],
  'story.m.ata-dont-throw.offer': ['before-final', 'ata-dont-throw'], 'story.m.ata-dont-throw.aftermath.way.unfold': ['before-final', 'ata-dont-throw'], 'story.m.ata-third-drawing.offer': ['final', 'ata-third-drawing'], 'story.m.ata-third-drawing.again': ['final', 'ata-third-drawing'],
  'story.m.par-empty-side.offer': ['before-final', 'par-empty-side'], 'story.m.par-empty-side.again': ['before-final', 'par-empty-side'], 'story.m.par-after-the-lead.offer': ['final', 'par-after-the-lead'], 'story.track.partizan-belgrade.link': ['final', 'par-after-the-lead'],
  'story.m.fen-agreed-ring.offer': ['first-inside', 'fen-agreed-ring'], 'story.m.raj-stamp.offer': ['first-inside', 'raj-stamp'],
  'story.canon.cb.radio': ['final', 'hta-sixteen-years'], 'story.canon.cb.walked-ahead': ['final', 'hta-sixteen-years'],
}
/** read, one by one: not about the match of the night he is living */
const ABOUT: readonly [reason: string, keys: RegExp][] = [
  ['someone else’s first time (the baby, the cousin, the small one, the next generation, the neighbour, Dad)', /^story\.(m\.(sunday-table\.offer|who-holds-the-tickets\.c|local-hpt\.offer|m23-eye-level\.aftermath|f28-their-first\.\w+|lead-the-way\.offer|her-seat\.aftermath|train-debut\.\w+|coach-rotate\.aftermath|arc-c-crest\.aftermath)|s\.(who-holds-the-tickets\.neighbour|old-photo\.dad|lead-the-way\.dad)|mem\.small-shirt\.old|end\.became\.family\.line|keep\.(hug-ticket|w-child-first-match-memory))$/],
  ['the European away day with Dad every life ends on: it is on no archive night', /^(story\.(m\.last-(knock|away)\..+|s\.last-knock\.knock|keep\.(two-away-tickets|away-tickets|the-last-away)|promise\.the-last-away|end\.company\..+|act\.(concourse-walk|pocket-check)\..+)|feel\.cb\.(?!hpt-clippings|pao-circle|aek-)[\w-]+\.[\w-]+)$/],
  ['away games in general, or another away day of his life, never this night', /^story\.(m\.(grounded\.offer|arc-a-raid\.offer|drive-own-car\.aftermath)|pay\.square\.(kid|given)|keep\.away-ticket|route\.away|end\.became\.traveller|gold\.flag\.scarf-abroad)$/],
  ['the small one’s cup game, a scene that stands on no archive night', /^story\.m\.cup-the-final\.\w+$/],
  ['both matches of a group, or the first leg’s pencil: the scene’s own object', /^(story\.m\.(aek-six-results\.c\.away-first|local-pao\.title|local-par\.again|ata-third-drawing\.done)|feel\.cb\.aek-six-results\.away-first)$/],
  ['living or working in another country, not a match', /^story\.(m\.(r-abroad-\w+|life-adaptor|away-somewhere|bus-saturday)\..+|path\.T21|end\.became\.exile\.line|giver\.nico\.voice|keep\.w-abroad-first-home-photo)$/],
  ['the words mean something else: a drill, a border of cloth, a mark, a car, a board, money, the street wall', /^(story\.(act\.(dust-trials\.verb|exhibition\.detail)|m\.(street-the-name\.c|hall-small-to-sew\.aftermath|open-wall\.aftermath|bio-yard\.c\.pass-it|drive-the-retest\.aftermath)|s\.drive-own-car\.cousin|narr\.new-day\.young\.2|mem\.act\.timetable\.read|keep\.yard-debut)|feel\.open\.1)$/],
  ['he reads it from a phone, away from the ground', /^story\.m\.f24-elsewhere\.c$/],
]
const about = (k: string): string | undefined => ABOUT.find(([, r]) => r.test(k))?.[0]
for (const k of CLAIM_NOTHING) CLAIMS[k] = []
for (const k of [...Object.keys(NIGHT_WORDS), ...Object.keys(PAYOFF_WORDS)]) if (SAID[k] || about(k)) CLAIMS[k] ??= []

describe('a round, a place and a first time are true on every club’s own night', () => {
  it('no line with such a word is filed as claiming nothing, and every one in the story is held to a night or read with a reason', () => {
    expect(CLAIM_NOTHING.filter(k => guarded(W[k]!))).toEqual([])
    const keys = Object.keys(W).filter(k => guarded(W[k]!))
    expect(keys.filter(k => !SAID[k] && !about(k)).map(k => `${k}: ${W[k]}`)).toEqual([])
    expect(keys.filter(k => SAID[k] && about(k))).toEqual([])
    expect(Object.keys(SAID).filter(k => !W[k] || !guarded(W[k]!))).toEqual([])
    expect(ABOUT.filter(([, r]) => !keys.some(k => r.test(k))).map(a => a[0])).toEqual([])
  })
  it('Hebrew and Greek do not say a final, a first time or abroad where the English does not', () => {
    const he = JSON.parse(readFileSync('lib/life/hood/i18n/he.json', 'utf8')) as Record<string, string>, el = JSON.parse(readFileSync('lib/life/hood/i18n/el.json', 'utf8')) as Record<string, string>
    const bad: string[] = []
    for (const [k, t] of Object.entries(W)) {
      const h = he[k] ?? '', g = el[k] ?? ''
      if (!/\b(?:semi|quarter|finals?|finale)\b|final/i.test(t) && (/(^|[^א-ת])[ובלמכש]?ה?גמר([^א-ת]|$)/.test(h) || /τελικ(ός|ό|ού|οί|ούς)(?![α-ωά-ώ])/i.test(g.replace(/τελικό σφύριγμα/gi, '')))) bad.push(k)
      if (!/first|never/i.test(t) && (/פעם (ה)?ראשונה/.test(h) || /πρώτη (του |σου )?φορά/i.test(g))) bad.push(k)
      if (!/abroad|country|foreign|border|overseas|away/i.test(t) && (/חו״ל/.test(h) || /εξωτερικ/i.test(g))) bad.push(k)
    }
    expect(bad).toEqual([])
  })
  it('every club: its archive night (round, side, Europe) and its earlier visits hold each of them', async () => {
    const wrong: string[] = []
    const inside = (m: Mission): boolean => m.day === 'matchday' && (m.place === 'ground' || [m.converge, ...m.approaches.flatMap(a => a.steps)].some(s => s.do === 'reach' && s.at === 'ground'))
    for (const t of TRACKS) {
      const {nights, id} = await contextOf(t.club), club = await loadClubBase(id), view = rushView(englishClub(club!.data))
      const own = new Set(t.stations.map(s => stationId(t, s))), stand = new Set(t.stations.filter(s => s.where === 'stand' || s.where === 'away').map(s => stationId(t, s)))
      const mine = (m: Mission): boolean => (own.has(m.id) ? stand.has(m.id) : !TRACKS.some(o => o.stations.some(s => stationId(o, s) === m.id)) && !m.id.startsWith('local-') && inside(m))
      // the shared chapters he is inside for, before a given scene (his club's stations come in their own order)
      const order = t.stations.map(s => stationId(t, s))
      const earlier = (x: string) => LIFE_MISSIONS.filter(m => m.id !== x && mine(m) && (m.age < byId.get(x)!.age || (m.age === byId.get(x)!.age && own.has(m.id) && order.indexOf(m.id) < order.indexOf(x))))
      // the lines a night's scene says about itself count for every club that lives it, dated or not
      for (const [k, [says, scene]] of Object.entries(SAID)) {
        const lives = own.has(scene) || !TRACKS.some(o => o.stations.some(s => stationId(o, s) === scene))
        if (!lives) continue
        const n = nights[scene], kinds = n ? kindsOf(n, view) : [], side = n ? sideOf(n, view.ownNames) : null
        // the scoreline row may leave the round out where another row of the same day records it
        const final = (kinds.includes('final') || (!!n?.on && view.anchors.some(a => a.on === n.on && kindsOf(a, view).includes('final'))) || RECORDED_FINAL.has(n?.on ?? '')) && !/semi|quarter|yar[ıi] final|çeyrek/i.test(n!.hint)
        const no = (why: string) => wrong.push(`${t.key} ${k} says ${says}: ${why}`)
        if (says === 'first-inside') { const e = earlier(scene).map(m => m.id); if (e.length) no(`already inside at ${e.join()}`) }
        // (a derby at the other end of his own town is not a trip: only the coach nights and the away stations count)
        if (says === 'first-away') { const e = earlier(scene).filter(m => t.stations.some(s => stationId(t, s) === m.id && s.where === 'away') || ['away-pen', 'away-day'].includes(m.template ?? '')).map(m => m.id); if (e.length) no(`already away at ${e.join()}`) }
        if (!n) continue
        const row = `${n.on ?? n.year} ${n.title} [${n.hint}]`
        if (says === 'final' && !final) no(row)
        if (says === 'before-final' && final) no(row)
        if ((says === 'away' || says === 'first-away') && side !== 'away') no(row)
        if (says === 'home' && side === 'away') no(row)
        if (says === 'abroad' && (side === 'home' || !kinds.includes('europe'))) no(row)
      }
      // the night the whole chapter is abroad for: never one at his own ground
      const a = nights['away-abroad']
      if (a) expect(sideOf(a, view.ownNames), `${t.key} away-abroad ${a.title}`).not.toBe('home')
    }
    expect(wrong).toEqual([])
  }, 300000)
})

const seen = new Set<string>(), lies = new Set<string>()
const hold = (s: StoryState, keys: readonly string[]) => { for (const k of keys) { seen.add(k); for (const [says, ok] of CLAIMS[k] ?? []) if (!ok(s)) lies.add(`${k}: ${says}`) } }
/** every way he can end one mission from here: each way (and letting a quiet one go), each answer, each last word, on time or missed */
function* ends(from: StoryState, id: string, deep = true): Generator<StoryState> {
  const m = byId.get(id)!
  for (const way of [...m.approaches.map(a => a.id), ...(m.quiet && deep ? [SKIP] : [])]) for (const c of m.complication?.choices ?? [null]) for (const z of deep ? m.close?.choices ?? [null] : [null]) for (const missed of deep && failOf(m).kind !== 'none' ? [false, true] : [false]) {
    let s: StoryState = {...from, age: m.age, open: {id, approach: way}}
    hold(s, [remembered(s, `story.m.${id}.offer`), reminderKey(s, id)])
    if (missed) s = applyEffects(s, carryOn(m, way)).state
    if (z) s = applyEffects(s, z.effects).state
    yield resolve(s, c?.id).state
  }
}
const show = (s: StoryState, id: string) => hold(s, [remembered(s, `story.m.${id}.aftermath`), `story.m.${id}.done`, ...afterLines(s, id)])

describe('no line says what the save denies', () => {
  it('every line the overhaul wrote has its row in the table', () => {
    expect([...Object.keys(PAYOFF_WORDS), ...Object.keys(NIGHT_WORDS)].filter(k => !CLAIMS[k])).toEqual([])
    expect(Object.keys(CLAIMS).filter(k => !W[k])).toEqual([])
  })
  it('every big night: every companion, every way to the money, every version, then its Monday', () => {
    const lived = new Set<string>()
    for (const h of HEISTS) for (const money of [null, ...PREP_WAY_IDS.money]) for (const who of [null, ...PREP_WAY_IDS.people]) for (const thing of PREP_WAY_IDS.thing) {
      let s = life({flags: {[tableFlag(h.night)]: true}})
      for (const [need, way] of [['money', money], ['people', who], ['thing', thing]] as const) {
        const id = prepId(h.night, need)
        if (!way || !byId.get(id)!.approaches.some(a => a.id === way)) continue
        hold(s, [remembered(s, `story.m.${id}.offer`)])
        s = resolve({...s, open: {id, approach: way}}).state
        const card = remembered(s, `story.m.${id}.aftermath`)
        expect(card, id).toBe(`story.pay.prep.${way}`); hold(s, [card])
      }
      for (const n of ends(s, h.night, false)) {
        lived.add(`${wasOf(n.flags, h.night)}`); if (who) lived.add(who)
        for (const mon of ends(n, mondayId(h.night), false)) show(mon, mondayId(h.night))
      }
    }
    // the cases the review found are really lived here
    for (const v of ['inside', 'gate', 'radio', 'witness', 'dad', 'mate', 'neighbour']) expect(lived.has(v), v).toBe(true)
    expect([...lies]).toEqual([])
  })
  it('every rewritten chapter, by every way, answer and last word, on time or missed', () => {
    const led = {'terrace:led': 'yes'}
    for (const id of ['f14-evening', 'f15-trusted', 'f16-bigger', 'f17-almost', 'f18-diary', 'f22-left', 'f24-elsewhere', 'f25-ordinary', 'f28-their-first', 'f30-tickets', 'f31-chosen', 'ul04-shove', 'ul05-banner']) for (const flags of [{}, led]) for (const s of ends(life({flags}), id)) show(s, id)
    for (const id of ['hpt-but-we-won', 'pao-first-look', 'ata-the-window', 'stp-next-hands']) for (const s of ends(life(), id)) show(s, id)
    for (const flick of ['won', 'lost', 'bent']) for (const s of ends(life({flags: {'script:F08:flick': flick}}), 'm04-last-square')) { show(s, 'm04-last-square'); for (const on of ends(s, 'f10-way')) show(on, 'f10-way') }
    expect([...lies]).toEqual([])
  })
  it('every club: any two of its scenes lived every way, and each later card held against them', () => {
    for (const t of TRACKS) {
      if (!CLUB_THINGS[t.key]) continue
      const locals = Object.keys(LOCAL_SEEN).filter(id => id === `local-${t.key}`)
      const scenes = [...t.stations.map(s => stationId(t, s)), wallId(t.key), ...locals].sort((a, b) => byId.get(a)!.age - byId.get(b)!.age)
      const cards = [...new Set([WALL_SEEN[t.key]!, ...locals.map(l => LOCAL_SEEN[l]!.on), 'f16-bigger', 'f29-open-page', 'f31-chosen'])]
      const base = (skip: readonly string[]) => scenes.filter(x => !skip.includes(x)).reduce((s, x) => ends(s, x, false).next().value as StoryState, life())
      for (let i = 0; i < scenes.length; i++) for (let j = i + 1; j < scenes.length; j++) {
        const rest = base([scenes[i]!, scenes[j]!])
        for (const a of ends(rest, scenes[i]!, false)) for (const b of ends(a, scenes[j]!, false)) for (const id of cards) {
          if (scenes.includes(id)) hold(b, afterLines(b, id))
          else for (const way of byId.get(id)!.approaches) for (const c of byId.get(id)!.complication!.choices) show(resolve({...b, open: {id, approach: way.id}}, c.id).state, id)
        }
      }
    }
    expect([...lies]).toEqual([])
  })
  it('and every callback was reached by one of those lives: none is dead', () => {
    expect([...new Set(PAYOFF_AFTER.map(p => p.key)), 'story.pay.f15.made', 'story.pay.f15.handed'].filter(k => !seen.has(k))).toEqual([])
  })
})
