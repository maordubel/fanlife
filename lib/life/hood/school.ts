/**
 * What the school holds today, read from the life (the school itself is `places/school.ts`). Pure.
 * By the yard wall the stickers change hands: a boy (up to fourteen) swaps once a story week and comes away with one he
 * did not have. His desk is his while he is a schoolboy (up to seventeen): it opens on his album. After that the desk is
 * somebody else's and the wall belongs to other children: the place stays, his part in it is a memory.
 */
export const SWAP_FLAG = 'school:swap'
export const SWAP_MAX_AGE = 14, DESK_MAX_AGE = 17
export const swapKey = (week: number) => `w${week}`

export type SwapState = 'open' | 'done' | 'grown'
export function swapState(o: {age: number; week: number; flags: Readonly<Record<string, unknown>>}): SwapState {
  return o.age > SWAP_MAX_AGE ? 'grown' : o.flags[SWAP_FLAG] === swapKey(o.week) ? 'done' : 'open'
}
/** the children are in the yard while there is a school day's light (half past seven to six); after that it is an empty yard */
export const yardOpen = (clock: number) => { const m = ((clock % 1440) + 1440) % 1440; return m >= 7 * 60 + 30 && m < 18 * 60 }
export const deskIsHis = (age: number) => age <= DESK_MAX_AGE
