/** the game's two faces for a canvas, where a CSS variable cannot be read (the same ones as `--lg-head` and `--lg-body`; rule life-one-type) */
export const HEAD = "'Life Latin Head', 'Weekly Greek Caps', 'Life Hebrew Head', 'Arial Narrow', sans-serif"
/** a canvas does not wait for a face: load each of the poster face's three alphabets with the very words it will paint */
export const loadHead = (words: string) => Promise.all(["'Life Latin Head'", "'Weekly Greek Caps'", "'Life Hebrew Head'"].map(f => document.fonts?.load(`800 60px ${f}`, words).catch(() => null)))
export const BODY = "'Weekly Body', 'Weekly Greek Body', Heebo, system-ui, sans-serif"
