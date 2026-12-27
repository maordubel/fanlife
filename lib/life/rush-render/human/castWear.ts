import type {CastId} from './kit'
import type {Unit} from './face'

/**
 * Who each person of the cast book is to look at (castBook.ts): his body, his height, his face, his hair, what he
 * wears and the one thing you know him by. Before this every one of them stood on a generic body in the book's
 * four colours, and forty people looked alike.
 *
 * Read from THE WORKER where it has a sheet (faceBarry, faceShachor, faceMelamed, ...; study doc
 * claude/life-cast-pr815-study-2026-12-17.md); invented from the script where it reused a stand-in's face
 * (owner, 17.12.2026: "a look that fits his character, his story, his place in the script and what we want the
 * player to feel through him"). No person carries a club's colour of his own: the top and trousers go through the
 * club's colour policy like every other colour (`bannedColour`), and a rival fan's colour is chosen there, not here.
 *
 * `face` is the shaping `portrait.ts` gives his head: [jaw, cheek, nose, brow, smile, cut, warmth, beard], the same
 * eight numbers as the canon's, so no two people share a face.
 */
export type Face = [jaw: number, cheek: number, nose: number, brow: number, smile: number, cut: number, warmth: number, beard: number]
/** what the eight numbers above do not reach (owner, 17.12.2026: "vary the faces themselves: features, smile, eyes, expressions"):
 *  face width, chin length, eye opening, mouth width, lip fullness, brow slant (+ knitted, − worried); each about −1..1 */
export type Shape = [wide: number, chin: number, eye: number, mouth: number, lips: number, slant: number]
/** the face he wears when nobody is talking to him: a set of the rig's own expression units, at rest */
export type Mien = 'warm' | 'stern' | 'wry' | 'tired' | 'eager' | 'dry' | 'menace' | 'shy' | 'sly' | 'proud' | 'kind' | 'busy' | 'dreamy' | 'cool'
export const MIEN: Record<Mien, Partial<Record<Unit, number>>> = {
  warm: {mouthSmileLeft: .32, mouthSmileRight: .3, cheekSquintLeft: .25, cheekSquintRight: .25, eyeSquintLeft: .12, eyeSquintRight: .12},
  kind: {mouthSmileLeft: .2, mouthSmileRight: .2, browInnerUp: .22, eyeSquintLeft: .08, eyeSquintRight: .08},
  stern: {browDownLeft: .35, browDownRight: .35, mouthPressLeft: .3, mouthPressRight: .3, eyeSquintLeft: .15, eyeSquintRight: .15},
  wry: {mouthSmileLeft: .38, mouthDimpleLeft: .25, browOuterUpLeft: .3, eyeSquintRight: .18},
  tired: {eyeBlinkLeft: .28, eyeBlinkRight: .28, mouthFrownLeft: .18, mouthFrownRight: .18, browInnerUp: .2},
  eager: {eyeWideLeft: .3, eyeWideRight: .3, browOuterUpLeft: .22, browOuterUpRight: .22, mouthSmileLeft: .15, mouthSmileRight: .15},
  dry: {mouthPressLeft: .22, mouthPressRight: .22, eyeBlinkLeft: .15, eyeBlinkRight: .15, mouthDimpleRight: .15},
  menace: {browDownLeft: .5, browDownRight: .5, eyeSquintLeft: .35, eyeSquintRight: .35, noseSneerLeft: .2, mouthFrownRight: .15},
  shy: {browInnerUp: .3, mouthPressLeft: .15, mouthPressRight: .15, eyeLookDownLeft: .2, eyeLookDownRight: .2},
  sly: {mouthSmileRight: .3, eyeSquintLeft: .3, eyeSquintRight: .22, browDownLeft: .2},
  proud: {browOuterUpLeft: .15, browOuterUpRight: .15, mouthPressLeft: .2, mouthPressRight: .2, mouthSmileLeft: .12, mouthSmileRight: .12},
  busy: {browDownLeft: .2, browDownRight: .2, mouthPressLeft: .15, mouthPressRight: .15, eyeSquintLeft: .1, eyeSquintRight: .1},
  /** sure of herself: a half smile and easy lids */ cool: {eyeBlinkLeft: .08, eyeBlinkRight: .08, eyeSquintLeft: .1, eyeSquintRight: .1, mouthSmileLeft: .36, mouthSmileRight: .28, browInnerUp: .3, browOuterUpLeft: .16, browOuterUpRight: .1},
  dreamy: {eyeBlinkLeft: .2, eyeBlinkRight: .2, mouthSmileLeft: .14, mouthSmileRight: .1, browInnerUp: .12, eyeLookUpLeft: .12, eyeLookUpRight: .12},
}
export type CastWear = {
  body: CastId
  /** standing height, metres */
  height: number
  face: Face
  shape: Shape
  mien: Mien
  /** colours: hair, top, trousers (any may be left to the book) */
  hair?: string; top?: string; pants?: string
  /** his eyes: near-black, dark, warm or light brown, green-brown, grey-green (the shader keeps every one an eye's colour) */
  eyes?: string
  /** the colour of his skin, for someone who stands without a sheet's face; and how much fuller his brows are than the drawn ones */
  skin?: string; brows?: number
  cap?: boolean; beard?: boolean; glasses?: boolean; scarf?: boolean
  /** a moustache alone; square frames; the body's second haircut (longer, or swept) */
  moustache?: boolean; specs?: 'round' | 'square'; hair2?: boolean
  /** what you know him by, in a word (the QA sheet and the tests read it; the picture shows it through the colours above) */
  mark: string
}

const W = (body: CastId, height: number, face: Face, o: Omit<CastWear, 'body' | 'height' | 'face' | 'shape' | 'mien'>, shape: Shape, mien: Mien): CastWear => ({body, height, face, shape, mien, ...o})

export const CAST_WEAR: Record<string, CastWear> = {
  // the family's people and the corner
  // his mother: before this she had no sheet and stood in the kitchen on a man's body (stage.ts lookFig read `hex` as male)
  rachel: W('mother', 1.62, [-.07, .06, -.05, .14, .24, .86, .3, 0], {eyes: '#4e2e16', hair: '#2b1d15', top: '#8a5a4a', pants: '#2e3240', mark: 'hair pinned up, the apron over the house dress'}, [-0.2, 0.1, 0.3, 0.2, 0.4, -0.3], 'warm'),
  amit: W('teen', 1.76, [-.09, .07, -.06, .13, .28, .66, .32, 0], {eyes: '#4e2e16', hair: '#2a1f18', top: '#2c3e6b', pants: '#3a4a6a', mark: 'the paper folded at the small print'}, [-0.4, 0.2, 0.5, -0.3, -0.2, -0.3], 'shy'),
  efi: W('father', 1.83, [.06, -.06, .14, -.04, .045, .77, .05, .1], {eyes: '#24160e', hair: '#1d1612', top: '#2b2b30', pants: '#2f2f35', mark: 'dark curls, the hall keys'}, [0.3, -0.2, -0.3, 0.2, 0.3, 0.5], 'busy'),
  keren: W('mother', 1.66, [-.1, .055, -.12, .16, .15, .84, .28, 0], {eyes: '#4f6a42', hair: '#3b2418', top: '#5a7aa0', pants: '#2c3548', mark: 'curly ponytail, hoops'}, [-0.3, -0.3, 0.7, 0.3, 0.6, -0.2], 'eager'),
  teacher: W('mother', 1.63, [-.06, .02, .03, .2, .1, .9, .1, 0], {eyes: '#7a4a26', hair: '#a29d96', top: '#a87737', pants: '#22232a', glasses: true, mark: 'round glasses, mustard cardigan'}, [-0.2, 0.4, 0.1, -0.5, -0.4, 0.3], 'kind'),
  usher: W('grandfather', 1.75, [.07, -.1, .1, .17, .02, 1, 0, .06], {eyes: '#66726a', hair: '#6a6a6a', top: '#273452', pants: '#55585e', cap: true, mark: 'the navy work jacket, the armband'}, [0.2, 0.5, -0.5, -0.2, -0.6, 0.6], 'stern'),
  vendor: W('father', 1.74, [.02, .08, -.04, .06, .25, .95, .2, .05], {eyes: '#24160e', hair: '#231a14', top: '#efece6', pants: '#efece6', mark: 'the long white apron, the tray'}, [0.6, -0.4, 0.2, 0.7, 0.4, -0.1], 'warm'),
  yosef: W('father', 1.9, [.13, -.11, .05, .18, .06, .55, .02, .38], {eyes: '#24160e', hair: '#141210', top: '#151517', pants: '#4a4a3c', beard: true, mark: 'shaved sides, stubble, the chain'}, [0.5, 0.3, -0.7, 0.1, -0.2, 0.9], 'menace'),
  barry: W('grandfather', 1.72, [-.075, -.12, .13, .19, .115, .85, .08, .19], {eyes: '#66726a', hair: '#c9c6c0', top: '#a3262c', pants: '#3d3b38', mark: 'thin, grey hair combed back, his little radio'}, [-0.7, 0.7, 0.3, -0.4, -0.7, -0.6], 'tired'),
  liron: W('father', 1.91, [-.045, -.04, .11, .08, .2, .8, .22, .12], {eyes: '#9a6a40', hair: '#2a1d14', top: '#f1efe9', pants: '#41527a', glasses: true, specs: 'square', mark: 'the open white shirt, the aviators'}, [-.39, .33, -.35, .28, -.17, .29], 'sly'),
  'crowd-aliza': W('mother_heavy', 1.6, [.02, .1, .02, .12, .2, .88, .15, 0], {eyes: '#7a4a26', hair: '#4a3020', top: '#7c7d80', pants: '#2d2e33', mark: 'short brown curls, the tin of stubs'}, [0.4, -0.5, 0.4, -0.2, 0.1, -0.4], 'kind'),
  melamed: W('father', 1.78, [-.04, -.05, .1, .1, .18, .6, .3, .45], {eyes: '#4f6a42', hair: '#2b1b12', top: '#d8cfb8', pants: '#5a4a38', beard: true, mark: 'long wavy hair, beard, the darbuka'}, [-0.2, 0.3, -0.2, 0.3, 0.5, -0.5], 'dreamy'),
  shachor: W('father_heavy', 1.86, [.14, .12, .02, .2, .08, .62, .12, .3], {eyes: '#24160e', hair: '#0f0c0b', top: '#a6232a', pants: '#24252b', moustache: true, mark: 'big, black curls, moustache, keys on one finger'}, [0.9, -0.3, -0.4, 0.6, 0.6, 0.6], 'proud'),
  'omer-hermesh': W('father', 1.82, [.12, -.13, .04, .09, .14, .5, .1, .34], {eyes: '#4e2e16', hair: '#1a1512', top: '#b3262c', pants: '#3f5174', mark: 'shaved head, the record under his arm'}, [0.3, 0.6, -0.2, -0.1, -0.3, 0.4], 'dry'),
  organiser: W('father', 1.8, [.17, .12, .07, .1, -.22, .8, .16, .05], {eyes: '#4e2e16', hair: '#120f0e', skin: '#dcab93', brows: 1.1, top: '#b72a30', pants: '#efeeea', mark: 'the mullet, the tracksuit, the clipboard'}, [0.9, -0.1, 0.3, -0.1, 0.1, 0.35], 'stern'),
  soko: W('teen', 1.79, [-.12, -.09, .12, .14, .07, .7, .05, .05], {eyes: '#9a6a40', hair: '#2b2018', top: '#7b5a48', pants: '#3e4c6a', glasses: true, specs: 'round', mark: 'round glasses, the camera'}, [-0.8, 0.5, 0.6, -0.6, -0.5, -0.2], 'busy'),
  freddy: W('father', 1.84, [.04, -.04, .08, .03, .26, .62, .2, .28], {eyes: '#4f6a42', hair: '#3a2a1c', top: '#2a2b31', pants: '#2a2b31', mark: 'long wavy hair, the dark suit and loose tie'}, [0.0, 0.2, -0.3, 0.6, 0.4, -0.3], 'wry'),
  'crowd-dudu': W('father_heavy', 1.75, [.05, .11, .06, .1, .32, .9, .3, .2], {eyes: '#24160e', hair: '#2a2018', top: '#2a3a5e', pants: '#3b3d44', glasses: true, moustache: true, scarf: true, mark: 'sunglasses and moustache, singing'}, [0.6, -0.3, -0.6, 0.9, 0.6, -0.4], 'warm'),
  'crowd-limor': W('mother', 1.67, [-.08, .06, -.02, .18, .27, .78, .3, 0], {eyes: '#9a6a40', hair: '#3a2416', top: '#18181b', pants: '#3c4a66', mark: 'curly bob, sunglasses on her head, the money pouch'}, [-0.1, -0.2, 0.5, 0.4, 0.7, 0.2], 'sly'),
  yaron: W('teen', 1.78, [.0, .04, -.05, .12, .22, .7, .18, .04], {eyes: '#4e2e16', hair: '#70422c', top: '#59603f', pants: '#4a4636', mark: 'short copper hair, the service shirt'}, [-0.3, -0.1, 0.3, 0.2, 0.1, -0.6], 'eager'),
  asaf: W('father_heavy', 1.85, [.15, .09, .0, .14, .05, .5, .04, .42], {eyes: '#24160e', hair: '#141110', top: '#1c1c20', pants: '#2a2a30', beard: true, mark: 'shaved, beard, the black track jacket'}, [0.9, 0.2, -0.6, -0.2, -0.1, 0.8], 'stern'),
  uli: W('father', 1.79, [.04,-.04,.085,.11,.08,.91,.08,.025], {eyes:'#5c4a38',hair:'#281f1b',top:'#395672',pants:'#343941',mark:'dark swept hair, one raised brow, van keys'}, [-.22,.31,-.17,.23,-.09,.41], 'dry'),
  yonatan: W('teen', 1.81, [.04, .078, -.055, .16, .27, .87, .29, 0], {eyes: '#4f6a42', hair: '#4a3220', top: '#3c5d57', pants: '#3a3d48', mark: 'headphones round his neck, the other side’s ease'}, [-0.2, -0.4, 0.4, 0.5, 0.3, -0.5], 'dreamy'),
  melanie: W('mother', 1.70, [-.1,.09,-.05,.10,.15,.98,.18,0], {eyes:'#7f9a5c',hair:'#33221a',top:'#201e21',pants:'#283548',mark:'green eyes, long dark waves, gold hoops'}, [-.32,.08,.25,.16,.32,.21], 'cool'),
  dor: W('teen', 1.74, [-.02, -.03, .09, .19, .12, .74, .12, .14], {eyes: '#7a4a26', hair: '#2c241c', top: '#5d4a34', pants: '#3b3f46', mark: 'the old canvas jacket, the first leaflet'}, [-0.6, 0.6, 0.2, -0.4, -0.3, -0.7], 'shy'),
  'crowd-erez': W('father', 1.79, [.08, .03, .05, .02, .19, .9, .14, .2], {eyes: '#4e2e16', hair: '#3b2c20', top: '#6a6d70', pants: '#4f5a64', cap: true, mark: 'paint on his trousers, the roller'}, [0.5, -0.2, -0.1, 0.4, 0, 0.1], 'busy'),
  'crowd-inbal': W('mother', 1.64, [-.05, .1, -.06, .08, .3, .9, .2, 0], {eyes: '#7a4a26', hair: '#2c1d14', top: '#3f6b4a', pants: '#3a3a40', mark: 'the volunteer vest, the cash box'}, [0.3, -0.6, 0.5, 0.6, 0.3, -0.5], 'warm'),
  'crowd-lior': W('teen', 1.76, [-.06, -.02, .02, .15, .1, .8, .1, .06], {eyes: '#24160e', hair: '#1b1512', top: '#3a3c44', pants: '#2a2c33', glasses: true, specs: 'square', mark: 'the hoodie, two phones'}, [-0.4, 0.3, -0.4, -0.3, -0.2, 0.5], 'busy'),
  'crowd-shani': W('mother', 1.68, [-.03, .02, .05, .14, .16, .82, .18, 0], {eyes: '#4f6a42', hair: '#5a3a24', top: '#6b6148', pants: '#3e4048', mark: 'the camera strap, the vest with pockets'}, [-0.1, 0.2, 0.7, 0.2, 0.2, -0.1], 'eager'),
  'crowd-noam': W('teen', 1.72, [-.1, .05, -.08, .16, .24, .9, .2, 0], {eyes: '#9a6a40', hair: '#3a2a1e', top: '#7a3a38', pants: '#3c4658', glasses: true, specs: 'round', mark: 'young, the song notebook'}, [-0.6, -0.5, 0.8, 0.3, 0.1, -0.6], 'eager'),
  'crowd-maya': W('mother_heavy', 1.63, [.0, .12, -.04, .1, .29, .92, .26, 0], {eyes: '#4e2e16', hair: '#2a1a12', top: '#8a5a3c', pants: '#34353c', mark: 'the bag of supplies, knows who needs help'}, [0.6, -0.5, 0.1, 0.5, 0.4, -0.6], 'kind'),
  metuki: W('father', 1.74, [-.02,.135,-.08,.08,.20,.93,.21,0], {eyes:'#653d23',hair:'#392419',top:'#e7e1d7',pants:'#3d3e44',mark:'soft curls, shy dimples, the folded list'}, [.33,-.28,.19,.02,.22,-.15], 'shy'),
  roma: W('father', 1.92, [.08, -.08, .12, .1, .17, .86, .1, .12], {eyes: '#4f6a42', hair: '#5a3a22', top: '#5e2630', pants: '#2e3038', mark: 'tall, the burgundy jacket, the travel bag'}, [0.0, 0.7, -0.2, 0.3, 0.1, -0.2], 'warm'),
  lina: W('mother', 1.69, [-.09, .03, -.02, .17, .18, .86, .14, 0], {eyes: '#24160e', hair: '#241811', top: '#2f6a6a', pants: '#25272d', mark: 'the teal jacket, the lanyard'}, [-0.4, 0.3, 0.3, -0.2, 0.2, 0.6], 'busy'),
  nico: W('father', 1.81, [.07, .05, .07, .12, .21, .74, .16, .22], {eyes: '#7a4a26', hair: '#2a1f17', top: '#5a5e40', pants: '#3a3e47', scarf: true, mark: 'the olive jacket, his own club’s scarf'}, [0.4, 0.1, -0.3, 0.4, 0.3, -0.3], 'wry'),
  tamar: W('mother', 1.66, [-.11, .06, -.1, .12, .23, .94, .3, 0], {eyes: '#4f6a42', hair: '#7a3a20', top: '#e6dcc6', pants: '#4a3e34', mark: 'auburn hair, the cream knit, books'}, [-0.6, -0.3, 0.6, 0.2, 0.5, -0.5], 'dreamy'),
  alex: W('father', 1.8, [.03, -.06, .09, .07, .14, .9, .06, .08], {eyes: '#66726a', hair: '#4a3a2c', top: '#26324a', pants: '#2b2d33', mark: 'the navy coat, the keys'}, [0.1, 0.5, -0.1, -0.3, -0.3, 0.2], 'dry'),
  michal: W('mother', 1.65, [-.07, .03, -.03, .15, .14, .92, .12, 0], {eyes: '#4e2e16', hair: '#2a1e16', top: '#5a5f6a', pants: '#24262c', glasses: true, mark: 'the office look, the folders'}, [-0.3, 0.4, -0.2, -0.5, -0.2, 0.4], 'busy'),
  adam: W('father', 1.78, [.06, -.02, .04, .2, .03, .93, .04, .06], {eyes: '#24160e', hair: '#2b2119', moustache: false, top: '#f0f1f3', pants: '#2c2e36', mark: 'white shirt, the phone, wants it today'}, [0.2, 0.3, -0.5, -0.6, -0.5, 0.8], 'stern'),
  'fan-azoulay': W('father_heavy', 1.69, [.065, .04, -.07, .035, .13, .85, .32, .25], {eyes: '#4e2e16', hair: '#231912', mark: 'warm and heavy, the food he brings'}, [0.55,-.22,.16,.27,.25,-.2], 'warm'),
  'fan-erez-haifa': W('father', 1.79, [.0, -.13, .12, .16, .02, .8, .02, .1], {eyes: '#66726a', hair: '#3a3026', mark: 'thin and dry'}, [-0.9, 0.8, -0.5, -0.7, -0.8, 0.3], 'dry'),
  'shlomi-tattoo': W('father', 1.83, [.15, -.07, .06, .21, -.02, .52, .05, .36], {eyes: '#24160e', hair: '#141110', beard: true, mark: 'the tattoo, the stare'}, [0.6, 0.4, -0.8, -0.1, -0.4, 1], 'menace'),
  yevgeny: W('father', 1.93, [.12, -.1, .08, .18, .04, .55, .02, .3], {eyes: '#66726a', hair: '#c8b9a0', top: '#1b1c20', pants: '#24262c', mark: 'tall, cropped fair hair, the megaphone'}, [0.4, 0.9, -0.4, -0.2, -0.5, 0.7], 'proud'),
  'neta-katamin': W('teen', 1.82, [-.04, -.07, .07, .11, .15, .65, .14, .2], {eyes: '#9a6a40', hair: '#2a1f18', top: '#232428', pants: '#2e3240', mark: 'the bass on his back, studio headphones'}, [-0.5, 0.4, -0.2, 0.2, 0.3, -0.3], 'dreamy'),
  'gur-katamin': W('father', 1.83, [.115,.035,.085,.04,.32,.88,.17,.28], {eyes:'#86502b',hair:'#68331f',top:'#302b2a',pants:'#2c2e34',mark:'copper crest, full beard, drummer wrist wraps'}, [.41,-.09,.13,.61,.18,-.21], 'warm'),
  veteran: W('grandfather', 1.7, [-.03, -.09, .13, .145, .14, 1, 0, .12], {eyes: '#4e2e16', hair: '#bdb9b2', top: '#cfc9b8', pants: '#5a5446', moustache: true, glasses: true, mark: 'grey moustache, glasses pushed up, short sleeves'}, [0.1, 0.4, -0.3, 0.2, -0.4, -0.6], 'kind'),
  coach: W('father', 1.8, [.1, -.03, .05, .17, .08, .82, .08, .14], {eyes: '#4e2e16', hair: '#3a2e24', moustache: true, top: '#2c3a54', pants: '#2c3a54', mark: 'the training top, the whistle'}, [0.4, 0.4, -0.4, -0.4, -0.3, 0.6], 'stern'),
  // the players: built by what they do. A winger all leg, a keeper all arm, a centre-half who stopped, a guard, a giant, a shooter
  'pl-winger': W('father', 1.8, [-.1, -.1, .02, .05, .3, .58, .18, .04], {eyes: '#24160e', hair: '#1a1310', top: '#2f5f62', pants: '#1f2025', mark: 'light on his feet, curls, the ball on one crack'}, [-0.7, -0.1, 0.6, 0.5, 0.2, -0.4], 'eager'),
  'pl-keeper': W('father', 1.92, [.14, -.04, .09, .15, .07, .7, .04, .16], {eyes: '#66726a', hair: '#6a4a30', top: '#3a3f48', pants: '#1f2025', mark: 'long arms, the gloves strapped twice'}, [0.1, 0.9, -0.5, -0.2, -0.5, 0.3], 'busy'),
  'pl-stopper': W('father', 1.89, [.16, .02, .15, .22, .12, .9, .14, .3], {eyes: '#24160e', hair: '#2a2624', top: '#7a3a46', pants: '#3a3f48', moustache: true, mark: 'a broken nose, the moustache, the leg on a chair'}, [0.8, 0.2, -0.6, 0.1, 0.2, 0.8], 'wry'),
  'bb-guard': W('father', 1.93, [-.02, -.11, .08, .02, .2, .52, .1, .2], {eyes: '#7a4a26', hair: '#1e1713', top: '#ece7de', pants: '#1f2025', beard: true, mark: 'cropped hair, a short beard, the ball in the wrong hand'}, [-0.3, 0.6, 0.2, -0.1, 0.3, 0.1], 'sly'),
  'bb-centre': W('father', 2.13, [.09, .09, .0, .13, .26, .56, .24, .1], {eyes: '#24160e', hair: '#0f0c0b', top: '#1f2a4a', pants: '#1f2025', mark: 'two metres and a bit, the slow smile'}, [0.5, 0.4, 0.3, 0.9, 0.9, -0.5], 'warm'),
  'bb-forward': W('father', 2.05, [-.08, -.02, .06, .04, .16, .66, .12, .06], {eyes: '#2e1c12', hair: '#0f0c0b', top: '#ece7de', pants: '#1f2025', beard: true, mark: 'long and light, the left lace tied twice, a look over the roofs'}, [-0.5, 0.8, -0.1, 0.4, 0.6, 0.4], 'dreamy'),
  'bb-shooter': W('mother', 1.86, [-.05, -.06, -.02, .19, .07, .7, .12, 0], {eyes: '#4f6a42', hair: '#2b1c13', top: '#7a3a46', pants: '#1f2025', mark: 'the long plait, the count under her breath'}, [-0.1, 0.5, 0.0, -0.4, 0.1, 0.7], 'proud'),
  'ilan-broadcast': W('father', 1.78, [.108, .048, .07, .043, .04, .68, 0, .24], {eyes: '#7a4a26', hair: '#2f2a24', top: '#3e4452', pants: '#2e3038', glasses: true, mark: 'the broadcaster’s headset'}, [0.2, -0.1, 0.5, 0.8, 0.2, -0.2], 'eager'),
}

/** the look a cast person stands in, or none for someone who is not a person of the book (an empty chair, a window) */
export function castWear(id: string): CastWear | null { return CAST_WEAR[id] ?? null }
