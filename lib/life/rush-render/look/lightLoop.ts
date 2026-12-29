/**
 * LIFE · a lamp that gives this spot no light costs nothing (owner, 29.12.2026: on the computer the game never opened, on the
 * phone it fell at the end of the loading).
 *
 * What was measured: the street keeps fourteen small lamps counted at all times (lightKeeper.ts), and three writes every one
 * of them out by hand inside every program, fourteen copies of the whole light sum in each of about 146 programs. Building
 * them is what held a Windows computer for minutes before the opening film, and it is most of what a phone is handed while
 * the street loads. Then every pixel did that sum fourteen times, nearly always for lamps that are off or streets away.
 *
 * Here the lamps are one loop, and a lamp whose light does not reach the pixel is passed over. The sum is the same sum: what
 * is left out is a light of exactly nothing, so not one pixel changes. No lamp of the game casts a shadow map of its own; one
 * that did would need three's way back, because its picture has to be named when the program is built (the test says so).
 */
import * as THREE from 'three'

const FROM = /#pragma unroll_loop_start\s*for \( int i = 0; i < NUM_POINT_LIGHTS; i \+\+ \) \{[\s\S]*?#pragma unroll_loop_end/
export const LOOP = `for ( int lamp = 0; lamp < NUM_POINT_LIGHTS; lamp ++ ) {

		pointLight = pointLights[ lamp ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		if ( directLight.visible ) {

			RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

		}

	}`

/** three's own text with the lamps as one loop; throws when three has changed and this no longer fits it (the test catches it) */
export function asLoop(chunk: string): string {
  if (chunk.includes(LOOP)) return chunk
  if (!FROM.test(chunk)) throw new Error('three writes its lamps another way: look/lightLoop.ts has to be read again')
  return chunk.replace(FROM, LOOP)
}
/** once for the page, before the first program is built */
export function lampsInOneLoop(): void {
  try { THREE.ShaderChunk.lights_fragment_begin = asLoop(THREE.ShaderChunk.lights_fragment_begin) } catch { /* three's own way still draws the same picture */ }
}
