/**
 * LIFE · THE TWO FACES FOR A CANVAS (rule life-one-type). A CSS variable cannot be read by a canvas, and a canvas does
 * not wait for a font: a letter painted too early is painted for good in the phone's own Arial. So every canvas of the
 * game (the close-ups, the signs in the street, the boards, the shared pictures) takes its lettering from here, and the
 * picture is built after `facesReady()`. Held by `tests/life-one-type.test.ts`: no other file names a face.
 */
/** the poster face (`--lg-head`): headlines, numbers, shop signs, scoreboards, coins */
export const HEAD = "'Life Latin Head', 'Weekly Greek Caps', 'Life Hebrew Head', 'Arial Narrow', sans-serif"
/** what is read (`--lg-body`): small print on a paper, a line under a headline */
export const BODY = "'Weekly Body', 'Weekly Greek Body', Heebo, system-ui, sans-serif"
/**
 * The canvas font strings. The poster face is asked for at 500 and never heavier: each alphabet has one cut (the Greek
 * one is declared 400), and a canvas answers a heavier wish with a smeared, faked bold (`font-synthesis` cannot stop it there).
 */
export const headFont = (px: number, face: string = HEAD): string => `500 ${+px.toFixed(2)}px ${face}`
export const bodyFont = (px: number, weight: 500 | 700 = 700): string => `${weight} ${+px.toFixed(2)}px ${BODY}`

const ALPHABETS = 'ABGabg019&? ΑΒΓΩαβγω אבגדש'
/** a canvas does not wait for a face: load each of the poster face's three alphabets with the very words it will paint */
export const loadHead = (words: string) => Promise.all(["'Life Latin Head'", "'Weekly Greek Caps'", "'Life Hebrew Head'"].map(f => document.fonts?.load(`800 60px ${f}`, words).catch(() => null)))
let ready: Promise<void> | null = null
/** both faces in all three alphabets, once a visit. Never longer than `max` ms: a street does not wait for a letter. */
export function facesReady(max = 1500): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return Promise.resolve()
  return (ready ??= Promise.race([
    Promise.all([loadHead(ALPHABETS), ...["'Weekly Body'", "'Weekly Greek Body'", 'Heebo'].map(f => document.fonts.load(`700 20px ${f}`, ALPHABETS).catch(() => null))]).then(() => undefined),
    new Promise<void>(r => setTimeout(r, max)),
  ]))
}
