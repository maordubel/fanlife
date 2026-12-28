/**
 * THE MORNING HE PLAYS: five chapters that are one match of the boys (28.12.2026: he sat on the bench on a Monday, the ball came
 * to him on a Tuesday, and the shirt was given back on the Friday; and the word of the man with the bag was said to him at the
 * kiosk, eighty metres from the grass). One bench, one bag at the end of it: no day goes by inside it, and everybody who speaks
 * to him in it is on the grass. Pure.
 */
export const HIS_MATCH: readonly string[] = ['md20-bench', 'md21-first-touch', 'md22-three-passes', 'md23-defend', 'md24-shirt-after']
type V = {x: number; z: number}
/** who is there, and where round the middle of the pitch they stand (metres): the friend on it, the coach on his line, the bag in the corner */
export const ON_THE_GRASS: Readonly<Record<string, V>> = {mate: {x: -3.2, z: 2.6}, coach: {x: 4.2, z: -2.4}, barry: {x: 4.4, z: 2.8}}
/** who really says a line the chapter wrote for one of the street's four: the man who gave him the chapter */
export const saysIt = (mission: string, who: string, giver: string, by: string): string | null => (HIS_MATCH.includes(mission) && who === giver && by !== giver ? by : null)
