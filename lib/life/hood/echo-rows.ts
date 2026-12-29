/**
 * LIFE · the hood — THE DAYS AFTER A MATCH, SEEN (rules life-football-is-the-spine and life-turns-by-family). Whoever he meets in
 * the week after a night he lived speaks of it first (`story/match-data.ts → ECHO`). This is what that looks like: the friend who
 * plays it again with his arms, Dad with no voice, the front page turned to the wall, the plate nobody touched. One row a line,
 * filmed by family-kit.ts like a turn; `a` and `b` are his two answers, and what is said back is said in the same picture.
 */
import type {Row} from './family-kit'

export const ECHO_ROWS = {
  /* won */
  'mate-w1': {who: 'mate', at: 'comes', does: 'laugh', then: 'say', lens: 'over', his: ['smile', 'laugh'], mood: ['laugh', 'laugh'], crowd: ['boy', 2, 'pass'], cue: 'swell', replies: {a: ['up', 'laugh'], b: ['point', 'laugh']}},
  'mate-w2': {who: 'mate', at: 'near', does: 'down', then: 'say', lens: 'face', his: ['smile', 'laugh'], mood: ['smile', 'laugh'], replies: {a: ['laugh', 'laugh'], b: ['say', 'smile']}},
  'mate-w3': {who: 'mate', at: 'near', does: 'point', then: 'folded', lens: 'over', his: ['surprised', 'smile'], mood: ['proud', 'proud'], replies: {a: ['shake', 'proud'], b: ['shrug', 'laugh']}},
  'dad-w1': {who: 'dad', at: 'near', does: 'hold', then: 'say', lens: 'off', his: ['smile', 'smile'], mood: ['smile', 'proud'], thing: ['newspaper', 'o'], cue: 'page', replies: {a: ['say', 'laugh'], b: ['up', 'proud']}},
  'dad-w2': {who: 'dad', at: 'near', does: 'cry', then: 'say', lens: 'over', his: ['surprised', 'laugh'], mood: ['smile', 'laugh'], replies: {a: ['ear', 'smile'], b: ['call', 'laugh']}},
  'kiosk-w1': {who: 'kiosk', at: 'near', does: 'folded', then: 'say', lens: 'over', his: ['smile', 'smile'], mood: ['proud', 'smile'], crowd: ['man', 2, 'pass'], replies: {a: ['say', 'warm'], b: ['say', 'smile']}},
  'kiosk-w2': {who: 'kiosk', at: 'near', does: 'look', then: 'point', lens: 'side', his: ['smile', 'laugh'], mood: ['smile', 'surprised'], crowd: ['mix', 4, 'pass'], replies: {a: ['laugh', 'neutral'], b: ['look', 'laugh']}},
  'neighbour-w1': {who: 'neighbour', at: 'near', does: 'folded', then: 'say', lens: 'over', his: ['worried', 'laugh'], mood: ['neutral', 'smile'], replies: {a: ['say', 'laugh'], b: ['call', 'laugh']}},
  'mum-w1': {who: 'mum', at: 'near', does: 'folded', then: 'point', lens: 'over', his: ['surprised', 'smile'], mood: ['neutral', 'smile'], replies: {a: ['shrug', 'surprised'], b: ['say', 'laugh']}},
  'mum-w2': {who: 'mum', at: 'near', does: 'offer', then: 'say', lens: 'into', his: ['surprised', 'laugh'], mood: ['smile', 'warm'], thing: ['cup', 'o'], replies: {a: ['say', 'smile'], b: ['say', 'warm']}},
  'mate-w4': {who: 'mate', at: 'near', does: 'cry', then: 'say', lens: 'face', his: ['smile', 'laugh'], mood: ['worried', 'laugh'], replies: {a: ['say', 'laugh'], b: ['shrug', 'laugh']}},
  'mate-w5': {who: 'mate', at: 'comes', does: 'laugh', then: 'hold', lens: 'into', his: ['surprised', 'laugh'], mood: ['laugh', 'proud'], thing: ['stub', 'o'], replies: {a: ['say', 'proud'], b: ['laugh', 'laugh']}},
  'mate-w6': {who: 'mate', at: 'comes', does: 'laugh', then: 'say', lens: 'over', his: ['surprised', 'laugh'], mood: ['laugh', 'laugh'], replies: {a: ['with', 'laugh'], b: ['laugh', 'surprised']}},
  'dad-w3': {who: 'dad', at: 'near', does: 'say', then: 'wave', lens: 'face', his: ['smile', 'laugh'], mood: ['smile', 'laugh'], replies: {a: ['say', 'laugh'], b: ['shrug', 'smile']}},
  'dad-w4': {who: 'dad', at: 'beside', does: 'look', then: 'say', lens: 'over', his: ['warm', 'smile'], mood: ['warm', 'smile'], replies: {a: ['shoulder', 'warm'], b: ['laugh', 'laugh']}},
  'kiosk-w3': {who: 'kiosk', at: 'near', does: 'offer', then: 'say', lens: 'into', his: ['smile', 'laugh'], mood: ['smile', 'smile'], thing: ['cup', 'o'], replies: {a: ['take', 'laugh'], b: ['say', 'surprised']}},
  'kiosk-w4': {who: 'kiosk', at: 'near', does: 'point', then: 'say', lens: 'side', his: ['smile', 'laugh'], mood: ['smile', 'laugh'], crowd: ['man', 3, 'pass'], replies: {a: ['say', 'smile'], b: ['look', 'laugh']}},
  'neighbour-w2': {who: 'neighbour', at: 'near', does: 'look', then: 'say', lens: 'face', his: ['smile', 'warm'], mood: ['warm', 'smile'], replies: {a: ['say', 'warm'], b: ['with', 'laugh']}},
  'mum-w3': {who: 'mum', at: 'near', does: 'laugh', then: 'folded', lens: 'over', his: ['surprised', 'laugh'], mood: ['laugh', 'smile'], replies: {a: ['call', 'laugh'], b: ['shrug', 'surprised']}},
  'mum-w4': {who: 'mum', at: 'near', does: 'ear', then: 'laugh', lens: 'face', his: ['smile', 'laugh'], mood: ['smile', 'laugh'], replies: {a: ['up', 'laugh'], b: ['say', 'smile']}},
  /* drew */
  'mate-d1': {who: 'mate', at: 'near', does: 'pocket', then: 'say', lens: 'face', his: ['neutral', 'worried'], mood: ['worried', 'worried'], replies: {a: ['say', 'surprised'], b: ['shrug', 'worried']}},
  'dad-d1': {who: 'dad', at: 'near', does: 'folded', then: 'say', lens: 'over', his: ['neutral', 'smile'], mood: ['neutral', 'smile'], replies: {a: ['say', 'laugh'], b: ['laugh', 'laugh']}},
  'kiosk-d1': {who: 'kiosk', at: 'near', does: 'look', then: 'say', lens: 'side', his: ['neutral', 'smile'], mood: ['neutral', 'smile'], crowd: ['man', 2, 'folded'], replies: {a: ['say', 'smile'], b: ['look', 'neutral']}},
  'neighbour-d1': {who: 'neighbour', at: 'near', does: 'look', then: 'say', lens: 'face', his: ['neutral', 'neutral'], mood: ['neutral', 'warm'], replies: {a: ['say', 'warm'], b: ['shrug', 'smile']}},
  'mum-d1': {who: 'mum', at: 'near', does: 'folded', then: 'say', lens: 'over', his: ['neutral', 'smile'], mood: ['worried', 'smile'], replies: {a: ['say', 'laugh'], b: ['point', 'smile']}},
  'mate-d2': {who: 'mate', at: 'comes', does: 'shout', then: 'folded', lens: 'over', his: ['neutral', 'smile'], mood: ['worried', 'neutral'], replies: {a: ['say', 'surprised'], b: ['shrug', 'smile']}},
  'dad-d2': {who: 'dad', at: 'beside', does: 'look', then: 'say', lens: 'face', his: ['neutral', 'smile'], mood: ['neutral', 'warm'], replies: {a: ['look', 'warm'], b: ['shoulder', 'smile']}},
  /* lost */
  'mate-l1': {who: 'mate', at: 'near', does: 'down', then: 'say', lens: 'face', his: ['worried', 'worried'], mood: ['worried', 'neutral'], crowd: ['boy', 3, 'leave'], replies: {a: ['shoulder', 'proud'], b: ['look', 'neutral']}},
  'mate-l2': {who: 'mate', at: 'near', does: 'away', then: 'say', lens: 'over', his: ['worried', 'worried'], mood: ['worried', 'worried'], replies: {a: ['say', 'worried'], b: ['shoulder', 'neutral']}},
  'dad-l1': {who: 'dad', at: 'near', does: 'look', then: 'say', lens: 'face', his: ['worried', 'worried'], mood: ['warm', 'warm'], replies: {a: ['say', 'smile'], b: ['quiet', 'warm']}},
  'dad-l2': {who: 'dad', at: 'beside', does: 'look', then: 'say', lens: 'over', his: ['worried', 'neutral'], mood: ['neutral', 'warm'], replies: {a: ['look', 'smile'], b: ['stand', 'warm']}},
  'kiosk-l1': {who: 'kiosk', at: 'near', does: 'offer', then: 'say', lens: 'over', his: ['worried', 'neutral'], mood: ['warm', 'neutral'], replies: {a: ['take', 'smile'], b: ['say', 'smile']}},
  'kiosk-l2': {who: 'kiosk', at: 'near', does: 'hold', then: 'say', lens: 'off', his: ['worried', 'worried'], mood: ['worried', 'neutral'], thing: ['newspaper', 'o'], cue: 'page', replies: {a: ['say', 'worried'], b: ['point', 'neutral']}},
  'neighbour-l1': {who: 'neighbour', at: 'near', does: 'ear', then: 'say', lens: 'over', his: ['worried', 'neutral'], mood: ['worried', 'warm'], replies: {a: ['say', 'warm'], b: ['call', 'smile']}},
  'mum-l1': {who: 'mum', at: 'near', does: 'folded', then: 'ask', lens: 'face', his: ['worried', 'worried'], mood: ['worried', 'warm'], replies: {a: ['quiet', 'warm'], b: ['say', 'warm']}},
  'mate-l3': {who: 'mate', at: 'near', does: 'pocket', then: 'say', lens: 'over', his: ['worried', 'neutral'], mood: ['worried', 'worried'], replies: {a: ['with', 'neutral'], b: ['say', 'neutral']}},
  'mate-l4': {who: 'mate', at: 'comes', does: 'shout', then: 'folded', lens: 'face', his: ['neutral', 'smile'], mood: ['worried', 'neutral'], replies: {a: ['say', 'neutral'], b: ['wave', 'smile']}},
  'mate-l5': {who: 'mate', at: 'beside', does: 'down', then: 'say', lens: 'over', his: ['worried', 'neutral'], mood: ['worried', 'neutral'], replies: {a: ['say', 'smile'], b: ['shoulder', 'warm']}},
  'dad-l3': {who: 'dad', at: 'near', does: 'folded', then: 'say', lens: 'over', his: ['worried', 'worried'], mood: ['neutral', 'warm'], replies: {a: ['say', 'warm'], b: ['call', 'smile']}},
  'dad-l4': {who: 'dad', at: 'beside', does: 'look', then: 'say', lens: 'face', his: ['worried', 'neutral'], mood: ['neutral', 'warm'], replies: {a: ['look', 'smile'], b: ['shoulder', 'warm']}},
  'kiosk-l3': {who: 'kiosk', at: 'near', does: 'folded', then: 'say', lens: 'side', his: ['neutral', 'neutral'], mood: ['neutral', 'neutral'], crowd: ['man', 2, 'folded'], replies: {a: ['stand', 'warm'], b: ['say', 'neutral']}},
  'neighbour-l2': {who: 'neighbour', at: 'near', does: 'folded', then: 'say', lens: 'over', his: ['worried', 'smile'], mood: ['warm', 'smile'], replies: {a: ['say', 'smile'], b: ['shrug', 'smile']}},
  'neighbour-l3': {who: 'neighbour', at: 'near', does: 'look', then: 'say', lens: 'face', his: ['worried', 'neutral'], mood: ['warm', 'warm'], replies: {a: ['say', 'smile'], b: ['shrug', 'warm']}},
  'mum-l2': {who: 'mum', at: 'near', does: 'offer', then: 'folded', lens: 'over', his: ['worried', 'neutral'], mood: ['warm', 'warm'], thing: ['cup', 'o'], replies: {a: ['say', 'warm'], b: ['take', 'warm']}},
  'mum-l3': {who: 'mum', at: 'near', does: 'look', then: 'say', lens: 'face', his: ['worried', 'smile'], mood: ['warm', 'smile'], replies: {a: ['shrug', 'smile'], b: ['say', 'warm']}},
  /* he was not there */
  'mate-h1': {who: 'mate', at: 'near', does: 'up', then: 'point', lens: 'out', his: ['surprised', 'smile'], mood: ['laugh', 'laugh'], cue: 'swell', replies: {a: ['call', 'laugh'], b: ['shake', 'smile']}},
  'dad-h1': {who: 'dad', at: 'near', does: 'look', then: 'say', lens: 'over', his: ['surprised', 'smile'], mood: ['smile', 'warm'], replies: {a: ['say', 'smile'], b: ['shrug', 'laugh']}},
} as const satisfies Readonly<Record<string, Row>>
