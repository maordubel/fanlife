/** LIFE · the city — the sources the profiles cite, by publisher (data only). */
import type {Source} from './types'

/** an English Wikipedia article, by its title as in its address */
export const wiki = (title: string): Source => ({publisher: 'Wikipedia', url: `https://en.wikipedia.org/wiki/${title}`})
/** OpenStreetMap, for where a thing stands when the article gives no coordinates */
export const osm: Source = {publisher: 'OpenStreetMap', url: 'https://www.openstreetmap.org/'}
/** a club pack's own sourced world file (its sources are listed there) */
export const pack = (club: string): Source => ({publisher: 'FAN LIFE club pack', url: `club-packs/${club}/world.json`})
