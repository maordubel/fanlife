'use client'
import {useCallback, useEffect, useState} from 'react'
import css from './life-desk.module.css'

type Meta = {id: string; at: string; club: string; take: string | null; year: number | null; screen: string; mission: string | null; place: string | null; x: number | null; z: number | null; note: string; mark: {u: number; v: number} | null; viewport: [number, number]; status: 'open' | 'done'; shot: boolean}
type Full = Meta & {ua: string; dpr: number; stats: unknown; state: unknown; shotData: string | null}

/** The owner's reports from inside LIFE (rule life-admin-desk): open first, the picture with his mark, mark done. */
export function LifeReports() {
  const [list, setList] = useState<Meta[] | null>(null), [err, setErr] = useState<string | null>(null)
  const [open, setOpen] = useState<Full | null>(null), [show, setShow] = useState<'open' | 'all'>('open')
  const load = useCallback(async () => {
    try { const r = await fetch('/api/master/life/reports', {cache: 'no-store'}); const j = await r.json(); if (!r.ok) throw new Error(j.error); setList(j.reports); setErr(null) } catch (e) { setErr(String((e as Error).message || e)) }
  }, [])
  useEffect(() => { void load() }, [load])
  async function view(id: string) { const r = await fetch(`/api/master/life/reports/${id}`, {cache: 'no-store'}); if (r.ok) setOpen((await r.json()).report) }
  async function mark(id: string, status: 'open' | 'done') {
    const r = await fetch(`/api/master/life/reports/${id}`, {method: 'PATCH', headers: {'content-type': 'application/json'}, body: JSON.stringify({status})})
    if (r.ok) { setList((await r.json()).reports); if (open?.id === id) setOpen({...open, status}) }
  }
  const rows = (list ?? []).filter(r => show === 'all' || r.status === 'open')
  return <section className={css.panel} aria-labelledby="rep-h">
    <h2 id="rep-h" className={css.h2}>Reports from the game</h2>
    <p className="desk-fine">In LIFE, the <b>Report</b> button (owner only, top corner) freezes the picture; tap the spot you do not like and say why. Each report keeps where you stood, the story’s moment and the device. Claude reads them here and in the store.</p>
    <div role="tablist" aria-label="Which reports" className={css.tabs}>
      {(['open', 'all'] as const).map(k => <button key={k} role="tab" type="button" aria-selected={show === k} className="pcc-chip min-h-tap" onClick={() => setShow(k)}>{k === 'open' ? 'Open' : 'All'} <span className="crm-n">{(list ?? []).filter(r => k === 'all' || r.status === 'open').length}</span></button>)}
      <button type="button" className="pcc-chip min-h-tap" onClick={load}>Refresh</button>
    </div>
    {err && <p role="alert" className="desk-fine">{err}</p>}
    {list === null && !err && <p className="desk-state" role="status">Loading…</p>}
    {list && !rows.length && <p className="desk-fine">Nothing open. Play, and press Report when something looks wrong.</p>}
    <ul className={css.list}>{rows.map(r => <li key={r.id} className={css.item} data-done={r.status === 'done' || undefined}>
      <button type="button" className={css.itemBtn} onClick={() => view(r.id)}>
        <b>{r.note || '(no note)'}</b>
        <small>{new Date(r.at).toLocaleString('en-GB', {timeZone: 'Europe/Athens'})} · {r.club} · {r.year ?? '—'} · {r.screen}{r.mission ? ' · ' + r.mission : ''}{r.place ? ' · ' + r.place : ''} · {r.viewport.join('×')}</small>
      </button>
      <button type="button" className="desk-btn min-h-tap" onClick={() => mark(r.id, r.status === 'open' ? 'done' : 'open')}>{r.status === 'open' ? 'Done' : 'Reopen'}</button>
    </li>)}</ul>
    {open && <div className={css.detail + ' z-[60]'} role="dialog" aria-label={'Report ' + open.id}>
      <p className="desk-fine"><b>{open.id}</b> · {open.status}</p>
      {open.shotData && <div className={css.shot}><img src={open.shotData} alt="What you saw" />{open.mark && <span className={css.pin} style={{insetInlineStart: `${open.mark.u * 100}%`, insetBlockStart: `${open.mark.v * 100}%`}} />}</div>}
      <p>{open.note}</p>
      <pre className={css.pre}>{JSON.stringify({club: open.club, take: open.take, year: open.year, screen: open.screen, mission: open.mission, place: open.place, x: open.x, z: open.z, viewport: open.viewport, dpr: open.dpr, ua: open.ua, state: open.state, stats: open.stats}, null, 1)}</pre>
      <button type="button" className="desk-btn min-h-tap" onClick={() => setOpen(null)}>Close</button>
    </div>}
  </section>
}
