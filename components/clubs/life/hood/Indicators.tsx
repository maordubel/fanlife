'use client'
/**
 * LIFE · the game — what a choice did, on the glass (`lib/life/hood/story/indicators.ts`): "+2 trust with Kobi",
 * "Promise recorded", "Now Amit's", and a mission's stamp. Since round 4 they go through the one card queue
 * (`card/bus.ts`, `lib/life/hood/cards.ts`): two at most, one after another, held while a card is up, never piled.
 * Read aloud politely; never in the way of the thumbs; a held frame under reduced motion.
 */
import {useEffect} from 'react'
import type {Art} from '@/lib/life/hood/keepArt'
import type {Indicator, Stamp} from '@/lib/life/hood/story/indicators'
import {cardBus} from './card/bus'
import {CardLane} from './card/Card'

type W = (k: string, extra?: Record<string, string>) => string

export function Indicators({w, items, thing, stamp, name, reduced}: {w: W; items: readonly Indicator[]; /** a kept thing as the Box has it: its name, its drawing, its year */ thing: (id: string) => {nameKey: string; look: Art | null; year: number | null}; stamp: Stamp | null; /** a person id → the name this club gives them */ name: (who: string) => string; reduced?: boolean}) {
  const say = (i: Indicator) => w(i.key, Object.fromEntries(Object.entries(i.vars).map(([k, v]) => [k, k === 'who' ? name(v) : /^story\.keep\./.test(v) ? w(thing(v.slice(11)).nameKey) : /^story\./.test(v) ? w(v) : v])))
  const ids = items.map(i => i.id).join('|')
  useEffect(() => {
    for (const i of items) {
      // a thing that came to him is shown, not only said
      const id = i.kind === 'keep' ? i.vars.thing!.slice(11) : null, k = id ? thing(id) : null
      cardBus.say({id: `ind:${i.id}`, kind: 'toast', view: k?.look ? {t: 'banner', title: say(i), major: false, thing: {id: id!, art: k.look, year: k.year}} : {t: 'toast', text: say(i), tone: i.tone, icon: i.kind}})
    }
  }, [ids]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (stamp) cardBus.say({id: `stamp:${stamp.id}`, kind: 'stamp', view: {t: 'stamp', text: w(stamp.key), kind: stamp.kind}})
  }, [stamp?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  return <CardLane reduced={reduced} />
}
