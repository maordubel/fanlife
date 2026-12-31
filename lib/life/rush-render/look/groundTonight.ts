import {RIVALS, rivalStands, type RivalId} from '@/lib/life/hood/rivals/ground'
import type {MeasuredCtx} from './measuredBowl'
import {rivalBowl} from './rivalBowl'

/** LIFE · whose measured ground is drawn tonight: the club's own, or a rival's on a night played there (rule life-rival-grounds). */
type View = 'family' | 'ultras'
type Bowl = {show(year: number, view: View): boolean; hide(): void; day(on: boolean): void; fetch(year: number): void; lit(): boolean; update(t: number, energy: number): void; dispose(): void}

/** `club`: whose game it is. At the Olympic Stadium his club may be the home side, and then he is at his own end of it, not at the visitors' */
export const viewThere = (id: RivalId, club: string | null | undefined, view: View): View | 'visitors' => RIVALS[id].club === club ? view : 'visitors'

/** `at`: the rival's ground the night on now is played at; null, the club's own. A rival's is made the first time it is needed, in its own people's colours */
export function groundTonight(own: Bowl, c: Omit<MeasuredCtx, 'colours'>, at: () => RivalId | null | undefined, club?: string): Bowl {
  const made = new Map<RivalId, ReturnType<typeof rivalBowl>>(); let busy = true
  const there = (year: number) => { const id = at(); if (!id || !rivalStands(id, year)) return null
    let b = made.get(id); if (!b) { b = rivalBowl({...c, colours: RIVALS[id].colours}, id); b.day(busy); made.set(id, b) } return b }
  const all = (f: (b: Pick<Bowl, 'hide' | 'day' | 'update' | 'dispose'>) => void) => { f(own); for (const b of made.values()) f(b) }
  let now: Pick<Bowl, 'lit'> = own
  return {
    show(year, view) { const b = there(year); now = b ?? own; if (b) own.hide(); for (const o of made.values()) if (o !== b) o.hide(); return b ? b.show(year, viewThere(at()!, club, view)) : own.show(year, view) },
    hide: () => all(b => b.hide()), day(on) { busy = on; all(b => b.day(on)) }, fetch(year) { (there(year) ?? own).fetch(year) },
    lit: () => now.lit(), update: (t, e) => all(b => b.update(t, e)), dispose: () => all(b => b.dispose()),
  }
}
