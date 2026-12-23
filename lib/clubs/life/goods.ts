import 'server-only'
import {goodsFor, type RealGood} from '@/lib/life/hood/realGoods'
import {publicShop} from '@/lib/shop/store'

/**
 * The real products LIFE puts on the FAN LIFE store's shelves for a club (rule `life-shops-apart`): the shop's own public
 * list, read on the server from its one-minute memory (no database read of LIFE's own) and cut to the short safe list.
 * A shop that is closed or cannot be read gives nothing, and the shelves hold the store's in-game goods.
 */
export async function lifeGoods(clubId: string): Promise<RealGood[]> {
  try { const s = await publicShop(); return goodsFor(clubId, s.open, s.products) } catch { return [] }
}
