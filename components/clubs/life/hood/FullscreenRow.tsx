'use client'
/** LIFE · the hood — optional full screen (GOLD 22: "Avoid mandatory fullscreen and orientation lock; provide optional supported fullscreen, handle rejection"). */
import {useEffect, useState} from 'react'
import css from './hood.module.css'

export function FullscreenRow({w}: {w: (k: string) => string}) {
  const [on, setOn] = useState(false), [no, setNo] = useState(false)
  const can = typeof document !== 'undefined' && !!document.fullscreenEnabled
  useEffect(() => { const f = () => setOn(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); f(); return () => document.removeEventListener('fullscreenchange', f) }, [])
  if (!can) return null
  const toggle = () => { setNo(false); (on ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => setNo(true)) }
  return (
    <div className={css.lgRow} data-life="hood-fullscreen"><span>{w('hood.fs.title')}</span>
      <button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" aria-pressed={on} onClick={toggle}>{w(on ? 'hood.fs.off' : 'hood.fs.on')}</button>
      {no && <span role="status">{w('hood.fs.no')}</span>}
    </div>
  )
}
