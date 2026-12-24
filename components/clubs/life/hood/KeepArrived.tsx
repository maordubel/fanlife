'use client'
/** LIFE · the hood — a thing somebody gave him in the street: it is shown for a moment, by name, on the one lane every small card uses */
import {useEffect, useRef} from 'react'
import {keepArt} from '@/lib/life/hood/keepArt'
import {cameBy} from '@/lib/life/hood/keepFrom'
import {cardBus} from './card/bus'

export function KeepArrived({keeps, carded, year, w}: {keeps: readonly string[]; /** its mission's own card shows it */ carded: (keep: string) => boolean; year?: number | null; w: (k: string) => string}) {
  const was = useRef(keeps)
  useEffect(() => {
    const got = cameBy(was.current, keeps, carded); was.current = keeps
    for (const k of got) { const art = keepArt(k); if (art) cardBus.say({id: `keep:${k}`, kind: 'toast', view: {t: 'banner', title: w(`story.keep.${k}`), major: false, thing: {id: k, art, year}}}) }
  }, [keeps]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}
