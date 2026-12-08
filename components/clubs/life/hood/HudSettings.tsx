'use client'
/** LIFE · the game — "Your HUD": his layout, kept on the device (lib/life/hood/hud.ts readHud / writeHud). Three rows, one tap each. */
import type {HudGlass, HudHand, HudPrefs, HudText, HudTips} from '@/lib/life/hood/hud'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string

function Seg<T extends string>({id, label, value, options, w, word, onPick}: {id: string; label: string; value: T; options: readonly T[]; w: W; word: (o: T) => string; onPick: (v: T) => void}) {
  return (
    <div className={css.lgRow}><span id={id}>{label}</span>
      <div className={css.lgSeg} role="radiogroup" aria-labelledby={id}>
        {options.map(o => <button key={o} type="button" role="radio" className="min-h-tap" aria-checked={value === o} onClick={() => onPick(o)} data-life={`${id}-${o}`}>{w(word(o))}</button>)}
      </div>
    </div>
  )
}

export function HudSettings({w, p, onChange}: {w: W; p: HudPrefs; onChange: (p: HudPrefs) => void}) {
  return (
    <section className={css.lgRows} aria-labelledby="hud-set-head" data-life="hood-hud-settings">
      <h2 id="hud-set-head" className={css.lgKicker}>{w('hud.set.head')}</h2>
      <Seg<HudHand> id="hud-hand" label={w('hud.set.hand')} value={p.hand} options={['right', 'left']} w={w} word={o => `hud.set.hand.${o}`} onPick={v => onChange({...p, hand: v})} />
      <Seg<HudText> id="hud-text" label={w('hud.set.text')} value={p.text} options={['s', 'm', 'l']} w={w} word={o => `hud.set.text.${o}`} onPick={v => onChange({...p, text: v})} />
      <Seg<HudGlass> id="hud-glass" label={w('hud.set.glass')} value={p.glass} options={['clear', 'balanced', 'solid']} w={w} word={o => `hud.set.glass.${o}`} onPick={v => onChange({...p, glass: v})} />
      <Seg<HudTips> id="hud-tips" label={w('hud.set.tips')} value={p.tips} options={['on', 'off']} w={w} word={o => `hud.set.tips.${o}`} onPick={v => onChange({...p, tips: v})} />
      <p className={css.lgNote}>{w('hud.set.note')}</p>
    </section>
  )
}
