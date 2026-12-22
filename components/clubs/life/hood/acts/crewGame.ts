/** Extra beats belong to a way, never to the generic room that happens to host it. */
export function extraBeat(mission: string, way: string, act: string) {
  if (way === 'confetti') return 'cut'
  if (mission === 'their-banner' || act === 'raid-slip') return 'raid'
  if (mission === 'the-wall' && way === 'listen') return 'wall'
  if (mission === 'missing-square' && way === 'swap' || act === 'sticker-triangle') return 'swap'
  if (act === 'tifo-mosaic' || act === 'banner-crew' || mission === 'the-end' || mission === 'the-banner') return 'design'
  if (act === 'fanzine-deadline' || act === 'touchline-mic' || way === 'the-fanzine') return 'press'
  if (act === 'terrace-echo' || act === 'drum-tempo' || act === 'encore-beat') return 'beat'
  if (act === 'street-football' || act === 'first-touch' || act === 'penalty-wall') return 'pass'
  if (act === 'keepsake-give' || act === 'drawer-pull') return 'memory'
  return null
}
export type Beat = 'archive' | NonNullable<ReturnType<typeof extraBeat>>
export const motif = 0x6ff6
export const valid = (mask: unknown): mask is number => typeof mask === 'number' && Number.isInteger(mask) && mask > 0 && mask < 65535
export const lit = (mask: number, i: number) => Boolean(mask & (1 << i))
/** Preserve difficulty, including which squares were wrong. Never touch the demo. */
export function fitPlan(state: {plan:boolean[]; now:boolean[]}, mask:number) {
  if (!valid(mask)) return
  state.plan.forEach((v,i) => {
    if (v !== lit(mask,i)) { state.plan[i] = !v; state.now[i] = !state.now[i] }
  })
}
export const papers = [1, 3, 5, 6, 9, 10, 12, 14]
export const album = [7, 11, 4, 7, 9, 5, 10, 2, 4, 3, 10, 8, 6, 1, 9, 12]
export const proof = ['WITNESS','RUMOUR','QUOTE','GUESS','WITNESS','QUOTE']
export const rhythm = [0,2,1,1,0,2]
export const keeps = ['♫','✉','★','⚽','✉','⚽','♫','★']
export function lane(k: Beat, turn:number, tick:number) {
  const pos = Math.floor(tick / 4) + turn * 2
  return k === 'beat' ? rhythm[turn % rhythm.length] : k === 'raid' ? [0,1,2,1][pos % 4] : [1,0,2,0,1,2][pos % 6]
}
export const disputed = (k:Beat) => k === 'raid' || k === 'beat' || k === 'pass'
export function marks(k:Beat, mask:number) {
  return k === 'cut' ? papers.every(i=>lit(mask,i)) && mask === papers.reduce((m,i)=>m|(1<<i),0)
    : k === 'swap' ? album.every((v,i)=>lit(mask,i)===(album.indexOf(v)!==i)) : valid(mask)
}
