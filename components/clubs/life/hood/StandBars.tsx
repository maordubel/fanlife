'use client'
/**
 * LIFE · the hood — what stands over the street without closing it: U15 THE CONCOURSE strip (the enamel sign, the clock as it is known, Look / Meet / Enter stand). Leading the stand (U14) is the act `terrace-echo`, in the world, and only the story
 * hands it to him (story/call.ts). No words in code.
 */
import type {ConcourseView} from '@/lib/life/hood/concourse'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import css from './stand.module.css'

type W = (k: string, v?: Record<string, string>) => string

/** U15 · the concourse under the stand: look, meet whoever came with him, go up to the walkway. Which stand it is was
 *  settled in the street, at the gate he walked through (standRoute.ts, rule life-stand-gates): nothing here chooses it. */
export function ConcourseBar({w, view, companion, onMeet, onEnter, looked, onLook}: {w: W; view: ConcourseView; /** the companion's name as the life calls them */ companion: string | null; looked: boolean; onLook: () => void; onMeet: () => void; onEnter: () => void}) {
  return (
    <section className={css.conc} aria-label={w('hood.concourse.title')} data-life="hood-concourse">
      <div className={css.sign} data-open={looked} data-phase={view.phase}>
        <span className={css.arrow} aria-hidden="true" />
        <b>{w(view.sign)}</b>
        <small>{w(view.time.key, view.time.vars)}</small>
        {looked && <em>{w(view.enter.key)}</em>}
      </div>
      <div className={css.acts}>
        <button type="button" className={css.btn + ' min-h-tap'} data-life="hood-concourse-look" aria-pressed={looked} onClick={onLook}>{w('hood.concourse.look')}</button>
        <button type="button" className={css.btn + ' min-h-tap'} data-life="hood-concourse-meet" disabled={view.meet.can !== 'here'} onClick={onMeet} title={w(view.meet.key, {who: companion ?? ''})}>{w('hood.concourse.meet')}</button>
        <button type="button" className={css.btn + ' ' + css.main + ' min-h-tap'} data-life="hood-concourse-enter" disabled={!view.enter.can} onClick={onEnter}>{w('hood.concourse.enter')}</button>
      </div>
      {view.meet.can !== 'here' && <p className={css.caption}>{w(view.meet.key, {who: companion ?? ''})}</p>}
    </section>
  )
}
