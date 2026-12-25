'use client'
/** LIFE · the hood — a story sound, as words, low over the street (U10 captions; `lib/life/hood/soundCaption.ts`). */
import {useEffect} from 'react'
import {CAP} from '@/lib/life/hood/soundCaption'
import st from './perf.module.css'

export function SoundCap({text, low = false, film = false, onGone}: {text: string; /** a paper film is on: on an upright phone the caption stands at the foot of the sheet, off the things on it */ low?: boolean; /** any film: on a wide glass it stands at the top, off the lines that are read low */ film?: boolean; onGone: () => void}) {
  useEffect(() => { const t = window.setTimeout(onGone, CAP.showS * 1000); return () => window.clearTimeout(t) }, [onGone])
  return <p className={st.cap + ' z-[55]'} role="status" aria-live="polite" data-life="hood-soundcap" data-film={film || undefined} data-low={low || undefined}>{text}</p>
}
