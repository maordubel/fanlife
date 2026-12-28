import {describe, expect, it} from 'vitest'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {isSprayWall} from '@/lib/life/hood/story/tracks/wall'
import {actAfterSay} from '@/lib/life/hood/story/script'
import {clubMissions, storyOrder} from '@/lib/life/hood/story/story-order'
import {wayAct} from '@/lib/life/hood/story/way-acts'

/** owner, 27.12.2026: what he chooses is what he then does. No way of any mission may be only words and a walk. */
describe('LIFE · every choice is followed by something he does with his hands', () => {
  for (const club of ['hapoel-tel-aviv', 'panathinaikos']) it(club, () => {
    const bare = storyOrder(club, clubMissions(club)).flatMap(m => m.approaches.filter(a => !(wayAct(m, a.id) || isSprayWall(m.id)
      || CHALLENGES[`${m.id}/${a.id}`]?.kind === 'play' || a.steps.some(s => s.do === 'talk' && actAfterSay(s.say)))).map(a => `${m.id}/${a.id}`))
    expect(bare).toEqual([])
  })
})
