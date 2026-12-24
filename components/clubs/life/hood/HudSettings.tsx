'use client'
/** LIFE · the game — "Your HUD": his layout, kept on the device (lib/life/hood/hud.ts readHud / writeHud). Three rows, one tap each. */
import type {HudGlass, HudHand, HudPrefs, HudText, HudTips} from '@/lib/life/hood/hud'
import {useState} from 'react'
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

/** which tab of Settings (U33) these rows sit in: hand and tips with the controls, glass with the picture, text size with accessibility */
export type HudPart = 'controls' | 'graphics' | 'access'

export function HudSettings({w, p, onChange, part, onReplay}: {w: W; p: HudPrefs; onChange: (p: HudPrefs) => void; part: HudPart; /** GOLD 27: replay tips, never the life */ onReplay?: () => void}) {
  const [replayed, setReplayed] = useState(false)
  return (
    <section className={css.lgRows} aria-labelledby={`hud-set-head-${part}`} data-life="hood-hud-settings">
      <h2 id={`hud-set-head-${part}`} className={css.lgKicker}>{w('hud.set.head')}</h2>
      {part === 'controls' && <Seg<HudHand> id="hud-hand" label={w('hud.set.hand')} value={p.hand} options={['right', 'left']} w={w} word={o => `hud.set.hand.${o}`} onPick={v => onChange({...p, hand: v})} />}
      {part === 'access' && <Seg<HudText> id="hud-text" label={w('hud.set.text')} value={p.text} options={['s', 'm', 'l']} w={w} word={o => `hud.set.text.${o}`} onPick={v => onChange({...p, text: v})} />}
      {part === 'graphics' && <Seg<HudGlass> id="hud-glass" label={w('hud.set.glass')} value={p.glass} options={['clear', 'balanced', 'solid']} w={w} word={o => `hud.set.glass.${o}`} onPick={v => onChange({...p, glass: v})} />}
      {part === 'controls' && <Seg<HudTips> id="hud-tips" label={w('hud.set.tips')} value={p.tips} options={['on', 'off']} w={w} word={o => `hud.set.tips.${o}`} onPick={v => onChange({...p, tips: v})} />}
      {part === 'controls' && onReplay && <div className={css.lgRow}><button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" onClick={() => { onReplay(); setReplayed(true) }} data-life="hud-tips-replay">{w('hood.tips.replay')}</button>{replayed && <span role="status">{w('hood.tips.replayed')}</span>}</div>}
      {part === 'controls' && <p className={css.lgNote}>{w('hud.set.note')}</p>}
    </section>
  )
}
