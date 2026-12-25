'use client'
/** LIFE · the hood — Settings → Controls: his own keys (GOLD 22 "keyboard rebinding"; logic `lib/life/hood/keymap.ts`). */
import {useEffect, useState} from 'react'
import css from './hood.module.css'
import {bind, boundTo, KEY_ACTIONS, keyName, type KeyAction, type KeyBinds} from '@/lib/life/hood/keymap'

export function KeyBindsRow({w, binds, onChange}: {w: (k: string) => string; binds: KeyBinds; onChange: (b: KeyBinds) => void}) {
  const [wait, setWait] = useState<KeyAction | null>(null)
  useEffect(() => {
    if (!wait) return
    const k = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); if (e.code !== 'Escape') onChange(bind(binds, wait, e.code)); setWait(null) }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [wait, binds, onChange])
  return (
    <section className={`${css.lgRows} ${css.lgKeysOnly}`} aria-labelledby="hood-keys-head" data-life="hood-keys">
      <h2 id="hood-keys-head" className={css.lgKicker}>{w('hood.keys.title')}</h2>
      {KEY_ACTIONS.map(a => (
        <div key={a} className={css.lgRow}><span>{w(`hood.keys.${a}`)}</span>
          <button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" aria-live="polite" onClick={() => setWait(a)} data-life={`hood-keys-${a}`}>{wait === a ? w('hood.keys.press') : `${keyName(boundTo(binds, a))} · ${w('hood.keys.change')}`}</button>
        </div>
      ))}
      <div className={css.lgRow}><button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" onClick={() => onChange({})} data-life="hood-keys-reset">{w('hood.keys.reset')}</button></div>
      <p className={css.lgNote}>{w('hood.keys.note')}</p>
    </section>
  )
}
