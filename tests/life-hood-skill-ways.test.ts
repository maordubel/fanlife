import {describe, expect, it} from 'vitest'
import {TEEN} from '@/lib/life/hood/story/teen'
import {holds, newLife} from '@/lib/life/hood/story/director'
import {CHANT_BEST} from '@/lib/life/hood/chant'
import {CLEAN_LIFTS} from '@/lib/life/hood/display'
import {FRAMES_KEPT} from '@/lib/life/hood/shutter'
import {MUM_LINE} from '@/lib/life/hood/tune'

/** a skill made his own in the street opens one more way through a chapter (the owner's report §5) */
const WAYS: [mission: string, approach: string, flag: string][] = [['know-in-time', 'the-dial', MUM_LINE], ['first-away', 'start-the-song', CHANT_BEST], ['the-end', 'count-them-in', CLEAN_LIFTS], ['stand-through-it', 'the-picture', FRAMES_KEPT]]
describe('LIFE · a skill opens a way of his own (story/teen.ts)', () => {
  it('each is closed to a boy who has not made the skill his own, open to one who has, and never the only way', () => {
    for (const [mid, aid, flag] of WAYS) { const m = TEEN.find(x => x.id === mid)!, a = m.approaches.find(x => x.id === aid)!
      expect(a, `${mid}/${aid}`).toBeDefined(); expect(a.needs?.has).toEqual([flag])
      expect(holds(newLife(), a.needs)).toBe(false); expect(holds({...newLife(), flags: {[flag]: 1}}, a.needs)).toBe(true)
      // a song that nobody answered is not a skill yet
      expect(holds({...newLife(), flags: {[flag]: 0}}, a.needs)).toBe(false)
      expect(m.approaches.filter(x => !x.needs).length).toBeGreaterThanOrEqual(2)
      // it is his own ability, not a fetch: no errand in it, and it takes nothing from him
      expect(a.steps.every(st => st.do !== 'collect')).toBe(true); expect(a.effects.every(e => !('money' in e) || e.money >= 0)).toBe(true) }
  })
})
