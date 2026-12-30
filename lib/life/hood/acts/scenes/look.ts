/**
 * LIFE · the hood — THE CLOSE-UP LOOK: the palette of the hands acts' scenes (round 4). A look file, so the colours are
 * hex strings here and nowhere else (the palette guard, `tests/life-guards.test.ts`). Real things of the era under one
 * warm lamp: wood, bakelite, brass, enamel, paper, foil, coins, skin. Every warm hue sits at 34° or below (amber, never
 * yellow: `lib/isYellow.ts` starts at 38°), so a scene is safe on Hapoel Tel Aviv's screens; the club's own colour and
 * the game's accent come from the card's tokens (`Ink`), never from here.
 */
export const LOOK = {
  night: '#0c1119', room: '#17110d', roomLit: '#2a1d14',
  /* (the walnut of the table in his living room, and the slabs of his own pavement: 30.12.2026) */ wood: '#74503a', woodDark: '#3c281c', woodLight: '#9a7052', woodGrain: '#4e3424',
  table: '#4a3424', tableLit: '#7a5638', cloth: '#26384a', clothLit: '#3a5470',
  bakelite: '#2a1913', bakeliteHi: '#5e3a2a', enamel: '#7d2318', enamelHi: '#b8402c', enamelDark: '#4a120b',
  brass: '#a8703f', brassHi: '#e0aa7c', brassDark: '#5c3a1e',
  chrome: '#c8ccd2', chromeDark: '#5d636c', chromeHi: '#f4f6f8',
  paper: '#efe5d3', paperShade: '#cdbfa8', paperDark: '#9c8f7a', inkDark: '#1f1b18', inkBlue: '#24406e', stampRed: '#b3321f',
  glow: '#ff8a3d', glowSoft: '#ffb27f', glowDeep: '#c4521c', dialFace: '#3a1d0e',
  copper: '#b4623a', copperHi: '#e39a72', orange: '#d8742c', silver: '#bfc3c8', silverHi: '#eef0f2', washer: '#8d949c',
  foil: '#8e99a8', foilHi: '#e4e9ef', foilDark: '#4c5562',
  skin: '#d39a70', skinShade: '#a8724e', skinHi: '#efc3a0', nail: '#e9c7b4',
  fabric: '#c9cfd8', fabricShade: '#8f98a6', denim: '#2f4566', wool: '#7a2a22', leather: '#5a3420',
  glass: '#9fb6c7', shadow: '#000000', white: '#ffffff', felt: '#1f3b2e', feltLit: '#2d5240',
  film: '#0a0a0b', lens: '#1c2430', crowdA: '#3b4a5e', crowdB: '#5a4a44', crowdC: '#6d5a4c', sky: '#8fa8c4',
  concrete: '#83888d', concreteHi: '#b4b8ba', concreteDark: '#3f454c', grass: '#3e6a3a', grassHi: '#5d8a4b', grassDark: '#24452a', dust: '#a06f4c', dustHi: '#c39673', dustDark: '#64432e',
  slab: '#a89d91', slabDark: '#7a7067', slabHi: '#c9c0b6', street: '#3a4048', streetHi: '#5a626c', steel: '#7f8890', steelHi: '#d4d9dd', steelDark: '#3c434b', led: '#ff7a4d',
  coat1: '#5c6675', coat2: '#8c8378', coat3: '#46525a', coat4: '#7d6a5d', coat5: '#a3a9ad', coat6: '#5b5f4d',
} as const
export type LookKey = keyof typeof LOOK

/** the colour of cloth: Hapoel's shirts and scarves are its crimson, the red of the kit the street dresses him in. Print red (the skin's) on wool and cotton came out burnt orange */
export const clothOf = (hot: string, hapoel: boolean): string => (hapoel ? '#c01a27' : hot)
