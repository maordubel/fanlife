/** Only these two real districts are released to the private LIFE player. */
export const PILOTS = ['hapoel-tel-aviv', 'panathinaikos'] as const
export function isPilot(id: string): boolean {
  return PILOTS.some(club => club === id)
}
export function gamePath(id: string): string {
  return isPilot(id) ? '/clubs/' + id + '/life?launch=1' : '/life'
}

/** Public access is checked first. Rehearsals use a separate, save-free admin path. */
export function ownerRoute(path: string, launch: string | null, rehearsal: boolean): boolean {
  const p = path.replace(/\/+$/, '')
  if (p === '/life' || p === '/qa/life-world') return true
  // a quarter of Athens on foot is a page of his own life (rule life-athens-map)
  const walk = /^\/clubs\/([^/]+)\/life\/athens$/.exec(p)?.[1]
  if (walk) return isPilot(walk) && walk !== 'hapoel-tel-aviv'
  const club = /^\/clubs\/([^/]+)\/life$/.exec(p)?.[1] ?? /^\/life\/([^/]+)$/.exec(p)?.[1]
  return !!club && isPilot(club) && (launch === '1' || rehearsal)
}
