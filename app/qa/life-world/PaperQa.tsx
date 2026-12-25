'use client'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Paper } from '@/components/clubs/life/hood/paper/Paper'
import { PAPER_IDS, paperOf, type PaperId } from '@/lib/life/hood/paper/films'
import { paperLength } from '@/lib/life/hood/paper/engine'
import { loadLang, setScreenLang, type Lang } from '@/lib/life/hood/lang'
import { hoodWord } from '@/lib/life/hood/words'
import css from '@/components/clubs/life/hood/hood.module.css'

const SKIN: Record<string, [string, string]> = { 'hapoel-tel-aviv': ['var(--life-scene-car-red)', 'var(--life-scene-white)'], panathinaikos: ['var(--life-scene-car-green)', 'var(--life-scene-white)'] }

/** the street of the stand is a painted still with a mark in it: what is seen through a print is its size and its angle */
export function PaperQa({ film, t, club, still, lang, hold }: { film: string; t?: string; club: string; still: boolean; lang: string; hold: string }) {
  const id = (PAPER_IDS.includes(film as PaperId) ? film : 'bread') as PaperId, to = paperOf(id).to
  const at = useRef(Number(t ?? 0)), street = useRef<HTMLDivElement>(null), [on, setOn] = useState(false), skin = SKIN[club] ?? SKIN['hapoel-tel-aviv']!
  useEffect(() => {
    void loadLang(lang as Lang).then(table => { setScreenLang(lang as Lang, table); setOn(true) })
    // the sheet of stills asks for a second; without one the film runs, and runs again
    ;(window as unknown as { __paper: { len: number; seek: (n: number) => void } }).__paper = { len: paperLength(paperOf(id)), seek: n => { at.current = n } }
    if (t !== undefined) return
    const t0 = performance.now(), n = window.setInterval(() => { at.current = ((performance.now() - t0) / 1000) % (paperLength(paperOf(id)) + 1) }, 16)
    return () => window.clearInterval(n)
  }, [id, t, lang])
  const style = { '--lg-accent': skin[0], '--lg-accent-2': skin[1], '--lg-club': skin[0], '--lg-on-accent': 'var(--life-scene-cream)' } as CSSProperties
  return (
    <div className={css.lgRoot} style={style} dir="ltr" lang={lang}>
      <div ref={street} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, var(--life-scene-illustration-sky), var(--life-scene-sidewalk) 60%, var(--life-scene-map-road))' }}>
        <i style={{ position: 'absolute', insetInlineStart: '38%', insetBlockStart: '34%', inlineSize: '24%', blockSize: '42%', borderRadius: '99px', background: skin[0] }} />
      </div>
      {on && <Paper key={id} id={id} clock={() => at.current} still={still} from={String(1978 + to - 1)} to={String(1978 + to)} title={hoodWord('hood.bridge.age', { age: String(to), year: String(1978 + to), town: 'Tel Aviv' })} year={1978 + to} w={(k, v) => hoodWord(k, v ?? {})} canvas={() => street.current} has={k => hold.split(' ').includes(k)} />}
    </div>
  )
}
