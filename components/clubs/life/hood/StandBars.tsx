'use client'
/**
 * LIFE · the hood — the things that stand over the street without closing it: U15 THE CONCOURSE strip (the enamel sign, the clock as it is known, Look / Meet / Enter stand) and U16 the
 * local pitch. Leading the stand (U14) is the act `terrace-echo`, in the world, and only the story
 * hands it to him (story/call.ts). No words in code.
 */
import {useEffect} from 'react'
import type {ConcourseView} from '@/lib/life/hood/concourse'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {Key} from './kit/Kit'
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

/** U16 · the local pitch (to two, courtGame.ts): Pass (a give-and-go, once a chance), Shoot, and the stick that moves him */
export function PitchBar({w, onPass, onShoot, canPass}: {w: W; canPass: boolean; onPass: () => void; onShoot: () => void}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (!e.repeat && e.key.toLowerCase() === 'q') { e.preventDefault(); onPass() } }
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key)
  }, [onPass])
  return (
    <section className={css.pitch} aria-label={w('hood.pitch.title')} data-life="hood-pitch">
      <p className={css.move} data-life="hood-pitch-move"><span aria-hidden="true" className={css.stick} />{w('hood.pitch.move')}<small>{w('hood.pitch.move.how')}</small></p>
      <p className={css.caption} data-life="hood-pitch-first">{w('hood.pitch.first')}</p>
      <div className={css.acts} data-two="true">
        <button type="button" className={css.btn + ' min-h-tap'} data-life="hood-pitch-pass" disabled={!canPass} onClick={onPass}><Key>{w('hood.terrace.key.join')}</Key>{w('hood.pitch.pass')}</button>
        <button type="button" className={css.btn + ' ' + css.main + ' min-h-tap'} data-life="hood-pitch-shoot" onClick={onShoot}><Key>{w('hood.terrace.key.beat')}</Key>{w('hood.pitch.shoot')}</button>
      </div>
    </section>
  )
}
