/**
 * LIFE · THE COAT HIS MATE BRINGS (docs/rules/life-rival-grounds.md). Two away nights are crossed with the scarf under a
 * coat: what the words say is what the picture shows, so while he is on such a way a dark coat covers whatever he chose
 * to wear, and the scarf is not seen. It is lent, never his: it is never among his clothes and it goes when the night
 * does (after the second night what is left of it is a keepsake).
 * His trousers, shoes and hat stay his. Pure.
 */
import {plainWorn} from '../../kit/worn/record'
import type {Outfit} from '../wardrobe/types'
import type {KitWear} from './kitWear'

export const COAT_NIGHTS: ReadonlySet<string> = new Set(['pao-other-side', 'pao-same-coat'])
export const underCoat = (plan: string | null | undefined): boolean => !!plan && COAT_NIGHTS.has(plan.split('/')[0]!)

/**
 * THE SCARF ON THE CHAIR. Mum has left it by the door and Dad asks what he does with it: until he has said "it is already on me" it is not
 * round his neck, and it stays off when he carries it or leaves it there. (He stood before Dad in the scarf while Dad told him where it lay, 30.12.2026.)
 */
export const onTheChair = (plan: string | null | undefined, next: string | null | undefined): boolean => (plan ? plan === 'f02-colour/carry' || plan === 'f02-colour/leave' : next === 'f02-colour')

const CLOTH = '#2c2d33', LAPEL = '#212226', JUMPER = '#5a5d66'
export function lentCoat(plan: string | null | undefined, his: KitWear | null): KitWear | null {
  if (!underCoat(plan)) return his
  const o = his?.outfit, own = o?.only ? o : null
  const outfit: Outfit = {id: 'lent-coat', key: `lent-coat|${own?.key ?? ''}`, only: true, parts: {top: true, bottom: own?.parts?.bottom ?? false}, whole: true,
    top: {cut: 'blazer', a: CLOTH, b: JUMPER, c: LAPEL, long: true}, kit: null, bottom: own?.bottom ?? {cut: 'trousers', a: '#2f323a', b: '#2f323a'}, shoes: null, ...(own?.shoe ? {shoe: own.shoe} : {}),
    pieces: (own?.pieces ?? []).filter(p => p.id !== 'hood'), hat: own?.hat ?? false, scarf: false, ...(own?.hatPrint ? {hatPrint: own.hatPrint} : {})}
  return {pattern: 'plain', main: CLOTH, second: LAPEL, sleeve: CLOTH, collar: LAPEL, count: 0, at: [], worn: plainWorn({id: 'lent-coat', year: 0, season: '', svg: '', main: CLOTH, trim: LAPEL, sleeve: CLOTH}), season: '', year: 0, url: '', read: true, outfit, bare: true, key: outfit.key}
}
