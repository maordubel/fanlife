'use client'
/**
 * LIFE · the hood — one step to an account (owner, 6.12.2026: "easy sign-up / sign-in so progress and the personal album
 * follow the player across devices"). The FAN LIFE account's own doors (Google, Facebook when on, an e-mail code), with
 * the way back to this very screen; nothing new to sign up for. Round 4: a dialog of the card system.
 */
import {SignInChoices} from '@/components/fanlife/me/SignInChoices'
import {LgCard} from './card/Card'
import c from './card/card.module.css'

export function CloudCard({w, onClose}: {w: (k: string) => string; onClose: () => void}) {
  const next = typeof window === 'undefined' ? '/' : window.location.pathname + window.location.search
  return (
    <LgCard kind="dialog" className="z-[60]" label={w('hood.cloud.title')} kicker={w('hood.brand')} title={w('hood.cloud.title')} onClose={onClose} closeLabel={w('hood.cloud.close')} life="hood-cloud">
      <p>{w('hood.cloud.sub')}</p>
      <div className={c.signin}><SignInChoices next={next} onSignedIn={onClose} /></div>
    </LgCard>
  )
}
