/** Rule life-a-thing-is-where-it-is-drawn: what he presses is the thing he stands before, and one thing does one thing. */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {cityLevel} from '@/lib/life/hood/district/level'
import {hoodLevel, type HoodClub} from '@/lib/life/hood/level'
import type {District} from '@/lib/life/hood/district/build'
import {openGround} from '@/lib/life/rush/sim'
import {fixtureUse, usable} from '@/lib/life/hood/places/fixtures'
import {homePlan, homeUse, roomAt} from '@/lib/life/hood/places/home'
import {homeAt} from '@/lib/life/hood/places/fixtures'
import {shopUse, type ShopUse} from '@/lib/life/hood/places/shop'

const CITIES = [['hapoel-tel-aviv', 'tlv'], ['panathinaikos', 'ath']] as const
const world = (id: string, town: string) => cityLevel(hoodLevel({id, cast: {}, skin: {town}} as unknown as HoodClub, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District, 1)
/** of the places he can stand at within reach of it, the share where the press is this thing */
function share(l: ReturnType<typeof world>, s: {x: number; z: number; r: number}, mine: (x: number, z: number) => boolean): {open: number; win: number} {
  let open = 0, win = 0
  for (let x = s.x - s.r; x <= s.x + s.r; x += 0.1) for (let z = s.z - s.r; z <= s.z + s.r; z += 0.1) if (Math.hypot(x - s.x, z - s.z) < s.r && openGround(l, x, z)) { open++; if (mine(x, z)) win++ }
  return {open, win}
}
/** one radio and one wardrobe in the flat: their place is the game's own use */
const OWN: Readonly<Record<string, string>> = {'home.kitchen.01': 'radio', 'home.child-bedroom.03': 'cupboard'}
const SAME: Readonly<Partial<Record<ShopUse, string>>> = {mirror: 'glass', 'fit-mirror': 'glass', hook: 'glass', 'fit-bench': 'glass', tickets: 'past', model: 'past', album: 'past', label: 'past', case: 'past', frame: 'past', register: 'till', bag: 'till', receipt: 'till', tray: 'till', return: 'till', terminal: 'till'}

describe('a thing is where it is drawn', () => {
  it.each([false, true])('at home he stands before the very piece (the baked set: %s)', set => {
    const p = homePlan({x: -10, z: 0}, 10, set), at = homeAt(p)
    for (const [spot, thing] of [['home.kitchen.06', 'fridge'], ['home.living-room.02', 'sofa'], ['home.child-bedroom.01', 'bed'], ['home.kitchen.01', 'sideboard'], ['home.child-bedroom.03', 'cupboard'], ['home.kitchen.02', 'kitchen-table'], ['home.living-room.01', 'tv'], ['home.child-bedroom.05', 'desk']] as const) {
      const q = p.things.find(t => t.id === thing)!, a = at[spot]!, off = Math.hypot(Math.max(q.x0 - a.x, 0, a.x - q.x1), Math.max(q.z0 - a.z, 0, a.z - q.z1))
      expect(off, `${spot} ${off.toFixed(2)} m from its ${thing}`).toBeGreaterThan(0.2); expect(off, spot).toBeLessThan(0.8)
    }
    for (const [id, a] of Object.entries(at)) expect(p.things.some(b => a.x > b.x0 - 0.2 && a.x < b.x1 + 0.2 && a.z > b.z0 - 0.2 && a.z < b.z1 + 0.2), id).toBe(false)
  })
  it.each(CITIES)('%s: every thing of the flat, the kiosk, the corner and the stores answers from before it', (id, town) => {
    const l = world(id, town), h = l.hood!, few: string[] = []
    for (const s of h.fixtures!) { if (!usable(s) || OWN[s.id]) continue
      const {win} = share(l, s, (x, z) => !(roomAt(h.home!, x, z) !== null && homeUse(h.home!, x, z)) && fixtureUse(h.fixtures!, x, z)?.id === s.id); if (win < 12) few.push(`${s.id}: ${win}`) }
    for (const k of Object.keys(OWN)) { const s = h.fixtures!.find(f => f.id === k)!; expect(homeUse(h.home!, s.x, s.z), k).toBe(OWN[k]) }
    for (const shop of [h.shops!.club, h.shops!.fanlife]) for (const s of shop.spots) { const g = SAME[s.use]; if (!g) continue
      const {win} = share(l, s, (x, z) => { const u = shopUse(shop, x, z); return !!u && SAME[u.use] === g }); if (win < 20) few.push(`${s.id}: ${win}`)
      // two things that do different acts never stand so close that a half step changes the act
      for (const o of shop.spots) if (SAME[o.use] && SAME[o.use] !== g) expect(Math.hypot(o.x - s.x, o.z - s.z), `${s.id} / ${o.id}`).toBeGreaterThan(0.5) }
    expect(few).toEqual([])
  })
})

describe('said once, and read whole', () => {
  const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
  it('taking a mission asks for its card once', () => {
    const at = host.indexOf("if (a?.k === 'accepted')"); expect(at).toBeGreaterThan(0)
    const body = host.slice(at, host.indexOf("} else if (a?.k === 'day')", at)); expect(body.match(/cinemaAccept\(/g)).toHaveLength(1)
  })
  it('a held finger shows the line whole', () => { expect(readFileSync('components/clubs/life/hood/talk.module.css', 'utf8')).toMatch(/data-fast='true'\][^{]*\.word[^{]*\{ animation: none; \}/) })
  it('no animal goes home with him on one press', () => { const at = host.indexOf('const asked = `pet:asked:'); expect(at).toBeGreaterThan(0); expect(host.indexOf('adopt(st.flags', at)).toBeGreaterThan(at) })
})
