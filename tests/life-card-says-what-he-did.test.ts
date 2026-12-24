import {describe, expect, it} from 'vitest'
import {missionById, newLife} from '@/lib/life/hood/story'
import {actAfterSay} from '@/lib/life/hood/story/script'
import {CARD_AFTER, PATH_WAYS} from '@/lib/life/hood/story/script/cards'
import {afterLines, remembered} from '@/lib/life/hood/story/remember'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {wayAct} from '@/lib/life/hood/story/way-acts'

/**
 * LIFE · THE CARD SAYS WHAT HE DID (review of the story roles, 24.12.2026): the words on an end card describe one way's
 * game; a life that went another way ("Nod and walk on") is never told about cups it did not move.
 */
const st = (flags: Record<string, string | boolean>) => ({...newLife(), flags: {...newLife().flags, ...flags}})
const game = (id: string, way: string) => { const m = missionById(id)!, a = m.approaches.find(x => x.id === way)!; return a.steps.map(s => s.do === 'talk' ? actAfterSay(s.say) : null).find(Boolean) ?? wayAct(m, way)?.act }

describe('the end card says what he did', () => {
  it('a card’s line about its game is said on the ways of that game, and on no other', () => {
    for (const [id, ways] of Object.entries(PATH_WAYS)) for (const a of missionById(id)!.approaches) for (const v of ['clean', 'part']) {
      const said = afterLines(st({[`act:${id}`]: v, [`story:how:${id}`]: a.id}), id).includes(`story.mem.card.${id}.${v}`)
      expect(said, `${id}/${a.id} ${v}`).toBe((ways as readonly string[]).includes(a.id))
    }
  })
  it('every way that is named has a game to speak of', () => { for (const [id, ways] of Object.entries(PATH_WAYS)) for (const w of ways) expect(game(id, w), `${id}/${w}`).toBeTruthy() })
  it('the first wage: the crates are crates, the piles are the envelope, and a debt paid does not wait another week', () => {
    expect(game('m12-paycheck', 'crates')).toBe('crate-shift'); expect(game('m12-paycheck', 'wages')).toBe('kit-detective')
    const owed = (first: string) => CARD_AFTER.some(c => c.mission === 'm12-paycheck' && c.key.endsWith('.owed') && c.when(st({'script:F13:debt': 'owed', 'script:F13:first': first})))
    expect(owed('repaid')).toBe(false); expect(owed('pocket')).toBe(true)
  })
  it('the ledger: the leaflets are handed out, and what is said in the meeting is written down', () => {
    expect(game('arc-e-ledger', 'leaflets')).toBe('leaflet-ledger'); expect(game('arc-e-ledger', 'meeting')).toBe('fanzine-deadline')
  })
  it('a night he was not at does not end on the terrace', () => {
    for (const [id, way] of [['hta-sixteen-years', 'elsewhere'], ['hta-cup-stall', 'tv-with-dad']] as const) {
      const k = `story.m.${id}.aftermath`, away = remembered(st({[`story:how:${id}`]: way}), k)
      expect(away).not.toBe(k); expect(STORY_WORDS[away as keyof typeof STORY_WORDS]).toBeTruthy(); expect(remembered(st({[`story:how:${id}`]: 'early'}), k)).toBe(k)
    }
  })
})
