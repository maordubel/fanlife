/** LIFE · the café: what the room remembers of him, evenings won and lost at each of its games (HoodHost keeps each as `club:<game>`). Pure. */
export type Tally = {w: number; l: number}
export const tallyOf = (v: unknown): Tally => { const m = /^(\d{1,4})-(\d{1,4})$/.exec(String(v ?? '')); return m ? {w: +m[1]!, l: +m[2]!} : {w: 0, l: 0} }
export const tallyAfter = (v: unknown, won: boolean): string => { const t = tallyOf(v); return `${t.w + (won ? 1 : 0)}-${t.l + (won ? 0 : 1)}` }
