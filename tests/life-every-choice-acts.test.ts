import {describe, expect, it} from 'vitest'
import {WRITTEN_LATER} from '@/lib/life/hood/story/first-day'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {isSprayWall} from '@/lib/life/hood/story/tracks/wall'
import {actAfterSay} from '@/lib/life/hood/story/script'
import {clubMissions, storyOrder} from '@/lib/life/hood/story/story-order'
import {wayAct} from '@/lib/life/hood/story/way-acts'

/** owner, 27.12.2026: what he chooses is what he then does. No way of any mission may be only words and a walk.
 *  Two scenes of his first day are the exception (owner, 30.12.2026: he loves his father first, and a day needs its quiet moments):
 *  the promise at the table and the ticket that is given away. What he answers there is done in the talk itself, by both of them. */
describe('LIFE · every choice is followed by something he does with his hands', () => {
  for (const club of ['hapoel-tel-aviv', 'panathinaikos']) it(club, () => {
    const bare = storyOrder(club, clubMissions(club)).flatMap(m => m.approaches.filter(a => !(wayAct(m, a.id) || isSprayWall(m.id)
      || CHALLENGES[`${m.id}/${a.id}`]?.kind === 'play' || a.steps.some(s => s.do === 'talk' && actAfterSay(s.say)))).map(a => `${m.id}/${a.id}`))
    expect(bare.filter(k => !WRITTEN_LATER.includes(k.split('/')[0]!))).toEqual([])
  })
})
