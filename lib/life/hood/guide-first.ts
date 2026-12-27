/**
 * LIFE · the hood — SHOWN ONCE (rule life-first-times): right after a thing came to him for the first time, the game shows with its
 * own hand where it lives from now on and how it is used: the real buttons, in the real screens, pressed one after another; then
 * the street again. A tap goes on, and it can be left. Once in a life. Pure: what is pressed, and what is said beside it.
 */
export type GuideId = 'album' | 'cupboard'
export type GuideStep = {/** what the ring is round (the first of these that is there) */ at: readonly string[]; /** one short line (hood words) */ line: string; /** it is pressed when its time is up */ press?: boolean; /** how long it is looked at, ms */ ms: number; /** the game's screen it belongs to */ on: 'playing' | 'bag' | 'album' | 'cupboard'; /** a step that is passed over when its thing is not there */ may?: boolean}
const life = (id: string) => `[data-life="${id}"]`
const SHIRT = `${life('hood-dressing')} [data-kind="shirt"][data-has="true"]`, OTHER = `${life('hood-dressing')} [data-has="true"][aria-pressed="false"]:not([data-kind="shirt"])`
export const GUIDES: Readonly<Record<GuideId, readonly GuideStep[]>> = {
  album: [
    {on: 'playing', at: [life('hood-album-chip'), life('hood-act-bag')], line: 'hood.guide.album.1', press: true, ms: 2400},
    {on: 'bag', at: [life('hood-tab-album')], line: 'hood.guide.album.1', press: true, ms: 1400, may: true},
    {on: 'album', at: [life('hood-album-stick')], line: 'hood.guide.album.2', press: true, ms: 2200},
    {on: 'album', at: ['[data-guide="page"]'], line: 'hood.guide.album.3', ms: 3200},
  ],
  cupboard: [
    {on: 'playing', at: [life('hood-act-bag')], line: 'hood.guide.cup.1', press: true, ms: 2400},
    {on: 'bag', at: [life('hood-tab-cupboard')], line: 'hood.guide.cup.2', press: true, ms: 2000},
    {on: 'cupboard', at: [life('hood-wear-top')], line: 'hood.guide.cup.3', press: true, ms: 1500, may: true},
    {on: 'cupboard', at: [OTHER], line: 'hood.guide.cup.3', press: true, ms: 1700, may: true},
    {on: 'cupboard', at: [SHIRT], line: 'hood.guide.cup.4', press: true, ms: 2200},
    {on: 'cupboard', at: ['[data-guide="glass"]'], line: 'hood.guide.cup.4', ms: 2600},
  ],
}
export const guideFlag = (id: GuideId) => `guide:${id}`
/** what is still to be shown, first come first: never over a mission, a talk or a film, and never twice */
export const guideNext = (due: readonly GuideId[], flags: Readonly<Record<string, unknown>>, o: {screen: string; busy: boolean}): GuideId | null => (o.screen !== 'playing' || o.busy ? null : due.find(id => !flags[guideFlag(id)]) ?? null)
/** which step comes after this one (`there`: a step's thing is on the screen); null when it has all been shown */
export function guideStep(id: GuideId, from: number): number | null { return from + 1 < GUIDES[id].length ? from + 1 : null }
