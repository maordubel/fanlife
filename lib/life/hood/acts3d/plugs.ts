/** every act written as one file (`plug.ts`): entered here, and its picture in `rush-render/acts/plugs.ts` */
import type {Kind} from './types'
import type {Plug} from './plug'
import {THRONG_PLUG} from './throng'
import {HUSH_PLUG} from './hush'
import {LEVEL_PLUG} from './level'
import {TURN_PLUG} from './turn'
import {PANES_PLUG} from './panes'
import {FACE_PLUG} from './face'
import {FLIGHT_PLUG} from './flight'
import {SQUARE_PLUG} from './square'
import {AERIAL_PLUG} from './aerial'
import {WIND_PLUG} from './wind'
import {LIFT_PLUG} from './lift'
import {PAPERS_PLUG} from './papers'
import {FOGGED_PLUG} from './fogged'
import {COLOURS_PLUG} from './colours'
import {EAR_PLUG} from './ear'
import {PATCH_PLUG} from './patch'
import {TIN_PLUG} from './tin'
import {STACK_PLUG} from './stack'
import {WASH_PLUG} from './wash'
import {DRAWER_PLUG} from './drawer'
import {PACKET_PLUG} from './packet'
import {POST_PLUG} from './post'
import {RING_PLUG} from './ring'
import {LINES_PLUG} from './lines'
import {FREE_PLUG} from './free'

export const PLUGS: readonly Plug[] = [THRONG_PLUG, HUSH_PLUG, LEVEL_PLUG, TURN_PLUG, PANES_PLUG, FACE_PLUG, FLIGHT_PLUG, SQUARE_PLUG, AERIAL_PLUG, WIND_PLUG, LIFT_PLUG, PAPERS_PLUG, FOGGED_PLUG, COLOURS_PLUG, EAR_PLUG, PATCH_PLUG, TIN_PLUG, STACK_PLUG, WASH_PLUG, DRAWER_PLUG, PACKET_PLUG, POST_PLUG, RING_PLUG, LINES_PLUG, FREE_PLUG]
const BY_KIND = new Map<string, Plug>(PLUGS.map(p => [p.kind, p]))
export const plugOf = (kind: Kind | string | undefined): Plug | undefined => BY_KIND.get(kind ?? '')
/** this game, as it is played now, is the way itself: when it is over he is where the way goes on */
export const ridesNow = (act: string, v: string | undefined): boolean => { const r = plugAct(act)?.rides; return r === true || (!!r && !!v && r.includes(v)) }
export const plugAct = (act: string): Plug | undefined => PLUGS.find(p => p.id === act)
