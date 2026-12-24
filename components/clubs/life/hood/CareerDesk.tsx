'use client'
/** LIFE · U38 Career desk — a sheet: Review / Allocate / Confirm. Stacked cards on a phone, a three-column ledger on a desktop (lib/life/hood/desk.ts). */
import {useState} from 'react'
import {FOUNDER_SHIRTS, OWNER_ACQUISITION, OWNER_LEDGER, OWNER_RESERVE, PRACTICE_DAYS, founderBlank, founderReady, founderResult, ownerBlank, ownerReady, ownerResult, reserveOf, stepAcquisition, type DeskKind, type DeskResult} from '@/lib/life/hood/desk'
import {CardBtn, LgCard} from './card/Card'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string

function Check({on, label, onChange, life}: {on: boolean; label: string; onChange: (v: boolean) => void; life: string}) {
  return <button type="button" role="checkbox" aria-checked={on} className={css.lgDeskCheck + ' min-h-tap'} onClick={() => onChange(!on)} data-life={life}><i aria-hidden="true" />{label}</button>
}

export function CareerDesk({w, kind, onSettle, onClose}: {w: W; kind: DeskKind; onSettle: (r: DeskResult) => void; onClose: () => void}) {
  const [f, setF] = useState(founderBlank)
  const [o, setO] = useState(ownerBlank)
  const [step, setStep] = useState<'review' | 'allocate' | 'confirm'>('review')
  const ready = kind === 'founder' ? founderReady(f) : ownerReady(o)
  const result = kind === 'founder' ? founderResult(f) : ownerResult(o)
  const col = (k: typeof step, body: React.ReactNode) => <section className={css.lgDeskCol} data-on={step === k} data-life={`hood-desk-${k}`}><h3 className={css.lgKicker}>{w(`hood.desk.${k}`)}</h3>{body}</section>
  return (
    <LgCard kind="sheet" wide className="z-[60]" label={w(`hood.desk.${kind}.title`)} kicker={w('hood.desk.kicker')} title={w(`hood.desk.${kind}.title`)} onClose={onClose} closeLabel={w('hood.desk.close')} life="hood-desk"
      actions={<>
        <CardBtn quiet onClick={() => setStep('review')} life="hood-desk-review">{w('hood.desk.review')}</CardBtn>
        <CardBtn quiet onClick={() => setStep('allocate')} life="hood-desk-allocate">{w('hood.desk.allocate')}</CardBtn>
        <CardBtn primary disabled={!ready} onClick={() => { if (step !== 'confirm') setStep('confirm'); else onSettle(result) }} life="hood-desk-confirm">{w('hood.desk.confirm')}</CardBtn>
      </>}>
      <p className={css.lgOnPaper}>{w(`hood.desk.${kind}.line`)}</p>
      <div className={css.lgDeskCols}>
        {col('review', kind === 'founder'
          ? <dl className={css.lgDeskLedger}><div><dt>{w('hood.desk.f.sessions')}</dt><dd>2</dd></div><div><dt>{w('hood.desk.f.consents')}</dt><dd>{f.consents.filter(Boolean).length} / {f.consents.length}</dd></div><div><dt>{w('hood.desk.f.kit')}</dt><dd>{FOUNDER_SHIRTS}</dd></div></dl>
          : <><dl className={css.lgDeskLedger}><div><dt>{w('hood.desk.o.cash')}</dt><dd>{OWNER_LEDGER}</dd></div><div><dt>{w('hood.desk.o.need')}</dt><dd>{w('hood.desk.o.need.v', {a: String(OWNER_ACQUISITION), r: String(OWNER_RESERVE)})}</dd></div></dl>
              <Check on={o.terms} label={w('hood.desk.o.terms')} onChange={v => setO({...o, terms: v})} life="hood-desk-terms" />
              <Check on={o.proof} label={w('hood.desk.o.proof')} onChange={v => setO({...o, proof: v})} life="hood-desk-proof" /></>)}
        {col('allocate', kind === 'founder'
          ? <>
              <div className={css.lgRow}><span id="lg-desk-day">{w('hood.desk.f.day')}</span><div className={css.lgSeg} role="radiogroup" aria-labelledby="lg-desk-day">{PRACTICE_DAYS.map(d => <button key={d} type="button" role="radio" aria-checked={f.day === d} onClick={() => setF({...f, day: d})}>{w(`hood.desk.day.${d}`)}</button>)}</div></div>
              {f.consents.map((c, i) => <Check key={i} on={c} label={w('hood.desk.f.consent', {n: String(i + 1)})} onChange={v => setF({...f, consents: f.consents.map((x, j) => (j === i ? v : x))})} life={`hood-desk-consent-${i}`} />)}
              <div className={css.lgRow}><span id="lg-desk-funds">{w('hood.desk.f.funds')}</span><div className={css.lgSeg} role="radiogroup" aria-labelledby="lg-desk-funds">
                <button type="button" role="radio" aria-checked={f.separate === true} onClick={() => setF({...f, separate: true})}>{w('hood.desk.f.separate')}</button>
                <button type="button" role="radio" aria-checked={f.separate === false} onClick={() => setF({...f, separate: false})}>{w('hood.desk.f.one')}</button></div></div>
              <Check on={f.kitChecked} label={w('hood.desk.f.kitcheck', {n: String(FOUNDER_SHIRTS)})} onChange={v => setF({...f, kitChecked: v})} life="hood-desk-kit" />
            </>
          : <div className={css.lgRow}><span id="lg-desk-acq">{w('hood.desk.o.acq')}</span><span className={css.lgStep}>
              <button type="button" className="min-h-tap" aria-label={w('hood.desk.less')} disabled={o.acquisition <= 0} onClick={() => setO(stepAcquisition(o, -1))}>−</button>
              <output aria-live="polite">{o.acquisition}</output>
              <button type="button" className="min-h-tap" aria-label={w('hood.desk.more')} disabled={o.acquisition >= OWNER_LEDGER} onClick={() => setO(stepAcquisition(o, 1))}>+</button>
            </span><small>{w('hood.desk.o.left', {n: String(reserveOf(o))})}</small></div>)}
        {col('confirm', <>
          <p data-life="hood-desk-result">{w(ready ? `hood.desk.${kind}.${result}` : 'hood.desk.nothing')}</p>
          <button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" data-quiet="true" onClick={() => onSettle('declined')} data-life="hood-desk-decline">{w('hood.desk.decline')}</button>
        </>)}
      </div>
    </LgCard>
  )
}
