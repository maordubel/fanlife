/** Club trivia's editorial policy. A date is useful context; memorising an arbitrary date is a specialist mode. */
import type {MasterQuestion} from '@/lib/game/questions/types'
import {isDateCheck,normKey} from '@/lib/clubs/trivia-bank'

export const TRIVIA_RULES=3
export const EDITORIAL_TAG='editorial:2026-10-21'
export const standardQuestion=(q:MasterQuestion)=>!q.deep&&!isDateCheck(q)&&!['fl-player-era','fl-shirt-number'].includes(q.template)&&!(q.template==='fl-match-opponent'&&q.facets?.includes('derby'))
export const interaction=(q:MasterQuestion)=>['match','order','multi'].includes(q.type)
export function questionFamily(q:MasterQuestion):string{
 if(/^fl-match-(opponent|score|season|tf)$/.test(q.template))return 'scoreboard'
 if(q.template.startsWith('fl-kit-'))return 'shirts'
 if(q.template.startsWith('fl-honour-'))return 'honours'
 return q.template
}
export const editorialKey=(q:MasterQuestion)=>`${q.type}|${normKey(q.prompt)}|${normKey(q.quoteHe??'')}`

/** A supporter can recognise the subject or reason from a match clue. */
export function terraceQuestion(q:MasterQuestion):boolean {
 if(q.type!=='mcq'||!standardQuestion(q)||q.difficulty>4||!q.source.url||q.source.confidence<2)return false
 switch(q.template){
  case 'fl-match-keeper':
  case 'fl-scorer-opponent':
  case 'fl-goal-finisher': return true
  case 'fl-match-scorer': return !q.deep
  case 'fl-match-opponent': return !!q.facets?.includes('final')
  case 'fl-player-position': return q.difficulty<=3
  case 'fl-kit-maker':
  case 'fl-kit-sponsor': return /\bhome\b/i.test(q.prompt)
  default: return !!q.facets?.some(f=>f==='heritage'||f==='matchday-memory')
 }
}
