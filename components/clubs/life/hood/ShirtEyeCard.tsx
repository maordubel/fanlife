'use client'
/**
 * LIFE · the hood — AN EYE FOR A SHIRT (lib/life/hood/shirtEye.ts): one of the club's real home shirts in the kiosk's
 * window, and three seasons he has lived. The picture is the kit archive's own; no words of ours on it.
 */
import css from './hood.module.css'
import type {ShirtEye} from '@/lib/life/hood/shirtEye'

export function ShirtEyeCard({w, eye, label, onPick}: {w: (k: string, v?: Record<string, string>) => string; eye: ShirtEye; label: (year: number) => string; onPick: (right: boolean) => void}) {
  return (
    <section className={css.lgScreen + ' ' + css.lgNote2} aria-label={w('hood.eye.title')} data-life="hood-eye">
      <p className={css.lgKicker}>{w('hood.eye.kicker')}</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={css.lgEyeShirt} src={eye.kit.src} alt="" decoding="async" />
      <h1 className={css.lgEyeTitle}>{w('hood.eye.title')}</h1>
      <p className={css.lgNote2Say}>{w('hood.eye.say')}</p>
      <div className={css.lgEyePicks}>
        {eye.options.map((k, i) => <button key={k.year} type="button" className={css.lgBtn + ' min-h-tap ' + css.lgCaptionLine} data-life={`hood-eye-${i}`} onClick={() => onPick(i === eye.right)}>{label(k.year)}</button>)}
      </div>
    </section>
  )
}
