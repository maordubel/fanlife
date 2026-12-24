/**
 * LIFE · the hood — HIS CLOTH, ONCE: what he designed in the workshop (`studio.ts`), painted by the one painter
 * (`studioDraw.ts`), for everything that shows it: the floor he rolls it on, the banner, the mosaic, the leaflets. The
 * host paints it when an act opens; the renderer only looks here. Nothing here: the end has a cloth of its own.
 */
export type DisplayArt = {/** as he drew it */ clean: HTMLCanvasElement | null; /** as it came out of the paint, with its bare places and its prints */ worn: HTMLCanvasElement | null; /** the undyed cloth, and what a shoe leaves */ raw: string; ink: string; v: number}
export const displayArt: DisplayArt = {clean: null, worn: null, raw: '#e6dfd0', ink: '#23272d', v: 0}
export const showDisplay = (x: Partial<Omit<DisplayArt, 'v'>>): void => { Object.assign(displayArt, x); displayArt.v++ }
/** the workshop's own two pots, beside the club's (`potsOf`) */
export const POT_WHITE = '#f4f1e8', POT_BLACK = '#16181c'
