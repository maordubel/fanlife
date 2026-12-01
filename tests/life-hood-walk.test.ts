/**
 * LIFE · the hood — the walks of the first half hour (feel pass, 01.12.2026: 110-120 s of dead walk against a budget of
 * 120, most of it the bot walking into the kiosk on the pavement, backing off and walking into it again, and the same
 * walk from home to the pitch three times with nothing on it).
 */
import {describe, expect, it} from 'vitest'
import {loadClub} from '@/lib/clubs/resolver'
import {clubLife} from '@/lib/clubs/life/pack'
import {hoodLevel} from '@/lib/life/hood/level'
import {stickerSpots, storyLevel} from '@/lib/life/hood/story/play'
import {steer} from '@/lib/life/rush/sim'
import {inArea} from '@/lib/life/rush/level'

const levelOf = async (id: string) => { const club = await loadClub(id), pack = clubLife(club!.data); return hoodLevel({id, skin: pack.skin, cast: pack.cast}, 1) }

describe('the street\'s stickers lie on the walks he is sent on', () => {
  it('six, one half way to each place he is sent to and two on the way to the ground, each on ground he can stand on', async () => {
    for (const id of ['hapoel-tel-aviv', 'olympiacos']) {
      const base = await levelOf(id), spots = stickerSpots(base), sl = storyLevel(base)
      expect(spots.length).toBe(6); expect(sl.free.length).toBe(6)
      for (const i of sl.free) { const p = sl.level.pickups[i]!; expect(inArea(sl.level, p.x, p.z), `${id} ${p.x},${p.z}`).toBe(true) }
      const home = base.hood!.places.find(p => p.id === 'home')!, pitch = base.hood!.places.find(p => p.id === 'pitch')!
      // the one for the pitch: on the home side's pavement or in the pitch's own street, between the two
      const sp = spots[3]!
      expect(sp.z).toBeLessThanOrEqual(home.z); expect(sp.z).toBeGreaterThanOrEqual(pitch.z - 1)
      expect(Math.sign(sp.x)).toBe(Math.sign(pitch.x))
    }
  }, 120_000)
})

describe('the bot walks round a kiosk the way a person does', () => {
  it('heading down the pavement into the kiosk it steps out to the open side, and keeps on when nothing is in the way', async () => {
    const lv = await levelOf('hapoel-tel-aviv'), k = lv.blocks.find(b => b.kind === 'kiosk')!
    const cx = (k.x0 + k.x1) / 2, at = {x: k.x1 - 0.2, z: k.z1 + 1.2, t: 0}
    const i = steer(at, at.x, k.z0 - 20, false, lv)
    expect(i.z).toBeLessThan(0)
    expect(Math.sign(i.x)).toBe(-Math.sign(cx - at.x))
    const free = steer({x: 0, z: k.z1 + 1.2, t: 0}, 0, k.z0 - 20, false, lv)
    expect(free.x).toBeCloseTo(0, 5); expect(free.z).toBeCloseTo(-1, 5)
  }, 120_000)
})
