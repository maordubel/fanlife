import {hoodWord as w} from './words'

/** Optional on-foot trials. A landmark sounds once per approach, even if the player doubles back. */
export function approachBand(distance: number): number {
  return distance <= 12 ? 2 : distance <= 45 ? 1 : 0
}

export function approachCue(id: string, band: number) {
  const close = band === 2
  switch (id) {
    case 'ground': return {sound: close ? 'roar' as const : 'build' as const, title: w('hood.approach.ground'), hint: w(close ? 'hood.approach.ground.near' : 'hood.approach.ground.far')}
    case 'kiosk': return {sound: 'objective' as const, title: w('hood.approach.kiosk'), hint: w(close ? 'hood.approach.kiosk.near' : 'hood.approach.kiosk.far')}
    case 'pitch': return {sound: 'objective' as const, title: w('hood.approach.pitch'), hint: w(close ? 'hood.approach.pitch.near' : 'hood.approach.pitch.far')}
    default: return null
  }
}
