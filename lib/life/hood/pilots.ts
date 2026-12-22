/**
 * The two clubs LIFE is built and judged on (rule docs/rules/life-two-pilots.md). Every other club stays as it is on
 * main until the owner's final approval: no new words, scenes, pictures or generated files for them before that.
 */
export const LIFE_PILOTS = ['hapoel-tel-aviv', 'panathinaikos'] as const
export const isPilot = (club: string): boolean => (LIFE_PILOTS as readonly string[]).includes(club)
