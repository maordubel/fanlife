'use client'
/**
 * LIFE · the hood — AN EYE FOR A SHIRT (lib/life/hood/shirtEye.ts): one of the club's real home shirts in the kiosk's
 * window, and three seasons he has lived. The picture is the kit archive's own; no words of ours on it.
 * Round 4: a dialog of the card system (card/Card.tsx), the shirt hung on the paper.
 */
import type {ShirtEye} from '@/lib/life/hood/shirtEye'
import {CardBtn, LgCard} from './card/Card'
import c from './card/card.module.css'

export function ShirtEyeCard({w, eye, label, onPick}: {w: (k: string, v?: Record<string, string>) => string; eye: ShirtEye; label: (year: number) => string; onPick: (right: boolean) => void}) {
  return (
    <LgCard kind="dialog" label={w('hood.eye.title')} kicker={w('hood.eye.kicker')} title={w('hood.eye.title')} life="hood-eye"
      actions={<div className={c.three}>{eye.options.map((k, i) => <CardBtn key={k.year} life={`hood-eye-${i}`} i={i} onClick={() => onPick(i === eye.right)}>{label(k.year)}</CardBtn>)}</div>}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={c.shirt} src={eye.kit.src} alt="" decoding="async" />
      <p className={c.say}>{w('hood.eye.say')}</p>
    </LgCard>
  )
}
