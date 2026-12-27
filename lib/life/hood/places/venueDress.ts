/**
 * LIFE · how a neighbourhood room is lived in (rule life-full-spaces, 23.12.2026: the rooms were seen on phone frames and
 * were bare walls round the story's few props). What stands here is dressing: it adds no spot and says nothing. Each piece
 * is a CC0 one of `rush-render/look/props.ts`, against a wall or clear of the ways, and solid where a body would meet it.
 * Pure: numbers only, in the room's own metres (`u` from its left wall, `v` from the street side).
 */
import type {Rect} from './lens'

/** which wall it belongs to, so which way it looks: back, left, right, front; `m` = the middle of the room, looking at the street */
export type Side = 'b' | 'l' | 'r' | 'f' | 'm'
export type Dress = {
  prop: string; u: number; v: number; side: Side
  /** across, front to back, high */ w?: number; d?: number; h?: number
  /** above the floor */ y?: number
  turn?: number; tint?: string; tintK?: number
  /** goes with its wall when the wall is lowered for the lens */ hung?: boolean
  /** its footprint is solid: [across, deep] */ solid?: [number, number]
}
const on = (prop: string, u: number, v: number, side: Side, o: Omit<Dress, 'prop' | 'u' | 'v' | 'side'> = {}): Dress => ({prop, u, v, side, ...o})
const pic = (prop: string, u: number, v: number, side: Side, y = 1.4, h = 0.5): Dress => on(prop, u, v, side, {y, h, hung: true})

export const VENUE_DRESS: Readonly<Record<string, readonly Dress[]>> = {
  'cafe/Common room': [
    on('pub-table', 6.1, 1.5, 'm', {w: 0.9, h: 0.76, solid: [0.8, 0.8]}), on('chair-blue', 5.35, 1.5, 'l', {h: 0.92, turn: 0.2, tint: '#7a3b30', tintK: 0.5}), on('chair-blue', 6.1, 0.62, 'f', {h: 0.92, turn: -0.15, tint: '#7a3b30', tintK: 0.5}),
    on('tea-set', 6.1, 1.5, 'm', {y: 0.78, w: 0.32}), on('metal-stool', 6.55, 3.55, 'b', {h: 0.72, solid: [0.36, 0.36]}),
    on('drawers', 0.34, 3.95, 'l', {w: 0.9, d: 0.48, h: 0.85, solid: [0.95, 0.5]}), on('cassette-player', 0.36, 3.95, 'l', {y: 0.86, w: 0.34}),
    pic('frame-hanging', 0.05, 1.3, 'l'), pic('frame-fancy', 0.05, 2.1, 'l', 1.45, 0.42), pic('frame-hanging', 0.05, 2.9, 'l'), pic('dartboard', 6.95, 2.4, 'r', 1.45, 0.46), pic('wall-shelf', 6.93, 1.1, 'r', 1.55, 0.3),
    on('ceiling-fan', 3.5, 2.6, 'm', {y: 2.72, w: 1.1, hung: true}), on('crate-wood', 0.4, 0.5, 'l', {h: 0.36, solid: [0.5, 0.5]}), on('plant', 0.42, 0.5, 'l', {y: 0.36, h: 0.8}),
  ],
  'workshop/Craft room': [
    on('steel-shelves', 0.3, 1.5, 'l', {w: 1.2, d: 0.42, h: 1.9, solid: [1.25, 0.46]}), on('ladder', 7.72, 2.2, 'r', {h: 2.1, solid: [0.7, 0.4]}), on('toolbox', 7.62, 3.3, 'r', {w: 0.46}), on('wooden-stool', 3.35, 2.45, 'm', {h: 0.6, solid: [0.34, 0.34]}),
    on('crate-wood', 5.05, 5.6, 'b', {h: 0.42, solid: [0.6, 0.5]}), on('crate-wood-2', 5.1, 5.62, 'b', {y: 0.42, h: 0.36, turn: 0.2}), on('boombox', 0.32, 2.75, 'l', {y: 0.78, w: 0.46}), on('side-table', 0.34, 2.75, 'l', {w: 0.6, h: 0.76, solid: [0.62, 0.5]}),
    on('broom', 7.85, 4.3, 'r', {h: 1.35}), on('basket-wicker', 1.4, 5.5, 'b', {w: 0.55, solid: [0.55, 0.5]}), on('metal-stool', 0.9, 0.45, 'm', {h: 0.62, solid: [0.34, 0.34]}), on('watering-can', 7.6, 0.7, 'r', {h: 0.34}),
    pic('frame-hanging', 7.95, 1.1, 'r'), pic('caged-lamp', 4, 5.95, 'b', 2.1, 0.3), pic('wall-shelf', 2.4, 5.92, 'b', 1.6, 0.34),
  ],
  'ticket/Ticket window': [
    on('bench', 0.24, 1.9, 'l', {w: 1.1, d: 0.34, h: 0.6, solid: [1.1, 0.34]}), on('extinguisher', 3.86, 2.3, 'r', {y: 0.75, h: 0.5, hung: true}), on('trash-can', 3.72, 0.55, 'r', {h: 0.52, solid: [0.34, 0.34]}),
    pic('frame-hanging', 0.05, 1.9, 'l', 1.45, 0.52), pic('frame-hanging', 3.95, 1.35, 'r', 1.45, 0.52), on('fluorescent', 2, 1.5, 'm', {y: 3.02, w: 1.2, hung: true}),
  ],
  'office/Meeting room': [
    on('bookshelf', 0.26, 2.3, 'l', {w: 1.0, d: 0.36, h: 1.9, solid: [1.05, 0.4]}), on('vitrine', 5.68, 3.1, 'r', {w: 1.1, d: 0.45, h: 1.8, solid: [1.15, 0.5]}), on('cabinet-painted', 0.32, 0.95, 'l', {w: 0.9, d: 0.45, h: 0.95, solid: [0.9, 0.5]}),
    on('desk-lamp', 2.1, 4.42, 'b', {y: 0.78, h: 0.42}), on('binder', 0.34, 0.8, 'l', {y: 0.96, w: 0.36}), on('vase', 0.34, 1.15, 'l', {y: 0.96, h: 0.28}),
    pic('frame-fancy', 5.95, 0.9, 'r', 1.45, 0.5), pic('frame-hanging', 2.6, 4.95, 'b', 1.5, 0.5), pic('frame-hanging', 1.3, 4.95, 'b', 1.5, 0.5), pic('clock', 3.4, 4.95, 'b', 2.0, 0.34), on('hanging-lamp', 3, 2.4, 'm', {y: 2.35, h: 0.75, hung: true}),
  ],
  'media/Press desk': [
    on('steel-shelves', 0.3, 1.45, 'l', {w: 1.2, d: 0.42, h: 1.9, solid: [1.25, 0.46]}), on('bookshelf', 4.72, 1.7, 'r', {w: 1.0, d: 0.36, h: 1.85, solid: [1.05, 0.4]}), on('trash-can', 4.7, 3.55, 'r', {h: 0.44, solid: [0.3, 0.3]}),
    on('desk-lamp', 2.15, 3.55, 'b', {y: 0.78, h: 0.42}), on('binder', 0.95, 3.6, 'b', {y: 0.78, w: 0.36}), on('box', 4.6, 0.62, 'r', {h: 0.36, solid: [0.45, 0.45]}), on('box', 4.6, 0.62, 'r', {y: 0.36, h: 0.3, turn: 0.3}),
    pic('frame-hanging', 0.05, 2.75, 'l'), pic('aircon', 2.2, 3.9, 'b', 2.45, 0.3), on('fluorescent', 2.5, 1.9, 'm', {y: 3.02, w: 1.2, hung: true}),
  ],
  'station/Waiting hall': [
    on('bench', 3.0, 2.9, 'm', {w: 1.6, h: 0.62, solid: [1.6, 0.5]}), on('bench', 6.6, 2.9, 'm', {w: 1.6, h: 0.62, solid: [1.6, 0.5]}), on('suitcase', 4.15, 2.95, 'm', {h: 0.5, turn: 0.4, solid: [0.5, 0.35]}), on('trash-can', 0.4, 3.1, 'l', {h: 0.55, solid: [0.36, 0.36]}),
    on('a-board', 6.3, 0.9, 'f', {h: 0.95, solid: [0.6, 0.5]}), on('planter-2', 9.5, 5.4, 'b', {w: 0.6, solid: [0.7, 0.7]}), on('planter-2', 0.5, 0.6, 'l', {w: 0.6, solid: [0.7, 0.7]}), on('suitcase', 9.4, 1.0, 'r', {h: 0.55, solid: [0.5, 0.35]}),
    pic('clock', 5, 5.95, 'b', 2.35, 0.5), pic('extinguisher', 9.9, 4.4, 'r', 0.75, 0.5), pic('frame-hanging', 0.05, 1.6, 'l', 1.4, 0.7), pic('frame-hanging', 9.95, 2.4, 'r', 1.4, 0.7), pic('frame-hanging', 7.9, 5.95, 'b', 1.4, 0.7), pic('security-camera', 9.8, 5.9, 'b', 2.6, 0.25),
    on('fluorescent', 2.8, 3, 'm', {y: 3.02, w: 1.3, hung: true}), on('fluorescent', 7.2, 3, 'm', {y: 3.02, w: 1.3, hung: true}),
  ],
  'adult_home/Family room': [
    on('dining-chair', 0.85, 2.35, 'f', {h: 0.95, solid: [0.42, 0.42]}), on('wall-shelf', 0.07, 3.9, 'l', {y: 1.6, h: 0.3, hung: true}), on('ottoman', 2.05, 1.25, 'm', {w: 0.55, solid: [0.55, 0.45], tint: '#7c4a3a', tintK: 0.35}),
    on('tv-wood', 5.62, 1.2, 'r', {w: 0.95, h: 0.8, solid: [1.0, 0.5]}), on('bookshelf', 0.26, 1.1, 'l', {w: 1.0, d: 0.36, h: 1.85, solid: [1.05, 0.4]}), on('coffee-table', 3.1, 2.2, 'm', {w: 0.8, d: 0.45, h: 0.42, solid: [0.8, 0.45], tint: '#86604c', tintK: 1}), on('tea-set', 3.1, 2.2, 'm', {y: 0.43, w: 0.34}),
    on('armchair', 4.35, 0.75, 'f', {w: 0.85, solid: [0.85, 0.8], tint: '#7c4a3a', tintK: 0.4}), on('plant', 0.45, 4.55, 'b', {h: 1.2, solid: [0.4, 0.4]}), on('vase', 5.6, 1.4, 'r', {y: 0.8, h: 0.3}),
    pic('frame-fancy', 5.95, 2.5, 'r', 1.45, 0.5), pic('frame-hanging', 0.05, 2.6, 'l', 1.45, 0.45), pic('clock', 5.95, 1.2, 'r', 1.95, 0.32), on('ceiling-lamp', 3, 2.5, 'm', {y: 2.75, h: 0.4, hung: true}),
  ],
  'business/Shop floor': [
    on('a-board', 1.15, 0.75, 'f', {h: 0.95, solid: [0.6, 0.5]}), on('crate-wood', 3.35, 5.62, 'b', {h: 0.42, solid: [0.6, 0.5]}), on('crate-wood-2', 3.38, 5.62, 'b', {y: 0.42, h: 0.36, turn: 0.25}),
    on('stationery', 5.75, 3.85, 'b', {y: 1.05, h: 0.2}), on('folding-stool', 5.05, 5.72, 'b', {h: 0.45, solid: [0.36, 0.36]}), pic('wall-shelf', 6.2, 5.92, 'b', 1.75, 0.34), pic('wall-shelf', 7.93, 3.6, 'r', 1.6, 0.34), pic('postcards', 0.05, 4.6, 'l', 1.4, 0.55), on('planter-2', 0.45, 0.75, 'l', {w: 0.55, solid: [0.6, 0.6]}),
    on('display-shelves', 0.32, 1.7, 'l', {w: 1.3, d: 0.45, h: 1.8, solid: [1.35, 0.5]}), on('display-shelves', 0.32, 3.3, 'l', {w: 1.3, d: 0.45, h: 1.8, solid: [1.35, 0.5]}), on('steel-shelves', 7.68, 1.6, 'r', {w: 1.3, d: 0.45, h: 1.9, solid: [1.35, 0.5]}),
    on('low-table', 3.0, 2.6, 'm', {w: 1.1, h: 0.5, solid: [1.1, 0.7]}), on('bowl-wood', 3.0, 2.6, 'm', {y: 0.5, w: 0.34}), on('box', 7.55, 5.4, 'b', {h: 0.4, solid: [0.5, 0.5]}), on('box', 7.55, 5.4, 'b', {y: 0.4, h: 0.32, turn: 0.4}),
    on('mirror', 7.75, 2.75, 'r', {h: 1.5, solid: [0.5, 0.3]}), on('cabinet-painted', 4.25, 5.68, 'b', {w: 1.1, d: 0.45, h: 1.75, solid: [1.15, 0.5]}), pic('frame-hanging', 5.32, 5.95, 'b', 1.5, 0.5), pic('clock', 7.95, 4.6, 'r', 2.0, 0.34), on('fluorescent', 2.6, 3, 'm', {y: 3.02, w: 1.3, hung: true}), on('fluorescent', 5.6, 3, 'm', {y: 3.02, w: 1.3, hung: true}),
  ],
  'training/Dressing room': [
    on('bench', 3.7, 2.2, 'm', {w: 1.2, h: 0.6, solid: [1.2, 0.4]}), on('trash-can', 0.35, 0.5, 'l', {h: 0.5, solid: [0.34, 0.34]}), on('ball', 5.7, 0.6, 'm', {w: 0.22}), on('ball', 5.95, 0.8, 'm', {w: 0.22}), on('ball', 5.95, 0.5, 'm', {w: 0.22}),
    on('metal-stool', 6.5, 1.0, 'r', {h: 0.5, solid: [0.34, 0.34]}), pic('clock', 6.95, 2.2, 'r', 2.0, 0.34), pic('extinguisher', 0.1, 1.0, 'l', 0.75, 0.5), pic('fire-alarm', 6.95, 3.2, 'r', 1.7, 0.22), on('fluorescent', 2, 2.5, 'm', {y: 3.02, w: 1.3, hung: true}), on('fluorescent', 5, 2.5, 'm', {y: 3.02, w: 1.3, hung: true}),
  ],
  'flat_cheap/The room': [
    on('trash-can', 2.95, 4.1, 'b', {h: 0.44, solid: [0.3, 0.3]}),
    on('low-table', 2.5, 1.9, 'm', {w: 0.7, h: 0.36, solid: [0.7, 0.45]}), on('bowl-wood', 2.5, 1.9, 'm', {y: 0.37, w: 0.26}), on('crate-wood', 4.4, 0.55, 'r', {h: 0.42, solid: [0.55, 0.5]}), on('boombox', 4.4, 0.55, 'r', {y: 0.42, w: 0.46}), on('suitcase', 0.4, 0.6, 'l', {h: 0.5, solid: [0.35, 0.5]}),
    pic('postcards', 0.05, 1.3, 'l', 1.4, 0.45), pic('wall-shelf', 4.73, 2.0, 'r', 1.55, 0.3), on('hanging-lamp', 2.4, 2.2, 'm', {y: 2.4, h: 0.7, hung: true}),
  ],
  'tattoo/Tattoo room': [
    on('metal-stool', 3.95, 3.55, 'm', {h: 0.5, solid: [0.34, 0.34]}), on('desk-lamp', 5.05, 3.55, 'b', {y: 0.78, h: 0.42}), on('steel-shelves', 5.5, 2.1, 'r', {w: 1.1, d: 0.42, h: 1.9, solid: [1.15, 0.46]}), on('cabinet-painted', 0.32, 3.3, 'l', {w: 0.95, d: 0.45, h: 0.95, solid: [0.95, 0.5], tint: '#26292e', tintK: 0.6}),
    on('boombox', 0.32, 3.45, 'l', {y: 0.96, w: 0.44}), on('bench', 0.28, 1.5, 'l', {w: 1.3, d: 0.38, h: 0.6, solid: [1.3, 0.38]}), on('mirror', 5.6, 4.5, 'r', {h: 1.5, solid: [0.5, 0.3]}), on('trash-can', 1.95, 4.68, 'b', {h: 0.44, solid: [0.3, 0.3]}), on('plant', 0.4, 0.5, 'l', {h: 1.0, solid: [0.4, 0.4]}),
    pic('frame-fancy', 0.05, 1.5, 'l', 1.5, 0.5), pic('frame-hanging', 0.05, 2.4, 'l', 1.45, 0.45), pic('frame-hanging', 5.75, 2.9, 'r', 1.5, 0.45), on('hanging-lamp', 2.9, 3.1, 'm', {y: 2.35, h: 0.75, hung: true}),
  ],
  'flat_average/Living room': [
    pic('wall-shelf', 4.25, 4.52, 'b', 1.6, 0.32), pic('postcards', 0.05, 0.95, 'l', 1.95, 0.4),
    on('tv-wood', 5.02, 1.0, 'r', {w: 0.9, h: 0.8, solid: [0.95, 0.5]}), on('coffee-table', 2.5, 1.9, 'm', {w: 0.75, d: 0.45, h: 0.42, solid: [0.75, 0.45], tint: '#86604c', tintK: 1}), on('bookshelf', 0.26, 0.95, 'l', {w: 0.95, d: 0.36, h: 1.8, solid: [1.0, 0.4]}), on('armchair', 3.9, 0.7, 'f', {w: 0.8, solid: [0.8, 0.8], tint: '#4a6272', tintK: 0.4}),
    on('plant', 5.12, 2.85, 'r', {h: 1.1, solid: [0.4, 0.4]}), on('vase', 2.5, 1.9, 'm', {y: 0.42, h: 0.24}), pic('frame-fancy', 5.35, 2.2, 'r', 1.45, 0.45), pic('frame-hanging', 0.05, 2.0, 'l', 1.45, 0.45), on('ceiling-lamp', 2.7, 2.3, 'm', {y: 2.75, h: 0.4, hung: true}),
  ],
  'flat_average/Bedroom': [pic('wall-shelf', 0.07, 1.0, 'l', 1.6, 0.3), on('box', 3.85, 1.7, 'r', {h: 0.3, solid: [0.4, 0.36]}), on('nightstand', 3.32, 3.45, 'b', {w: 0.5, h: 0.55, solid: [0.5, 0.45]}), on('alarm-clock', 3.32, 3.45, 'b', {y: 0.55, h: 0.14}), on('drawers', 3.85, 0.9, 'r', {w: 0.9, d: 0.48, h: 0.85, solid: [0.9, 0.5]}), pic('mirror', 4.15, 1.0, 'r', 1.0, 0.8), on('hanging-lamp', 2.1, 1.9, 'm', {y: 2.4, h: 0.7, hung: true})],
  'flat_luxury/Living room': [
    on('nightstand-classic', 2.72, 4.88, 'b', {w: 0.46, h: 0.56, solid: [0.46, 0.42]}), on('desk-lamp', 2.72, 4.88, 'b', {y: 0.56, h: 0.42}), on('lounge-chair', 1.45, 0.7, 'f', {w: 0.8, solid: [0.8, 0.8]}), on('planter', 6.6, 4.75, 'b', {w: 0.5, solid: [0.55, 0.55]}), on('mirror', 6.8, 3.65, 'r', {h: 1.6, solid: [0.5, 0.3]}),
    on('modern-coffee-table', 2.0, 1.9, 'm', {w: 1.0, h: 0.36, solid: [1.0, 0.6]}), on('modern-armchair', 0.65, 1.5, 'l', {w: 0.8, solid: [0.8, 0.8]}), on('vase-tall', 6.65, 3.0, 'r', {h: 0.8, solid: [0.3, 0.3]}), on('plant', 0.42, 0.55, 'l', {h: 1.3, solid: [0.4, 0.4]}), on('shelf-plain', 6.8, 1.0, 'r', {w: 1.1, h: 1.7, solid: [1.1, 0.36]}),
    on('vase-ceramic', 2.0, 1.9, 'm', {y: 0.37, h: 0.24}), pic('frame-fancy', 0.05, 2.6, 'l', 1.4, 0.7), pic('frame-fancy', 6.95, 2.2, 'r', 1.4, 0.7), on('hanging-lamp', 3.5, 2.4, 'm', {y: 2.35, h: 0.75, hung: true}),
  ],
  'flat_luxury/Kitchen': [on('stove', 0.36, 2.9, 'l', {w: 0.6, h: 0.9, solid: [0.62, 0.62]}), on('microwave', 4.25, 0.6, 'r', {y: 0.9, w: 0.48}), on('cabinet-painted', 4.28, 0.6, 'r', {w: 0.9, d: 0.48, h: 0.9, solid: [0.95, 0.5], tint: '#d8d4cc', tintK: 0.7}), pic('wall-shelf', 0.07, 1.6, 'l', 1.6, 0.3), on('hanging-lamp', 2.3, 1.9, 'm', {y: 2.4, h: 0.7, hung: true})],
  'flat_luxury/Bedroom': [on('nightstand-classic', 1.1, 3.9, 'b', {w: 0.5, h: 0.6, solid: [0.5, 0.45]}), on('desk-lamp', 1.1, 3.9, 'b', {y: 0.6, h: 0.4}), on('ottoman', 2.4, 1.2, 'm', {w: 0.7, solid: [0.7, 0.5]}), on('drawers', 4.45, 0.95, 'r', {w: 1.0, d: 0.5, h: 0.85, solid: [1.0, 0.5]}), pic('frame-fancy', 0.05, 1.4, 'l', 1.45, 0.6), on('ceiling-lamp', 2.4, 2.0, 'm', {y: 2.75, h: 0.4, hung: true})],
}

export type Stood = Dress & {x: number; z: number; face: 'x+' | 'x-' | 'z+' | 'z-'; rect: Rect | null; /** the wall it hangs on: the axis it stands across and where */ wall: {axis: 'x' | 'z'; at: number} | null}

/** what a body can walk to in the room from its way in, past everything solid: a yes or no for each point (0.1 m grid).
 *  The grid is kept between pieces, so each new one marks only its own surroundings: this runs while the street loads. */
const HALF_BODY = 0.42, CELL = 0.1
function walks(room: Rect, solid: readonly Rect[], from: {x: number; z: number}, to: readonly {x: number; z: number}[]) {
  const nx = Math.round((room.x1 - room.x0) / CELL) + 1, nz = Math.round((room.z1 - room.z0) / CELL) + 1
  const mark = (shut: Uint8Array, r: Rect) => {
    const a = Math.max(0, Math.floor((r.x0 - HALF_BODY - room.x0) / CELL)), b = Math.min(nx - 1, Math.ceil((r.x1 + HALF_BODY - room.x0) / CELL))
    const c = Math.max(0, Math.floor((r.z0 - HALF_BODY - room.z0) / CELL)), d = Math.min(nz - 1, Math.ceil((r.z1 + HALF_BODY - room.z0) / CELL))
    for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const x = room.x0 + i * CELL, z = room.z0 + j * CELL
      if (Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1)) < HALF_BODY) shut[j * nx + i] = 1 } }
  const base = new Uint8Array(nx * nz)
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (i < 3 || j < 3 || i >= nx - 3 || j >= nz - 3) base[j * nx + i] = 1
  for (const r of solid) mark(base, r)
  const near = (p: {x: number; z: number}, r: number, hit: (c: number) => boolean): number => { let best = r, at = -1
    const i0 = Math.round((p.x - room.x0) / CELL), j0 = Math.round((p.z - room.z0) / CELL), n = Math.ceil(r / CELL)
    for (let i = Math.max(0, i0 - n); i <= Math.min(nx - 1, i0 + n); i++) for (let j = Math.max(0, j0 - n); j <= Math.min(nz - 1, j0 + n); j++) { const d = Math.hypot(room.x0 + i * CELL - p.x, room.z0 + j * CELL - p.z); if (d < best && hit(j * nx + i)) { best = d; at = j * nx + i } }
    return at }
  const flood = (shut: Uint8Array): boolean[] => {
    const seen = new Uint8Array(nx * nz), queue = new Int32Array(nx * nz), start = near(from, 1, c => !shut[c]); let n = 0
    if (start >= 0) { seen[start] = 1; queue[n++] = start }
    // (the border is always shut, so a step never leaves the grid)
    for (let h = 0; h < n; h++) { const c = queue[h]!; for (const k of [c + 1, c - 1, c + nx, c - nx]) if (!seen[k] && !shut[k]) { seen[k] = 1; queue[n++] = k } }
    return to.map(t => near(t, 0.45, c => !!seen[c]) >= 0) }
  const could = flood(base)
  /** lays the piece if everything he could walk to can still be walked to; says whether it was laid */
  return (r: Rect): boolean => { const next = base.slice(); mark(next, r); const now = flood(next); if (could.some((ok, k) => ok && !now[k])) return false; base.set(next); return true }
}

/** the dressing of one room as it stands on its lot. A solid piece that would stand on one of the story's things, on a
 *  spot where he uses one, in the way in, or between him and anything he could walk to, is left out: the story's own things come first. */
export function dressRoom(key: string, room: Rect, dir: 1 | -1, taken: readonly Rect[], spots: readonly {x: number; z: number}[], ways: readonly Rect[]): Stood[] {
  const near = dir > 0 ? room.z0 : room.z1, out: Stood[] = [], left = new Set<Dress>(), list = VENUE_DRESS[key] ?? []
  const back = dir > 0 ? 'z-' : 'z+', front = dir > 0 ? 'z+' : 'z-'
  // every place he must still reach once the piece stands: the ways out of the room, its middle, the spots he uses
  const inRoom = (p: {x: number; z: number}) => p.x > room.x0 - 0.1 && p.x < room.x1 + 0.1 && p.z > room.z0 - 0.1 && p.z < room.z1 + 0.1
  const doors = ways.map(w => ({x: (w.x0 + w.x1) / 2, z: Math.max(room.z0 + 0.5, Math.min(room.z1 - 0.5, (w.z0 + w.z1) / 2)), of: w})).filter(d => d.of.z1 > room.z0 && d.of.z0 < room.z1)
  const from = [...doors].sort((a, b) => Math.abs(a.z - near) - Math.abs(b.z - near))[0] ?? {x: (room.x0 + room.x1) / 2, z: near + dir * 0.5}
  const goals = [...doors, {x: (room.x0 + room.x1) / 2, z: (room.z0 + room.z1) / 2}, ...spots.filter(inRoom)]
  const lay = walks(room, taken.filter(r => r.x1 > room.x0 && r.x0 < room.x1 && r.z1 > room.z0 && r.z0 < room.z1), from, goals)
  for (const q of list) {
    const x = room.x0 + q.u, z = near + dir * q.v
    const face = q.side === 'l' ? 'x+' : q.side === 'r' ? 'x-' : q.side === 'f' ? front : back
    const across = q.side === 'l' || q.side === 'r', s = q.solid, hx = s ? (across ? s[1] : s[0]) / 2 : 0, hz = s ? (across ? s[0] : s[1]) / 2 : 0
    const rect = s ? {x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz} : null
    // what stands ON a piece that was left out goes with it
    if (!s && q.y && !q.hung && [...left].some(o => Math.hypot(o.u - q.u, o.v - q.v) < 0.35)) continue
    if (rect) {
      const hit = (r: Rect, m = 0) => rect.x0 < r.x1 + m && rect.x1 > r.x0 - m && rect.z0 < r.z1 + m && rect.z1 > r.z0 - m
      if (taken.some(r => hit(r)) || spots.some(p => hit({x0: p.x, x1: p.x, z0: p.z, z1: p.z}, 0.3)) || ways.some(r => hit(r, 0.05))) { left.add(q); continue }
      if (!lay(rect)) { left.add(q); continue }
    }
    const wall = q.hung && q.side !== 'm' ? (across ? {axis: 'x' as const, at: q.side === 'l' ? room.x0 : room.x1} : {axis: 'z' as const, at: near + dir * (q.side === 'f' ? 0 : Math.abs(room.z1 - room.z0))}) : null
    out.push({...q, x, z, face, rect, wall})
  }
  return out
}
