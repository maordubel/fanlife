/**
 * LIFE · the hood — THE CHALKBOARD: a few lines of text the game writes and a board in the city shows (the café's, behind
 * the counter). The picture subscribes when it is built and lets go when it is disposed. No three.js here, so the host
 * can write on it without loading the picture's code.
 */
let lines: readonly string[] = []
const boards = new Set<(l: readonly string[]) => void>()
export const slateLines = (): readonly string[] => lines
export function writeSlate(next: readonly string[]): void {
  if (next.length === lines.length && next.every((l, i) => l === lines[i])) return
  lines = [...next]; boards.forEach(b => b(lines))
}
/** a board that shows it: drawn now, and again whenever it changes; the return value takes it down */
export function onSlate(draw: (l: readonly string[]) => void): () => void { boards.add(draw); if (lines.length) draw(lines); return () => { boards.delete(draw) } }
