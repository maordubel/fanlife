/**
 * The two clubs LIFE is built and judged on (rule docs/rules/life-two-pilots.md). Every other club stays as it is on
 * main until the owner's final approval: no new words, scenes, pictures or generated files for them before that.
 */
export const LIFE_PILOTS = ['hapoel-tel-aviv', 'panathinaikos'] as const
/** the two whose street is laid on Athens' map and waits for its story (docs/life/aek-olympiacos-ready.md): opened on the owner's stand only, never to a player */
export const LIFE_NEXT = ['aek-athens', 'olympiacos'] as const
/** a club with a street of its own to stand on: the pilots, and the two that come after them */
export const hasStreet = (club: string | null | undefined): boolean => !!club && (isPilot(club) || (LIFE_NEXT as readonly string[]).includes(club))
export const isPilot = (club: string): boolean => (LIFE_PILOTS as readonly string[]).includes(club)
