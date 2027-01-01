'use client'
/**
 * LIFE · the hood — THE WAY TO THE LIGHT (logic: `lib/life/hood/walk.ts`): one picture that stands from the first frame
 * of the loading to the moment the opening film starts. The loading lights its floodlights one by one, the title is
 * the mark and one button over it, the name is his father's question as we step in behind them. No words in code.
 */
import Link from 'next/link'
import {useEffect, useRef, useState, type ReactNode} from 'react'
import {useLore} from '@/components/life/entry/lore'
import {Way} from '@/components/life/entry/Way'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {litOf, type WalkEra, type WalkStep} from '@/lib/life/hood/walk'
import {Icon} from './Icons'
import {Brand, Wordmark} from './Screens'
import css from './Walk.module.css'

type W = (k: string, extra?: Record<string, string>) => string
/** how long the picture takes to let go of the screen (the film, or the street, is already behind it) */
const LEAVE = 900

/** the picture and whatever stands on it. `on` false = it lets go, with the last thing it showed, and is gone */
export function Walk({on, era, step, k = 1, still = false, dir, children}: {on: boolean; dir?: 'rtl' | 'ltr'; era: WalkEra; step: WalkStep; /** how much of the street is ready, 0..1 */ k?: number; still?: boolean; children?: ReactNode}) {
  const [here, setHere] = useState(on), last = useRef<{era: WalkEra; step: WalkStep}>({era, step})
  if (on) last.current = {era, step}
  useEffect(() => { if (on) { setHere(true); return } const t = window.setTimeout(() => setHere(false), LEAVE); return () => window.clearTimeout(t) }, [on])
  if (!on && !here) return null
  const {era: e, step: s} = last.current, lit = s === 'boot' && on ? litOf(k) : 4
  return (
    <div className={css.walk} dir={dir} data-step={s} data-out={!on} data-still={still} data-life="hood-walk" inert={!on ? true : undefined}>
      <Way era={e} lit={lit} />
      <Wordmark className={css.mark} />
      {on && children}
    </div>
  )
}
/** the loading: the lights are how far it is, one line of somebody's life under them */
export function Boot({w, k = 0, words = true, stuck = false, onAgain, onLeave}: {w: W; k?: number; /** it takes far longer than it should: he is given a way out, and nothing of his save is touched */ stuck?: boolean; onAgain?: () => void; onLeave?: () => void; /** his language is here: no line is shown in another one first */ words?: boolean}) {
  // (a hundred only when he can walk: it said 100 while the first picture was still being drawn, twenty seconds of it, 31.12.2026)
  const pc = k >= 1 ? 100 : Math.min(99, Math.floor(Math.max(0, k) * 100)), lore = useLore()
  return (
    <div className={css.boot} role="status" aria-label={w('hood.boot')} data-life="hood-boot">
      <p key={words ? lore : 0} aria-live="off">{words && w(`hood.lore.${lore}`)}</p>
      <div className={css.bar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pc} aria-label={w('hood.boot')}><i style={{transform: `scaleX(${pc / 100})`}} /></div>
      {stuck && <div className={css.bootOut} data-life="hood-boot-stuck">
        <button type="button" className={'min-h-tap ' + css.link} onClick={onAgain} data-life="hood-boot-again">{w('hood.boot.retry')}</button>
        <button type="button" className={'min-h-tap ' + css.link} onClick={onLeave} data-life="hood-boot-leave">{w('hood.boot.leave')}</button>
      </div>}
    </div>
  )
}

function CloudLine({w, cloud, onCloud}: {w: W; cloud?: 'off' | 'out' | 'in'; onCloud?: () => void}) {
  if (!cloud || cloud === 'off') return null
  if (cloud === 'in') return <span data-life="hood-cloud-on">{w('hood.cloud.on')}</span>
  return <button type="button" className={'min-h-tap ' + css.link} onClick={onCloud} data-life="hood-cloud-cta">{w('hood.cloud.cta')}</button>
}

export type TitleProps = {
  w: W; mark?: string | null; crest?: string | null; club: string; clubHref: string; hasSave: boolean; saveName: string; /** the age he left it at */ saveAge?: number | null
  onContinue: () => void; onNew: () => void; onSettings: () => void
  /** the account (cloud.ts): off in a build without one, out = offer sign-in, in = saved to it */ cloud?: 'off' | 'out' | 'in'; onCloud?: () => void
  /** install LIFE as its own app (components/pwa), shown only where the browser can */ install?: ReactNode
}
/** one line, one button; everything else is small and under it */
export function Title({w, mark, crest, club, clubHref, hasSave, saveName, saveAge, onContinue, onNew, onSettings, cloud, onCloud, install}: TitleProps) {
  const first = useRef<HTMLButtonElement | null>(null)
  // the keyboard's door in; under a thumb the button needs no ring
  useEffect(() => { if (window.matchMedia('(hover: hover)').matches) first.current?.focus({preventScroll: true}) }, [])
  const who = hasSave ? [saveName, saveAge ? w('story.entry.stamp.age', {age: String(saveAge)}) : ''].filter(Boolean).join(' · ') : ''
  return (
    <section className={css.title} dir={langDir(screenLang())} aria-label={w('hood.brand')} data-life="hood-title">
      <h1 className={css.line}>{w('hood.tagline')}</h1>
      <div className={css.low}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <p className={css.club}>{crest && <img src={crest} alt="" width={30} height={30} decoding="async" />}{club}</p>
        <button ref={first} type="button" className={css.go + ' min-h-tap'} data-primary="true" onClick={hasSave ? onContinue : onNew} data-life={hasSave ? 'hood-title-continue' : 'hood-title-new'}>
          <b>{w(hasSave ? 'hood.title.continue' : 'hood.title.new')}</b>{who && <small data-life="hood-title-foot">{who}</small>}<Icon n="chevron" />
        </button>
        <div className={css.links}>
          {hasSave && <button type="button" className={css.link + ' min-h-tap'} onClick={onNew} data-life="hood-title-new">{w('hood.title.new')}</button>}
          <button type="button" className={css.link + ' min-h-tap'} onClick={onSettings}>{w('hood.title.settings')}</button>
          {install}
          <Link href={clubHref} className={css.link + ' min-h-tap'}>{w('hood.title.club')}</Link>
        </div>
        <p className={css.fine}><Brand w={w} mark={mark} /><span>{w('hood.true')}</span><CloudLine w={w} cloud={cloud} onCloud={onCloud} /></p>
      </div>
    </section>
  )
}

/** the one question before the film, written on the ticket he will wake up holding */
export function NameEntry({w, crest, onGo, onBack, clean}: {w: W; crest?: string | null; onGo: (name: string) => void; onBack: () => void; clean: (s: string) => string}) {
  const [v, setV] = useState('')
  const ref = useRef<HTMLInputElement | null>(null)
  useEffect(() => { ref.current?.focus({preventScroll: true}) }, [])
  return (
    <form className={css.name} dir={langDir(screenLang())} onSubmit={e => { e.preventDefault(); onGo(clean(v) || w('hood.name.default')) }} aria-label={w('hood.name.title')} data-life="hood-name">
      <h1>{w('hood.name.title')}</h1>
      <div className={css.ticket}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {crest && <img src={crest} alt="" decoding="async" />}
        <input id="lg-name" ref={ref} value={v} maxLength={14} autoComplete="off" autoCapitalize="words" enterKeyHint="go" spellCheck={false} placeholder={w('hood.name.default')} aria-label={w('hood.name.label')} onChange={e => setV(e.target.value.slice(0, 14))} />
        <button type="submit" className="min-h-tap">{w('hood.name.go')}<Icon n="chevron" /></button>
      </div>
      <button type="button" className={css.link + ' min-h-tap'} onClick={onBack}>{w('hood.name.back')}</button>
    </form>
  )
}
