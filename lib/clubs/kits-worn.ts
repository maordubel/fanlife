import data from '@/content/generated/kits-worn.json'

/** What the server knows of a club's kit book (`public/club-kits/worn/<club>.json`, `npm run kits:worn`): the shirts checked against their originals, and the owner's drawings of shirts the archive has no card of. */
export type KitsWorn={count:number;checked:string[];added:{id:string;season:string;year:number;slot:string;src:string;tags:string[]}[]}
export const kitsWorn=(club:string):KitsWorn|null=>(data as Record<string,KitsWorn>)[club]??null
