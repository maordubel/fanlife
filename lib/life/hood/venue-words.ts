/**
 * LIFE · the hood — the words of the neighbourhood's props (GOLD bible §18): each prop's name and what it is for, as
 * the bible writes them (the owner's own production words), shown when he uses it. Generated from `gold/interiors.json`
 * so the props and their words can never drift apart.
 */
import DATA from './gold/interiors.json'
import FLATS from './places/flats.json'

type Room = {place: string; room: string; props: {id: string; object: string; purpose: string}[]}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const VENUE_WORDS: Record<string, string> = Object.fromEntries([...(DATA as {rooms: Room[]}).rooms, ...(FLATS as {rooms: Room[]}).rooms].flatMap(r => [
  [`hood.venue.room.${r.place}.${r.room}`, r.room],
  ...r.props.flatMap(p => [[`hood.venue.${p.id}`, cap(p.object)], [`hood.venue.${p.id}.do`, `${cap(p.purpose)}.`]]),
]))
