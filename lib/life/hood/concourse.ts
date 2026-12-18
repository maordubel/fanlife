/**
 * LIFE · the hood — U15 THE CONCOURSE (GOLD 20_SCREENS U15, 11 "direction, companion, known time, no future score",
 * 18 the tunnel's props: the sign, the bench where you wait for a companion, the clock, the tunnel). Pure.
 *
 * Under the stand, between the gate and the terrace. Three things to do, each a real one:
 *   Look        — read the sign: which way the terrace is, and the time as it is known here (before kick-off, the minute
 *                 being played, full time). Never a score: the concourse does not know it yet.
 *   Meet        — the one he came with waits at the bench, if he came with someone and they are near; otherwise the
 *                 line says where they are, or that he came on his own. Meeting is remembered for the night.
 *   Enter stand — he walks up through the tunnel himself (no cut, no teleport). After kick-off he comes in late, at the
 *                 minute the match has reached: what he missed stays missed.
 */
export type ConcoursePhase = 'before' | 'on' | 'over'
export type ConcourseView = {
  phase: ConcoursePhase
  /** the time as the concourse knows it: a words key and its vars (no score, ever) */
  time: {key: string; vars: Record<string, string>}
  /** the sign's reading */
  sign: string
  meet: {can: 'here' | 'away' | 'alone'; who: string | null; key: string}
  enter: {can: boolean; key: string}
}

export function concourseOf(o: {/** the minute being played, or null before kick-off */ minute: number | null; /** the full time has been reached */ over: boolean; companion: string | null; companionNear: boolean; metAlready: boolean}): ConcourseView {
  const phase: ConcoursePhase = o.over ? 'over' : o.minute === null ? 'before' : 'on'
  const time: ConcourseView['time'] = phase === 'before' ? {key: 'hood.concourse.time.before', vars: {}}
    : phase === 'on' ? {key: 'hood.concourse.time.on', vars: {minute: String(o.minute)}}
    : {key: 'hood.concourse.time.over', vars: {}}
  const can = !o.companion ? 'alone' : o.companionNear ? 'here' : 'away'
  const meet = {can, who: o.companion, key: can === 'alone' ? 'hood.concourse.meet.alone' : can === 'away' ? 'hood.concourse.meet.away' : o.metAlready ? 'hood.concourse.meet.again' : `hood.concourse.meet.${o.companion}`} as ConcourseView['meet']
  const enter = phase === 'over' ? {can: false, key: 'hood.concourse.enter.over'} : {can: true, key: phase === 'on' ? 'hood.concourse.enter.late' : 'hood.concourse.enter.go'}
  return {phase, time, sign: phase === 'over' ? 'hood.concourse.sign.out' : 'hood.concourse.sign.terrace', meet, enter}
}

/** the companion's meeting kept for the night (observed: only a meeting that happened) */
export const metFlag = (night: string) => `concourse:met:${night}`
