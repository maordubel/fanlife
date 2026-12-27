/**
 * LIFE · the wardrobe in the street (lib/life/wardrobe): the stage asks who a person is, and gets what to put on him. The
 * club's own shirts come from its kit book (lib/kit/worn), painted small, and never more than a few in one street: a shirt
 * is a picture on the card. The book may arrive after the people: whoever waits for a shirt puts it on when nobody looks.
 */
import type * as THREE from 'three'
import {createCloths, type Cloths} from '../../kit/worn/cloth'
import {loadKitBook} from '../../kit/worn/book'
import {homeOf, type WornKit} from '../../kit/worn/record'
import {ownOutfit, strangerOutfit, type Cloth} from '../wardrobe/pick'
import {printOf, printTee, printWorn} from '../store/prints'
import {HATS, type Outfit, type Wearer} from '../wardrobe/types'
import type {HumanOptions} from './human/human'

/** how many of the archive's shirts one street shows, beside the season's own */
export const SHIRTS = {desk: 4, lite: 2} as const
/** and how many of the FAN LIFE store's tees (each is a painted shirt; a sweatshirt and a hat share the design's own picture) */
export const TEES = {desk: 3, lite: 1} as const
export type Worn = Pick<HumanOptions, 'outfit' | 'top' | 'pants' | 'jersey' | 'kitKey' | 'trim'>
export type StreetOutfits = ReturnType<typeof createStreetOutfits>

export function createStreetOutfits(o: {club: string; p: string; s: string; lite: boolean; banned: (hex: string) => boolean; year: () => number | null; match: () => boolean
  /** the clothes of somebody changed: put them on him now (the stage recasts him); null: his own again, the ones his look came in */ put: (fig: THREE.Object3D, w: Worn | null) => void}) {
  const cloth: Cloth = {club: o.club, p: o.p, s: o.s, banned: o.banned}, recent: string[] = [], painted = new Set<number>(), tees = new Set<string>(), kits = new Map<number, WornKit | null>()
  const cloths: Cloths = createCloths({lite: true, size: o.lite ? 512 : 1024})
  let book: readonly WornKit[] | null = null, gone = false
  type Ask = {who?: string; age?: number; seed: number; fits: Wearer; fan: boolean; top?: string; /** a body the match shirt is not cut for: a supporter in anything else */ noKit?: boolean}
  const people = new Map<THREE.Object3D, {ask: Ask; key: string}>(), kept = new Map<string, Outfit | null>()
  const kitAt = (y: number) => { let k = kits.get(y); if (k === undefined && book) { k = homeOf(book, y); kits.set(y, k) } return k ?? null }
  const hasKit = (y: number) => !!kitAt(y) && (painted.has(y) || y === o.year() || painted.size < (o.lite ? SHIRTS.lite : SHIRTS.desk))
  void loadKitBook(o.club).then(b => { if (gone || !b) return; book = b.kits; kept.clear() }, () => undefined)

  const none = () => false
  const outfit = (a: Ask): Outfit | null => {
    const year = o.year() ?? 2026, match = o.match(), id = [a.who ?? '', a.age ?? '', a.seed, a.fits, a.fan, a.top ?? '', !!a.noKit, year, match].join('|')
    let f = kept.get(id); if (f !== undefined) return f
    f = a.who ? ownOutfit(a.who, cloth, {age: a.age ?? 30, year, match, hasKit, fits: undefined}) : strangerOutfit(a.seed, cloth, {fits: a.fits, fan: a.fan, year, match, hasKit: a.noKit ? none : hasKit, recent})
    // a face of the match crowd keeps the colour it had from afar (the crowd is one instanced picture)
    if (f && a.top && f.kit === null) f = {...f, key: f.key + a.top, top: {...f.top, a: a.top}}
    if (f) { const w = printWorn({who: a.who, age: a.age ?? 30, seed: a.seed, fits: a.fits, fan: a.fan, year, match, noTee: a.noKit, club: o.club}), top = printOf(w?.top), hat = printOf(w?.hat)
      const tee = top?.garment === 'tee' && (tees.has(top.d.id) || tees.size < (o.lite ? TEES.lite : TEES.desk)) ? top.d : null, sweat = top?.garment === 'sweat' ? top.d : null
      if (tee) tees.add(tee.id)
      if (tee || sweat || hat) { const c = tee ?? sweat, cut = c ? {top: {cut: 'tee' as const, a: c.base, b: c.base, c: c.base, long: !!sweat}, kit: null} : {}
        f = {...f, ...cut, key: `${f.key}|print:${c ? w!.top : ''}:${hat?.d.id ?? ''}`, ...(tee ? {teePrint: tee.id} : {}), ...(sweat ? {print: sweat.id} : {}), ...(hat ? {hatPrint: hat.d.id, hat: true, pieces: f.pieces.filter(p => !HATS.has(p.id) && p.id !== 'flat-cap' && p.id !== 'headband')} : {})} } }
    if (f?.kit) painted.add(f.kit)
    if (kept.size > 600) kept.clear(); kept.set(id, f); return f
  }
  const wornOf = (f: Outfit): Worn => { const shop = f.teePrint ? printOf(`${f.teePrint}.tee`) : null, k = shop ? printTee(shop.d) : f.kit === null ? null : kitAt(f.kit), tex = k ? cloths.of(k) : null
    return {outfit: f, top: k?.base ?? f.top.a, pants: f.bottom.a, jersey: k && tex ? {neck: k.neck, tex} : null, kitKey: k?.id ?? '', trim: k?.collar ?? f.top.b} }
  /** the wardrobe has nothing for him at this age: whoever it dressed before gets his own clothes back (a father kept the shirt of
   *  another year, and three games in a row showed three men, 25.12.2026) */
  const off = (fig: THREE.Object3D, p: {ask: Ask; key: string}) => { if (!p.ask.who || p.key === '') return false; p.key = ''; o.put(fig, null); return true }
  return {
    /** what this person puts on; null: the wardrobe has nothing of his own for him */
    of(a: Ask): Worn | null { const f = outfit(a); return f ? wornOf(f) : null },
    /** he is on the street: he changes when the day does */
    on(fig: THREE.Object3D, ask: Ask, w: Worn | null) { people.set(fig, {ask, key: w?.outfit?.key ?? ''}) },
    /** the day, the year or the book changed: whoever is out of the picture (`unseen`) is dressed again, one a call */
    tick(unseen: (fig: THREE.Object3D) => boolean) {
      for (const [fig, p] of people) { const f = outfit(p.ask); if ((f?.key ?? '') === p.key || !unseen(fig)) continue; if (!f) { if (off(fig, p)) return; continue } p.key = f.key; o.put(fig, wornOf(f)); return }
    },
    /** his age moved on (a chapter, a year): our own people are dressed for it at once */
    aged() { for (const [fig, p] of people) { if (!p.ask.who) continue; const f = outfit(p.ask); if (!f) { off(fig, p); continue } if (f.key === p.key) continue; p.key = f.key; o.put(fig, wornOf(f)) } },
    outfitFor: outfit, count: () => ({people: people.size, shirts: painted.size, tees: tees.size}),
    dispose() { gone = true; people.clear(); cloths.dispose() },
  }
}
