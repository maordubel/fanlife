import sharp from 'sharp'
import {publicShop} from '@/lib/shop/store'
import {shelfPicture} from '@/lib/life/hood/realGoods'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
/**
 * THE SHELF PICTURE of a live product, small enough to be a texture in LIFE's store (400 px, webp, its clear ground kept).
 * Only for pictures whose own server does not let a browser paint them (Printful's); Printify's are read straight from it.
 * It takes a product's id and nothing else, so it is no proxy: the address is the shop's own record of a live product. The
 * edge keeps the answer for a week, so a product costs one small resize a week and no database read beyond the shop's memory.
 */
const HOSTS = /^https:\/\/(?:[a-z0-9.-]+\.printful\.com|[a-z0-9-]*printful[a-z0-9-]*\.s3[a-z0-9.-]*\.amazonaws\.com|pfy-prod-image-storage\.s3\.us-east-2\.amazonaws\.com|images(?:-api)?\.printify\.com)\//
export async function GET(_: Request, {params}: {params: {id: string}}) {
  const gone = (status: number) => new Response(null, {status, headers: {'Cache-Control': 'public, max-age=60, s-maxage=300'}})
  const shop = await publicShop().catch(() => null), p = shop?.open ? shop.products.find(x => x.id === params.id && !x.id.startsWith('personal.')) : null
  const from = p ? shelfPicture(p) : null
  if (!from || !HOSTS.test(from)) return gone(404)
  try {
    const r = await fetch(from, {signal: AbortSignal.timeout(20e3)})
    if (!r.ok) return gone(502)
    const out = await sharp(Buffer.from(await r.arrayBuffer()), {limitInputPixels: 6e7}).resize(400, 400, {fit: 'contain', background: {r: 255, g: 255, b: 255, alpha: 0}}).webp({quality: 84, alphaQuality: 90}).toBuffer()
    return new Response(new Uint8Array(out), {headers: {'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800'}})
  } catch { return gone(502) }
}
