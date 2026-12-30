/**
 * LIFE · what stands behind a hand game in the two clubs whose city is built: the very place he stands in, photographed in the running game
 * (`scripts/life/pose/backs.mjs`; rule life-close-ups-are-ours). The hash is written by that script; '' is a picture not taken yet.
 */
import type {Era} from '../places/worker'
import type {RoomId, SetId} from './stage'

const BUILD: Readonly<Record<string, string>> = {
  'hapoel-tel-aviv-kitchen': 'ed20f167', 'hapoel-tel-aviv-living': '43860378', 'hapoel-tel-aviv-kiosk': 'b25776dd', 'hapoel-tel-aviv-corner': 'f1fdfbbf', 'hapoel-tel-aviv-street': 'db67c185',
  'hapoel-tel-aviv-pitch': 'c6c83008', 'hapoel-tel-aviv-school': 'b3dd28f1', 'hapoel-tel-aviv-station': 'b2f64bcc', 'hapoel-tel-aviv-ground': '857ad84f', 'hapoel-tel-aviv-ground-new': '1e3a95d0',
  'hapoel-tel-aviv-class': 'f7701032', 'hapoel-tel-aviv-cafe': '1ab83e8a', 'hapoel-tel-aviv-workshop': '219b6356', 'hapoel-tel-aviv-office': 'ecca3ffd', 'hapoel-tel-aviv-adult': 'e484d6df', 'hapoel-tel-aviv-shop': 'a5bd145b', 'hapoel-tel-aviv-hall': 'b33f19f6',
  'panathinaikos-kitchen': '56547ab5', 'panathinaikos-living': '1710a165', 'panathinaikos-kiosk': '1a4badc2', 'panathinaikos-corner': '14f76160', 'panathinaikos-street': 'eca6b71f',
  'panathinaikos-pitch': 'f0bb47c6', 'panathinaikos-school': 'd799302c', 'panathinaikos-station': '2b378741', 'panathinaikos-ground': '9209ca20',
  'panathinaikos-class': '8df92d6b', 'panathinaikos-cafe': '61903633', 'panathinaikos-workshop': '3ffb9556', 'panathinaikos-office': '005da27b', 'panathinaikos-adult': '91ac494f', 'panathinaikos-shop': '4178b1bc', 'panathinaikos-hall': 'ec8372fb',
}
const OF: Readonly<Partial<Record<SetId, string>>> = {kiosk: 'kiosk', corner: 'corner', street: 'street', pitch: 'pitch', bus: 'station', cafe: 'cafe', workshop: 'workshop', office: 'office', flat: 'adult', shop: 'shop', hall: 'hall'}
/** the picture of the place in this club's own city, or null: not his city, or nobody has taken it */
export function backOf(set: SetId, room: RoomId, era: Era, club: string): string | null {
  const id = set === 'home' ? (room === 'living' ? 'living' : 'kitchen') : set === 'school' ? (room === 'yard' ? 'school' : 'class')
    // (the new ground of his city stands in the later years: the picture rule of `plateOf`)
    : set === 'ground' ? (`${club}-ground-new` in BUILD && era === '10s' ? 'ground-new' : 'ground') : OF[set] ?? null
  const key = `${club}-${id}`, v = id ? BUILD[key] : ''
  return v ? `/life/backs/${key}.webp?v=${v}` : null
}
export const BACK_IDS = Object.keys(BUILD)
