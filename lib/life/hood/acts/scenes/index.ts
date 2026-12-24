/**
 * LIFE · the hood — THE CLOSE-UP SCENES (round 4): every act whose verb is a hand on an object is drawn here as a
 * close-up of the real thing (the radio, the rotary phone, the packet and the album, the coins on the sill, the shirts
 * under the loupe …), over the same state and the same hit areas as the act's engine, so its rules, flags and
 * determinism are untouched. An act without a scene here keeps its own drawing (`registry.ts` / `ActCard`).
 * Scenes are portrait (4:5): the hands and the object fill a phone.
 * The story's own mini-games (`street-football.ts`, `shirt-memory.ts`, `bus-fare.ts`, ids in `../mini-ids.ts`) live in this
 * folder too but register themselves as whole acts (`registry.ts`, imported by `acts.ts`) and draw their own portrait
 * scene, so they are not in the table below. A variant of the final script (`variants.ts`) is drawn by its own hand, on
 * the picture its act has here.
 */
import type {ActState} from '../acts'
import {variantOf, type Fx, type Ink} from '../registry'
import type {G} from './paint'
import {radioScene} from './radio'
import {phoneScene} from './phone'
import {coinsScene} from './coins'
import {packetScene, swapScene} from './album'
import {huntScene, kitScene, spotScene} from './stall'
import {drawerScene, pocketScene} from './home'
import {deskScene, fanzineScene, printScene, yesScene} from './desk'
import {cameraScene} from './camera'
import {drumScene, findScene, ledgerScene, lostScene, paceScene, runScene, stepsScene, witnessScene} from './crowds'
import {comboScene, encoreScene, micScene, trialsScene} from './plays'
import {crestScene, cratesScene, cuffsScene, exhibitScene, giveScene, mosaicScene, rebuildScene, scarfScene, shiftScene, signScene} from './tables'

export type Scene = {
  /** width over height of the playfield */
  aspect: number
  draw(g: G, W: number, H: number, s: ActState, ink: Ink, now: number, fx: Fx): void
}
/** the scenes' canvas, in pixels (the engine's coordinates are 0..1 across it) */
export const SCENE_PX = {w: 720, h: 900} as const
const SCENES: Record<string, Scene> = {
  'radio-dial': radioScene,
  'phone-call': phoneScene,
  'coin-count': coinsScene,
  'packet-open': packetScene,
  'sticker-triangle': swapScene,
  'spot-the-shirt': spotScene,
  'kit-detective': kitScene,
  'programme-hunt': huntScene,
  'drawer-pull': drawerScene,
  'pocket-check': pocketScene,
  'three-yeses': yesScene,
  'ticket-desk': deskScene,
  'fanzine-deadline': fanzineScene,
  'print-room': printScene,
  'one-exposure': cameraScene,
  'find-my-people': findScene, 'four-sightlines': stepsScene, 'who-was-there': witnessScene, 'lost-child': lostScene, 'leaflet-ledger': ledgerScene,
  'platform-run': runScene, 'concourse-walk': runScene, 'dads-pace': paceScene, 'drum-tempo': drumScene,
  'dust-trials': trialsScene, 'combo-two': comboScene, 'touchline-mic': micScene, 'encore-beat': encoreScene,
  'chalk-goal': rebuildScene, 'cup-table': rebuildScene, 'late-shift': shiftScene, 'tifo-mosaic': mosaicScene, 'lost-scarf': scarfScene, 'crate-shift': cratesScene,
  'cuff-roll': cuffsScene, 'keepsake-give': giveScene, 'guarantee-sign': signScene, 'crest-kit': crestScene, exhibition: exhibitScene,
}
/** the same picture, for the scenes of the script that play this act by rules of their own */
for (const sc of new Set(Object.values(SCENES))) { const base = sc.draw.bind(sc); sc.draw = (g, W, H, s, ink, now, fx) => { const own = variantOf(s); if (own) own.draw(g, W, H, s as never, ink, now, fx); else base(g, W, H, s, ink, now, fx) } }
export const sceneOf = (act: string): Scene | null => SCENES[act] ?? null
export const SCENE_ACTS = (): string[] => Object.keys(SCENES)
