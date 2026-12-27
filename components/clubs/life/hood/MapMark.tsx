/**
 * LIFE · the map's marks — a small painted picture of each place in a round frame (owner, 23.12.2026: "nicer drawings and
 * nicer marks on the overhead map"), so the home, the kiosk, the school and the ground are known at a glance and from far
 * out. Flat inked colour from the map's tokens, a 40-unit box; no words. A place it does not know keeps its line picture.
 */
import type {ReactElement} from 'react'
import {MapGlyph} from './MapGlyph'
import css from './map.module.css'

const v = (n: string) => `var(--life-map-${n})`
const INK = {stroke: v('ink'), strokeWidth: 1.3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const}
const win = (x: number, y: number, w = 3.4, h = 4) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} fill={v('window')} strokeWidth={0.8} />
const block = (w: number, h: number, wall: string, cols: number, rows: number) => { const x = 20 - w / 2, y = 33 - h; return <><rect x={x} y={y} width={w} height={h} fill={v(wall)} /><path d={`M${x + w} ${y}l3 2.4V33h-3z`} fill={v('wall-shade')} />{Array.from({length: rows * cols}, (_, i) => win(x + (w / cols) * (i % cols) + w / cols / 2 - 1.7, y + 3 + Math.floor(i / cols) * 6))}</> }
const house = <><rect x="10" y="18" width="18" height="15" fill={v('wall')} /><path d="M28 18l4 2v13h-4z" fill={v('wall-shade')} /><path d="M7 19 19 8l12 11z" fill={v('roof-tile-light')} /><rect x="16.5" y="25" width="5" height="8" fill={v('trunk')} />{win(11.8, 21.5)}{win(23.2, 21.5)}</>
const shirt = (fill: string, neck: string) => <><path d="M14 8 6 13l3.4 7 3.6-2v15h14V18l3.6 2L34 13l-8-5c-1 3-3.2 4-6 4s-5-1-6-4z" fill={fill} /><path d="M14 8c1 3 3.2 4 6 4s5-1 6-4" fill="none" stroke={neck} strokeWidth={2.2} /></>
const awning = (a: string, b: string) => <>{[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M${7 + i * 4.4} 11h4.4v6a2.2 2.2 0 0 1-4.4 0z`} fill={i % 2 ? b : a} />)}</>
const bus = <><rect x="5" y="12" width="30" height="16" rx="3" fill={v('lane')} /><rect x="5" y="21" width="30" height="4" fill={v('river')} />{[8, 15, 22].map(x => win(x, 14.5, 5.4, 5))}<rect x="29" y="14.5" width="4.4" height="8" fill={v('window')} strokeWidth={0.8} /><circle cx="12" cy="29" r="3.2" fill={v('dark')} /><circle cx="28" cy="29" r="3.2" fill={v('dark')} /></>
const field = <><path d="M3 27 11 12h18l8 15z" fill={v('pitch')} /><path d="M8.3 17h23.4M20 12v15" fill="none" stroke={v('lane')} strokeWidth={1.2} /><ellipse cx="20" cy="19.5" rx="4" ry="2.2" fill="none" stroke={v('lane')} strokeWidth={1.2} /></>

const ART: Record<string, (club: string) => ReactElement> = {
  home: () => house, 'adult-home': () => <>{house}<circle cx="31" cy="28" r="4.5" fill={v('tree')} /></>,
  'flat-cheap': () => block(16, 20, 'wall-warm', 2, 3), 'flat-average': () => block(20, 22, 'wall', 3, 3), 'flat-luxury': () => <>{block(13, 27, 'glass', 2, 4)}<path d="M8 33h26" /></>,
  tattoo: c => <><rect x="8" y="9" width="24" height="24" rx="2" fill={v('dark')} /><path d="M20 14c-3-3.5-8-1.5-7.5 3 .4 3.5 5 6 7.5 9 2.5-3 7.100-5.5 7.5-9 .5-4.5-4.5-6.5-7.5-3z" fill={c} /></>,
  kiosk: c => <><rect x="9" y="15" width="22" height="18" fill={v('wall-warm')} /><rect x="12" y="19" width="16" height="7" fill={v('window')} /><rect x="10" y="26" width="20" height="2.6" fill={v('trunk')} />{awning(c, v('lane'))}</>,
  cafe: c => <><rect x="8" y="14" width="24" height="19" fill={v('wall')} /><rect x="11" y="19" width="9" height="9" fill={v('window')} /><rect x="23" y="19" width="6" height="14" fill={v('trunk')} />{awning(v('tree'), v('lane'))}<path d="M9 29h9M13.5 29v4" /><circle cx="13.5" cy="27" r="1.8" fill={c} /></>,
  corner: () => <><path d="M12 33V9M12 9c8-3 14 0 15 4" fill="none" strokeWidth={2.4} /><path d="M23 13h8l-1.5 3h-5z" fill={v('lit')} /><path d="M24 17h6l3 12H21z" fill={v('lit')} opacity=".5" stroke="none" /><path d="M7 33h26" /></>,
  school: c => <><rect x="6" y="18" width="28" height="15" fill={v('wall')} /><path d="M13 18l7-6 7 6z" fill={v('roof-tile-light')} /><path d="M20 12V5l7 2.2-7 2.2" fill={c} />{[8.5, 13.3, 24, 28.8].map(x => win(x, 22))}<rect x="17.8" y="25" width="4.6" height="8" fill={v('trunk')} /></>,
  pitch: () => field,
  ground: c => <><path d="M4 20c0-7 7-11 16-11s16 4 16 11v5c0 6-7 9-16 9S4 31 4 25z" fill={v('wall')} /><ellipse cx="20" cy="20" rx="16" ry="10.5" fill={c} /><ellipse cx="20" cy="20.5" rx="10.5" ry="6.3" fill={v('stone')} /><path d="M12 22.5 14 17.5h12l2 5z" fill={v('pitch')} /><path d="M20 17.5v5" stroke={v('lane')} strokeWidth={0.9} /><path d="M7 14V4M33 14V4" strokeWidth={1.8} /><rect x="4" y="2.5" width="6" height="3.4" fill={v('foam')} /><rect x="30" y="2.5" width="6" height="3.4" fill={v('foam')} /></>,
  hall: c => <><path d="M5 33V19C9 9 31 9 35 19v14z" fill={v('wall')} /><path d="M5 19C9 9 31 9 35 19z" fill={v('roof-slate')} /><circle cx="20" cy="26" r="4.6" fill={c} /><path d="M15.4 26h9.2M20 21.4v9.2" strokeWidth={0.9} /></>,
  'club-store': c => shirt(c, v('lane')), 'fanlife-store': c => <>{shirt(v('stone'), c)}<path d="M20 28.5c-4-3-5.2-5-3.7-6.7 1.2-1.3 3-.8 3.7.7.7-1.5 2.5-2 3.7-.7 1.5 1.7.300 3.7-3.7 6.7z" fill={c} /></>,
  workshop: () => <><rect x="7" y="16" width="26" height="17" fill={v('brick')} /><path d="M7 16l6.5-5v5l6.5-5v5l6.5-5v5L33 11v5z" fill={v('roof-slate')} /><rect x="13" y="22" width="14" height="11" fill={v('dark')} /><path d="M13 25h14M13 28h14" stroke={v('mass')} strokeWidth={0.9} /></>,
  ticket: c => <><path d="M5 14h30v4.5a2.5 2.5 0 0 0 0 5V28H5v-4.5a2.5 2.5 0 0 0 0-5z" fill={v('lane')} /><path d="M5 14h30v3.4H5z" fill={c} /><path d="M26 14v14" strokeDasharray="1.5 2" /><path d="M10 21h11M10 24.5h7" strokeWidth={1.1} /></>,
  office: () => block(18, 25, 'glass', 3, 4), business: () => block(22, 20, 'wall-blue', 3, 3),
  media: c => <><path d="M20 12 14 33M20 12l6 21M16 26h8M17.6 20h4.8" fill="none" strokeWidth={1.8} /><circle cx="20" cy="10" r="2.6" fill={c} /><path d="M13.5 5a9 9 0 0 0 0 10M26.5 5a9 9 0 0 1 0 10" fill="none" /></>,
  station: () => <><rect x="8" y="6" width="24" height="22" rx="5" fill={v('river')} /><rect x="11" y="10" width="18" height="8" fill={v('window')} /><circle cx="13.5" cy="23" r="1.9" fill={v('lit')} /><circle cx="26.5" cy="23" r="1.9" fill={v('lit')} /><path d="M12 34l3-6M28 34l-3-6M10 34h20" strokeWidth={1.8} /></>,
  bus: () => bus, training: c => <>{field}<path d="M14 25l2.2-6 2.2 6zM22 25l2.2-6 2.2 6z" fill={c} strokeWidth={1} /></>,
  park: () => <><rect x="18" y="22" width="4" height="11" fill={v('trunk')} /><circle cx="20" cy="15" r="10" fill={v('tree')} stroke={v('ink')} /><circle cx="17" cy="12.5" r="4.6" fill={v('tree-light')} stroke="none" /><path d="M8 33h24" /></>,
}
const idOf = (id: string) => id.replace(/_/g, '-').replace(/^bus-\d+$/, 'bus')

export function MapMark({id, club, size}: {id: string; club: string; size: number}) {
  const art = ART[idOf(id)]
  return <span className={css.mark}>{art ? <svg width={size} height={size} viewBox="0 0 40 40" fill="none" {...INK} aria-hidden="true">{art(club)}</svg> : <MapGlyph id={id} size={Math.round(size * 0.7)} />}</span>
}
export const hasMark = (id: string) => idOf(id) in ART
