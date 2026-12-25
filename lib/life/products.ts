/**
 * LIFE · FAN LIFE's own products (owner, 25.12.2026: a series of our own, after the invented brands that run through a
 * certain director's films). They do not exist and never will be sold; they are what the world of the game drinks, cracks and
 * argues over, from one decade to the next. One list for the script, the posters (hallAds.ts) and the 3D models.
 *
 * The line (docs/rules/life-own-products.md): the world smokes and drinks, and from sixteen he may choose to. A product marked
 * `adults` is never offered to him before that, and never a prize, a boost or the goal of a mission at any age.
 */
export type ProductId = 'mavro' | 'leah' | 'sunny' | 'gate5' | 'kol' | 'lucky' | 'coach'
export type ProductModel = 'mavro-pack' | 'leah-bottle' | 'leah-crate' | 'sunny-bottle' | 'sunny-crate' | 'gate5-seeds' | 'kol-tin' | 'lucky-box' | 'coach-ticket'
export type Product = {id: ProductId; name: string; kind: string; slogan: string; /** what a character may say of it */ line: string; adults?: true; models: ProductModel[]}

export const PRODUCTS: readonly Product[] = [
  {id: 'mavro', name: 'MAVRO', kind: 'cigarettes', slogan: 'Black as extra time', line: 'Smoking costs you the last ten minutes.', adults: true, models: ['mavro-pack']},
  {id: 'leah', name: 'Leah', kind: 'soft drink', slogan: 'Ask for two.', line: 'One is for whoever came with you.', models: ['leah-bottle', 'leah-crate']},
  {id: 'sunny', name: 'SUNNY', kind: 'beer', slogan: 'Even when we lose', line: 'For grown-ups, after the final whistle.', adults: true, models: ['sunny-bottle', 'sunny-crate']},
  {id: 'gate5', name: 'GATE 5', kind: 'sunflower seeds', slogan: 'Crack on!', line: 'One bag per half. Shells in the bag, not on the steps.', models: ['gate5-seeds']},
  {id: 'kol', name: 'KOL', kind: 'throat sweets', slogan: 'For whoever sang', line: 'Whoever still has a voice on Sunday was not there.', models: ['kol-tin']},
  {id: 'lucky', name: 'LUCKY', kind: 'the one shirt', slogan: 'Never washed. Never lost.', line: 'Soap not included.', models: ['lucky-box']},
  {id: 'coach', name: 'SIX O’CLOCK', kind: 'coaches to every away day', slogan: 'Dad has the sandwiches', line: 'The coach does not wait for penalties.', models: ['coach-ticket']},
]
export const productById = (id: ProductId): Product => PRODUCTS.find(p => p.id === id)!
/** the ones a child may hold, ask for or be given */
/** the age from which the other two may be offered to him, as a choice he can refuse */
export const HIS_CHOICE_FROM = 16
export const forTheBoy = (age = 0): Product[] => PRODUCTS.filter(p => !p.adults || age >= HIS_CHOICE_FROM)
/** a model's name for `placeProp` (look/props.ts); its files are public/life/products/<model>.glb and -m.glb */
export const productProp = <M extends ProductModel>(m: M): `product:${M}` => `product:${m}`
