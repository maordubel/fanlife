'use client'
import type { CSSProperties } from 'react'
import { MissedCard } from '@/components/clubs/life/hood/MissedCard'
import { TableCard } from '@/components/clubs/life/hood/TableCard'
import { CloudCard } from '@/components/clubs/life/hood/CloudCard'
import css from '@/components/clubs/life/hood/hood.module.css'
import { hoodWord } from '@/lib/life/hood/words'
import { storyWord } from '@/lib/life/hood/story/words'

const w = (k: string, v: Record<string, string> = {}) => (k.startsWith('story.') ? storyWord(k, v) : hoodWord(k, v))
const noop = () => {}

/** the stand's cards, with the words of the game; the street behind is a painted still */
export function CardsQa({ card }: { card: string }) {
  const style = { '--lg-accent': 'var(--life-scene-car-red)', '--lg-on-accent': 'var(--life-scene-cream)', '--club-primary': 'var(--life-scene-car-red)', '--lg-accent-2': 'var(--life-scene-cream)' } as CSSProperties
  return (
    <div className={css.lgRoot} style={style} dir="ltr" lang="en">
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, var(--life-scene-illustration-sky), var(--life-scene-sidewalk) 60%, var(--life-scene-map-road))' }} />
      {card === 'missed' && <MissedCard w={w} fail={{ kind: 'missed-moment', words: w('hood.miss.qa.line') }} onRetry={noop} onCarry={noop} />}
      {card === 'soft' && <MissedCard w={w} fail={{ kind: 'soft', words: w('hood.miss.qa.soft') }} onRetry={noop} onCarry={noop} />}
      {card === 'table' && <TableCard w={w} onPick={noop} onClose={noop} view={{ night: 'qa', version: 'gate', why: 'story.heist.the-end.first', items: [
        { need: 'thing', mission: 'qa', state: 'open', way: null, ways: [{ id: 'confetti', effect: 'story:accept:qa' }], lead: true },
        { need: 'money', mission: 'qa', state: 'done', way: 'shift', ways: [], lead: false },
        { need: 'people', mission: 'qa', state: 'open', way: null, ways: [{ id: 'dad', effect: 'story:accept:qa' }, { id: 'mate', effect: 'story:accept:qa' }], lead: false },
      ] }} />}
      {card === 'cloud' && <CloudCard w={w} onClose={noop} />}
    </div>
  )
}
