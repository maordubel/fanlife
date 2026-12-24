/**
 * LIFE · THE FAN LIFE SHOP'S FULL PRINTS, WORN (owner, 24.12.2026: the shop's own designs as clothes in the game). Pure.
 *
 * A design of the site's shop is a picture over the whole garment. It is worn as any shirt is (`lib/kit/worn`): one record
 * with `print` marks, so the street, the mirror, the hanger and every body take it with nothing new. The pictures are the
 * very files the printer gets (`/api/shop/pf-art`); where each lies on the cloth is measured on the product's photograph.
 */
import type {Mark, WornKit} from '../../kit/worn/record'

export type PrintDesign = {
  /** the folder of its pictures, `public/life/cloth/prints/<id>/` */ id: string
  /** the club it is listed under on the site, or `fanlife` */ subject: string
  title: string
  /** the live product it is drawn from */ product: string
  /** the cloth before its picture has arrived, and the sleeves' */ base: string; sleeve: string
}
export const PRINTS: readonly PrintDesign[] = [
  {id: 'leoforos-78', subject: 'panathinaikos', title: 'Leoforos 78', product: 'pf-mxei1xalg63', base: '#6f6350', sleeve: '#0b6a34'},
]
const FILE = (id: string, f: string) => `/life/cloth/prints/${id}/${f}.webp`
/** the whole picture on the chest and again on the back: 0.644 m across, its foot just under the hem */
const BODY = {x: 0, y: 0.457, w: 0.644, r: 1200 / 802}, ARM = {x: 0, y: 0.128, w: 0.5, r: 409 / 800}

export const printTee = (d: PrintDesign): WornKit => {
  const m = (f: string, at: Omit<Mark, 'k' | 'f'>): Mark => ({k: 'print', f: FILE(d.id, f), ...at})
  return {id: `print:${d.id}:tee`, season: '', year: 0, slot: 'print', tags: ['full-print', d.subject], grade: 'checked', svg: '', base: d.base, neck: 'crew', collar: d.base, sleeve: d.sleeve,
    marks: [m('body', BODY), m('body', {...BODY, on: 'back'}), m('arm', {...ARM, on: 'left'}), m('arm', {...ARM, on: 'right'}), m('collar', {x: 0, y: 0, w: 1, r: 1, on: 'collar'})]}
}
