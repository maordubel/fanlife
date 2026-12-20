/** Optional on-foot trials. A landmark sounds once per approach, even if the player doubles back. */
export function approachBand(distance: number): number {
  return distance <= 12 ? 2 : distance <= 45 ? 1 : 0
}

export function approachCue(id: string, band: number) {
  const close = band === 2
  switch (id) {
    case 'ground': return {sound: close ? 'roar' as const : 'build' as const, title: 'Follow the noise', hint: close ? 'Find the gate by the crowd' : 'The stand is getting louder'}
    case 'kiosk': return {sound: 'objective' as const, title: 'The corner kiosk', hint: close ? 'Step up to the counter' : 'Look for the shopfront'}
    case 'pitch': return {sound: 'objective' as const, title: 'Next goal wins', hint: close ? 'Reach the touchline' : 'Look for the street pitch'}
    default: return null
  }
}
