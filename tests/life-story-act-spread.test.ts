/**
 * LIFE · THE SPREAD OF THE MINI-GAMES (audit 21.12.2026: the same game came back within three nodes 177 times on Hapoel Tel
 * Aviv and 167 on Panathinaikos, the drawer four nodes running, 51 nodes with one game on every way, the recall of who was
 * there as a filler, the kick-off played as a drawer and a cuff).
 *
 * Holds: the committed spread is what its generator gives; on the ledger's story order of Hapoel Tel Aviv and
 * Panathinaikos (and every other club) no game is played twice within three consecutive nodes; the ways of one node play
 * different games wherever their pools allow; the recall of who was there is played only where that is the question; the
 * matchday modules play only the games chosen for them by hand; and no score reaches the Panathinaikos circle's words.
 * After a change: `node --import tsx scripts/life/story/givers.ts`, then `scripts/life/story/way-acts.ts`, then the ledger.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {MISSIONS} from '@/lib/life/hood/story/director'
import {TRACKS} from '@/lib/life/hood/story/tracks'
import {ACT_WINDOW, actRepeats, nodeActs, storyOrder} from '@/lib/life/hood/story/story-order'
import {ARC_GAMES, HAND_ACTS, IN_FULL_AT, WHO_WAS_THERE, wayAct, wayActBase} from '@/lib/life/hood/story/way-acts'
import {SPREAD} from '@/lib/life/hood/story/way-acts-spread'
import {GIVEN_BY} from '@/lib/life/hood/story/givers-map'
import {actAfterSay} from '@/lib/life/hood/story/script'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {isCore} from '@/lib/life/hood/story/order'
import {CARDS} from '@/lib/life/hood/story/script/cards'
import {render, spread} from '@/scripts/life/story/way-acts'

const he = JSON.parse(readFileSync('lib/life/hood/i18n/he.json', 'utf8')) as Record<string, string>
const el = JSON.parse(readFileSync('lib/life/hood/i18n/el.json', 'utf8')) as Record<string, string>
const ledger = JSON.parse(readFileSync('docs/life/ledger/ledger.json', 'utf8')) as {clubs: {club: string; rows: {order: number; id: string}[]}[]}
const PILOTS = ['hapoel-tel-aviv', 'panathinaikos'] as const
const CARD_IDS = new Set(CARDS.map(c => c.id))

describe('the spread of the mini-games', () => {
  it('the committed spread is what the generator gives', () => {
    const {map} = spread()
    expect(readFileSync('lib/life/hood/story/way-acts-spread.ts', 'utf8'), 'run node --import tsx scripts/life/story/way-acts.ts').toBe(render(map))
  }, 240_000)

  it('the story order is the ledger\u2019s order', () => {
    for (const club of PILOTS) {
      const rows = ledger.clubs.find(c => c.club === club)!.rows.slice().sort((a, b) => a.order - b.order).map(r => r.id)
      expect(storyOrder(club).map(m => m.id), `${club}: run node --import tsx scripts/life/story/ledger.ts`).toEqual(rows)
    }
  }, 120_000)

  it('no game twice within three consecutive nodes, on Hapoel Tel Aviv and Panathinaikos', () => {
    expect(ACT_WINDOW).toBeGreaterThanOrEqual(2)
    for (const club of PILOTS) {
      const order = storyOrder(club)
      expect(order.length, club).toBeGreaterThan(300)
      expect(actRepeats(order).map(r => `${r.after} → ${r.id}: ${r.act}`), club).toEqual([])
    }
  }, 120_000)

  it('and on every other club\u2019s life', () => {
    for (const t of TRACKS) expect(actRepeats(storyOrder(t.club)).map(r => `${r.after} → ${r.id}: ${r.act}`), t.club).toEqual([])
  }, 240_000)

  it('the ways of one node play different games wherever their pools allow', () => {
    for (const m of MISSIONS) {
      const ways = m.approaches.map(a => ({w: wayAct(m, a.id), b: wayActBase(m, a.id)})).filter(x => x.w && x.b)
      if (ways.length < 2 || ways.filter(x => x.b!.pool.length > 1).length === 0) continue
      expect(new Set(ways.map(x => x.w!.act)).size, `${m.id}: ${ways.map(x => x.w!.act).join(', ')}`).toBeGreaterThan(1)
    }
  })

  it('a moved game is one of its way\u2019s own pool, and true where it opens', () => {
    for (const [key, act] of Object.entries(SPREAD)) {
      const [id, way] = key.split('/') as [string, string]
      const m = MISSIONS.find(x => x.id === id)!
      expect(wayActBase(m, way)!.pool, key).toContain(act)
      expect(wayAct(m, way)!.act, key).toBe(act)
    }
  })

  it('the recall of who was there is played only where that is the question', () => {
    const fixed = (m: (typeof MISSIONS)[number], way: string) => (wayActBase(m, way)?.pool.length ?? 2) < 2
    for (const m of MISSIONS) for (const a of m.approaches) {
      if (wayAct(m, a.id)?.act === 'who-was-there') expect(WHO_WAS_THERE.has(`${m.id}/${a.id}`) || fixed(m, a.id), `${m.id}/${a.id}`).toBe(true)
      // a line still written as the recall asks who was there, or is the screenplay's chapter or a card as written
      for (const s of a.steps) if (s.do === 'talk' && actAfterSay(s.say) === 'who-was-there') expect(WHO_WAS_THERE.has(`line:${s.say}`) || isCore(m.id) || CARD_IDS.has(m.id), `${m.id} ${s.say}`).toBe(true)
    }
    for (const club of PILOTS) {
      const n = storyOrder(club).filter(m => nodeActs(m).includes('who-was-there')).length
      expect(n, `${club}: the recall was the filler of 39 nodes`).toBeLessThanOrEqual(8)
    }
  }, 120_000)

  it('the matchday modules play the games chosen for them by hand (the kick-off is not a drawer)', () => {
    const mds = MISSIONS.filter(m => /^md\d\d-/.test(m.id))
    expect(mds.length).toBe(24)
    for (const m of mds) for (const a of m.approaches) {
      const w = wayAct(m, a.id); if (!w) continue
      // (chosen by hand, and played whole in the street: it opens on the line of whoever asks)
      if (IN_FULL_AT[`${m.id}/${a.id}`]) { expect(w.act).toBe(IN_FULL_AT[`${m.id}/${a.id}`]!.act); continue }
      expect(HAND_ACTS[m.id]?.[a.id], `${m.id}/${a.id} has a hand list`).toBeDefined()
      expect(HAND_ACTS[m.id]![a.id], `${m.id}/${a.id}`).toContain(w.act)
    }
    const kick = MISSIONS.find(m => m.id === 'md05-kickoff')!
    for (const a of kick.approaches) expect(['drawer-pull', 'cuff-roll'], a.id).not.toContain(wayAct(kick, a.id)?.act)
  })

  it('the first noise is three games; the circle is written as the goals come over the radio, on one way only (cinema/nights.ts)', () => {
    const fn = MISSIONS.find(m => m.id === 'first-noise')!
    expect(new Set(fn.approaches.map(a => wayAct(fn, a.id)?.act)).size).toBe(3)
    const pc = MISSIONS.find(m => m.id === 'pao-circle')!
    const games = pc.approaches.map(a => wayAct(pc, a.id)?.act)
    expect(games.filter(g => g === 'radio-dial')).toHaveLength(1)
    expect(new Set(games).size).toBe(games.length)
  })

  it('the arcs\' own games never stand in for another way, and the reviewed ways play their moment', () => {
    for (const [key, act] of Object.entries(SPREAD)) expect(ARC_GAMES.has(act), key).toBe(false)
    const act = (id: string, way: string) => wayAct(MISSIONS.find(m => m.id === id)!, way)?.act
    expect(act('f02-colour', 'wear')).toBe('lost-scarf')
    expect(act('own-seat', 'next-to-dad')).not.toBe(act('own-seat', 'save-it'))
    expect(act('fen-busy-line', 'tune')).toBe('radio-dial')
    expect(act('fen-busy-line', 'own-up')).not.toBe('radio-dial')
    expect(act('oly-unfold', 'phone')).toBe('phone-call')
    expect(act('oly-unfold', 'corridor')).not.toBe('phone-call')
    expect(act('f01-drawer', 'spoon')).toBe('drawer-pull')
    expect(act('bio-hall', 'the-ball')).toBe('keepsake-give')
    expect(act('drive-car-park', 'the-manual')).toBe('programme-hunt')
    expect(['keepsake-give', 'drawer-pull']).toContain(act('the-box', 'gather'))
    expect(act('md09-argument', 'hear')).toBe('four-sightlines')
    expect(act('the-vote', 'the-speech')).not.toBe('ticket-desk')
    expect(act('her-seat', 'sandwiches')).not.toBe('three-yeses')
  })

  it('no score in the words of the Panathinaikos circle, in en, he and el (rule life-true-story-package)', () => {
    const NUM = /\d|\b(one|two|three|four|five)\b|ένα|δύο|τρία|τέσσερα|ארבע|אחד|שניים|שלוש|σκορ|score|תוצאה|תוצאת/i
    for (const k of ['story.m.pao-circle.offer', 'story.m.pao-circle.done']) {
      for (const [lang, t] of [['en', STORY_WORDS[k]], ['he', he[k]], ['el', el[k]]] as const) {
        expect(t, `${k} ${lang}`).toBeTruthy()
        expect(t, `${k} ${lang}`).not.toMatch(NUM)
      }
    }
  })

  it('a game is what the way says he does: a ring is a phone, a father in his car is no ball game', () => {
    const at = (m: string, a: string) => wayAct(MISSIONS.find(x => x.id === m)!, a)?.act
    for (const [m, a] of [['sunday-call', 'ring'], ['return-empty-corner', 'the-call'], ['liaison-verify', 'by-phone']]) expect(at(m!, a!), `${m}/${a}`).toBe('phone-call')
    for (const a of ['sit', 'quiet', 'own-it']) expect(['penalty-wall', 'tile-flick', 'first-touch', 'street-football'], a).not.toContain(at('ul07-dads-car', a))
    for (const id of ['old-photo', 'cel-folding-chair', 'ul07-dads-car', 'display-lift-home', 'the-shutters']) expect(GIVEN_BY[id], `${id}: only its own body can say it`).toBeUndefined()
  })
})
