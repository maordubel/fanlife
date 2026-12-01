/** LIFE · the hood — the small words the club tracks are written in (steps with the station's own line, the clocks a story names). */
import type {PersonId} from '../../types'
import type {Challenge, Reason} from '../challenge/table'
import {talk} from './types'

/** a talk that says the station's own line for its way (`story.s.<id>.<way>`) */
export const t = (who: PersonId) => talk(who, '')
/** a way against a deadline the story names (kick-off, the gates, the last bus, the kiosk shutting) */
export const by = (reason: Reason, seconds: number): Challenge => ({kind: 'timed', clock: {reason, seconds}})
/** two people expecting him, each by a time */
export const both = (a: PersonId, b: PersonId, s: [number, number] = [60, 120]): Challenge => ({kind: 'promise', who: [a, b], seconds: s})
/** something carried that must not be knocked */
export const careful = (knocks = 2): Challenge => ({kind: 'carry', knocks})
