/**
 * LIFE · the hood — A THING, DRAWN (keepArt.ts says what it is, keep/ draws it): one component for the bag, the Box, the card that
 * closes a mission, the ticket in his hand, a bubble. Three sizes: `s` beside a line, `m` on a shelf, `l` laid on the table.
 */
import {shownOnCard} from './lately'
import {createContext, useContext, useEffect, useId} from 'react'
import {eraFor, tiltOf, type Art, type Insert, type Look} from '@/lib/life/hood/keepArt'
import {Defs, type Draw} from './keep/parts'
import * as P from './keep/paper'
import * as T from './keep/things'
import s from './keep.module.css'

const DRAW: Readonly<Record<Look, Draw>> = {
  ticket: P.ticket, stub: P.stub, card: P.card, programme: P.programme, photo: P.photo, postcard: P.postcard, paper: P.paper, letter: P.letter, envelope: P.envelope, receipt: P.receipt, clipping: P.clipping, newspaper: P.newspaper, sticker: P.sticker, album: P.album,
  packet: P.packet, map: P.map, sketch: P.sketch, poster: P.poster, book: P.book, sheet: P.sheet, bracket: P.bracket,
  scarf: T.scarf, shirt: T.shirt, key: T.key, cassette: T.cassette, phone: T.phone, lanyard: T.lanyard, whistle: T.whistle, bib: T.bib, cloth: T.cloth, thread: T.thread, coin: T.coin, wallet: T.wallet, cup: T.cup, trophy: T.trophy, medal: T.medal, badge: T.badge,
  box: T.box, sign: T.sign, chalk: T.chalk, wall: T.wall, chip: T.chip, coat: T.coat, headphones: T.headphones, adaptor: T.adaptor, tray: T.tray, radio: T.radio, battery: T.battery, bag: T.bag, suitcase: T.suitcase, bottle: T.bottle, food: T.food, seeds: T.seeds,
  cake: T.cake, paint: T.paint, tape: T.tape, cutout: T.cutout, patch: T.patch, rings: T.rings, seat: T.seat, clock: T.clock, drum: T.drum, megaphone: T.megaphone, mic: T.mic, ball: T.ball, boots: T.boots, cap: T.cap, flare: T.flare, torch: T.torch, guitar: T.guitar,
  pen: T.pen, camera: T.camera, tv: T.tv, laptop: T.laptop, flask: T.flask, parcel: T.parcel, glasses: T.glasses, tools: T.tools, pot: T.pot, plate: T.plate, ladder: T.ladder, bucket: T.bucket, crate: T.crate, disc: T.disc, shoes: T.shoes, nothing: T.nothing,
}
export const LOOKS = Object.keys(DRAW) as Look[]

/** the street's year, for every card under it: a phone drawn on a pause card at sixty is that year's phone. A thing whose own year nobody knows says so with `null`, and is not made today's */
export const ThingYear = createContext<number | null>(null)

export function KeepObject({art, id = art.look, size = 'm', year, row = null, label, tilt = true, className = ''}: {
  art: Art; id?: string; size?: 's' | 'm' | 'l'; /** the street's year: how a ticket was made then */ year?: number | null
  /** the archive's own line, only when the caller has it */ row?: {date?: string | null; result?: string | null} | null
  /** its name, when nothing beside it says it */ label?: string; tilt?: boolean; className?: string
}) {
  const now = useContext(ThingYear), u = useId().replace(/[^a-zA-Z0-9]/g, ''), c = {art, id, u, small: size === 's', fine: size === 'l', era: eraFor(art, year === undefined ? now : year), row}
  return (
    <svg className={`${s.obj} ${s[size]} ${className}`} viewBox="0 0 160 120" data-look={art.look} data-era={art.look === 'ticket' || art.look === 'stub' ? c.era : undefined} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Defs c={c} /><g transform={tilt && size !== 's' ? `rotate(${tiltOf(id)} 80 60)` : undefined}>{DRAW[art.look](c)}</g>
    </svg>
  )
}

/** what lands on the table when a thing is his: the thing, big (its name is on the card already). One settle, none for whoever asked for less motion */
export function KeepInsert({things, year, row, small}: {things: readonly Insert[]; /** beside a line on a dialog, not the card's own picture */ small?: boolean; year?: number | null; row?: {date?: string | null; result?: string | null} | null}) {
  // a card tells the one memory what it showed: the talk after it does not hold the same thing out again (lately.ts)
  const ids = things.map(t => t.id).join(' ')
  useEffect(() => shownOnCard(things), [ids]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!things.length) return null
  return <div className={s.table} data-n={things.length} data-small={small || undefined} data-life="hood-insert">{things.map((t, i) => <span key={t.id} className={s.landed} data-i={i}><KeepObject art={t.art} id={t.id} size={small ? 'm' : 'l'} year={t.year ?? year ?? undefined} row={row} /></span>)}</div>
}

/** the ticket at the gate: whole in his hand; at the press it tears, his half stays and the steward's goes (`late`: torn already) */
export function GateTicket({torn, late = false, year}: {torn: boolean; late?: boolean; year?: number | null}) {
  const match = {look: 'ticket', v: 'match', wear: 'fresh'} as const
  if (late) return <span className={s.gate}><KeepObject art={{look: 'stub', v: 'match', wear: 'fresh'}} id="first-stub" size="l" year={year} tilt={false} /></span>
  return <span className={s.gate} data-torn={torn}>{torn ? <KeepObject art={{look: 'stub', v: 'halves', wear: 'fresh'}} id="first-stub" size="l" year={year} tilt={false} /> : <KeepObject art={match} id="first-stub" size="l" year={year} tilt={false} />}</span>
}
