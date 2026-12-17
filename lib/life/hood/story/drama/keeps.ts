/** LIFE · the hood — the things the dramas put in the Box (story/drama), by keep id: words only, no imports beyond the list. */
import {WORKER_ADULT_KEEPS} from './worker-adult'

const humanise = (id: string) => id.replace(/^w-/, '').replace(/[-_]/g, ' ').replace(/\d{4}/g, '').replace(/bloomfield/i, 'the ground').replace(/ussishkin/i, 'the hall').replace(/\bcl\b/i, 'Champions League').replace(/benfica/i, 'the big European night').replace(/\s+/g, ' ').trim().replace(/^ticket europe$/i, 'Your ticket from a European night').replace(/^./, m => m.toUpperCase())
export const DRAMA_KEEPS: Readonly<Record<string, string>> = {
  'w-thing': 'Something he gave you to keep',
  'wedding-scarf': 'The scarf you wore at the wedding, both names stitched on the end',
  'first-list': 'The first list, in your handwriting', 'closed-door-photo': 'The photo of the closed entrance, names on the back', 'friends-first-page': 'Your friend’s first page in print',
  'old-set-board': 'A board from the old set', 'their-flag': 'Their flag, off a fence', 'postcard': 'A postcard from a year away', 'first-leaflet': 'The first leaflet, wrong date and all',
  'hand-torn-stub': 'A ticket torn by hand, both halves', 'vendors-tray': 'The vendor’s old tray', 'dead-radio': 'A dead radio of your own to listen to', 'tin-of-stubs': 'The tin of ticket stubs, who came with whom',
  ...Object.fromEntries(Object.keys(WORKER_ADULT_KEEPS).map(k => [k, humanise(k)])),
}
