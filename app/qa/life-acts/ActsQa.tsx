'use client'
/**
 * The acts stand's client: the act in its shell over the hood's own root (its tokens and the club's accent), the words
 * from the story's table. `window.__act` reads the shell's phase and the act's state for the browser checks.
 */
import { useCallback, useMemo, useState, type CSSProperties } from 'react'
import { ActCard } from '@/components/clubs/life/hood/ActCard'
import css from '@/components/clubs/life/hood/hood.module.css'
import { accentFor, brandAccent } from '@/lib/life/hood/shell'
import { storyWord } from '@/lib/life/hood/story/words'
import type { ActResult } from '@/lib/life/hood/acts/acts'
import type { ActId } from '@/lib/life/hood/story/script/types'
import type { clubLife } from '@/lib/clubs/life/pack'

export function ActsQa({ club, act, v, seed, level, reduced }: { club: { id: string; skin: ReturnType<typeof clubLife>['skin'] }; act: string; v?: string; seed: number; level: number; reduced: boolean }) {
  const { accent, on } = useMemo(() => accentFor(club.skin, club.id), [club])
  const brand = useMemo(() => brandAccent(club.skin, club.id), [club])
  const [run, setRun] = useState(0), [last, setLast] = useState<ActResult | null>(null)
  const w = useCallback((k: string, extra: Record<string, string> = {}) => storyWord(k, extra), [])
  return (
    <div className={css.lgRoot} style={{ '--lg-brand': brand, '--lg-accent': accent, '--lg-on-accent': on, '--club-primary': accent } as CSSProperties} data-life="hood" data-reduced={reduced} data-result={last ? JSON.stringify(last) : undefined}>
      <ActCard key={run} w={w} act={act as ActId} seed={seed} v={v} level={level} reduced={reduced} onDone={r => { setLast(r); setRun(run + 1) }} />
    </div>
  )
}
