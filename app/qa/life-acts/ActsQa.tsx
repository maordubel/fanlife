'use client'
/**
 * The acts stand's client: the act in its shell over the hood's own root (its tokens and the club's accent), the words
 * from the story's table. `window.__act` reads the shell's phase and the act's state for the browser checks.
 */
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { ActCard } from '@/components/clubs/life/hood/ActCard'
import css from '@/components/clubs/life/hood/hood.module.css'
import { accentFor, brandAccent, hotFor } from '@/lib/life/hood/shell'
import { storyWord } from '@/lib/life/hood/story/words'
import type { ActResult } from '@/lib/life/hood/acts/acts'
import type { ActId } from '@/lib/life/hood/story/script/types'
import type { clubLife } from '@/lib/clubs/life/pack'
import { actStage } from '@/lib/life/hood/acts/stage'
import { clubLang, langDir, loadLang, setScreenLang, type Lang } from '@/lib/life/hood/lang'

export function ActsQa({ club, act, v, seed, level, reduced, place = null, year = null, lang: asked }: { club: { id: string; skin: ReturnType<typeof clubLife>['skin'] }; act: string; v?: string; seed: number; level: number; reduced: boolean; place?: string | null; year?: number | null; lang?: string }) {
  const { accent, on } = useMemo(() => accentFor(club.skin, club.id), [club])
  const brand = useMemo(() => brandAccent(club.skin, club.id), [club])
  const { hot, on: onHot } = useMemo(() => hotFor(club.skin, club.id), [club])
  const [run, setRun] = useState(0), [last, setLast] = useState<ActResult | null>(null)
  // the screen in the club's language (or the one asked for), as the hood sets it; the act waits for the table
  const lang: Lang = asked === 'en' || asked === 'he' || asked === 'el' ? asked : clubLang(club.id)
  const [ready, setReady] = useState(lang === 'en')
  useEffect(() => { let live = true; loadLang(lang).then(t => { if (live) { setScreenLang(lang, t); setReady(true) } }).catch(() => { if (live) setReady(true) }); return () => { live = false } }, [lang])
  const w = useCallback((k: string, extra: Record<string, string> = {}) => storyWord(k, extra), [ready]) // eslint-disable-line react-hooks/exhaustive-deps
  const stage = useMemo(() => actStage({ act, place, year, club: club.id }), [act, place, year, club.id])
  return (
    <div className={css.lgRoot} style={{ '--lg-brand': brand, '--lg-accent': accent, '--lg-on-accent': on, '--lg-hot': hot, '--lg-on-hot': onHot, '--club-primary': accent } as CSSProperties} data-life="hood" dir={langDir(lang)} lang={lang} data-reduced={reduced} data-result={last ? JSON.stringify(last) : undefined}>
      {ready && <ActCard key={run} w={w} act={act as ActId} seed={seed} v={v} level={level} reduced={reduced} stage={stage} onDone={r => { setLast(r); setRun(run + 1) }} />}
    </div>
  )
}
