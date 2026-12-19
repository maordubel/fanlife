/** every English line LIFE can put on the screen, one flat table: what a translation (`<lang>.json`) is held against */
import {HOOD_WORDS} from '../words'
import {STORY_WORDS} from '../story/words'
import {MONEY_WORDS} from '../story/feel/era'
import {WATCH_WORDS} from '@/lib/life/watch/words'

export const screenLines = (): Record<string, string> => ({...(WATCH_WORDS as Record<string, string>), ...MONEY_WORDS, ...HOOD_WORDS, ...STORY_WORDS})
/** the `{placeholders}` of a line, sorted: a translation keeps exactly these */
export const holes = (s: string): string[] => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]!))].sort()
