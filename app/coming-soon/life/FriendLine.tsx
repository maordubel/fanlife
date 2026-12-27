'use client'
/** A friend's LIFE link opened while LIFE is closed: his row is kept on this phone for the day the doors open (rule life-pride-table). */
import {useEffect, useState} from 'react'
import {LINK_PARAM, meet, pointsOf} from '@/lib/life/hood/prideTable'

export function FriendLine({text, className}: {text: string; className?: string}) {
  const [said, setSaid] = useState<string | null>(null)
  useEffect(() => {
    let store: Storage | null = null; try { store = window.localStorage } catch { /* no storage: he is only named */ }
    const f = meet(store, new URLSearchParams(window.location.search).get(LINK_PARAM) ?? '')
    if (f) setSaid(text.replace('{name}', f.life.name).replace('{n}', String(pointsOf(f.life))))
  }, [text])
  return said ? <p className={className} role="status" dir="auto" data-life="soon-friend">{said}</p> : null
}
