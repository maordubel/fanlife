/**
 * LIFE · the screen's language (lang.ts): every English line a player can read, flat, for translation.
 *   node --import tsx scripts/life/i18n/dump-en.ts > <scratch>/en.json
 */
import {screenLines} from '@/lib/life/hood/i18n/lines'

const all: Record<string, string> = screenLines()
process.stdout.write(JSON.stringify(all, null, 1) + '\n')
