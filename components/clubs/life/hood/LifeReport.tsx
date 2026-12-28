'use client'
import {useState} from 'react'
import css from './signal.module.css'

type Ctx = {club: string; take: string | null; year: number | null; screen: string; mission: string | null; place: string | null; x: number | null; z: number | null; stats: unknown; state: unknown}

/** a JPEG of the picture at most 960 wide (the report stays small in the free store) */
async function shrink(src: string | null): Promise<string | null> {
  if (!src) return null
  const img = new Image(); img.src = src
  try { await img.decode() } catch { return null }
  const k = Math.min(1, 960 / (img.naturalWidth || 960)), c = document.createElement('canvas')
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k)
  c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.7)
}

/**
 * The owner's Report (rule life-admin-desk): one tap freezes the picture, a second marks the spot he does not like,
 * a line says why; it is saved with where he stands, the story's moment and the device for Claude to read in the
 * admin's LIFE desk. Shown only to the owner's session; it changes nothing in the game or the save.
 */
export function LifeReport({w, photo, context}: {w: (k: string) => string; photo: () => string | null; context: () => Ctx}) {
  const [step, setStep] = useState<'idle' | 'mark' | 'note' | 'sending'>('idle')
  const [shot, setShot] = useState<string | null>(null), [mark, setMark] = useState<{u: number; v: number} | null>(null)
  const [note, setNote] = useState(''), [msg, setMsg] = useState<string | null>(null), [ctx, setCtx] = useState<Ctx | null>(null)
  const reset = () => { setStep('idle'); setShot(null); setMark(null); setNote('') }
  async function send() {
    if (!ctx) return
    setStep('sending'); setMsg(w('hood.report.sending'))
    const body = {...ctx, note, mark, shot, viewport: [innerWidth, innerHeight], ua: navigator.userAgent, dpr: devicePixelRatio}
    try {
      const r = await fetch('/api/master/life/reports', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body), credentials: 'same-origin'})
      setMsg(w(r.ok ? 'hood.report.sent' : 'hood.report.failed')); if (r.ok) reset(); else setStep('note')
    } catch { setMsg(w('hood.report.failed')); setStep('note') }
    window.setTimeout(() => setMsg(null), 4000)
  }
  return <>
    {step === 'idle' && <button type="button" className={css.reportBtn + ' min-h-tap'} data-life="report" onClick={async () => { setCtx(context()); setShot(await shrink(photo())); setStep('mark') }}>{w('hood.report.open')}</button>}
    {step === 'mark' && <div className={css.mark} data-life="report-mark" onPointerDown={e => { const b = e.currentTarget.getBoundingClientRect(); setMark({u: (e.clientX - b.left) / b.width, v: (e.clientY - b.top) / b.height}); setStep('note') }}>
      <p className={css.markHint}>{w('hood.report.mark')} <button type="button" className={css.btn + ' min-h-tap'} onPointerDown={e => e.stopPropagation()} onClick={() => { setMark(null); setStep('note') }}>{w('hood.report.skip')}</button></p>
    </div>}
    {(step === 'note' || step === 'sending') && <div className={css.panel + ' z-[9999]'} role="dialog" aria-label={w('hood.report.open')} data-life="report-panel">
      {shot && <div className={css.shotWrap}><img src={shot} alt="" />{mark && <span className={css.pin} style={{insetInlineStart: `${mark.u * 100}%`, insetBlockStart: `${mark.v * 100}%`}} />}</div>}
      <label>{w('hood.report.note')}<textarea value={note} maxLength={2000} onChange={e => setNote(e.target.value)} /></label>
      <div className={css.row}>
        <button type="button" className={css.btn + ' min-h-tap'} disabled={step === 'sending'} onClick={send}>{w('hood.report.send')}</button>
        <button type="button" className={css.btn + ' min-h-tap'} disabled={step === 'sending'} onClick={reset}>{w('hood.report.cancel')}</button>
      </div>
    </div>}
    {msg && <p className={css.markHint} role="status">{msg}</p>}
  </>
}
