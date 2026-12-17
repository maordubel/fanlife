/**
 * LIFE · the hood — THE WORKER's whole conversation graph (story/drama/worker.ts), restored on THE WORKER's club:
 * every conversation has words, somebody or somewhere to be met, acts that exist and gotos that land; a life walked
 * through opens hundreds of them in order, each once per branch; no other club sees a line of it.
 */
import {describe, expect, it} from 'vitest'
import {DATA} from '@/lib/life/hood/story/drama/worker-talks.gen'
import {setWorker, workerFor, workerDrama, workerNext, branchNow, wkHolds, WORKER_PLACES, playedFlag} from '@/lib/life/hood/story/drama/worker'
import {dramaChoose, dramaScript, openChoices, registerBuilt} from '@/lib/life/hood/story/drama'
import {castEntry} from '@/lib/life/hood/castBook'
import {ACTS} from '@/lib/life/hood/story/script/types'
import {applyEffects, newLife} from '@/lib/life/hood/story/director'

setWorker(DATA)
const STREET = ['dad', 'mate', 'kiosk', 'neighbour']

describe('the conversations', () => {
  it('are all there (over a thousand), with their words', () => {
    const n = Object.keys(DATA.talks).length
    expect(n).toBeGreaterThan(1000)
    for (const [id, t] of Object.entries(DATA.talks)) for (const b of t.b) {
      for (const [, k] of b.lines ?? []) expect(DATA.words[k], `${id} ${k}`).toBeTruthy()
      for (const c of b.choices ?? []) { expect(DATA.words[c.key], `${id} ${c.key}`).toBeTruthy(); if (c.act) expect(ACTS as readonly string[]).toContain(c.act); if (c.next) expect(DATA.talks[c.next], `${id} → ${c.next}`).toBeTruthy() }
      if (b.act) expect(ACTS as readonly string[]).toContain(b.act)
    }
  })
  it('each is met with somebody there in his years, or at a place, or from the conversation before it', () => {
    for (const [id, t] of Object.entries(DATA.talks)) {
      const g = t.giver, c = castEntry(g)
      expect(STREET.includes(g) || g === 'chain' || (g.startsWith('at:') && WORKER_PLACES.includes(g.slice(3))) || !!c, `${id} ${g}`).toBe(true)
      if (c) { expect(t.from, id).toBeGreaterThanOrEqual(c.from); expect(t.to, id).toBeLessThanOrEqual(c.to) }
      expect(t.from).toBeLessThanOrEqual(t.to)
    }
  })
  it('another club plays only the portable conversations', () => {
    const s = {...newLife(), age: 8}
    const o = workerFor({who: 'dad', club: 'olympiacos', state: s})
    expect(o === null || DATA.talks[o.conv]!.port === true).toBe(true)
    expect(workerFor({who: 'dad', club: 'hapoel-tel-aviv', state: s})).not.toBeNull()
  })
  it('THE WORKER’s condition reads the hood’s life', () => {
    const s = {...newLife(), flags: {'wk:knows:match': true}}
    expect(wkHolds({flag: 'knows:match'}, s)).toBe(true); expect(wkHolds({notFlag: 'knows:match'}, s)).toBe(false); expect(wkHolds({afterMinute: 3}, s)).toBe(false)
  })
})

describe('a life on THE WORKER’s club', () => {
  it('opens hundreds of conversations in order, each branch once, the gotos landing', () => {
    let s = {...newLife(), money: 5}
    const people = [...new Set(Object.values(DATA.talks).map(t => t.giver))].filter(g => g !== 'chain')
    let lived = 0, chained = 0
    for (let age = 6; age <= 48; age++) for (let day = 0; day < 6; day++) {
      s = {...s, age, week: age * 10 + day, money: s.money + 1}
      for (const g of people) {
        let w = workerFor({who: g, club: 'hapoel-tel-aviv', state: s}), hops = 0
        while (w && hops++ < 4) {
          const d = workerDrama(w.conv, w.branch, s)!; registerBuilt(d)
          s = applyEffects(s, d.openFx).state
          expect(String(s.flags[playedFlag(w.conv)]).split(',')).toContain(String(w.branch))
          expect(branchNow(DATA.talks[w.conv]!, w.conv, s)).not.toBe(w.branch)
          const sc = dramaScript(d, s); expect(sc.nodes[sc.start], d.id).toBeTruthy()
          const ch = openChoices(d, s)[0]
          let next = d.openNext ?? null
          if (ch) { const o = dramaChoose(d, ch.c.id, ch.short, s)!; s = applyEffects(s, o.fx).state; next = o.next ?? next }
          lived++
          w = next ? workerNext(next, s) : null; if (w) chained++
        }
      }
    }
    expect(lived).toBeGreaterThan(400)
    expect(chained).toBeGreaterThan(20)
  })
})
