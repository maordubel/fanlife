'use client'
/**
 * LIFE · the hood — one step to an account (owner, 6.12.2026: "easy sign-up / sign-in so progress and the personal album
 * follow the player across devices"). The FAN LIFE account's own doors (Google, Facebook when on, an e-mail code), with
 * the way back to this very screen; nothing new to sign up for.
 */
import {SignInChoices} from '@/components/fanlife/me/SignInChoices'
import {Icon} from './Icons'
import css from './hood.module.css'

export function CloudCard({w, onClose}: {w: (k: string) => string; onClose: () => void}) {
  const next = typeof window === 'undefined' ? '/' : window.location.pathname + window.location.search
  return (
    <div className={css.lgCloudWrap + ' z-[60]'} role="dialog" aria-modal="true" aria-label={w('hood.cloud.title')} data-life="hood-cloud">
      <section className={css.lgCard + ' ' + css.lgCloud}>
        <div className={css.lgBar}><span className={css.lgBrandMark}>{w('hood.brand')}</span><button type="button" className={`${css.lgIconBtn} min-h-tap`} aria-label={w('hood.cloud.close')} onClick={onClose}><Icon n="back" /></button></div>
        <h2 className={css.lgH1}>{w('hood.cloud.title')}</h2>
        <p className={css.lgNote}>{w('hood.cloud.sub')}</p>
        <SignInChoices next={next} onSignedIn={onClose} />
      </section>
    </div>
  )
}
