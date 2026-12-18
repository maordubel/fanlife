/**
 * LIFE · the hood — U26 customization (GOLD 20_SCREENS, 21_STORES): a name and a number printed on a shirt he owns.
 * SUPPORTED VARIANT: only a FAN LIFE reproduction takes a print. An original is history and is never altered; the club
 * shop does not print. Letters, space, hyphen and apostrophe, at most 12; a number 1–99. Preview changes nothing;
 * Apply writes one flag; Reset clears the draft back to a blank back. Pure.
 */
import type {Item} from './stores'

export const PRINT_NAME_MAX = 12
export const printFlag = (year: number) => `print:${year}`
export type Print = {name: string; number: number | null}
export const BLANK: Print = {name: '', number: null}

export const cleanName = (s: string): string => s.toUpperCase().replace(/[^A-Z '\-]/g, '').replace(/\s+/g, ' ').trimStart().slice(0, PRINT_NAME_MAX)
export const cleanNumber = (n: number | null): number | null => (n === null || !Number.isFinite(n) ? null : Math.min(99, Math.max(1, Math.round(n))))

/** may this item take a print? A reproduction he owns, at the FAN LIFE store */
export const canPrint = (i: Item | null, store: 'club' | 'fanlife'): boolean => store === 'fanlife' && !!i && i.type === 'shirt' && i.owned && i.kind === 'reproduction'

export function readPrint(flags: Readonly<Record<string, unknown>>, year: number): Print {
  const v = flags[printFlag(year)]
  if (typeof v !== 'string') return BLANK
  const [name = '', num = ''] = v.split('|')
  return {name: cleanName(name).trim(), number: num ? cleanNumber(Number(num)) : null}
}

/** the flags after Apply: a blank print removes the flag (the back goes plain again) */
export function applyPrint(flags: Readonly<Record<string, string | number | boolean>>, year: number, p: Print): Record<string, string | number | boolean> {
  const name = cleanName(p.name).trim(), number = cleanNumber(p.number), out = {...flags}
  if (!name && number === null) delete out[printFlag(year)]
  else out[printFlag(year)] = `${name}|${number ?? ''}`
  return out
}
