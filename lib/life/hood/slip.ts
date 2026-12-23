/**
 * LIFE · the hood — THE SLIP (owner, 28.11.2026: connect the game to what FAN LIFE already has, "ways to earn money
 * through them, as I did in THE WORKER": there, five questions on a Toto slip paid two shekels each).
 *
 * Pure. The kiosk keeps a slip: three questions about the club, each one a SOURCED question of the club's own trivia
 * (`lib/trivia`, the same bank the trivia gate plays), and only about years the boy could know: nothing later than the
 * year his life has reached. A right answer is pocket money; the money buys the season's shirt off the kiosk rail; the
 * shirt hangs in his cupboard. One slip a day of the STORY (never a wall-clock timer: rule, no wait mechanics).
 * The same day deals the same slip: no dice.
 */
import {archiveShown} from './i18n/archive'

export type QuizThing = {id: string; prompt: string; answer: string; wrong: string[]; /** the latest decade the question is about */ decade: number; knownBy?: number; family?: string; facts?: string[]; difficulty?: number; explain: string}
export type SlipQuestion = {id: string; prompt: string; options: string[]; right: number; explain: string}

export const SLIP_LENGTH = 3
/** pocket money for a right answer */
export const SLIP_PAY = 2
/** what a shirt off the rail costs: the price the first one was ("six short") */
export const SHIRT_PRICE = 6

const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
/** the story day a slip belongs to */
export const slipKey = (week: number, day: number): string => `w${week}d${day}`

/** today's slip: questions about years he has lived through or heard of, in an order only the day decides; [] when the bank is thin */
export function slipOf(quiz: readonly QuizThing[] | null | undefined, year: number | null, key: string, n = SLIP_LENGTH): SlipQuestion[] {
  if (!quiz?.length || year === null) return []
  const ok = quiz.filter(q => q.decade >= 1960 && (q.knownBy ?? q.decade) <= year && year - (q.knownBy ?? q.decade) <= 30 && q.wrong.length >= 3)
  if (ok.length < n) return []
  const ordered=[...ok].sort((a,b)=>hash(key+a.id)-hash(key+b.id)||a.id.localeCompare(b.id))
  const picks:QuizThing[]=[], facts=new Set<string>(), families=new Set<string>(), answers=new Set<string>()
  while(picks.length<n){
    const available=ordered.filter(q=>!answers.has(q.answer)&&!(q.facts ?? [q.id]).some(f=>facts.has(f)))
    const varied=available.filter(q=>!families.has(q.family ?? q.id))
    const lane=varied.length?varied:available
    const pick=(picks.length===0?lane.find(q=>(q.difficulty ?? 2)<=3):undefined) ?? lane[0]
    if(!pick) return []
    picks.push(pick); answers.add(pick.answer); families.add(pick.family ?? pick.id)
    for(const fact of pick.facts ?? [pick.id]) facts.add(fact)
  }
  return picks.map(q => {
    const options = [q.answer, ...q.wrong.slice(0, 3)].sort((a, b) => hash(key + q.id + a) - hash(key + q.id + b) || (a < b ? -1 : 1))
    return archiveShown({id: q.id, prompt: q.prompt, options, right: options.indexOf(q.answer), explain: q.explain})
  })
}
/** what a filled slip pays */
export const slipPay = (slip: readonly SlipQuestion[], picks: readonly number[]): {right: number; pay: number} => { const right = slip.reduce((c, q, i) => c + (picks[i] === q.right ? 1 : 0), 0); return {right, pay: right * SLIP_PAY} }
