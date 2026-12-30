/**
 * LIFE · the photographs in his hands (rule life-photographs): the game's own people, posed by the game and printed in silver
 * (scripts/life/pose/photos.mjs). Black and white, so no club's colours; nobody real, no date.
 */
export type PhotoId = 'fence' | 'shoulders' | 'together' | /** the old ground from where they always stood */ 'view' | /** him, and the shirt */ 'shirt'
/** the first eight of each picture's hash: a new picture is a new address */
export const PHOTO_BUILD: Readonly<Record<PhotoId, string>> = {fence: '3f017816', shoulders: '5c8e14d4', together: '2bb49969', view: '07c0fa1f', shirt: '17c887fb'}
/** which one a scene is about; every other scene has one of his own years: everybody who was there that day, and a hand at its edge */
const OF_SCENE: Readonly<Record<string, PhotoId>> = {'old-photo': 'shoulders', 'look-photo': 'fence', 'f01-drawer': 'fence', 'turn-drawer': 'fence', 'local-uni': 'view', 'barrys-step': 'shirt'}
export const photoOf = (scene: string | null | undefined): PhotoId => { for (const k in OF_SCENE) if (scene?.includes(k)) return OF_SCENE[k]!; return 'together' }
export const photoSrc = (id: PhotoId): string => `/life/photos/${id}.webp?v=${PHOTO_BUILD[id]}`
