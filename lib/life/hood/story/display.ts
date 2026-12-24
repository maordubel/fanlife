/**
 * LIFE · the hood — WHOSE DISPLAY IT IS (mini-games wave 3; owner, 23.12.2026: "in the display missions he chooses what is
 * on it, and at the end he has pictures to share"). On these ways the cloth is his: before the act opens he stands over it
 * with the pots (`Studio.tsx`), then they paint it (`acts3d/cloth.ts`) or he does, and what came out is what goes up. Any
 * other cloth in the book is somebody else's: it opens at once. Pure.
 */
import {CLOTH_ROLL} from '../acts3d/cloth'
import {MOSAIC_RAISE} from '../acts3d/mosaic'
import type {ActId} from './script/types'

export const HIS_DISPLAY: readonly string[] = ['the-banner/buy-paint', 'ul02-marker/banner', 'ul05-banner/own-design', 'stp-ink-runs/stencil', 'home-two-bars/the-phrase', 'the-end/carry', 'r-ter-s3/carry-it-in']
/** the acts that show his drawing: the renderer is handed it before they open */
export const SHOWS_IT: readonly string[] = [CLOTH_ROLL, MOSAIC_RAISE, 'banner-crew', 'press-night']
/** does he draw before this one? `ultra`: the end asked him for the display of the day (story/ultras.ts) */
export const drawsFirst = (o: {act: ActId; plan: string | null; ultra: string | null; drama: boolean}): boolean =>
  !o.drama && (o.ultra ? o.ultra === 'display' : ['banner-crew', MOSAIC_RAISE].includes(o.act) && HIS_DISPLAY.includes(o.plan ?? ''))
