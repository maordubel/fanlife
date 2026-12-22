/**
 * LIFE · THE REAL PRODUCTS ON THE FAN LIFE STORE'S SHELVES (owner, 22.12.2026: "including a display of real products from
 * our FAN LIFE store"; rule `life-shops-apart`). Pure: what the server hands the game, and nothing more.
 *
 * `goodsFor` turns the shop's public list into a short safe list: this club's own live products first, then FAN LIFE's own
 * line. Only what the product says is carried: its title, its picture, its lowest price in its own currency, a sale's old
 * price while a sale is on, its sizes when the printer gives them, where it is printed. No stock is ever claimed, nothing
 * is invented, and a product that leaves the shop leaves the shelf with the next read.
 */
export type GoodForm = 'tee' | 'hoodie' | 'jacket' | 'cap' | 'mug' | 'frame' | 'poster' | 'tote' | 'towel' | 'pillow' | 'puzzle' | 'case' | 'sticker' | 'book' | 'other'
export type RealGood = {
  id: string
  /** the bag's key: `real:<product id>` */ key: string
  title: string; about: string
  form: GoodForm
  /** the picture that stands on the slot (one the browser may paint into WebGL) */ pic: string
  /** the product view's own pictures, the first the largest view of it */ pics: string[]
  /** cents, lowest price of its sizes */ price: number; currency: string
  /** cents before the sale, only while a sale is on */ was: number | null
  /** the guide in euro cents, when the shop shows one */ eur: number | null
  sizes: string[]
  /** country code of the printer */ madeIn: string | null; europe: boolean | null
  /** the club's own, or FAN LIFE's line */ own: boolean
  /** the product's page in the real shop (a path on this site) */ href: string
}
/** what this module needs of the shop's public product */
export type ShopRow = {id: string; subject: string; clubs?: string[]; kind: string; title: string; description?: string; image: string; images?: string[]; priceFrom: number; currency: string; was?: number | null; sale?: string | null; eur?: number | null; url?: string; madeIn?: string | null; europe?: boolean | null; pf?: {sizes?: {label?: string; id?: number; price?: number}[]} | null}

export const REAL_GOODS_MAX = 24
const PRINTIFY = /^https:\/\/images(?:-api)?\.printify\.com\//
/** never on LIFE's shelves: a supporter's own print, and what does not belong on a fan store's display in a family story */
const NEVER = /swim|bikini|\bpet\b|\bdog\b|underwear|\bbra\b|legging|\bthong\b/i

export function formOf(kind: string, title: string): GoodForm {
  const t = title.toLowerCase()
  if (kind === 'tee' || kind === 'kids-tee') return 'tee'
  if (kind === 'hoodie') return 'hoodie'
  if (kind === 'framed' || kind === 'canvas') return 'frame'
  if (kind === 'poster' || kind === 'tote' || kind === 'mug' || kind === 'sticker' || kind === 'puzzle') return kind
  if (kind === 'phone-case') return 'case'
  if (kind === 'notebook') return 'book'
  // 'more' (the whole catalogue) and the Printful line say what they are in their title
  if (/hood/.test(t)) return 'hoodie'
  if (/jacket|bomber|windbreaker|varsity|zip/.test(t)) return 'jacket'
  if (/\bcap\b|\bhat\b|beanie|snapback|bucket/.test(t)) return 'cap'
  if (/tee\b|t-shirt|\bshirt|jersey|sweatshirt|crew/.test(t)) return 'tee'
  if (/mug|tumbler|bottle|glass/.test(t)) return 'mug'
  if (/tote|bag|backpack/.test(t)) return 'tote'
  if (/towel|blanket|flag|scarf/.test(t)) return 'towel'
  if (/pillow|cushion/.test(t)) return 'pillow'
  if (/puzzle|game|card/.test(t)) return 'puzzle'
  if (/poster|print/.test(t)) return 'poster'
  if (/case/.test(t)) return 'case'
  return 'other'
}
const label = (u: string) => /camera_label=([a-z0-9-]+)/.exec(u)?.[1] ?? ''
/** the plain picture of the thing itself: never a person wearing it, never a size chart */
export function shelfPicture(r: ShopRow): string {
  const all = [r.image, ...(r.images ?? [])].filter((u, i, a) => !!u && a.indexOf(u) === i)
  const order = ['front', 'front-2', 'hanging-1', 'folded'], rank = (u: string) => { const l = label(u), k = order.indexOf(l); return k >= 0 ? k : /person|lifestyle|context|size|back/.test(l) ? 99 : 20 }
  return [...all].sort((a, b) => rank(a) - rank(b))[0] ?? r.image
}
/** Printify's own server sends pictures a browser may paint (and makes them small); any other host's come through our small resizer, by product id only */
export const paintable = (r: Pick<ShopRow, 'id'>, u: string, px = 400): string => (PRINTIFY.test(u) ? `${u}${u.includes('?') ? '&' : '?'}s=${px}` : `/api/shop/shelf-pic/${encodeURIComponent(r.id)}`)
const sizesOf = (r: ShopRow): string[] => (r.pf?.sizes ?? []).map(s => s.label ?? '').filter(Boolean).slice(0, 14)
const clean = (s: string | undefined, n: number) => (s ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n)

export function goodsFor(club: string, open: boolean, rows: readonly ShopRow[], max = REAL_GOODS_MAX): RealGood[] {
  if (!open) return []
  const mine = (r: ShopRow) => r.subject === club || !!r.clubs?.includes(club), house = (r: ShopRow) => r.subject === 'fanlife'
  const ok = (r: ShopRow) => !r.id.startsWith('personal.') && !NEVER.test(r.title) && /^https:\/\//.test(r.image) && Number.isFinite(r.priceFrom) && r.priceFrom > 0 && !!r.currency
  const good = (r: ShopRow, own: boolean): RealGood => { const pic = shelfPicture(r), rest = [pic, r.image, ...(r.images ?? [])].filter((u, i, a) => !!u && a.indexOf(u) === i).slice(0, 5)
    return {id: r.id, key: `real:${r.id}`, title: clean(r.title.split(' · ').filter((x, i, a) => a.indexOf(x) === i).join(' · '), 90), about: clean(r.description, 320), form: formOf(r.kind, r.title), pic: paintable(r, pic), pics: rest.map(u => (PRINTIFY.test(u) ? paintable(r, u, 800) : u)),
      price: Math.round(r.priceFrom), currency: r.currency, was: typeof r.was === 'number' && r.was > r.priceFrom ? Math.round(r.was) : null, eur: typeof r.eur === 'number' ? Math.round(r.eur) : null,
      sizes: sizesOf(r), madeIn: r.madeIn ?? null, europe: r.europe ?? null, own, href: `/shop/p/${encodeURIComponent(r.id)}`} }
  // one design printed on twenty things is not twenty things on a shelf: a turn each by form, the club's own first
  const turns = (list: ShopRow[], own: boolean) => { const by = new Map<GoodForm, RealGood[]>(); for (const r of list) { const g = good(r, own); by.set(g.form, [...(by.get(g.form) ?? []), g]) }
    const out: RealGood[] = []; for (let k = 0; out.length < list.length; k++) for (const l of by.values()) if (l[k]) out.push(l[k]!); return out }
  const live = rows.filter(ok)
  return [...turns(live.filter(mine), true), ...turns(live.filter(r => !mine(r) && house(r)), false)].slice(0, max)
}

/** a real price in the reader's own writing of numbers ("$24.99", "24,99 €"): the amount is the shop's, never rounded */
export const realPrice = (cents: number, currency: string, lang: string): string => { try { return new Intl.NumberFormat(lang === 'he' ? 'he-IL' : lang === 'el' ? 'el-GR' : 'en-GB', {style: 'currency', currency}).format(cents / 100) } catch { return `${(cents / 100).toFixed(2)} ${currency}` } }
