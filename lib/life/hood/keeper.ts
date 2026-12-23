/**
 * LIFE · what the keeper says when something happens in the shop (owner, 22.12.2026: each shop has its own keeper).
 * Pure. He speaks about what is true and in front of him: a shirt from a season the hero lived through, one already at
 * home, a third thing put back. Each line once a visit, so he is a person in the room and never a tour guide.
 */
import type {ShopId} from './places/shop'
import type {FloorGood} from './shopFloor'

export type KeeperEvent = {t: 'enter'; again: boolean; real: boolean} | {t: 'take'; good: FloorGood; born: number} | {t: 'back'; times: number} | {t: 'leave'; bought: boolean}
export type KeeperLine = {key: string; extra?: Record<string, string>}
/** he remembers a season from about this age */
export const REMEMBERS = 5

export function keeperSays(shop: ShopId, e: KeeperEvent, said: ReadonlySet<string>): KeeperLine | null {
  const line = (k: string, extra?: Record<string, string>): KeeperLine | null => { const key = `hood.floor.${shop}.${k}`; return said.has(key) ? null : {key, ...(extra ? {extra} : {})} }
  switch (e.t) {
    case 'enter': return line(e.again ? 'again' : e.real && shop === 'fanlife' ? 'hello.real' : 'hello')
    case 'back': return e.times >= 3 ? line('undecided') : null
    case 'leave': return line(e.bought ? 'bye' : 'empty')
    case 'take': { const i = e.good.item
      if (!i || i.type !== 'shirt') return ['tee', 'hoodie', 'jacket'].includes(e.good.form) ? line('try') : null
      if (i.owned) return line('own')
      const n = i.kit.year - e.born
      return n >= REMEMBERS ? line('then', {n: String(n)}) : n < 0 ? line('before') : line('try') }
  }
}
