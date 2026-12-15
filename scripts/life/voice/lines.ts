/** LIFE · voice: every line to be recorded, as JSON on stdout: [{who, voice, key, text}] (story/narrator-words.ts) */
import {NARRATOR_WORDS} from '../../../lib/life/hood/story/narrator-words'
import {VOICES, speakable} from '../../../lib/life/hood/voice'
const out = Object.entries(NARRATOR_WORDS).map(([key, text]) => ({who: 'narrator', voice: VOICES.narrator.kokoro, key, text: speakable(text.replace(/\{yesterday\}/g, 'that day').replace(/\{age\}/g, ''))}))
process.stdout.write(JSON.stringify(out))
