/**
 * LIFE · the hood — a line about a thing is said where the thing is in the picture (rule life-speech). Pure data.
 *
 * THE WORKER's own places were folded into eight when its conversations came over, and everything without a place of its own fell on
 * `at:home`, which was the pavement within fourteen metres of the front door: his bed, a turnstile and an office window were all
 * spoken of in the street. Here each of those has its place: a room of the flat (`at:home:<room>`, said only inside it), the flat
 * (`at:home`), another place of the hood, or `null` when the game has no such place to show, and then it is not said.
 */
import type {RoomId} from '../places/home'

export type Spot = 'at:home' | `at:home:${RoomId}` | `at:${string}`
const to = (spot: Spot | null, ...convs: string[]): Record<string, Spot | null> => Object.fromEntries(convs.map(c => [c, spot]))
export const TALK_AT: Readonly<Record<string, Spot | null>> = {
  ...to('at:home:room', 'bed', 'window', 'poster', 'poster-cup', 'desk', 'redbox', 'a2-scrap', 'shirt-a5', 'tin-a4'),
  ...to('at:home:living', 'radio', 'family-photo', 'coffee-table', 'sideboard-drawer', 'redbox-shelf', 'redbox-flat', 'suitcase-x01', 'remote-a01', 'mug-a01', 'tickets-f01', 'phone-c05', 'a7-armrest', 'a6-half', 'n-pressure'),
  ...to('at:home:kitchen', 'kitchen-table', 'passport-e03', 'album-a02', 'hh-week-resume', 'pr-his', 'pr-nosat', 'pr-close', 'flat-fridge', 'flat-window', 'flat-table'),
  ...to('at:home:hall', 'bottles'),
  ...to('at:home', 'n-word', 'n-echo', 'h24-card-1', 'h24-ticket', 'f-child', 'l-close', 'hh-parent', 'pr-first', 'pr-scarf', 'pr-answer', 'pr-whistle-late', 'radio-a6', 'radio-a6-dead'),
  ...to('at:corner', 'wall-writing', 'gutter-coin', 'alley-look', 'street-pole', 'route-shortcut', 'bottles-a4', 'a1-1983'),
  ...to('at:kiosk', 'kiosk-look', 'kiosk-counter', 'pr-ours'),
  ...to('at:pitch', 'pitch-ball'),
  ...to('at:school', 'pr-saturday'),
  ...to('at:ground', 'route-banner', 'gate-seven', 'fence-look', 'terrace-rail', 'gate-turnstile', 'pr-whistle', 'a1-goal', 'a5-turnstile', 'a5-kickoff', 'a7-gap'),
  ...to('at:hall', 'a3-queue', 'a3-step', 'a3-ball', 'a3-locker', 'hallnew-key', 'hallnew-balls', 'drivein-court', 'seats-court', 'h24-inside', 'h24-find-seat', 'h24-faces'),
  ...to('at:workshop', 'workshop-radio', 'workshop-phones'),
  ...to('at:media', 'newsroom-screen', 'newsroom-board'),
  ...to('at:office', 'office-board', 'office-window'),
  // no such place in the game's picture yet: a bus shelter he can stand at, a rehearsal room, the community room, a flat abroad, an airport
  ...to(null, 'route-shelter', 'rehearsal-drums', 'community-board', 'community-kettle', 'store-shelves', 'port-board', 'abroad-tv', 'abroad-door', 'abroad-phone', 'abroad-laptop', 'redbox-abroad'),
}
/** where a conversation is really said: its own row, else the place it came with */
export const spotOf = (conv: string, giver: string): string | null => (conv in TALK_AT ? TALK_AT[conv]! : giver)
/** is he standing where it is said. In a room of the flat he also hears what may be said anywhere in it */
export const saidHere = (spot: string | null, here: string): boolean => spot !== null && (spot === here || (spot === 'at:home' && here.startsWith('at:home:')))
/** the teller's lines that set a room round somebody who is met in the street as well: said only in that room. The talk itself stands without them */
const lines = (room: RoomId, ...keys: string[]): Record<string, RoomId> => Object.fromEntries(keys.map(k => [`wk.${k}`, room]))
export const LINE_AT: Readonly<Record<string, RoomId>> = {
  ...lines('living', 'kobi-morning|b0|l1', 'kobi-morning|b1|l1', 'kobi-morning|b2|l1', 'kobi-morning|b5|l1', 'kobi-morning|b7|l0', 'kobi-refuse|b0|l1', 'tv-final-1993|b0|l0', 'tv-final-1993|b0|l4', 'tv-final-1993|b0|l5', 'r-indoors|b0|l0'),
  ...lines('kitchen', 'rachel-kitchen|b1|l0', 'rachel-kitchen|b4|l0', 'rachel-1991|b0|l0', 'rachel-1991|b1|l1', 'rachel-1991|b2|l3', 'rachel-1991|b3|l3', 'rachel-1991|b6|l3', 'rachel-1993|b0|l1', 'g2-radio|b0|l0', 'a2-after-game|b1|l0', 'a6-kobi-home|b1|l1'),
  ...lines('room', 'rachel-1991|b9|l4', 'rachel-1991|b10|l2', 'x-corner|b0|l0'),
  ...lines('hall', 'rachel-1990|b5|l1', 'a6-kobi-home|b1|l0', 'a6-kobi-home|b2|l0'),
}
export const lineHere = (key: string, room: string | null): boolean => !(key in LINE_AT) || LINE_AT[key] === room
/** one conversation a day at a place: the flat's rooms are one place */
export const placeKey = (who: string): string => (who.startsWith('at:home:') ? 'at:home' : who)
