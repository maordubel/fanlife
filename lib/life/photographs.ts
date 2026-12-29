/**
 * LIFE · the photographs in his hands (rule life-photographs): the game's own people, posed by the game and printed in silver
 * (scripts/life/pose/photos.mjs). Black and white, so no club's colours; nobody real, no date.
 */
export type PhotoId = 'fence' | 'shoulders'
/** the first eight of each picture's hash: a new picture is a new address */
export const PHOTO_BUILD: Readonly<Record<PhotoId, string>> = {fence: '3f017816', shoulders: 'a5fdcd22'}
/** which one a scene is about; every other scene has the one from before he was born */
const OF_SCENE: Readonly<Record<string, PhotoId>> = {'old-photo': 'shoulders'}
export const photoOf = (scene: string | null | undefined): PhotoId => { for (const k in OF_SCENE) if (scene?.includes(k)) return OF_SCENE[k]!; return 'fence' }
export const photoSrc = (id: PhotoId): string => `/life/photos/${id}.webp?v=${PHOTO_BUILD[id]}`
