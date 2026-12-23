'use client'
import { useEffect, useRef, useState } from 'react'
import { loadKitBook } from '@/lib/kit/worn/book'
import type { WornKit } from '@/lib/kit/worn/record'

type Room = ReturnType<typeof import('@/lib/life/rush-render/fitting').createFitting>
const AGES = [6, 8, 12, 15, 25]
const box = { minHeight: 48, minWidth: 48, padding: '0 12px', font: 'inherit' } as const

/** a tool of ours, not a page of the magazine: a list of the club's shirts and one body to try them on */
export function FittingQa({ club, id, age: a0, lite, scarf, turn: t0 }: { club: string; id: string | null; age: number; lite: boolean; scarf: { p: string; s: string } | null; turn: number }) {
  const canvas = useRef<HTMLCanvasElement | null>(null), room = useRef<Room | null>(null), turn = useRef(t0)
  const [kits, setKits] = useState<WornKit[]>([]), [at, setAt] = useState(0), [age, setAge] = useState(a0), [ready, setReady] = useState(false)
  useEffect(() => { let on = true; void loadKitBook(club).then(b => { if (!on || !b) return; setKits(b.kits); setAt(Math.max(0, b.kits.findIndex(k => k.id === id))) }); return () => { on = false } }, [club, id])
  useEffect(() => { let on = true, raf = 0
    void import('@/lib/life/rush-render/fitting').then(({ createFitting }) => { const c = canvas.current; if (!on || !c) return
      room.current = createFitting({ canvas: c, club, lite, scarf, width: c.clientWidth, height: c.clientHeight, dpr: Math.min(2, window.devicePixelRatio || 1) }); setReady(true)
      const tick = () => { if (!on) return; room.current?.frame(turn.current); raf = requestAnimationFrame(tick) }; tick() })
    return () => { on = false; cancelAnimationFrame(raf); room.current?.dispose(); room.current = null } }, [club, lite, scarf])
  const k = kits[at] ?? null
  useEffect(() => { if (ready && k) void room.current?.dress(age, k) }, [ready, k, age])
  return (
    <section style={{ display: 'grid', gridTemplateRows: '1fr auto', height: '86dvh' }}>
      <canvas ref={canvas} style={{ inlineSize: '100%', blockSize: '100%', touchAction: 'none' }} onPointerMove={e => { if (e.buttons) turn.current += e.movementX * 0.01 }} data-testid="fitting" data-kit={k?.id} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: 8 }}>
        <select style={{ ...box, flex: '1 1 240px' }} value={at} onChange={e => setAt(Number(e.target.value))}>{kits.map((x, i) => <option key={x.id} value={i}>{x.season} · {x.slot} · {x.grade} · {x.id}</option>)}</select>
        {AGES.map(n => <button key={n} type="button" className="min-h-tap" style={box} aria-pressed={n === age} onClick={() => setAge(n)}>{n}</button>)}
      </div>
    </section>
  )
}
