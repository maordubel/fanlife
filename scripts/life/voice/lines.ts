/** LIFE · voice: every line to be recorded, as JSON on stdout: [{who, key, text}] (story/narrator-words.ts first) */
import {NARRATOR_WORDS} from '../../../lib/life/hood/story/narrator-words'
import {speakable} from '../../../lib/life/hood/voice'
const out = Object.entries(NARRATOR_WORDS).map(([key, text]) => ({who: 'narrator', key, text: speakable(text.replace(/\{yesterday\}/g, 'that day'))}))
process.stdout.write(JSON.stringify(out))
