/**
 * LIFE · CINEMA — the story's second person ("You wear it to bed") as the narrator's first person ("I wear it to bed"),
 * for the voice over. Pure. Quoted speech is left as it is (somebody else is talking). The rules were measured on the
 * whole screenplay book (LIFE — The Films, QA gate): subject / object "you", the possessives, and the "of you" groups.
 */
const PAIRS: readonly [RegExp, string][] = [
  [/\byou(?:'|’)re\b/g, 'I’m'], [/\bYou(?:'|’)re\b/g, 'I’m'], [/\byou(?:'|’)ve\b/g, 'I’ve'], [/\bYou(?:'|’)ve\b/g, 'I’ve'],
  [/\byou(?:'|’)ll\b/g, 'I’ll'], [/\bYou(?:'|’)ll\b/g, 'I’ll'], [/\byou(?:'|’)d\b/g, 'I’d'], [/\bYou(?:'|’)d\b/g, 'I’d'],
  [/\byourself\b/g, 'myself'], [/\bYourself\b/g, 'Myself'], [/\byours\b/g, 'mine'], [/\bYours\b/g, 'Mine'], [/\byour\b/g, 'my'], [/\bYour\b/g, 'My'],
]
const SUBJ_BEFORE = /(^|[.!?:;—–]\s+|\b(?:and|but|that|when|as|if|where|than|till|until|before|after|because|so|while|what|who|how|once|then|or)\s+|,\s+)(you|You)\b/g
const OBJ_PREV = /\b(to|for|with|at|from|about|behind|beside|near|like|than|of|on|into|onto|past|round|around|toward|towards|without|let|lets|make|makes|tell|tells|ask|asks|give|gives|show|shows|see|sees|hear|hears|hand|hands|take|takes|find|finds|call|calls|send|sends|pull|pulls|leave|leaves|meet|meets|wake|wakes|teach|teaches|trust|trusts|remind|reminds|thank|thanks|pay|pays|keep|keeps|watch|watches|follow|follows|help|helps|need|needs|want|wants|bring|brings|catch|catches|stop|stops|lift|lifts)\s+you\b/g
const SAY_THINK = /\b(however|whatever|wherever|whoever|whichever|say|says|said|think|thinks|know|knows|hope|hopes|mean|means)\s+you\b/g
const OBJ_NEXT = new Set('up down across to for in out off at with back from into on onto a an the that this it not and or but again too now here there home anything something nothing one two before after when if how what where why so as by over through round around away more all his her their my your mine yours alone either'.split(' '))

function plain(t: string): string {
  let s = t.replace(/\b(both|one|two|three|four|all|either|neither|each|none|most|some|any)\s+of\s+you\b/gi, (_m, a: string) => `${a} of us`)
  for (const [a, b] of PAIRS) s = s.replace(a, b)
  s = s.replace(/\b(So|so|Neither|neither) (do|does|did|are|were|have|had|can|could|will|would|should) you\b/g, (_m, a: string, v: string) => `${a} ${v === 'are' ? 'am' : v === 'were' ? 'was' : v} I`)
  s = s.replace(/\b(as [a-z]+ as) you\b/g, '$1 me').replace(/\b((?:last|first|next|bus|every|a|the) stop) you\b/g, '$1 I')
  s = s.replace(/\byou(?=\s*[.,!?;:)]|\s*$)/g, 'me')
  s = s.replace(SUBJ_BEFORE, (_m, a: string) => `${a}I`)
  s = s.replace(SAY_THINK, (_m, a: string) => `${a} I`)
  s = s.replace(OBJ_PREV, (_m, a: string) => `${a} me`)
  s = s.replace(/\byou\b(\s*)([a-z’']+)?/g, (_m, sp: string, nx: string | undefined) => (nx === undefined || OBJ_NEXT.has(nx) ? 'me' : 'I') + sp + (nx ?? ''))
  s = s.replace(/\bYou\b/g, 'I').replace(/\bI are\b/g, 'I am').replace(/\bI were\b/g, 'I was').replace(/\bI is\b/g, 'I am')
  return s.replace(/\bI and (Dad|Mum|[A-Z][a-z]+)\b/g, '$1 and I')
}

/** the line as the narrator says it, years later: second person to first, quotes untouched */
export function firstPerson(t: string): string {
  if (!t) return ''
  return t.split(/(“[^”]*”)/).map(p => (p.startsWith('“') ? p : plain(p))).join('')
}

/** a line that is all one person's speech (a quote): somebody else says it, the narrator does not */
export const isSpeech = (t: string): boolean => /^\s*[“"]/.test(t)
