/**
 * LIFE · the acts in the street — ONE ACT, ONE FILE. An act that is written as a `Plug` carries everything the game asks
 * about it (its rules, its buttons, the one line that teaches it, its film, what the place sounds like, its words), and
 * is entered once in `plugs.ts`; its picture is entered once in `rush-render/acts/plugs.ts`. The older acts are wired by
 * hand in a dozen files; a new one is not.
 */
import type {Cue} from '../acts/touchGuide'
import type {Control} from '../acts/controls'
import type {SetId} from '../acts/stage'
import type {ActCue} from '../acts/acts'
import type {Family} from '../cinema/families'
import type {MusicTrack} from '../music'
import type {FilmAir, FilmShot} from './film'
import type {Act3dDef, Act3dState, L3, PlugKind} from './types'

/** English here; `i18n/he.json` and `i18n/el.json` carry the same keys */
export type PlugWords = Readonly<Record<string, string>>

export type Plug<S extends Act3dState = Act3dState> = {
  id: string
  kind: PlugKind
  def: Act3dDef<S>
  /** where it belongs when nothing says otherwise, and the family its cut-in is made from */
  home: SetId
  family: Family
  /** its buttons (the way without drawing): all of them, which show now, and what a press does */
  controls: readonly Control[]
  shows(s: S, id: string): boolean
  press(s: S, id: string, on: boolean): ActCue[]
  /** 0..1 on a held button, or null */
  value?(s: S, id: string): number | null
  /** a finger the system took away: nothing he held stays held, and nothing is let go on purpose */
  cancel(s: S): void
  /** the one line that says what the finger does now ('' says nothing); `L` reads `story.act.cue.<key>` */
  cue(s: S, L: (key: string, vars?: Record<string, string>) => string): Cue
  /** the counter on the HUD, or null; `calm`: no clock is shown (the story has none) */
  count?(s: S): {n: number; of: number} | null
  calm: boolean
  /** the one number that mattered, on the end card */
  stat(s: S): {key: string; vars: Record<string, string>}
  /** the end card is a miss whatever the stars say */
  none?(s: S): boolean
  /** its film: the entry (two or three shots, each with a line `story.act.<id>.cut.<n>`), and the picture after the last touch */
  entry(s: S): FilmShot[]
  exit(s: S, hero: L3, good: boolean): FilmShot[]
  /** the owner's track it is directed to, and what the place itself sounds like */
  track: MusicTrack
  air(s: S, phase: string): FilmAir | null
  /** seconds between the presses of the title's demo (1e9: the title never plays it for him) */
  demo: number
  /** how high over his feet a bubble hangs for this speaker (2 when absent) */
  mouth?(who: string, s?: S): number
  /** `[verb, touch, detail]`: the Play button, the line under the title, the pause card */
  guide: readonly [string, string, string]
  words: PlugWords
}
/** a plug as the registry keeps it */
export const plug = <S extends Act3dState>(p: Plug<S>): Plug => p as unknown as Plug
