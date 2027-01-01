/**
 * LIFE · RUSH — the picture. Builds the level the simulation describes and draws it every frame.
 *
 * Nothing here decides anything: where a car is, where a steward looks, whether he made it — all of
 * that is `lib/life/rush/sim.ts`. This file turns it into a street at night in the club's colours.
 *
 * Colour rules (rule 95): every colour a club's page may not print is kept out of the picture —
 * no trees where green is the rival's, a police light that is never the banned family, kit and
 * pennants from the club's own skin. The skin is the same object the voxel town is painted from.
 */
import {putDown, still} from './look/painted'
import {isQuarter, pilotTown} from '@/lib/life/hood/district/pilot'
import {headFont} from '../type'
import {roomFloors} from '@/lib/life/hood/places/roomFloor'
import {createHandPass, createShown} from './handThing'
import {frontPage, snapshots} from './look/housePrint'
import {createMood} from './moodThing'
import {screenLang} from '../hood/lang'
import {onLips, type LipsOff, type MoodNow} from '../hood/mood'
import type {Handover} from '../hood/speech/handover'
import {crowdUp, heldShown, holdPose, showHeld, standSeen, surgeTick, SURGE0, type Held} from './held'
import * as THREE from 'three'
import {STAND_CAMERA} from '@/lib/life/hood/standRoute'
import {attention} from '../hood/district/direction'
import {filmPose} from './filmPose'
import {bikeScale, newPedals, pedal, wheels} from './wheels'
import {MOUNT} from '../hood/riding'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'
import {SMAAPass} from 'three/examples/jsm/postprocessing/SMAAPass.js'
import {phoneEdges, restore, shed} from './look/edges'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type {RivalId} from '@/lib/life/hood/rivals/ground'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import {carAt, walkerAt, type Level, type Look, type PickupKind} from '@/lib/life/rush/level'
import {openGround, patrolLook, stepTarget, streetT, type Sim} from '@/lib/life/rush/sim'
import type {MissionSpec} from '@/lib/life/rush/spec'
import {bannedColour, clubCloth} from './colour'
import {dressCity} from './city'
import {READY} from '../hood/ready'
import {rivalGround} from '../hood/rivals/ground'
import {oldBloomfield} from '../hood/bloomfield/era'
import {mountGate} from './look/gateExterior'
import {MAST, floodMast, type FloodMast} from './look/floodMast'
import {dressStand, STAND_SEEN} from './look/stand'
import {dressHome} from './look/home'
import {dressRoom} from './look/room'
import {keepProps, type Settled} from './look/props'
import {dressSchool, schoolTrees, type SchoolCut} from './look/school'
import {dressCourt} from './look/court'
import {hallTrees} from './look/hallStreet'
import {dressPlaces, type Places} from './look/places'
import {createFleet} from './look/fleet'
import {createBeams} from './look/beams'
import {createShatter} from './look/shatter'
import {createHomeLens} from './look/homeLens'
import {carCabin, carPaints, carShell, cityGlowTexture, dressDistrict, type BusRide, type DistrictDress} from './look/district'
import {loadKit, SHADOW_LAYER} from './look/kit'
import {createEyes} from './look/eyes'
import {EYES as OWN_EYES} from '../hood/eyes'
import {placesLook} from '@/lib/life/hood/places/worker'
import {createStills} from './stills'
import {beaconNear, capFor, lightStreet, onPhone, onSmallDesk, pictureCap, sendAt, sendUnder} from './look/diet'
import {asked, CARD, ceilingFor, pictureStream, storeFor} from './look/stream'
import {programGate} from './look/programs'
import {BODIES, BREATH, breathe, layIn, DESK_PORTION, PORTION, ROUND, STANDS_MS} from './look/layIn'
import {coldKeeper, mayWait, type Cold} from './look/cold'
import {fastRays} from './look/fastRay'
import {bothSidesAtOnce, canSmooth, plainCutouts, createPhonePost, type PhonePost} from './look/phonePost'
import {deskCard, noteSlowCard} from './look/card'
import {cardTime} from './look/cardTime'
import {LOADING, noteFall, quietFor, readRoom, RISE_MS, shelf} from './look/calm'
import {deskCityLadder, gpuHurt, phoneCityLadder, sharpGovernor} from './look/sharp'
import {eraGrade} from '@/lib/life/hood/era'
import {inShop, type ShopId} from '@/lib/life/hood/places/shop'
import {dressShop, type ShopDress} from './look/shop'
import {browser, browseStep, type Browser} from '@/lib/life/hood/browse'
import {slotsOf} from '@/lib/life/hood/shopSlots'
import {createShopScene, type ShopScene} from './look/shopScene'
import {dressPets, type PetsDress} from './look/pets'
import {dressStreetLife, type StreetLife} from './look/streetLife'
import {dressStroll, type StrollDress} from './look/stroll'
import {inVenue, type VenueId} from '@/lib/life/hood/places/venue'
import {dressVenue, type VenueDress} from './look/venue'
import {ROOM} from './look/placeWalls'
import {doorOf} from './look/placeDoor'
import {hoodWord} from '@/lib/life/hood/words'
import {schoolRoomAt, type SchoolRoom} from '@/lib/life/hood/places/school'
import {crewHere, type Crew} from '@/lib/life/hood/crews'
import {lensYaw, type LensYaw} from '@/lib/life/hood/steer'
import {roomAt, seesInFlat, type RoomId} from '@/lib/life/hood/places/home'
import {armInFlat, chaseRig, flatWalls, mixRig, nearInFlat, offWalls, roomRig} from '@/lib/life/hood/places/frame'
import {hangAt, hangOver, overBus, roofsNear, type Hang} from '../hood/cinema/drone'
import {pitchBodies, warmUpMen} from './look/pitchBodies'
import {pitchAt, pitchPlay} from '@/lib/life/hood/pitchPlay'
import {hallCamera} from './look/hallBowl'
import {HALL, hallCornerLens, hallHeight, inHall, inHallWay} from '@/lib/life/hood/places/hall'
import {dressThresholds, type Doorway, type Thresholds} from './look/thresholds'
import {inStand as inGround, inTunnel, standHeight, underRoar} from '@/lib/life/hood/places/stand'
import {EYES, eyesNow, wayCeiling, wayDark, waySlope} from '@/lib/life/hood/places/wayIn'
import {cutTo, MEDIUM, type Face, type Lens} from '../hood/speech/view'
import {dressHood, type HoodDress, type TalkDir} from './hood'
import {createArena} from './acts/arena'
import {housePaper} from './look/housePrint'
import {keepFace, onShoulder, shoulderOf, turned as lensTurned, type Head3} from '../hood/acts3d/project'
import {faceSide, landing, mixP, push, swing, toFace, WAY_IN, type Lens as WayLens, type P3} from '../hood/acts3d/entry'
import {onStage, toLocal, toWorld} from '@/lib/life/hood/acts3d'
import {dressLife, type LifeDress} from './life'
import {CHILD_SEAT} from '../hood/table-turns'
import {folkOut} from '@/lib/life/hood/story/first-day'
import type {AmbState} from '@/lib/life/hood/ambient'
import {dressFlat} from './flat'
import {dressSurface, loadScn, loadSurface, SCN, type SurfaceName} from './surfaces'
import {loadProps, propCopy} from './props'
import {dressDusk, dressSky, DUSK, type Block, type Dusk} from './look/dusk'
import {createDaylight, type Daylight} from './look/daylight'
import {createRain} from './look/rain'
import {createDetail, type Detail} from './look/detail'
import {venueSigns} from '../hood/places/venueSigns'
import {storyLook} from './human/storyLook'
import {CAST_WEAR, castWear} from './human/castWear'
import {loadLook, lookIndex, type LookRow} from './human/kit'
import {heroRow} from './human/heroLook'
import {isMother, lookFor, ROLE_OF} from '@/lib/life/hood/looks'
import {DECADES as ERA_DECADES, decadeOf as decadeOfYear} from './era'
import {dressCrowd} from './look/crowd'
import {FAR_BODY, farBodies, type FarLook} from './human/farBody'
import {dressFlow, type FlowDress} from './look/flowStreet'
import {inkKey, type InkFacts, type InkMark, type InkPart} from '../hood/ink'
import {createInk} from './look/ink'
import {createPeeling, stroke, type Peeling} from './look/peeling'
import {BESIDE, besideAt, castFor, createTroupe, humanGrip, humanOf, humanPoint, isDrawn, isSkinned, NEVER_WORN, neighbourBody, type HumanOptions, type Troupe} from './human/human'
import {seedOf, signatureIdle, streetNext, type IdleKind, type StreetWear} from '@/lib/life/hood/streetWear'
import {createStreetOutfits, type Worn} from './streetOutfits'
import {HAND_IDLES, IN_HAND, type Outfit, type Wearer} from '../wardrobe/types'
import {wearerOf} from '../wardrobe/pick'
import {groundFromHit, putElsewhere, standY} from './human/footing'
import {CAST_BOOK} from '@/lib/life/hood/castBook'
import {heroBody} from './human/age'
export {heroBody}
import {charNow, drawnBody, SKIRTED, type CastId} from './human/kit'
import {dressBoards, type Boards} from './look/boards'
import {dressEdge} from './look/edge'
import {dressHorizon, type Horizon} from './look/horizon'
import {atSea} from '@/lib/life/hood/district/sea'
import {dressWideCity, type WideDress} from './look/wideCity'
import {createArrivals, HERO_CAP_MS, type SettleReport} from './arrivals'
import {cityOf} from '@/lib/life/hood/city'
import {districtOf} from './look/relief'
import {townRow} from './look/townTable'
import {CLUB_TOWN} from '@/lib/life/flowArtSpec'
import {townOfClub} from '@/lib/life/hood/bills'
import {createCloths} from '../../kit/worn/cloth'
import {ask as askStreet, glance, newBrain, shutterHalf, type Body as StreetBody, type StreetCtx} from '../hood/streetBrain'
import {nearHand} from '@/lib/life/hood/castPlace'
import {newSeam} from './seam'
import {acrossFrom} from '../hood/district/dadTable'
import {alonePicture, inLens, LENS_CLEAR, inPerson, inTheLens, lensHidden, lensHide, lensReach, opensBehind, throughHim, roundTalk} from './lens'
import {noMirrorList} from './look/detail'
import {stickerFace} from './look/stickerFace'
import {homePortal, rootFar} from './look/phoneCull'
import {createLightKeeper} from './lightKeeper'
import {lampsInOneLoop} from './look/lightLoop'
import {lightFaces} from './look/morphCard'
import {disposeFigure, HAIR, kitTexture, makeFigure, lookAt, PANTS, pose, seedFigure, turnTo, SKIN_TONES, TOPS, type Cloth, type FigureData, type Gesture, type Mood} from './figure'
import {chalkMaterial, chalkRing} from './look/guide'
import {ballOf, ballsFor} from './look/balls'

export type Quality = 'high' | 'lite'
export type HoodInk = {marks: readonly InkMark[]; facts: InkFacts}
export type View = {/** the man and his dog on their round in a quarter of Athens (hood/quarter/stroll.ts) */ stroll?: import('../hood/quarter/stroll').Stroll; /** the rain of the scene he is in (hood/rain.ts); `storm`: it lightens once as it comes */ rain?: {id: string; storm: boolean} | null; /** he is in a place with a roof (a shop, a hall, a café) */ roofed?: boolean; /** a close-up is opening over the street: the lens goes into the thing in front of him first (acts3d/entry.ts) */ into?: boolean; /** the film above is the last picture of a turn, held: the act he chose opens out of it, through the one he answered (never by way of the street behind it) */ onto?: boolean; hall?: import('../hood/places/hallStory').HallFrame; cam: 'chase' | 'eyes'; /** through his eyes: the thumb's push to the side, which turns him too (hood/eyes.ts) */ side?: number; ending: boolean; endT: number; outcome: 'good' | 'ok' | 'slip' | null; intro: number; /** the briefing: the place seen from a slow crane before the run */ brief?: boolean; /** the loading's own picture: nothing lies on the street yet to be picked up (what the story has for him is told later; all 318 of them stood in it, 1,362 draws) */ bare?: boolean; /** the host draws every second frame on purpose (the title's crane): `dt` is two frames long */ halved?: boolean; /** a film moment (`lib/life/hood/film.ts`): the camera and the people do what the frame says, nothing else moves them */ film?: import('../hood/film').FilmFrame | null; /** a physical act played in the street (`lib/life/hood/acts3d`): its lens, his body and its props */ arena?: import('../hood/acts3d/types').ArenaFrame | null; /** the hood: how the job stands (the marker over whoever gives or takes it) */ hood?: {job: 'idle' | 'active' | 'done';
  /** the running mission asked for the room's own corner lens indoors (`Mission.lens`); otherwise one lens per place */
  relations?: Readonly<Record<string,unknown>>
  lens?: 'corner' | null
  /** a conversation the player started: who speaks, the line's feeling (`talk.ts` → `feelOf`), and whether the words are still being typed */
  talk?: {who: string; key: string; mood?: Mood; gesture?: Gesture | null; you?: Mood; shot?: 'two' | 'close'; beat?: 'scarf' | null; speak: number; /** whose face the line asks for, which beat it is, and the line that hits (hood/speech/view.ts) */ want?: Face | null; at?: string; hit?: string | null; /** his own lips, when the line is his */ mine?: number; /** what his hands do with his line */ hands?: Gesture | null; /** a cry: the lens is knocked once each time this changes */ punch?: string | null; /** a thing passing from hand to hand on this beat (hood/speech/handover.ts) */ pass?: (Handover & {at: string}) | null} | null
  /** where to walk now to get to what he is after (`steer.ts → wayTo`): the marks on the ground at his feet point there */ way?: {x: number; z: number} | null; /** the person who has the next thing for him, when nothing is open (guide.ts): a softer light over them */ giver?: {x: number; z: number} | null
  /** what is tattooed on him (hood/ink.ts) */ ink?: HoodInk | null
  /** he has the club's shirt (false: he is a boy in a plain top; the shirt going on is a moment, `hood/firsts.ts → got-shirt`) and the season's real shirt as a picture, for the film's prop */ shirt?: boolean; kit?: string | null; /** what is printed on a packet of stickers, and the face of the one he takes out of his first (hood/firsts.ts) */ got?: {name: string; card: string | null} | null; /** the season he wears (lib/life/hood/kitWear.ts): his body shows its colours and pattern */ wear?: import('../hood/kitWear').KitWear | null
  /** the scarf is round his neck (the job is done and he wears it) */ scarf?: boolean; /** his friend has given it to him, and has it on no more (story/first-day.ts → dadsScarf) */ dads?: boolean
  /** he holds his thing up now, on a match scene (story/matchday-scenes.ts → raiseNow): the card, the song, full time, the arrival */ raise?: boolean
    /** the thing a match scene has him hold up (the scarf, a flag, the card), raised now or at our goal (rush-render/held.ts) */ hold?: Held | null
    /** what he has picked up is his to bring (a carrying challenge): it hangs from his hands until it is handed over */ carry?: boolean
    /** he smokes, and he is outdoors: left standing a while, he lights one (story/habits.ts) */ smokes?: boolean
    /** the end goes up in song with him as he holds his thing up (story/matchday-scenes.ts → surgeNow) */ surge?: boolean
  /** the scarf's end is still caught in the door of his room (tune.ts → doorScarfThere) */ doorScarf?: boolean
  /** the ball at his threshold (threshold.ts → thresholdBall) */ courtBall?: {x: number; y: number; z: number} | null
  /** how together the end is singing with him (terrace.ts → unity, 0..1): the crowd in the picture moves with it */ chant?: number
  /** the day is a matchday: the street dresses for it (the club's cloth over the road) */ matchday?: boolean; /** who is out in the street on his first day (story/first-day.ts): those on their way to the match, or nobody; absent: as on any day */ folk?: 'going' | 'gone' | null; /** the other chair at Dad's table is kept for him: nobody else is at it (story/first-day.ts) */ kept?: boolean; /** he is on his way to that chair, or on it (`there`): the way his body faces */ chair?: {face: number; there: boolean} | null; /** there are people in the ground now (hood/groundDay.ts); false = bare steps and an empty pitch */ groundFull?: boolean
  /** the night's match at the ground (liveMatch.ts): its timeline and the second of it now; the pitch plays it (pitchPlay.ts) */ match?: {tl: import('../hood/liveMatch').Timeline; sec: number} | null
  /** the street's small lives, stepped by the host (it knows the player's presses) */ amb?: AmbState | null; /** who he is to the street right now (streetBrain.ts): the passers-by ask it as he comes near */ street?: StreetCtx | null}}
export type Stage = {
  render(sim: Sim, view: View, dt: number): void
  resize(w: number, h: number): void
  /** a world point on the glass, for the speech bubbles (DOM, never canvas text) */
  project(x: number, y: number, z: number): {x: number; y: number; visible: boolean}
  /** where a person of the street is drawn now */ personAt(id: string): {x: number; z: number} | null
  /** where a street voice's caption goes (`ambient.ts` spot id), on the glass */
  captionAt(spot: string): {x: number; y: number; visible: boolean} | null
  /** somebody's mouth on the glass and the size of his head there (`hero`, or a person of the street), for a speech bubble's tail; null when he cannot be seen from here (another room, too far, behind the lens) */
  voiceAt(who: string): {x: number; y: number; r: number} | null
  /** where every hand in the picture is on the glass (QA: each one is photographed close, rule life-mini-games-hand 46) */
  handsAt(): {who: string; side: 'l' | 'r'; x: number; y: number; r: number}[]
  /** the way the lens looks along the ground, as a yaw (the stick is read against it: `lib/life/hood/steer.ts`) */
  viewYaw(): number
  /** the yaw the stick is read against: the street lens's own, also while the lens is still coming round out of a film */ steerYaw(/** his own heading, the answer in the one step before the lens has come back */ facing: number): number
  /** the player turns the view: `dyaw` round him (radians, + to the left), `dpitch` tips it (+ up); both added */
  look(dyaw: number, dpitch: number): void
  /** DUBEL, the family dog, where he is in the flat now (hood/pets.ts), for the hero's stroke */
  pet?(): {x: number; z: number; mode: string; /** he has put the ball down and is asking */ asks: boolean; cat: {x: number; z: number; up: number}} | null
  /** he strokes one of them, or kicks the ball for the dog: they answer (hood/petMind.ts) and he does it with his body */
  petPlay?(what: 'stroke-dog' | 'stroke-cat' | 'kick'): void
  /** the ray under a finger, from the lens into the street (hood/touch.ts); -1…1 across the canvas */
  ray(nx: number, ny: number): import('../hood/touch').Ray
  /** the story's age now: the player's body follows it (a boy to twelve, a teenager to eighteen, then a man) */
  setAge(age: number): void
  /** his room as it is at this age (lib/life/hood/room.ts): his name, the photograph, the club's things, the stubs he kept */
  setRoom?(d: import('../hood/room').RoomDress): void
  /** the street's people who are not in it any more (Dad after the empty seat): their figures are not drawn */
  setGone(ids: readonly string[]): void
  /** the hood's clock, in minutes of the day: the light, the lamps and the windows follow it (look/daylight.ts) */
  setClock(minutes: number): void
  /** the family car (hood only, rule life-grown-up): where it stands or drives, its paint, and whether he is at the wheel (then he is not drawn walking) */
  setFamilyCar?(c: {x: number; z: number; heading: number; colour: string} | null, driving: boolean): void
  /** the city's bus while he rides it (look/district.ts): where it is on its line; null when he is off it */
  /** a game is being asked of him: its set is fetched and its programs built while he answers, so its first shot is whole */ actSoon?(kind: import('../hood/acts3d/types').ArenaFrame['scene']['k']): void
  setBusRide?(r: BusRide | null): void
  /** a new run: no bicycle stands in the street from the one before */
  leaveBike?(): void
  /** a ball goes through a window near him: the nearest flat wall he can see loses a pane (look/shatter.ts). Answers where, and the way it looks; null: there is no such wall here */
  smash?(): {x: number; z: number; nx: number; nz: number} | null
  /** the city place the story points at now: its silhouette on the horizon is lit (look/horizon.ts) */
  cityFocus?(id: string | null): void
  /** QA: the city's horizon (what stands at which bearing) */
  cityHorizon?(): ReturnType<Horizon['probe']> | null
  /** the club's own pictures pasted in the bill frames of his street (hood/boards.ts chooses them) */
  setBoards(urls: readonly string[], crest?: string | null): void
  /** the kit drawings on the two shops' hangers and stands (look/shop.ts) */
  setShops(o: Partial<Record<ShopId, readonly string[]>>): void
  /** shopping on foot (look/shopScene.ts): the goods on the slots, what his hands do with them, the lens for it */ shopping: ShopScene | null
  /** the hanger of the shirt he holds goes empty in that shop (null: every hanger full again) */
  setShopHeld(shop: ShopId | null, url: string | null): void
  /** U27 photo mode: the frame as it stands now, drawn and read in one go (the canvas keeps no buffer between frames) */
  photo(): string | null
  /** his clothes changed while the street stands still behind a screen: he is dressed and stands at ease now (the changing room) */
  dress(hood: {shirt?: boolean; wear?: import('../hood/kitWear').KitWear | null; ink?: HoodInk | null} | null): void
  /** him alone, from the front, head to shoes, as he stands and as he is dressed now (the bag's picture) */ heroPhoto(/** nothing round him: the changing room's glass */ alone?: boolean, /** close on one part of him (the tattoo room) */ at?: InkPart, /** twice the size: the picture he sends (prideShare.ts) */ big?: boolean): string | null
  /** the people of a game drawn on the glass, photographed now as they are today (stills.ts); whoever is not dressed yet is not in it: ask again */
  stills(asks: readonly import('../hood/acts/people').StillAsk[], /** him alone and near: a bigger picture */ fine?: boolean): import('./stills').Still[]
  /** the faces the street's stickers wear, in the order he will find them (`packets.ts → looseCard`), printed in THE ALBUM's wing */
  setStickers(faces: readonly import('../hood/things').CardThing[], wing: import('../hood/things').StickerWing | null | undefined): void
  /** QA probe: the key of the last shirt whose whole drawing has been laid on the body ('' none yet) */
  shirt(): string
  /** QA probe: which card's face each street sticker wears now (null: none yet / picked up) */
  stickerFaces(): (string | null)[]
  /** QA probe of the street's mood in picture: the kiosk shutter, the known people's last bodies (look: hood.ts, life.ts) */
  street(): {shutter: boolean; bodies: Record<string, string>} | null
  /** QA probe of the street's paper (look/boards.ts `probe`) */
  bills(): {spots: number; drawn: number; filled: number; kinds: Record<'party' | 'hoarding' | 'post' | 'board' | 'kiosk', number>; first: {x: number; y: number; z: number; face: string; kind: string}[]} | null
  /** what the last second of frames cost, and what the governor made of it (the QA stand and the settings screen read it) */
  stats(): StageStats
  /** the QA stand only: what is in the street, heaviest first (triangles after instancing) */
  profile(byCalls?: boolean): {name: string; tris: number; n: number; skinned: boolean}[]
  /** the QA stand only: the people within `r` metres of him — how many, how many skinned, how many distinct looks and
   *  idles, and how far the lowest foot of each skinned one is off the ground under him (+ floating, − sunk) */
  people(r?: number): {n: number; skinned: number; looks: number; idles: Record<string, number>; feet: {x: number; z: number; off: number; rank: number}[]} | null
  /** the QA stand only: what the lens sees at a point of the screen (−1..1), nearest first: each hit's own name and its parents' */
  /** the match the ground watches this frame (null away from a live match): the ball's nearness to a goal, a goal's age, the phase */
  /** the inside of the ground: 0 not ready, 1 real people on its steps, 2 and the ground itself (2 where there is nothing to wait for) */
  /** the place he has just come to is still being laid (layIn.ts): the picture on the glass is the one before it */ laying(): boolean
  peopled(): 0 | 1 | 2
  crowd(): {danger: number; since: number | null; phase: string} | null
  pick(nx: number, ny: number): {path: string; d: number; role: string | null; col?: string | null; at?: number[]; ud?: string; tris: number}[]
  /** the QA stand only: hold the lens on one person's face or body (`who`: hero, a named id, or `street` = the nearest
   *  street person), `yaw` degrees round from his front, `dist` metres, `at` 'face' | 'body'; null gives the lens back.
   *  Returns what it is looking at (cast id, rank, skinned) or null. */
  portrait(p: {who: string; yaw?: number; dist?: number; at?: 'face' | 'body'; fov?: number} | null): {cast: string; rank: number; skinned: boolean; height: number; scale: number; m: Record<string, number> | null; mats: Record<string, {e: string; ei: number; c: string; r: number}>; aim: Record<string, unknown> | null; pts: Record<string, number[] | number | null> | null} | null
  /** Before the first playable frame (owner, 6.12.2026: "no loading while walking"): upload every texture in the world
   *  and compile every material's program for both lamp states (the dusk crossing never compiles mid-walk). */
  warm(onProgress?: (k: number) => void, /** where he stands when the loading card goes */ first?: {sim: Sim; view: View}): Promise<WarmReport>
  /** Before warm (owner's report, 21.12.2026: "the entry flickers"): wait for what is still on its way (the ground's
   *  textures, the facades' pictures), at most `capMs`; the player's and Dad's looks up to HERO_CAP_MS (rule
   *  life-hero-waited-for); never rejects (arrivals.ts). The full city is not waited for: it fades in (look/wideCity.ts) */
  settle(capMs?: number): Promise<SettleReport>
  /** on a phone: the street's pictures leave the card while a film plays over it, and come back after. `light` (the map is
   *  over it): only what the frame is drawn into leaves, and it is back at once; a phone that fell before gives back all */
  rest(on: boolean, light?: boolean): Promise<void> | null
  /** the card was taken away: resolves when the street is laid on it again; null: it is not away */ returned(): Promise<void> | null
  /** the lens is in the dark sky and another place comes: a phone gives back what the last one left on the card */ tidy(): void
  /** the opening film, live on this very card (birthLive.ts) */
  opening: {
    /** the street rests and the film is laid; true when its first second may be shown. Asked twice, laid once */ ready(facts: import('../hood/birthFilm').BirthFacts): Promise<boolean>
    /** draws it at this second; false: it is not there (never laid, or the card was taken away) */ frame(t: number, dt: number): boolean
    /** only what is still to come of it stays, and the street comes back under it */ back(): void
    /** the street is on the card and may be drawn */ home(): boolean
    /** megabytes of pictures it holds */ mb(): number
    /** it is over, or was never shown: resolves when the street is back */ off(): Promise<void>
  }
  /** the QA stand only: every shader program built so far, by name and the start of its key */
  programs(): string[]
  /** the QA stand only: every texture the scene's materials read now, by name or size */
  textures(): string[]
  dispose(): void
}
export type WarmReport = {/** what each part of a computer's loading took, in ms */ steps?: Record<string, number>; scanMs?: number; uploadMs?: number; compileMs?: number; textures: number; programs: number; ms: number}
export type StageStats = {/** how often the picture stood still for something new since it opened, ms in all, the longest */ stood?: {n: number; ms: number; worst: number; by?: Record<string, number>; breaths?: number}; /** pictures that came more than a third of a second late while he played, the worst, and how many programs were built with it */ late?: {n: number; worst: number; at: string}; /** where the loading is */ phase?: string; /** pictures and shapes on the card that are followed, and pictures put down (look/cold.ts) */ cold?: {held: number; cold: number; ms: number}; /** megabytes of pictures on the card, what the place asks for, how much it was asked to give up (0: nothing), and the large copies the page holds (look/stream.ts) */ card?: {mb: number; want: number; less: number; owed: number; store: number}; /** ms a frame: the street's own thinking, and handing it to the card */ cpu?: number; draw?: number; /** ms from one picture to the next, the long ones too, and how long the card itself works on one (look/cardTime.ts; null: the browser does not say) */ pace?: number; cardMs?: number | null; /** drawn into the smoothed target (look/phonePost.ts) */ smooth?: boolean; /** why it is as sharp as it is: its picture was lost before, the card can smooth, the sharpest it may go */ held?: {hurt: boolean; can: boolean; top: number}; /** rooms whose builder failed (the street stays playable; audit 18.12) */ failed?: {room: string; error: string}[]; /** QA: where the lens is, and the interior frame it is easing to (places/frame.ts) */ lens?: {x: number; y: number; z: number; near: number; fov: number; /** the spring arm's share indoors (1: the whole arm) */ arm: number}; /** objects compiled off the camera after boot (QA) */ lateWarm?: number; /** something new is still held off the camera (QA) */ warming?: boolean; /** shader programs built so far (a rise while he walks is a compile hitch) */ programs?: number; calls: number; triangles: number; ms: number; fps: number; scale: number; mirror: number; textures: number; geometries: number; /** the road is dry: no mirror pass */ dry?: boolean; wet?: number}

const C = (hex: THREE.ColorRepresentation) => new THREE.Color(hex)
const std = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.78, metalness: 0, ...o})

/* ───────────── colour policy ───────────── */

export {bannedColour}
const allowed = (list: readonly string[], skin: VoxelSkin, fallback = '#7a7f89') => { const ok = list.filter(c => !bannedColour(c, skin)); return ok.length ? ok : [fallback] }

/* ───────────── canvas textures ───────────── */

/** the films that are played live in the street, lit like a conversation (hood/triumph.ts, hood/firsts.ts) */
const LIVE_LIT = /^(won|got)-/, MOOD_LIT = /^later-(?!turn)/
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h)
  const t = still(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]) }
  return t
}
/** the ground that belongs to a place (the school, the court): no row of houses is built across it */
const lotsOf = (level: Level): {x0: number; x1: number; z0: number; z1: number}[] => [...(level.hood?.yard ? [level.hood.yard.lot] : []), ...(level.hood?.court ? [level.hood.court.lot] : []), ...(level.hood?.hall ? [level.hood.hall.lot] : []), ...(level.hood?.shops ? [level.hood.shops.club.lot, level.hood.shops.fanlife.lot] : []), ...Object.values(level.hood?.venues ?? {}).map(v => v!.lot)]
function seeded(seed: number) { let s = (seed >>> 0) % 2147483647 || 1984; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

/* ───────────── the stage ───────────── */

/** the missions played at another club's ground: no sign of ours goes up there (rule 135) */
const AWAY_GROUNDS: readonly string[] = ['away-pen', 'europe-night']

/** every `add` anywhere in three bumps this, so the stage knows when something new may need a program (stage → warmNew) */
let addGen = 0
{ const P = THREE.Object3D.prototype as THREE.Object3D & {__lifeAdd?: boolean}
  if (!P.__lifeAdd) { const orig = P.add; P.add = function (this: THREE.Object3D, ...a: THREE.Object3D[]) { addGen++; return orig.apply(this, a) }; P.__lifeAdd = true } }

/** who the people of a flat game are (hood/acts/people.ts): the street's own bodies, each a person of his own */
const PAPER_FOLK: Readonly<Record<Exclude<import('../hood/acts/people').StillWho, 'me' | 'dad'>, {is: {child?: boolean; female?: boolean; grey?: boolean; heavy?: boolean; teen?: boolean; pick?: number}; cut: Outfit['top']['cut']; long: boolean; legs?: Outfit['bottom']['cut']; pants: string; tone: number; hair: number; height: number; seed: number; cap?: boolean; beard?: boolean; glasses?: boolean; scarf?: boolean; /** the body's second haircut */ hair2?: boolean}>> = {
  man: {is: {pick: 2}, cut: 'polo', long: false, pants: '#2f3947', tone: 1, hair: 1, height: 1.79, seed: 301},
  big: {is: {heavy: true}, cut: 'tee', long: false, pants: '#343a42', tone: 2, hair: 0, height: 1.83, seed: 302, beard: true},
  old: {is: {grey: true}, cut: 'cardigan', long: true, legs: 'jeans', pants: '#4a453e', tone: 0, hair: 2, height: 1.72, seed: 303, glasses: true},
  gran: {is: {female: true, grey: true}, cut: 'cardigan', long: true, pants: '#3a3d47', tone: 1, hair: 2, height: 1.6, seed: 304},
  mum: {is: {female: true, pick: 0}, cut: 'tee', long: false, pants: '#2f3a52', tone: 1, hair: 3, height: 1.66, seed: 305},
  girl: {is: {child: true, female: true}, cut: 'tee', long: false, pants: '#3a4a66', tone: 1, hair: 3, height: 1.32, seed: 306},
  boy: {is: {child: true, pick: 0}, cut: 'tee', long: false, pants: '#33415a', tone: 2, hair: 1, height: 1.36, seed: 307},
  teen: {is: {teen: true}, cut: 'hoodie', long: true, pants: '#2b2f38', tone: 1, hair: 0, height: 1.7, seed: 308},
  friend: {is: {teen: true}, cut: 'bomber', long: true, pants: '#2b2f38', tone: 1, hair: 1, height: 1.72, seed: 309, scarf: true},
  capman: {is: {pick: 6}, cut: 'windbreaker', long: true, pants: '#343a42', tone: 2, hair: 1, height: 1.78, seed: 310, cap: true},
  capteen: {is: {teen: true}, cut: 'tee', long: false, pants: '#2b2f38', tone: 3, hair: 1, height: 1.7, seed: 311, cap: true},
  star: {is: {pick: 4}, cut: 'training', long: false, pants: '#2b2f38', tone: 1, hair: 1, height: 1.82, seed: 312},
}

/** what the yard's other boys wear: nobody's colours */
const BOYS = ['#5c7480', '#8a8478', '#4f5b52', '#6d5a66'] as const
export function createStage(o: {/** the whole street is too much for this computer's card, and the next one built is the light one (look/card.ts) */ onSlow?: () => void; standView?: () => 'family' | 'ultras'; /** the rival's ground tonight is played at */ awayAt?: () => RivalId | null; /** what his own hands put on the end (story/ultras.ts) */ broughtTo?: () => number; terraceCalendar?: () => number | null; terraceCue?: () => {time:number;section:number;level:number}; canvas: HTMLCanvasElement; level: Level; spec: MissionSpec; skin: VoxelSkin; quality: Quality; reduced: boolean; gateLabel: string; /** the player's age when the stage is built (the story's, before `setAge`: a new life is 6, a saved one his own) */ heroAge?: number; /** the hood's people: skinned humans when the kit is loaded (the default), or the code-built figures */ people?: 'human' | 'classic'}): Stage {
  const {canvas, level, spec, skin, quality, reduced} = o
  const realCity = level.place === 'street' && !!level.hood?.city?.district
  const cityClub = level.hood?.city?.district.club
  const pilotCity = realCity && pilotTown(cityClub)
  /** what is still on its way when the street is built: the boot card waits for it a little (settle, arrivals.ts). Only
   *  his own look is waited for: the others go on at the first moment nobody sees (human/swap.ts) */
  /** he is out by his own front: the lens keeps outside the wall of the house over the flat (look/district.ts homeHouse) */
  const homeLens = createHomeLens(pilotCity && level.hood?.home ? {wallX: level.hood.home.wallX, doorZ: level.hood.home.door.z, z0: level.hood.home.rooms.room.z0 - 0.6, z1: level.hood.home.rooms.kitchen.z1 + 0.6} : null)
  const offHome = (p: THREE.Vector3, sim: {x: number; z: number}, dt: number | null = null) => homeLens.keep(p, sim, dt, (thresholds?.probe().home ?? 0) > 0)
  const arrivals = createArrivals()
  const phone = onPhone(), small = !phone && onSmallDesk(), lite = lightStreet(quality, phone || onSmallDesk())
  lampsInOneLoop(); lightFaces()
  const renderer = new THREE.WebGLRenderer({canvas, antialias: !lite && !realCity, powerPreference: 'high-performance'})
  // the sharpest the picture is ever drawn; the governor below draws it softer when frames run long (and back again)
  // a phone in a real city has its own ladder, above one drawn pixel per CSS pixel (look/sharp.ts)
  const sharp = lite && realCity ? !phone && !gpuHurt() ? deskCityLadder(window.devicePixelRatio, deskCard() === 'soft') : phoneCityLadder(window.devicePixelRatio, (navigator as Navigator & {deviceMemory?: number}).deviceMemory, gpuHurt()) : null
  const dprMax = sharp ? sharp.max : Math.min(window.devicePixelRatio || 1, realCity ? 1.25 : lite ? 1.25 : 1.75)
  renderer.setPixelRatio(dprMax * (sharp ? sharp.scales[sharp.start]! : 1))
  renderer.info.autoReset = false
  // a shader's log is read only when something is wrong in development: in play, reading it waits for the compile to finish
  // (getProgramInfoLog was a quarter of the walk's CPU, 16.12.2026)
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production'
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  // a home mission keeps its own hour (a grounded boy goes out at night whatever the day's clock says)
  // the hood at dusk: lit like night (lamps, windows) under a graded sky and haze (look/dusk.ts)
  const dusk = !!level.hood && spec.time === 'dusk'
  const night = dusk || (level.house ? level.house.night : spec.time === 'night')
  renderer.toneMappingExposure = dusk ? DUSK.exposure : night ? 1.0 : 0.92
  renderer.outputColorSpace = THREE.SRGBColorSpace
  // a phone in a pilot district has the sun's shadow too: the street read flat without it. A 1024 map over the same ±18 m box,
  // hard-edged PCF, cast only by what the district lays for it (its trees, its houses, the city kit's balconies and awnings)
  const phoneSun = lite && pilotCity
  renderer.shadowMap.enabled = !lite || phoneSun
  // ONE camera in the flat (owner, 15.12.2026): the home block's storeys stand over the flat from its ceiling up, and the
  // street's rig stands higher than that ceiling. While he is in the flat everything above its ceiling is cut away by one
  // plane (a cutaway, as a house is shown in a game); outside it the plane is far above the town. One plane always, so no
  // material ever recompiles at the door (a clipping-plane count is part of a program's key).
  const clipTop = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6)
  renderer.clippingPlanes = [clipTop]
  renderer.shadowMap.type = phoneSun ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap
  const rnd = seeded(spec.seed ^ 0x51ed)
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]!
  const disposables: {dispose(): void}[] = []
  const keep = <T extends {dispose(): void}>(x: T) => { disposables.push(x); return x }

  const cloth: Cloth = {primary: skin.p, secondary: skin.s, trim: skin.t, pattern: skin.pattern, inverse: skin.ik}
  const kitMap = keep(kitTexture(cloth))
  const box = keep(new THREE.BoxGeometry(1, 1, 1))
  const glowTex = keep(cityGlowTexture())
  const noiseTex = (base: string, spread: number, rep: [number, number], cracks = false) => keep(canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h)
    const im = g.getImageData(0, 0, w, h)
    for (let i = 0; i < im.data.length; i += 4) { const n = (rnd() - 0.5) * spread; im.data[i]! += n; im.data[i + 1]! += n; im.data[i + 2]! += n }
    g.putImageData(im, 0, 0)
    if (cracks) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; for (let k = 0; k < 6; k++) { g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let s = 0; s < 8; s++) { x += (rnd() - 0.5) * 30; y += (rnd() - 0.5) * 30; g.lineTo(x, y) } g.stroke() } }
  }, rep))
  const signTex = (text: string, bg: string, fg: string, w = 512, h = 128) => keep(canvasTex(w, h, g => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'
    let size = h * 0.62
    const f = (s: number) => headFont(s)
    g.font = f(size)
    while (g.measureText(text).width > w * 0.88 && size > 10) { size -= 2; g.font = f(size) }
    g.fillText(text, w / 2, h / 2 + 2)
  }))

  const scene = new THREE.Scene()
  // the rooms' real furniture is fetched as he comes near (look/props.ts)
  const propKeep = keepProps(scene)
  // the number of lights never changes while he walks (lightKeeper.ts): a hidden lamp is a dark lamp, never a recompile
  const lightKeeper = createLightKeeper(scene)
  const cam = new THREE.PerspectiveCamera(56, 1, 0.05, 1600)
  // the real district is seen down its avenues: a lighter haze than the made-up street's, so blocks fade by distance
  const CITY_FOG = 0.0026
  scene.add(cam)

  /* sky, light, weather */
  // a deeper sky and a warm haze band at the horizon: the air has depth (GTA's afternoons are smog-gold, its nights ink)
  const skyTop = night ? '#02040a' : '#2f63a6', skyMid = night ? '#0f1730' : '#9fbbd4', glowC = night ? '#3a1f2e' : '#f0cfa0'
  scene.fog = new THREE.FogExp2(dusk ? DUSK.fog : night ? '#0a0d19' : '#b5c3cc', dusk ? DUSK.fogDensity : level.place === 'road' ? 0.0035 : level.place === 'flat' ? 0.004 : level.hood?.city ? CITY_FOG : 0.0075)
  const skyMat = keep(new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {uTop: {value: C(skyTop)}, uMid: {value: C(skyMid)}, uGlow: {value: C(glowC)}},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 uTop,uMid,uGlow; varying vec3 vP; void main(){ float h=vP.y; vec3 c=mix(uMid,uTop,smoothstep(0.,.55,h)); c=mix(c,uGlow,smoothstep(.25,0.,abs(h-.02))*smoothstep(.2,-.9,vP.z)); gl_FragColor=vec4(c,1.); }'}))
  const sky = new THREE.Mesh(keep(new THREE.SphereGeometry(1400, 32, 16)), skyMat); sky.visible = !dusk; scene.add(sky)
  if (night && !dusk) {
    const st = new Float32Array(900 * 3)
    for (let i = 0; i < 900; i++) { const a = rnd() * Math.PI * 2, e = 0.08 + rnd() * 1.3, r = 1300; st[i * 3] = Math.cos(a) * Math.cos(e) * r; st[i * 3 + 1] = Math.sin(e) * r; st[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(st, 3))
    scene.add(new THREE.Points(g, keep(new THREE.PointsMaterial({color: '#cfd8ff', size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8}))))
  }
  // less fill, more key: shadows that go somewhere, a sun with a colour, a sky that is blue from above and warm from the ground
  const hemi = dusk ? new THREE.HemisphereLight('#86a2d8', '#4a3a3e', 0.62) : new THREE.HemisphereLight(night ? '#5a6ea8' : '#cfe0f5', night ? '#14100f' : '#5a4a3a', night ? 0.34 : 0.62)
  if(pilotCity) {
    hemi.intensity += night ? .34 : .26
    hemi.groundColor.set(night ? '#554e56' : '#927d70')
  }
  scene.add(hemi)
  const key = new THREE.DirectionalLight(dusk ? '#ffbe94' : night ? '#dce8ff' : '#ffdcb0', dusk ? 1.6 : night ? 0.8 : 2.9)
  if (pilotCity) key.intensity *= .88
  key.castShadow = !lite || phoneSun; key.shadow.mapSize.setScalar(realCity ? 1024 : 1536)
  Object.assign(key.shadow.camera, {left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 140})
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 3
  // the Blender pieces' coarse shadow casters (look/kitDress.ts) are drawn by this camera only
  key.shadow.camera.layers.enable(SHADOW_LAYER)
  scene.add(key, key.target)
  const SF = new THREE.Vector3(), SR = new THREE.Vector3(), SU = new THREE.Vector3(), SD = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0)
  const rim = new THREE.PointLight('#ffb886', night ? 6 : 2, 6, 2); scene.add(rim)
  const fill = new THREE.PointLight('#9fb6ff', night ? 3 : 1, 7, 2); scene.add(fill)
  let rain: THREE.Points | null = null
  if (spec.weather === 'rain' || spec.weather === 'cold') {
    const n = lite ? 900 : 2400, p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { p[i * 3] = (rnd() - 0.5) * 40; p[i * 3 + 1] = rnd() * 20; p[i * 3 + 2] = (rnd() - 0.5) * 40 }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    rain = new THREE.Points(g, keep(new THREE.PointsMaterial({color: spec.weather === 'cold' ? '#eef2ff' : '#9fb3cf', size: spec.weather === 'cold' ? 0.09 : 0.05, transparent: true, opacity: 0.7, depthWrite: false})))
    scene.add(rain)
  }

  /* ground + the shared street pieces */
  const wet = spec.weather === 'rain' || dusk
  // the ground's materials, by surface: the loom tiles replace the canvas ones when they arrive (surfaces.ts)
  const grounds: Record<SurfaceName, THREE.MeshStandardMaterial[]> = {asphalt: [], slabs: [], concrete: [], boards: [], tiles: [], carpet: []}
  // by day the road dries: look/daylight.ts takes the shine off it and lifts its colour
  const ground = (name: SurfaceName, m: THREE.MeshStandardMaterial) => { grounds[name].push(m); if (dusk && level.hood) m.userData.dayGround = true; return m }
  const asphalt = noiseTex('#202227', 26, [3, 80], true)
  const tile = keep(canvasTex(256, 256, (g, w) => { g.fillStyle = '#6b6a6e'; g.fillRect(0, 0, w, w); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 95 + rnd() * 25; g.fillStyle = `rgb(${v},${v - 2},${v - 4})`; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60) } }, [2, 40]))
  const plaster = ['#e9e3d6', '#ddd5c5', '#efe7d7', '#cfc8bb', '#e4d8c3', '#d8cfbf']
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), tmp3 = new THREE.Vector3(), closeAt = new THREE.Vector3()
  let closeK = 0
  const lampLights: THREE.PointLight[] = []
  const lampZ: number[] = []
  // a ground you can walk into begins at its wall: the street's floor stops there (the pitch lies below it)
  const zStart = level.bounds.z1 + 30, zEnd = level.hood?.stand ? level.hood.stand.wallZ + 1 : level.goal.z - 60, span = zStart - zEnd, zMid = (zStart + zEnd) / 2

  const addRoad = (half: number, walk: number) => {
    const road = new THREE.Mesh(keep(new THREE.PlaneGeometry(half * 2, span)), keep(ground('asphalt', new THREE.MeshStandardMaterial({map: asphalt, roughness: wet ? 0.16 : 0.38, metalness: wet ? 0.5 : 0.2}))))
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0, zMid); road.receiveShadow = true; scene.add(road)
    for (const side of [-1, 1]) {
      const pave = new THREE.Mesh(box, keep(ground('slabs', new THREE.MeshStandardMaterial({map: tile, roughness: wet ? 0.3 : 0.8}))))
      pave.scale.set(walk - half, 0.16, span); pave.position.set(side * (half + (walk - half) / 2), 0.08, zMid); pave.receiveShadow = true; scene.add(pave)
      const kerb = new THREE.Mesh(box, keep(std('#9a958c'))); kerb.scale.set(0.22, 0.18, span); kerb.position.set(side * half, 0.09, zMid); scene.add(kerb)
    }
    const n = Math.floor(span / 5)
    const dashes = new THREE.InstancedMesh(box, keep(std('#cfc9bc', {roughness: 0.55})), n * (level.place === 'road' ? 2 : 1))
    let i = 0
    for (let k = 0; k < n; k++) for (const x of level.place === 'road' ? [-2.1, 2.1] : [0]) { m4.makeScale(0.16, 0.01, 2.2).setPosition(x, 0.006, zStart - k * 5); dashes.setMatrixAt(i++, m4) }
    scene.add(dashes)
    // a street is lived on: scraps of paper and cups on the pavement, a drain cover, bollards by the kerb
    const nl = Math.floor(span / 2.2)
    const litter = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(0.22, 0.3).rotateX(-Math.PI / 2)), keep(std('#e9e4d8', {roughness: 0.9, side: THREE.DoubleSide})), nl)
    for (let k = 0; k < nl; k++) { const side = rnd() < 0.5 ? -1 : 1; const x = side * (half + 0.4 + rnd() * (walk - half - 0.8)); q.setFromAxisAngle(up, rnd() * 6.28); m4.compose(tmp.set(x, 0.17, zStart - rnd() * span), q, tmp2.set(0.6 + rnd(), 1, 0.6 + rnd())); litter.setMatrixAt(k, m4); litter.setColorAt(k, C(rnd() < 0.3 ? '#cfc4a8' : rnd() < 0.5 ? '#e9e4d8' : '#b9b4a8')) }
    litter.receiveShadow = true; scene.add(litter)
    const nb = Math.floor(span / 11)
    const bollards = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.07, 0.09, 0.9, 10)), keep(std('#2d3038', {metalness: 0.4, roughness: 0.5})), nb * 2)
    for (let k = 0; k < nb; k++) for (const [j, side] of [-1, 1].entries()) { m4.makeTranslation(side * (half + 0.45), 0.6, zStart - 6 - k * 11 + (j ? 5.5 : 0)); bollards.setMatrixAt(k * 2 + j, m4) }
    bollards.castShadow = !lite; scene.add(bollards)
    const drains = new THREE.InstancedMesh(box, keep(std('#3a3c42', {metalness: 0.6, roughness: 0.5})), Math.floor(span / 14))
    for (let k = 0; k < drains.count; k++) { m4.makeScale(0.5, 0.012, 0.3).setPosition((k % 2 ? 1 : -1) * (half - 0.35), 0.006, zStart - 7 - k * 14); drains.setMatrixAt(k, m4) }
    scene.add(drains)
    // the rain leaves the road in mirrors: puddles along the kerb and in the camber
    if (wet && !dusk) {
      const np = Math.floor(span / 7)
      const puddles = new THREE.InstancedMesh(keep(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2)), keep(new THREE.MeshStandardMaterial({color: '#1a1d24', roughness: 0.04, metalness: 0.9, transparent: true, opacity: 0.85})), np)
      for (let k = 0; k < np; k++) { q.setFromAxisAngle(up, rnd() * 3); m4.compose(tmp.set((rnd() - 0.5) * half * 1.6, 0.012, zStart - rnd() * span), q, tmp2.set(0.6 + rnd() * 1.6, 1, 0.4 + rnd() * 0.8)); puddles.setMatrixAt(k, m4) }
      scene.add(puddles)
    }
  }

  let wideCity: WideDress | null = null
  let districtDress: DistrictDress | null = null, busRide: BusRide | null = null
  const duskBlocks: Block[] = [], duskFacades: THREE.MeshStandardMaterial[] = [], mainFronts: THREE.Object3D[] = []
  const addBuildings = (walk: number, from: number, to: number, gaps: number[]) => {
    const blocks: {x: number; z: number; w: number; h: number; c: string}[] = [], wins: {x: number; y: number; z: number; lit: boolean; warm: boolean; side: number}[] = []
    for (const side of [-1, 1]) {
      let z = from
      while (z > to) {
        const w = 7 + rnd() * 9, zc = z - w / 2
        if (gaps.some(c => Math.abs(zc - c) < w / 2 + 8)) { z -= 4; continue }
        const h = 9 + Math.floor(rnd() * 6) * 3.2
        blocks.push({x: side * (walk + 5), z: zc, w, h, c: pick(plaster)})
        for (let fl = 1; fl * 3.2 + 1 < h; fl++) for (let k = 0; k < Math.floor(w / 2.6); k++) wins.push({x: side * (walk - 0.04), y: fl * 3.2 + 0.4, z: z - 1.3 - k * 2.6, lit: rnd() < (night ? 0.42 : 0.1), warm: rnd() < 0.7, side})
        z -= w + (rnd() < 0.2 ? 2 : 0.2)
      }
    }
    // the home block is one building over the whole flat: a party wall between two blocks would stand in his living room
    if (level.hood?.home) { const R = level.hood.home.rooms, z0 = R.room.z0 - 0.6, z1 = R.kitchen.z1 + 0.6, hit = blocks.filter(b => b.x < 0 && b.z + b.w / 2 > z0 && b.z - b.w / 2 < z1)
      if (hit.length) { const lo = Math.min(z0, ...hit.map(b => b.z - b.w / 2)), hi = Math.max(z1, ...hit.map(b => b.z + b.w / 2)), one = hit[0]!; for (const b of hit) blocks.splice(blocks.indexOf(b), 1); blocks.push({...one, z: (lo + hi) / 2, w: hi - lo}) } }
    if (dusk) duskBlocks.push(...blocks)
    const facade = noiseTex('#ffffff', 22, [1, 1])
    const b = new THREE.InstancedMesh(box, keep(new THREE.MeshStandardMaterial({map: facade, roughness: 0.95})), blocks.length)
    blocks.forEach((x, i) => { m4.makeScale(10, x.h, x.w).setPosition(x.x, x.h / 2, x.z); b.setMatrixAt(i, m4); b.setColorAt(i, C(x.c)) }); b.receiveShadow = true; scene.add(b)
    if (dusk) duskFacades.push(b.material as THREE.MeshStandardMaterial)
    const plinth = new THREE.InstancedMesh(box, keep(std('#ffffff')), blocks.length)
    blocks.forEach((x, i) => { m4.makeScale(10.3, 3, x.w).setPosition(x.x, 1.5, x.z); plinth.setMatrixAt(i, m4); plinth.setColorAt(i, C(x.c).multiplyScalar(0.55)) }); scene.add(plinth)
    const winGeo = keep(new THREE.PlaneGeometry(1.2, 1.6))
    const warm = new THREE.InstancedMesh(winGeo, keep(new THREE.MeshBasicMaterial({color: C('#ffb27a').multiplyScalar(night ? 1.6 : 0.9), toneMapped: false})), wins.length)
    const cool = new THREE.InstancedMesh(winGeo, keep(new THREE.MeshBasicMaterial({color: C('#9ec2ff').multiplyScalar(night ? 1.3 : 0.8), toneMapped: false})), wins.length)
    const dark = new THREE.InstancedMesh(winGeo, keep(std(night ? '#2a2f3c' : '#5d6b7d', {roughness: 0.2, metalness: 0.5})), wins.length)
    let nw = 0, nc = 0, nd = 0
    for (const w of wins) { q.setFromAxisAngle(up, -w.side * Math.PI / 2); m4.compose(tmp.set(w.x, w.y, w.z), q, one); if (!w.lit) dark.setMatrixAt(nd++, m4); else if (w.warm) warm.setMatrixAt(nw++, m4); else cool.setMatrixAt(nc++, m4) }
    warm.count = nw; cool.count = nc; dark.count = nd; scene.add(warm, cool, dark)
    if (dusk) mainFronts.push(b, plinth, warm, cool, dark)
    // shop fronts with the club's own words over them
    const words = [skin.strings.kiosk, skin.strings.cafe, skin.strings.snack, skin.strings.shop, skin.strings.news, skin.strings.ticket].filter((x): x is string => !!x)
    for (const side of [-1, 1]) for (let z = from - 8; z > to + 10; z -= 22 + rnd() * 10) {
      if (gaps.some(c => Math.abs(z - c) < 9)) continue
      if (words.length) {
        const sg = new THREE.Mesh(keep(new THREE.PlaneGeometry(4.2, 1.05)), keep(new THREE.MeshBasicMaterial({map: signTex(pick(words), rnd() < 0.5 ? skin.t : '#101521', rnd() < 0.45 ? skin.p : '#f3efe6'), toneMapped: false})))
        sg.rotation.y = -side * Math.PI / 2; sg.position.set(side * (walk - 0.05), 3.6, z); scene.add(sg)
      }
      const aw = new THREE.Mesh(box, keep(std(rnd() < 0.5 ? skin.p : '#2d3a52'))); aw.scale.set(1.6, 0.12, 4.4); aw.position.set(side * (walk - 0.8), 2.8, z); aw.rotation.z = side * 0.25; aw.castShadow = true; scene.add(aw)
      const shop = new THREE.Mesh(keep(new THREE.PlaneGeometry(3.8, 2.2)), keep(new THREE.MeshBasicMaterial({color: C('#ffcf9e').multiplyScalar(night ? 1.1 : 0.7), toneMapped: false}))); shop.rotation.y = -side * Math.PI / 2; shop.position.set(side * (walk - 0.04), 1.3, z); scene.add(shop)
    }
    // trees, never where green is a rival's
    if (!dusk) {
      const trunks: [number, number][] = [], crowns: [number, number, number, number][] = []
      for (const side of [-1, 1]) for (let z = from - 4; z > to + 10; z -= 27) { if (gaps.some(c => Math.abs(z - c) < 9)) continue; trunks.push([side * (level.half + 2.6), z]); for (let k = 0; k < 4; k++) crowns.push([side * (level.half + 2.6) + (rnd() - 0.5) * 1.4, 4.2 + rnd() * 1.6, z + (rnd() - 0.5) * 1.4, 0.9 + rnd() * 0.6]) }
      const tm = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.12, 0.18, 4, 8)), keep(std('#3d2c22')), trunks.length)
      trunks.forEach(([x, z], i) => { m4.makeTranslation(x, 2, z); tm.setMatrixAt(i, m4) }); tm.castShadow = !lite; scene.add(tm)
      const cm = new THREE.InstancedMesh(keep(new THREE.IcosahedronGeometry(1, 1)), keep(std('#2f4a33', {roughness: 0.9, flatShading: true})), crowns.length)
      crowns.forEach(([x, y, z, r], i) => { m4.makeScale(r, r * 0.85, r).setPosition(x, y, z); cm.setMatrixAt(i, m4); cm.setColorAt(i, C('#2f4a33').lerp(C('#4a5e33'), rnd())) }); cm.castShadow = !lite; scene.add(cm)
    }
  }

  const addLamps = (half: number, from: number, to: number, every: number) => {
    for (let z = from; z > to; z -= every) lampZ.push(z)
    if (dusk) { for (let k = 0; k < (lite ? 3 : 5); k++) { const pl = new THREE.PointLight('#ff9c62', 40, 20, 1.6); scene.add(pl); lampLights.push(pl) } return }
    const poles = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.07, 0.1, 6.5, 8)), keep(std('#22252c')), lampZ.length * 2)
    const heads = new THREE.InstancedMesh(keep(new THREE.CapsuleGeometry(0.14, 0.9, 4, 8).rotateZ(Math.PI / 2)), keep(new THREE.MeshBasicMaterial({color: C('#ffd9b8').multiplyScalar(night ? 3.2 : 1), toneMapped: false})), lampZ.length * 2)
    const pools = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({map: glowTex, color: C('#ff9c5c').multiplyScalar(night ? 0.85 : 0), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})), lampZ.length * 2)
    let li = 0
    for (const z of lampZ) for (const side of [-1, 1]) {
      const x = side * (half + 1.2)
      m4.makeTranslation(x, 3.25, z); poles.setMatrixAt(li, m4)
      m4.makeTranslation(x - side * 0.6, 6.5, z); heads.setMatrixAt(li, m4)
      q.setFromAxisAngle(tmp.set(1, 0, 0), -Math.PI / 2); m4.compose(new THREE.Vector3(x - side * 1.2, 0.03, z), q, new THREE.Vector3(9, 9, 1)); pools.setMatrixAt(li, m4)
      li++
    }
    scene.add(poles, heads); if (night) scene.add(pools)
    if (night) for (let k = 0; k < (lite ? 4 : 8); k++) { const pl = new THREE.PointLight('#ffb07a', 55, 24, 1.6); scene.add(pl); lampLights.push(pl) }
  }

  const addPennants = (walk: number, from: number, to: number) => {
    const pz: number[] = []; for (let z = from; z > to; z -= 34) pz.push(z)
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.45, 0, 0, 0.45, 0, 0, 0, -1.1, 0]), 3)); g.computeVertexNormals()
    const pens = new THREE.InstancedMesh(g, keep(new THREE.MeshStandardMaterial({color: '#ffffff', side: THREE.DoubleSide, roughness: 0.7, emissive: '#222222'})), pz.length * 18)
    let i = 0
    for (const z of pz) for (let j = 0; j < 18; j++) { const x = -walk + 1 + j * ((walk * 2 - 2) / 17); m4.makeRotationY((rnd() - 0.5) * 0.3).setPosition(x, 7.6 - (1 - (x / walk) ** 2) * 0.9, z); pens.setMatrixAt(i, m4); pens.setColorAt(i, C(j % 2 ? skin.s : skin.p)); i++ }
    scene.add(pens)
  }

  /** the ground at the end of the road: a lit bowl, floodlights, the gate in the club's word for it */
  const standRnd = seeded(spec.seed ^ 0x57a9d), standFloor = (m: THREE.MeshStandardMaterial) => ground('concrete', m)
  const towers: THREE.Sprite[] = []
  let gateLight: THREE.PointLight | null = null
  let bowl: THREE.Object3D | null = null
  /** the hour's own haze, and what was last set over it */
  let airBase = 0, airSet = -1
  let standDress: {dispose?: () => void; update(t: number, roar?: number, eyeZ?: number, hero?: {x: number; y: number; z: number}, ball?: {x: number; z: number} | null, eyeX?: number): void} | null = null, roarK = 0, surge = SURGE0
  /** who on the steps is out of a film's picture (between its lens and its people, or gone home), and whether the steps hold real people yet */
  /** the lines of the picture's sight this frame (nobody stands across them) */ const sights: [number, number, number, number][] = []
  const loadAt = new THREE.Vector3(), loadAxis = new THREE.Vector3(), loadOff = new THREE.Vector3()
  /** whoever is out of a picture that is of him alone (lens.ts → alonePicture) */ const coy = new Set<THREE.Object3D>()
  let terraceHide: import('./look/terracePeople').TerraceHide | null = null, peopled: 0 | 1 | 2 = 0, groundQuiet = false
  let pitchMen: ((m: {tl: import('../hood/liveMatch').Timeline; sec: number} | null | undefined, t: number) => import('../hood/pitchPlay').PitchFrame | null) | null = null
  const addGround = (z: number, wallZ: number) => {
    // a quarter of Athens he only walks (hood/quarter): its ground, if it has one, stands where it stands (look/district.ts)
    if (isQuarter(cityClub)) return
    // the inside of the ground is real beyond the gate (look/stand.ts): the bowl stands round it, a little further back
    const inside = level.hood?.stand ?? null
    const stad = new THREE.Group(); stad.position.set(0, 0, inside ? z - 22 : z)
    // a city with its landmark painted at the end of the road keeps only the gate: the bowl and its floodlights
    // would stand exactly where the Acropolis, the towers or the bridge are
    if (!skyline && !(pilotCity && level.hood?.city?.district.groundShape?.length)) scene.add(stad)
    const shell = new THREE.Mesh(keep(new THREE.CylinderGeometry(78, 84, 26, 48, 1, true)), keep(std('#2b2f3a', {side: THREE.DoubleSide}))); shell.position.y = 13; stad.add(shell)
    const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(80, 1.2, 6, 64)), keep(new THREE.MeshBasicMaterial({color: C(skin.p).multiplyScalar(1.6), toneMapped: false}))); ring.rotation.x = Math.PI / 2; ring.position.y = 26.5; stad.add(ring)
    // the bowl alone (shell and ring), so a ground's picture can take its place (look/flowStreet.ts)
    bowl = new THREE.Group(); stad.add(bowl); bowl.add(shell, ring)
    const glow = new THREE.Mesh(keep(new THREE.PlaneGeometry(420, 200)), keep(new THREE.MeshBasicMaterial({map: glowTex, color: C(night ? '#cfe0ff' : '#ffffff').multiplyScalar((night ? 0.9 : 0.25) * (skyline ? 0.3 : 1)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}))); glow.position.set(0, 50, -40); stad.add(glow)
    for (const [x, zz] of (dusk ? [] : [[-70, 40], [70, 40], [-70, -40], [70, -40]]) as readonly (readonly [number, number])[]) {
      const tw = new THREE.Mesh(box, keep(new THREE.MeshStandardMaterial({color: '#30343e', fog: false}))); tw.scale.set(2.2, 82, 2.2); tw.position.set(x, 41, zz); stad.add(tw)
      const lamp = new THREE.Mesh(box, keep(new THREE.MeshBasicMaterial({color: C('#eaf2ff').multiplyScalar(night ? 7 : 1.5), toneMapped: false, fog: false}))); lamp.scale.set(12, 6, 1.2); lamp.position.set(x, 84, zz); lamp.lookAt(0, 0, 0); stad.add(lamp)
      if (night) { const halo = new THREE.Sprite(keep(new THREE.SpriteMaterial({map: glowTex, color: C('#dfe9ff').multiplyScalar(1.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}))); halo.scale.set(70, 70, 1); halo.position.set(x, 84, zz); stad.add(halo); towers.push(halo) }
    }
    // (old Bloomfield and Leoforos have their own measured face and gates, look/bloomfieldOld.ts: the plain portal stood behind it as a grey box)
    if (inside) {
      if (!(READY.stand && (level.hood?.city?.district.club === 'panathinaikos' || !!rivalGround(level.hood?.city?.district.club) || (level.hood?.city?.district.club === 'hapoel-tel-aviv' && oldBloomfield(level.hood.year ?? 1990))))) mountGate(scene,inside,wallZ,box,keep,std,skin.t,pilotCity && !AWAY_GROUNDS.includes(spec.template) ? cityClub : undefined,lite)
      const matchField = new THREE.Group()
      matchField.name = 'matchday-field'
      scene.add(matchField)
      standDress = dressStand({eye: cam, lit: () => day?.light.lit ?? 1, quiet: () => groundQuiet, hide: () => terraceHide, peopled: how => { peopled = how }, field:matchField, standView:o.standView, awayAt:o.awayAt, brought:o.broughtTo, pilotClub: pilotCity ? cityClub : undefined, calendar: o.terraceCalendar?.() != null ? o.terraceCalendar : pilotCity ? () => level.hood?.year ?? 1988 : undefined, support: o.terraceCue, reduced, scene, plan: inside, skin, lite, night, rnd: standRnd, keep, std, floor: standFloor, banned: h => bannedColour(h, skin)})
      // the match on the pitch (pitchPlay.ts): twenty-two shapes in two colours and a ball, played from the night's timeline
      { const ours = bannedColour(skin.p, skin) ? '#8a8f99' : skin.p, lum = (h: string) => { const c = C(h); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 }
        const theirs = lum(ours) > 0.5 ? '#23252b' : '#efe9dc'
        const bodyG = keep(new THREE.CapsuleGeometry(0.32, 1.0, 3, 8)), headG = keep(new THREE.SphereGeometry(0.2, 8, 6))
        const bodies = new THREE.InstancedMesh(bodyG, keep(std('#ffffff', {roughness: 0.8})), 22), heads = new THREE.InstancedMesh(headG, keep(std('#d9a47a', {roughness: 0.8})), 22)
        for (let i = 0; i < 22; i++) bodies.setColorAt(i, C(i < 11 ? (i === 0 ? '#3a8f5a' : ours) : (i === 11 ? '#5b6472' : theirs)))
        const ballM = ballsFor(keep, lite).mesh(ballOf(level.hood?.year ?? null, 'pitch', 'match')); ballM.scale.setScalar(2); ballM.castShadow = false
        // the men themselves (look/pitchBodies.ts): these shapes stand until they arrive
        const squad = pitchBodies(matchField, {ours, theirs, keeper: ['#3a8f5a', '#5b6472'], arrived: () => {}}); keep(squad)
        const mid = {x: (inside.pitch.x0 + inside.pitch.x1) / 2, z: (inside.pitch.z0 + inside.pitch.z1) / 2}
        bodies.visible = heads.visible = ballM.visible = false; bodies.frustumCulled = heads.frustumCulled = false; matchField.add(bodies, heads, ballM)
        let played: {tl: object; p: import('../hood/pitchPlay').PitchPlay} | null = null
        pitchMen = (m, t) => {
          const on = !!m && m.sec >= 0; ballM.visible = on; bodies.visible = heads.visible = on && !squad.up
          if (!on && squad.up) { if (cam.position.z < inside.wallZ && !groundQuiet) squad.lay(warmUpMen(mid.x, mid.z, reduced ? 0 : t), inside.pitch.y, t); else squad.hide() }
          if (!on || !m) return null
          if (!played || played.tl !== m.tl) played = {tl: m.tl, p: pitchPlay(m.tl, {x0: inside.pitch.x0, x1: inside.pitch.x1, z0: inside.pitch.z0, z1: inside.pitch.z1}, 11)}
          const f = pitchAt(played.p, m.sec), y = inside.pitch.y
          if (squad.up) squad.lay(f.men, y, t)
          else f.men.forEach((mm, i) => { const bob = Math.abs(Math.sin(t * 9 + i)) * 0.06 * mm.run
            m4.compose(tmp.set(mm.x, y + 0.82 + bob, mm.z), q.setFromAxisAngle(up, mm.face), one); bodies.setMatrixAt(i, m4)
            m4.compose(tmp.set(mm.x, y + 1.62 + bob, mm.z), q, one); heads.setMatrixAt(i, m4) })
          bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true
          ballM.position.set(f.ball.x, y + f.ball.y, f.ball.z)
          return f
        } }
    } else {
      const wall = new THREE.Mesh(box, keep(std('#3c3f48'))); wall.scale.set(46, 10, 2); wall.position.set(0, 5, wallZ); wall.receiveShadow = true; scene.add(wall)
      const frame = new THREE.Mesh(box, keep(std(skin.t))); frame.scale.set(8.6, 7, 2.4); frame.position.set(0, 3.5, wallZ + 0.1); scene.add(frame)
      const hole = new THREE.Mesh(keep(new THREE.PlaneGeometry(6, 5.4)), keep(new THREE.MeshBasicMaterial({color: C('#f4f7ff').multiplyScalar(2.2), toneMapped: false}))); hole.position.set(0, 2.7, wallZ + 1.35); scene.add(hole)
    }
    // somebody else's ground (the away end, a night abroad) carries neither our gate nor our ground's name
    // (nor does the real ground of the pilot cities: its own plates and sheets say it; the board floated over the piers, in English)
    const theirs = AWAY_GROUNDS.includes(spec.template) || (pilotCity && !!level.hood?.city?.district.groundShape?.length)
    if (!theirs) { const sign = new THREE.Mesh(keep(new THREE.PlaneGeometry(8, 2)), keep(new THREE.MeshBasicMaterial({map: signTex(o.gateLabel, skin.p, '#ffffff'), toneMapped: false}))); sign.position.set(0, 8.2, wallZ + 1.3); scene.add(sign) }
    const ground = theirs ? null : skin.stadium ?? skin.strings.ground
    if (ground) { const gs = new THREE.Mesh(keep(new THREE.PlaneGeometry(26, 3.2)), keep(new THREE.MeshBasicMaterial({map: signTex(ground, '#0d1018', '#f3efe6', 1024, 128), toneMapped: false}))); gs.position.set(0, 12.2, wallZ - 1.2); scene.add(gs) }
    const gl = new THREE.PointLight('#e8f0ff', night ? 140 : 30, 30, 1.6); gl.position.set(0, 5, wallZ + 8); scene.add(gl); gateLight = gl
  }


  /** every crossing is a street you may walk down: pavements, shop fronts, windows, a barrier where the walk ends */
  const addSideStreets = () => {
    const w = level.walk, far = 120
    const tileM = keep(ground('slabs', new THREE.MeshStandardMaterial({map: tile, roughness: wet ? 0.3 : 0.8})))
    const blocks: {x: number; z: number; w: number; h: number; c: string}[] = [], wins: {x: number; y: number; z: number; lit: boolean; warm: boolean; face: number}[] = []
    const fronts: {x: number; z: number; face: number}[] = []
    for (const cz of level.crossings) {
      for (const side of [-1, 1]) for (const zz of [cz + 5.6, cz - 5.6]) {
        const pv = new THREE.Mesh(box, tileM); pv.scale.set(far - w, 0.16, 3.2); pv.position.set(side * (w + (far - w) / 2), 0.08, zz); pv.receiveShadow = true; scene.add(pv)
      }
      for (const side of [-1, 1]) for (const row of [1, -1]) {
        const zz = cz + row * 12, face = row > 0 ? Math.PI : 0, fz = cz + row * 7.02
        let x = w + 10
        while (x < far) {
          let bw = 7 + rnd() * 8
          const h = 9 + Math.floor(rnd() * 5) * 3.2
          // the school's lot is the school's (places/school.ts): the row stops at its near wall and starts again at its far one
          // (and the court's is the court's, places/court.ts; `x` runs outward on either side, so a western lot is read mirrored)
          const lot = lotsOf(level).filter(q => side > 0 ? q.x0 > 0 : q.x1 < 0).map(q => side > 0 ? q : {x0: -q.x1, x1: -q.x0, z0: q.z0, z1: q.z1}).find(q => zz > q.z0 - 5 && zz < q.z1 + 5 && x + bw > q.x0 && x < q.x1) ?? null
          if (lot) { if (lot.x0 - x > 1.2) bw = lot.x0 - x; else { x = lot.x1; continue } }
          const cx = side * (x + bw / 2)
          blocks.push({x: cx, z: zz, w: bw, h, c: pick(plaster)})
          for (let fl = 1; fl * 3.2 + 1 < h; fl++) for (let k = 0; k < Math.floor(bw / 2.6); k++) wins.push({x: side * (x + 1.3 + k * 2.6), y: fl * 3.2 + 0.4, z: fz, lit: rnd() < (night ? 0.42 : 0.1), warm: rnd() < 0.7, face})
          if (x < level.side + 4 && rnd() < 0.55) fronts.push({x: cx, z: fz, face})
          x += bw + 0.3
        }
      }
      // where the walk ends: a barrier across each pavement, lit
      for (const side of [-1, 1]) for (const zz of [cz + 5.6, cz - 5.6]) {
        const b = new THREE.Mesh(box, keep(std('#f3efe6', {emissive: C('#f3efe6'), emissiveIntensity: night ? 0.35 : 0.05}))); b.scale.set(0.12, 1.0, 3); b.position.set(side * (level.side + 0.8), 0.6, zz); scene.add(b)
        const s2 = new THREE.Mesh(box, keep(std('#2b2f3a'))); s2.scale.set(0.14, 0.18, 3.02); s2.position.set(side * (level.side + 0.8), 0.75, zz); scene.add(s2)
      }
    }
    // lamps down every side street, a warm pool under each: the way in is lit
    const lamps: [number, number][] = []
    for (const cz of level.crossings) for (const side of [-1, 1]) for (let x = w + 9; x < level.side + 2; x += 13) lamps.push([side * x, cz + (Math.round(x / 13) % 2 ? 6.6 : -6.6)])
    const poles = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.06, 0.09, 5.4, 8)), keep(std('#22252c')), lamps.length)
    const heads = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(0.22, 10, 8)), keep(new THREE.MeshBasicMaterial({color: C('#ffd9b8').multiplyScalar(night ? 3.2 : 1), toneMapped: false})), lamps.length)
    const pools = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({map: glowTex, color: C('#ff9c5c').multiplyScalar(night ? 0.9 : 0), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})), lamps.length)
    lamps.forEach(([x, z], i) => {
      m4.makeTranslation(x, 2.7, z); poles.setMatrixAt(i, m4)
      m4.makeTranslation(x, 5.45, z); heads.setMatrixAt(i, m4)
      q.setFromAxisAngle(tmp.set(1, 0, 0), -Math.PI / 2); m4.compose(new THREE.Vector3(x, 0.03, z), q, new THREE.Vector3(8, 8, 1)); pools.setMatrixAt(i, m4)
    })
    scene.add(poles, heads); if (night) scene.add(pools)
    const facade = noiseTex('#ffffff', 22, [1, 1])
    const b = new THREE.InstancedMesh(box, keep(new THREE.MeshStandardMaterial({map: facade, roughness: 0.95})), blocks.length)
    blocks.forEach((x, i) => { m4.makeScale(x.w, x.h, 10).setPosition(x.x, x.h / 2, x.z); b.setMatrixAt(i, m4); b.setColorAt(i, C(x.c)) }); b.receiveShadow = true; scene.add(b)
    const winGeo = keep(new THREE.PlaneGeometry(1.2, 1.6))
    const warm = new THREE.InstancedMesh(winGeo, keep(new THREE.MeshBasicMaterial({color: C('#ffb27a').multiplyScalar(night ? 1.6 : 0.9), toneMapped: false})), wins.length)
    const dark = new THREE.InstancedMesh(winGeo, keep(std(night ? '#2a2f3c' : '#5d6b7d', {roughness: 0.2, metalness: 0.5})), wins.length)
    let nw = 0, nd = 0
    for (const x of wins) { q.setFromAxisAngle(up, x.face); m4.compose(tmp.set(x.x, x.y, x.z), q, one); if (x.lit && x.warm) warm.setMatrixAt(nw++, m4); else dark.setMatrixAt(nd++, m4) }
    warm.count = nw; dark.count = nd; scene.add(warm, dark)
    const words = [skin.strings.kiosk, skin.strings.cafe, skin.strings.snack, skin.strings.shop, skin.strings.news].filter((x): x is string => !!x)
    for (const f of fronts) {
      const shop = new THREE.Mesh(keep(new THREE.PlaneGeometry(3.6, 2.2)), keep(new THREE.MeshBasicMaterial({color: C('#ffcf9e').multiplyScalar(night ? 1.1 : 0.7), toneMapped: false}))); shop.rotation.y = f.face; shop.position.set(f.x, 1.3, f.z + (f.face ? -0.02 : 0.02)); scene.add(shop)
      if (words.length) { const sg = new THREE.Mesh(keep(new THREE.PlaneGeometry(3.8, 0.95)), keep(new THREE.MeshBasicMaterial({map: signTex(pick(words), rnd() < 0.5 ? skin.t : '#101521', rnd() < 0.45 ? skin.p : '#f3efe6'), toneMapped: false}))); sg.rotation.y = f.face; sg.position.set(f.x, 3.4, f.z + (f.face ? -0.04 : 0.04)); scene.add(sg) }
    }
  }

  /* ───────────── the places ───────────── */

  const crossLanes: THREE.Mesh[] = []
  let skyline = false
  if (level.place === 'street' && level.hood?.city) {
    // the real district (look/district.ts): its streets, blocks, green and lamps; the ground's bowl at its gate
    const cityTex = (t: THREE.Texture) => { const c = keep(t.clone()); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(1, 1); c.needsUpdate = true; return c }
    districtDress = dressDistrict({scene, start: level.start, groves: [...(level.hood.court ? [{...level.hood.court.palm, palm: true}, ...level.hood.court.trees] : []), ...(level.hood.hall ? hallTrees(level.hood.hall) : []), ...(level.hood.yard ? schoolTrees(level.hood.yard) : [])], district: level.hood.city.district, lots: level.hood.city.lots, folk: level.hood.people, night, lite, keep, rnd: seeded(spec.seed ^ 0xc17),
      roadMat: keep(ground('asphalt', new THREE.MeshStandardMaterial({map: cityTex(asphalt), roughness: wet ? 0.16 : 0.4, metalness: wet ? 0.5 : 0.2, polygonOffset: true, polygonOffsetFactor: -2}))),
      paveMat: keep(ground('slabs', new THREE.MeshStandardMaterial({map: cityTex(tile), roughness: wet ? 0.3 : 0.8}))), facadeTex: noiseTex('#ffffff', 22, [1, 1]), plaster, banned: h => bannedColour(h, skin), year: level.hood.year ?? null, yearNow: () => streetYear(), way: level.hood.stand ? new THREE.Box3(new THREE.Vector3(-level.hood.stand.gate.w / 2, 0.03, level.hood.stand.walkway.z0), new THREE.Vector3(level.hood.stand.gate.w / 2, 3.4, level.hood.stand.wallZ)) : undefined, sendPictures, town: CLUB_TOWN[spec.skin] === 'tlv' ? 'tlv' : CLUB_TOWN[spec.skin] === 'ath' ? 'ath' : 'other', glowTex, seats: level.hood.city.seats, shade: phoneSun, door: level.hood.door, stall: level.hood.kiosk, places: Object.values(level.hood.venues ?? {}).filter((v): v is NonNullable<typeof v> => !!v),
      home: level.hood.home ? {wallX: level.hood.home.wallX, doorZ: level.hood.home.door.z, x0: level.hood.home.rooms.living.x0, z0: level.hood.home.rooms.room.z0 - 0.6, z1: level.hood.home.rooms.kitchen.z1 + 0.6} : undefined})
    // the whole real city past the district (look/wideCity.ts, rule life-full-city): fetched now, decoded and stood up in idle
    // time, its programs built while hidden, then faded in. Not waited for by the boot card: it fades in whenever it is
    // ready, and on a phone waiting for it would add over a second to every entry (entry probe, 21.12.2026)
    if (pilotCity && !isQuarter(cityClub)) wideCity = dressWideCity({group: districtDress.group, district: level.hood.city.district, lite, banned: h => bannedColour(h, skin), prepare: o => compileSafe(o, cam, scene)})
    // the town's facade pictures (look/district.ts dressPictures) are laid on the walls when their files arrive
    if (pilotCity) arrivals.track('facades', districtDress.fronts ?? Promise.resolve(), 6000)
    // the Blender cars, buses, lamps, kiosks and shelters (look/kitDress.ts) go on behind the card, never in front of him
    if (pilotCity) { arrivals.track('kit', loadKit('props', lite)); arrivals.track('cars', districtDress.fleet.settled) }
    addGround(level.goal.z - 51, pilotCity && level.hood.stand ? level.hood.stand.wallZ : level.goal.z - 7)
  } else if (level.place === 'street') {
    addRoad(level.half, level.walk)
    for (const z of level.crossings) {
      const cr = new THREE.Mesh(keep(new THREE.PlaneGeometry(240, 8.2)), keep(ground('asphalt', new THREE.MeshStandardMaterial({map: asphalt, roughness: wet ? 0.16 : 0.4, metalness: wet ? 0.5 : 0.2})))); cr.rotation.x = -Math.PI / 2; cr.position.set(0, 0.004, z); cr.receiveShadow = true; scene.add(cr); crossLanes.push(cr)
      const zeb = new THREE.InstancedMesh(box, keep(std('#d9d4c8', {roughness: 0.55})), 9)
      for (let i = 0; i < 9; i++) { m4.makeScale(0.9, 0.01, 3).setPosition(-6 + i * 1.5, 0.01, z + 7); zeb.setMatrixAt(i, m4) } scene.add(zeb)
    }
    addBuildings(level.walk, level.bounds.z1 + 16, level.goal.z + 40, level.crossings)
    if (level.side) addSideStreets()
    addLamps(level.half, level.bounds.z1 + 4, level.goal.z + 20, 18)
    if (!dusk) addPennants(level.walk, -20, level.goal.z + 30)
    // a city with a landmark at the end of the road shows the gate and not the bowl, so the landmark reads behind it
    skyline = dressCity({scene, keep, level, skin, clubId: spec.skin, seed: spec.seed, night, lite, banned: h => bannedColour(h, skin), glowTex, fronts: dusk ? mainFronts : undefined, dusk: !!dusk})
    const banner = new THREE.Mesh(keep(new THREE.PlaneGeometry(16, 2.4)), keep(new THREE.MeshBasicMaterial({map: signTex(`${o.gateLabel} · ${skin.name.toUpperCase()}`, skin.p, skin.s, 1024, 154), toneMapped: false}))); banner.position.set(0, 9.5, level.goal.z + 26); scene.add(banner)
    addGround(level.goal.z - 51, level.goal.z - 7)
  } else if (level.place === 'road') {
    addRoad(level.half, level.half + 3)
    // the countryside either side: fields, never a rival's green; barriers; a few lamps
    const fieldC = '#3c5634'
    for (const side of [-1, 1]) { const f = new THREE.Mesh(keep(new THREE.PlaneGeometry(400, span)), keep(std(night ? C(fieldC).multiplyScalar(0.5) : fieldC, {roughness: 1}))); f.rotation.x = -Math.PI / 2; f.position.set(side * (level.half + 3 + 200), -0.02, zMid); scene.add(f) }
    const rails = new THREE.InstancedMesh(box, keep(std('#9aa0a8', {metalness: 0.6, roughness: 0.4})), 2)
    for (const [i, side] of [-1, 1].entries()) { m4.makeScale(0.12, 0.5, span).setPosition(side * (level.half + 0.6), 0.6, zMid); rails.setMatrixAt(i, m4) } scene.add(rails)
    addLamps(level.half, level.bounds.z1, level.goal.z, 60)
    for (const c of level.checks) {
      const s = new THREE.Mesh(keep(new THREE.PlaneGeometry(6, 1.4)), keep(new THREE.MeshBasicMaterial({map: signTex('40', '#f3efe6', '#141414', 256, 64), toneMapped: false}))); s.position.set(level.half + 2, 2.4, c.z0 + 20); s.rotation.y = -0.3; scene.add(s)
    }
    addGround(level.goal.z - 120, level.goal.z - 60)
  } else if (level.place === 'yard') {
    const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(level.half * 2 + 20, 120)), keep(ground('concrete', new THREE.MeshStandardMaterial({map: noiseTex('#55575c', 18, [6, 18]), roughness: wet ? 0.2 : 0.85})))); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -25); floor.receiveShadow = true; scene.add(floor)
    // the fence at the back with one gap, the wall of the stand behind it
    const fz = level.goal.z - 2
    const fence = new THREE.InstancedMesh(box, keep(std('#2a2d33', {metalness: 0.5, roughness: 0.5})), 160)
    let fi = 0
    for (let x = -level.half - 6; x <= level.half + 6; x += 0.5) { if (Math.abs(x - level.goal.x) < 1.4) continue; m4.makeScale(0.06, 3.2, 0.06).setPosition(x, 1.6, fz); fence.setMatrixAt(fi++, m4) }
    fence.count = fi; scene.add(fence)
    const top = new THREE.Mesh(box, keep(std('#2a2d33'))); top.scale.set(level.half * 2 + 12, 0.08, 0.08); top.position.set(0, 3.2, fz); scene.add(top)
    const gapLight = new THREE.PointLight(level.home ? '#ff9a5a' : '#e8f0ff', night ? 30 : 8, 8, 1.6); gapLight.position.set(level.goal.x, 2.4, fz + 1); scene.add(gapLight)
    const stand = new THREE.Mesh(box, keep(std('#3c3f48'))); stand.scale.set(level.half * 2 + 40, 18, 6); stand.position.set(0, 9, fz - 8); scene.add(stand)
    if (level.home) {
      // the storeroom: a doorway with their banner rolled on a rack — drawn in neither club's colours
      const door = new THREE.Mesh(keep(new THREE.PlaneGeometry(2.4, 2.8)), keep(new THREE.MeshBasicMaterial({color: C('#ffcf9e').multiplyScalar(1.2), toneMapped: false}))); door.position.set(level.goal.x, 1.4, fz + 0.05); scene.add(door)
    }
    addLamps(level.half - 1, 8, fz + 6, 14)
    // the bowl stands well behind the fence: a 78 m shell placed close would swallow the yard
    addGround(fz - 100, fz - 6)
  } else if (level.place === 'flat') {
    // the flat is dressed once the people are known (below): it seats Dad and sends Mum and the cat on their rounds
  } else {
    // the crowd: a terrace in rising bands, crush barriers, the floodlights
    const pitchC = '#2f5a2c'
    const isPitch = spec.template === 'title-night', school = level.kids
    const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(level.half * 2 + 30, 90)), keep(isPitch ? std(pitchC, {roughness: 0.95}) : ground('concrete', new THREE.MeshStandardMaterial({map: noiseTex(school ? '#585a60' : '#6f6c66', school ? 20 : 14, [4, 12], school), roughness: wet ? 0.2 : 0.9}))))
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -16); floor.receiveShadow = true; scene.add(floor)
    if (school) {
      // a playground: painted lines, a school along the far side, a wall with a net-less goal
      const lines = new THREE.InstancedMesh(box, keep(std('#e8e3d8', {roughness: 0.6})), 4)
      ;[[0, -16, 22, 0.1], [0, -30, 22, 0.1], [-11, -23, 0.1, 14], [11, -23, 0.1, 14]].forEach(([x, z, w2, d2], i) => { m4.makeScale(w2!, 0.01, d2!).setPosition(x!, 0.012, z!); lines.setMatrixAt(i, m4) }); scene.add(lines)
      const sch = new THREE.Mesh(box, keep(std(pick(plaster)))); sch.scale.set(70, 13, 10); sch.position.set(0, 6.5, level.bounds.z0 - 8); sch.receiveShadow = true; scene.add(sch)
      const ws = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1.6, 1.8)), keep(new THREE.MeshBasicMaterial({color: C('#ffd9b0').multiplyScalar(night ? 1.4 : 0.7), toneMapped: false})), 48)
      for (let i = 0; i < 48; i++) { m4.makeTranslation(-33 + (i % 16) * 4.4, 3 + Math.floor(i / 16) * 3.6, level.bounds.z0 - 2.98); ws.setMatrixAt(i, m4) } scene.add(ws)
      for (const sx2 of [-1, 1]) { const wl = new THREE.Mesh(box, keep(std('#8a857c'))); wl.scale.set(0.6, 2.4, 60); wl.position.set(sx2 * (level.half + 1.5), 1.2, -20); scene.add(wl) }
    }
    if (!isPitch && !school) {
      // the terrace: step nosings worn pale, with the dark line of each riser's shadow; crush barriers with their legs
      const bands = new THREE.InstancedMesh(box, keep(std('#a9a49a', {roughness: 0.7})), 24)
      for (let i = 0; i < 24; i++) { m4.makeScale(level.half * 2 + 30, 0.04, 0.14).setPosition(0, 0.02, 6 - i * 2.1); bands.setMatrixAt(i, m4) } scene.add(bands)
      const risers = new THREE.InstancedMesh(box, keep(std('#4a4842', {roughness: 0.95})), 24)
      for (let i = 0; i < 24; i++) { m4.makeScale(level.half * 2 + 30, 0.01, 0.35).setPosition(0, 0.012, 6 - i * 2.1 - 0.25); risers.setMatrixAt(i, m4) } scene.add(risers)
      const bars = new THREE.InstancedMesh(box, keep(std('#b8b3aa', {metalness: 0.5, roughness: 0.4})), 40)
      const legs = new THREE.InstancedMesh(box, keep(std('#9a958c', {metalness: 0.5, roughness: 0.45})), 80)
      let bi = 0
      for (let r = 0; r < 5; r++) for (let k = 0; k < 8; k++) { if (bi >= 40) break; const bx = -14 + k * 4 + (r % 2) * 2, bz = -2 - r * 8; m4.makeScale(3, 0.08, 0.08).setPosition(bx, 1.05, bz); bars.setMatrixAt(bi, m4); for (const [j, sx] of [-1.4, 1.4].entries()) { m4.makeScale(0.07, 1.05, 0.07).setPosition(bx + sx, 0.52, bz); legs.setMatrixAt(bi * 2 + j, m4) } bi++ }
      bars.count = bi; legs.count = bi * 2; bars.castShadow = legs.castShadow = !lite; scene.add(bars, legs)
      // the perimeter: a low wall, the hoardings in the club's two colours (plain cloth, no words of ours), the rail
      const wallZ = level.bounds.z1 + 1.6
      const pw = new THREE.Mesh(box, keep(std('#8f8a80', {roughness: 0.85}))); pw.scale.set(level.half * 2 + 30, 1.1, 0.3); pw.position.set(0, 0.55, wallZ); pw.receiveShadow = true; scene.add(pw)
      const nh = Math.floor((level.half * 2 + 30) / 4)
      const hoard = new THREE.InstancedMesh(box, keep(std('#ffffff', {roughness: 0.5})), nh)
      for (let k = 0; k < nh; k++) { m4.makeScale(3.9, 0.9, 0.08).setPosition(-level.half - 15 + 2 + k * 4, 1.55, wallZ + 0.1); hoard.setMatrixAt(k, m4); hoard.setColorAt(k, C(k % 3 === 0 ? skin.s : k % 3 === 1 ? skin.p : '#f3efe6')) }
      scene.add(hoard)
      const rail = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.03, 0.03, level.half * 2 + 30, 8).rotateZ(Math.PI / 2)), keep(std('#c9c4b8', {metalness: 0.7, roughness: 0.3}))); rail.position.set(0, 2.05, wallZ + 0.1); scene.add(rail)
    }
    const tg = level.targets[0]
    if (tg?.kind === 'spot') {
      const bar = new THREE.Mesh(box, keep(std('#d0cbc0', {metalness: 0.6, roughness: 0.35}))); bar.scale.set(3, 0.1, 0.1); bar.position.set(tg.x, 1.05, tg.z - 0.6); scene.add(bar)
      for (const sx of [-1.4, 1.4]) { const leg = new THREE.Mesh(box, keep(std('#d0cbc0'))); leg.scale.set(0.08, 1.05, 0.08); leg.position.set(tg.x + sx, 0.52, tg.z - 0.6); scene.add(leg) }
      const beam = new THREE.Mesh(keep(new THREE.ConeGeometry(2.2, 14, 24, 1, true)), keep(new THREE.MeshBasicMaterial({color: C('#e6efff').multiplyScalar(0.35), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide}))); beam.position.set(tg.x, 7, tg.z); scene.add(beam)
    }
    if (!school) addGround(level.bounds.z0 - 100, level.bounds.z0 - 12)
  }

  const eyeDir = new THREE.Vector3()
  let detail: Detail | null = null
  let duskDress: Dusk | null = null
  // the street's paper hangs on the building fronts: remember them until the paper exists (the Flow fronts arrive later)
  let edge: {dispose(): void} | null = null
  // the real city round the street, on the horizon (look/horizon.ts): rebuilt when the street's decade turns
  let horizon: Horizon | null = null, horizonDecade = -1, horizonFocus: string | null = null
  const SOLIDS_S = 2.5 // how often, at most, the lens learns of a new solid thing
  let frontsGen = 0 // bumped when the Flow fronts (and the town's balcony slabs with them) are laid again: the camera's cached occluders go stale
  let bills: Boards | null = null, billFronts: {s: number; zc: number; W: number; lift?: number}[] | null = null
  const feedBills = (l: readonly {s: number; zc: number; W: number; lift?: number}[]) => { billFronts = l.map(f => ({s: f.s, zc: f.zc, W: f.W, lift: f.lift})); bills?.fronts(billFronts) }
  if (dusk && level.place === 'street' && level.hood?.city) duskDress = dressSky({scene, renderer, lite, keep})
  if (dusk && level.place === 'street' && !level.hood?.city) { try { duskDress = dressDusk({scene, renderer, level, skin, lite, skyline, keep, rnd, glowTex, allowed: l => allowed(l, skin), banned: h => bannedColour(h, skin), sign: (a, b, c, w, h) => signTex(a, b, c, w, h), blocks: duskBlocks, facadeMats: duskFacades, clubId: spec.skin, onMirror: on => { detail?.mirror(on); mirrorPeople(on) }}) } catch { duskDress = null } }
  // the town's own pictures (rule life-flow-art): facades, the ground's plate, the skyline band; lazy and failing soft
  let flowDress: FlowDress | null = null
  if (duskDress && level.hood && !level.hood.city) { const dd = duskDress; try { flowDress = dressFlow({lots: lotsOf(level), hollow: level.hood.home ? {z0: level.hood.home.rooms.room.z0 - 0.3, z1: level.hood.home.rooms.kitchen.z1 + 0.3, top: level.hood.home.y + level.hood.home.ceiling + 0.12} : undefined, scene, renderer, level, clubId: spec.skin, skinTown: skin.town, lite, keep, rnd: seeded(spec.seed ^ 0xf10a), banned: h => bannedColour(h, skin), replaces: () => [...mainFronts, ...dd.front], wallMat: duskFacades[0] ?? null, bowl, ground: dd.ground, blocks: duskBlocks, onFronts: l => { dd.onFronts(l); feedBills(l); frontsGen++ }}) } catch { flowDress = null } }

  /* ───────────── cars ───────────── */
  type CarParts = {body: THREE.InstancedMesh; cab: THREE.InstancedMesh; wheel: THREE.InstancedMesh; head: THREE.InstancedMesh; tail: THREE.InstancedMesh; bar: THREE.InstancedMesh}
  let cars: CarParts | null = null
  const carCols = allowed(['#ece8de', '#2c3a55', '#7a7f89', '#1d1f24', '#9a3a2c', '#3f5f4c'], skin)
  const policeA = bannedColour('#ff2b2b', skin) ? '#f4f4f4' : '#ff2b2b', policeB = bannedColour('#2b6bff', skin) ? '#f4f4f4' : '#2b6bff'
  const heroCar = level.place === 'road'
  const DIVE = 0.016, BRAKES = new THREE.Color(2.4, 2.4, 2.4), TAILS = new THREE.Color(1, 1, 1)
  // (the hood keeps one more: the family car, parked by the door or driven by him: setFamilyCar)
  const famIx = level.cars.length + (heroCar ? 1 : 0), nCars = famIx + (level.hood ? 1 : 0)
  let famCar: {x: number; z: number; heading: number; colour: string} | null = null, famDriving = false, famPaint = ''
  const carColour: THREE.Color[] = []
  // the real city's moving cars wear the body its kerbs park (look/district.ts carShell), in the era's paints: one car,
  // one look, whether it drives or stands (owner's reports, 19.12.2026: "the cars don't look the same all the time")
  const cityCar = pilotCity && !!level.hood?.city, oldCar = (level.hood?.year ?? 2000) < 1995, carLen = oldCar ? 4.1 : 4.4
  const carPaint = cityCar ? carPaints(oldCar).map(h => bannedColour(h, skin) ? '#8a8f99' : h) : carCols
  if (nCars) {
    const bodyG = keep(cityCar ? carShell(oldCar).rotateY(Math.PI / 2) : new THREE.CapsuleGeometry(0.55, 3.3, 4, 12).rotateZ(Math.PI / 2)), cabG = keep(cityCar ? carCabin(oldCar).rotateY(Math.PI / 2) : new THREE.CapsuleGeometry(0.45, 1.5, 4, 12).rotateZ(Math.PI / 2)), wheelG = keep(new THREE.CylinderGeometry(0.34, 0.34, 0.22, cityCar ? 12 : 14).rotateX(Math.PI / 2))
    cars = {
      body: new THREE.InstancedMesh(bodyG, keep(std('#ffffff', cityCar ? {roughness: 0.43, metalness: 0.28} : {roughness: 0.3, metalness: 0.5})), nCars),
      cab: new THREE.InstancedMesh(cabG, keep(std(cityCar ? '#354b61' : '#151821', {roughness: 0.1, metalness: cityCar ? 0.6 : 0.7})), nCars),
      wheel: new THREE.InstancedMesh(wheelG, keep(std('#111216')), nCars * 4),
      head: new THREE.InstancedMesh(keep(new THREE.SphereGeometry(0.12, 8, 6)), keep(new THREE.MeshBasicMaterial({color: C('#fff3e4').multiplyScalar(night ? 5 : 1.4), toneMapped: false})), nCars * 2),
      tail: new THREE.InstancedMesh(box, keep(new THREE.MeshBasicMaterial({color: (bannedColour('#ff3a2a', skin) ? C('#ff9f8a') /* (rose and never brighter than itself: amber lit up was plain yellow) */ : C('#ff1a10').multiplyScalar(night ? 1.8 : 1.1)), toneMapped: false})), nCars * 2),
      bar: new THREE.InstancedMesh(box, keep(new THREE.MeshBasicMaterial({color: '#ffffff', toneMapped: false})), nCars * 2),
    }
    level.cars.forEach((c, i) => { carColour[i] = C(c.police ? '#e9ecf2' : carPaint[c.colour % carPaint.length]!) })
    if (heroCar) carColour[level.cars.length] = C(skin.p)
    for (let i = 0; i < nCars; i++) { carColour[i] ??= C('#ffffff'); cars.body.setColorAt(i, carColour[i]!) }
    cars.tail.setColorAt(0, TAILS); cars.bar.setColorAt(0, C('#333333')) // both colour attributes exist before the first compile (packed slots change them later)
    for (const m of Object.values(cars)) { m.castShadow = !lite; m.frustumCulled = false; scene.add(m) }
  }
  /** what its headlamps and its brake lamps lay on the road after dark */
  const beams = nCars && cityCar ? createBeams(scene, keep, Math.min(nCars, lite ? 24 : 48), lite ? 80 : 120, bannedColour('#ff3a2a', skin) ? '#ff9f8a' : undefined) : null
  const carObj = new THREE.Object3D(), partObj = new THREE.Object3D()
  /* Only the cars that can be seen are drawn, packed into the first slots (life-street-weight rule 1: an instance scaled to
     nothing still costs every triangle). The traffic is a few hundred cars over the whole district; past the haze or behind
     the lens a car is not drawn, and a slot takes a car's paint only when another car moves into it. */
  let carN = 0, barN = 0, lampN = 0, tailN = 0, famAt = '', famOn = 0, carDirty = false, carFar2 = 0, carEx = 0, carEz = 0
  const carOwner = Int32Array.from({length: Math.max(1, nCars)}, (_, i) => i)
  // (a desk draws every car as it did: only the packing, which drops the bars scaled to nothing and the car at 1e5)
  const rolled = new Set<THREE.Object3D>()
  /** the street's own people who stood where an act is played: out of its picture, and back when it ends */
  const ownClothes = new Set<THREE.Object3D>()
  const aside = new Map<string, THREE.Object3D>(); let goneNow: readonly string[] = []
  let staged: ((x: number, z: number) => boolean) | null = null, stagedAct: string | undefined, stagedAt: object | undefined
  const carSeen = (x: number, z: number) => { if (!lite) return true; const dx = x - carEx, dz = z - carEz, d2 = dx * dx + dz * dz; return d2 < 64 || (d2 < carFar2 && inPicture(x, 1, z, 5)) }
  /** the district's real cars drive for the drawn ones once they are in (look/fleet.ts) */
  const laneFleet = !districtDress && level.place === 'street' && nCars && typeof window !== 'undefined'
    ? createFleet({parent: scene, lite, year: level.hood?.year ?? null, town: /^(panathinaikos|olympiacos|aek)/.test(spec.skin) ? 'ath' : /^(hapoel|maccabi)-/.test(spec.skin) ? 'tlv' : 'other', plates: /^(panathinaikos|olympiacos|aek|hapoel-|maccabi-)/.test(spec.skin), banned: h => bannedColour(h, skin)}, keep) : null
  if (laneFleet) void laneFleet.park(duskDress?.curb ?? [])
  const fleet = () => { const f = districtDress?.fleet ?? laneFleet; return f?.ready ? f : null }
  // (the neighbourhood's mission is always at dusk: the hour of the day says whether it is dark yet)
  const dark = () => { return day ? day.light.lit > 0.25 : night }
  const placeCar = (car: number, x: number, z: number, yaw: number, police: boolean, t: number, brake = 0, lean = 0) => {
    if (!cars || !carSeen(x, z) || staged?.(x, z)) return
    const f = fleet(), real = f?.car(car)
    if (f) f.drive(car, x, z, yaw + Math.PI / 2, car === famIx || police ? carColour[car] : undefined, lean * DIVE)
    const i = carN++
    if (carOwner[i] !== car) { carOwner[i] = car; cars.body.setColorAt(i, carColour[car]!); carDirty = true }
    carObj.position.set(x, 0, z); carObj.rotation.set(0, yaw, 0); carObj.updateMatrix()
    const put = (m: THREE.InstancedMesh, idx: number, px: number, py: number, pz: number, sx = 1, sy = 1, sz = 1) => {
      partObj.position.set(px, py, pz); partObj.scale.set(sx, sy, sz); partObj.rotation.set(0, 0, 0); partObj.updateMatrix()
      m.setMatrixAt(idx, m4.multiplyMatrices(carObj.matrix, partObj.matrix))
    }
    if (cityCar) { put(cars.body, i, 0, 0.62, 0, carLen, 0.62, 1.72); put(cars.cab, i, -0.15, 1.22, 0, carLen * 0.52, 0.55, 1.55) }
    else { put(cars.body, i, 0, 0.75, 0, 1, 0.95, 1.7); put(cars.cab, i, -0.2, 1.42, 0, 1, 0.9, 1.75) }
    const wheels: [number, number][] = cityCar ? [[1.35, 0.82], [1.35, -0.82], [-1.35, 0.82], [-1.35, -0.82]] : [[1.3, 0.82], [1.3, -0.82], [-1.3, 0.82], [-1.3, -0.82]]
    wheels.forEach(([wx, wz], k) => put(cars!.wheel, i * 4 + k, wx, cityCar ? 0.32 : 0.34, wz, cityCar ? 0.94 : 1, cityCar ? 0.94 : 1, 1))
    // the lit lamps sit in the real car's own
    const nose = real ? real.size[1]! / 2 : 2.2, lampY = real ? real.size[2]! * 0.43 : 0.8, lampZ = real ? real.size[0]! * 0.36 : 0.55, lampR = real ? 0.6 : 1
    // a real car's lamps are painted on it: they are lit only after dark, and never on a car that stands parked by the door
    const lit = !real || (dark() && (car !== famIx || famOn > t)), stops = brake > 0.4
    // (a real car is a shell: from in front its tail lamps would shine through it, from behind its headlamps)
    const before = (carEx - x) * Math.cos(yaw) - (carEz - z) * Math.sin(yaw), fore = !real || before > -nose, aft = !real || before < nose
    if (lit && fore) { const l = lampN; lampN += 2; for (const [k, sd] of [[0, 1], [1, -1]] as const) put(cars.head, l + k, nose - (real ? 0.1 : 0), lampY, sd * lampZ, lampR, lampR, lampR) }
    // its brake lamps, by day too: larger and brighter than the tail lamps they are part of
    if ((lit || stops) && aft) { const l = tailN, big = stops ? 1.35 : 1
      for (const [k, sd] of [[0, 1], [1, -1]] as const) { put(cars.tail, l + k, -nose + 0.02, real ? lampY + 0.06 : 0.9, sd * (real ? real.size[0]! * 0.38 : 0.62), real ? 0.03 : 0.06, (real ? 0.09 : 0.14) * big, 0.24 * big); cars.tail.setColorAt(l + k, stops ? BRAKES : TAILS) } tailN += 2 }
    if (lit && real && beams && dark()) beams.lay(x, z, yaw, nose, brake, Math.hypot(x - carEx, z - carEz))
    if (!police) return
    // the light bar is the police car's alone: packed like the rest, never a bar scaled to nothing on every other car
    const on = Math.sin(t * 16) > 0, b = barN, top = real ? real.size[2]! + 0.06 : 1.95; barN += 2
    put(cars.bar, b, -0.2, top, -0.38, 0.3, 0.16, 0.55); put(cars.bar, b + 1, -0.2, top, 0.38, 0.3, 0.16, 0.55)
    cars.bar.setColorAt(b, C(on ? policeA : '#333333').multiplyScalar(on ? 6 : 1)); cars.bar.setColorAt(b + 1, C(!on ? policeB : '#333333').multiplyScalar(!on ? 6 : 1))
  }

  /* ───────────── people ───────────── */
  let mirrorPeople: (on: boolean) => void = () => {}
  /** where he stood at the last frame (the mirror's own draw has no sim in hand) */
  const sim0 = {x: 0, z: 0}
  const figOf = (opts: Parameters<typeof makeFigure>[2]) => makeFigure(cloth, kitMap, {...opts, detailed: !!districtOf(spec.skin)})
  // the hood's people are skinned humans (human/): the nearest few drawn as people, everybody else the cheap figure in the same colours
  // the player's own body and his father's must be loaded (a teenager preloads teen and father, never the boy)
  /** he is on the stand, or in the way in to it */
  let amongThem = false
  const troupe: Troupe | null = level.hood && o.people !== 'classic' && charNow(heroBody(o.heroAge ?? spec.age).cast) && charNow('father') ? createTroupe({max: lite ? 8 : 16, lite, year: () => streetYear(), cloth: hx => clubCloth(hx, skin.p, c => bannedColour(c, skin)), expressive: pilotCity && !reduced, streetLight: !!districtOf(spec.skin), ownFaces: true, crowded: () => amongThem, ground: (x, z) => groundAt(x, z)}) : null
  if (troupe) scene.add(troupe.shadows)
  // the far bodies are a phone's (a desk keeps every person as he was drawn)
  if (troupe && lite) scene.add(troupe.far)
  // the street's year moves with the boy's age (the same sum as `decadeNow` below); read late, so the hoisted age is ready;
  // while the stage is still being built it is the saved age, never the mission's own: a saved man's neighbour is Batya from the first picture
  function heroAgeNow(): number { try { return heroAge } catch { return o.heroAge ?? spec.age } }
  function streetYear(): number | null { return isQuarter(cityClub) ? level.hood?.year ?? null /* a quarter is built for the year he comes to it in */ : level.hood && typeof level.hood.year === 'number' ? level.hood.year + (heroAgeNow() - 11) : null }
  const scarfOf = {p: skin.p, s: bannedColour(skin.s, skin) ? '#f3efe6' : skin.s}
  const nobody = () => new THREE.Group()
  // the crowd: one posed template, each part instanced
  // (with the skinned people in front, this template is only ever drawn past eleven metres: light parts, and nothing a face needs up close)
  const tmpl = figOf({template: true, scarf: true, far: !!troupe})
  tmpl.updateMatrixWorld(true)
  const kidK = level.kids ? 0.78 : 1
  const tooSmall = (g: THREE.BufferGeometry) => { if (!g.boundingSphere) g.computeBoundingSphere(); return (g.boundingSphere?.radius ?? 1) < 0.0265 }
  // on a phone with the skinned people in, the template is mostly a figure eleven metres off or more: the face's and the
  // clothes' small parts take only whoever stands within NEAR_PARTS metres of the lens (somebody past the eight skinned
  // bodies, or whose body is still loading), packed by count, so nobody near loses his face and nobody far costs a draw
  const liteSkip = new Set(['iris', 'eyeW', 'brow', 'mouthOpen', 'mouth', 'belt', 'sock', 'cuff', 'hem', 'scarfB', 'lid', 'ear', 'nose']), NEAR_PARTS2 = 12 * 12
  const tParts = (tmpl.userData as FigureData).meshes.filter(m => !['glint', 'blob'].includes(m.userData.role as string) && !(troupe && tooSmall(m.geometry)))
  const nearOnly = tParts.map(m => !!troupe && lite && liteSkip.has(m.userData.role as string))
  const recolour = new Set(['skin', 'hair', 'pants', 'top', 'beard', 'brow'])
  type Person = {/** a shopper's own pace (browse.ts) */ v?: number; /** seated at a café table or under a beach umbrella (hood/district/streetSeats.ts) */ sit?: boolean; /** what he is doing where he stands (hood/courtFolk.ts) */ idle?: IdleKind; x: number; z: number; face: number; look: Look; mode: 'walk' | 'stand' | 'steward' | 'rival' | 'target'; idx: number; react: number; turn: number; bubbleAt: number; hy?: number; /** what the street's brain had him do (streetBrain.ts), while `react` runs */ body?: StreetBody; /** he is inside the noticing ring: asked once as he comes in */ near?: boolean; /** hands busy at a point (rush/level Stander.work) */ work?: {x: number; z: number; y: number; kind?: string}; /** one of the cast book's people: shown only in his years; `meet` grows while the hero is near (he finishes what his hands are on, then looks up) */ cast?: {id: string; from: number; to: number; /** his age minus the hero's (castBook) */ off?: number}; /** one of the cast book's people walks over to him and home again (hood/district/comes.ts moves the body in `src`) */ src?: {x: number; z: number}; home?: {x: number; z: number; face: number; lx: number; lz: number; step: number}; away?: boolean; meet?: number}
  const people: Person[] = []
  // the two shops' other customers walk about while he is in there (browse.ts); the body they bump with goes with them
  const shoppers: {id: ShopId; p: Person; b: Browser; solid: {x: number; z: number; face: number} | null}[] = []
  let greetT = 0
  let clerkIs: {p: Person; at: 'till' | 'door'; was: Pick<Person, 'x' | 'z' | 'face' | 'work'>} | null = null
  const foldR = {x: 0, y: 0, z: 0}, foldL = {x: 0, y: 0, z: 0}; let peeling: Peeling | null = null
  const firstWalker = people.length
  const standOf: (typeof level.standers)[number][] = []
  level.walkers.forEach((w, i) => people.push({x: w.x, z: w.z0, face: Math.PI, look: w.look, mode: 'walk', idx: i, react: 0, turn: Math.PI, bubbleAt: -9}))
  // some of the walkers walk a dog, some carry their shopping (look/streetLife.ts): the hood's streets only
  let streetLife: StreetLife | null = null
  const handsFull = new WeakSet<Look>()
  if (level.hood) { try { streetLife = dressStreetLife({scene, level, keep, seed: spec.seed, night: spec.time === 'night', lite, full: w => handsFull.has(w.look), body: i => extras[firstWalker + i]}) } catch { streetLife = null } }
  // who comes and goes with the hour comes from the hood's own list (crews.ts): the host takes them off the level's standers
  /** the street's short memory of who has just reacted to him (streetBrain.ts) */
  const brain = newBrain(), noticeSeed = spec.seed
  const crewOf: (Crew | undefined)[] = [], crewSet = new Set(level.hood?.crews ?? [])
  // the cast book's people of every age are here from the first day: each is drawn in his own years (the loop below), or whoever comes into his life later talks and is not seen
  const bodies = level.hood?.bodies
  ;[...level.standers.filter(s => !crewSet.has(s) && !(bodies && s.cast)), ...(bodies ?? []), ...crewSet].forEach((s, i) => { if (s.hidden) return; crewOf[people.length] = s.crew; standOf[people.length] = s; people.push({x: s.x, z: s.z, face: s.face, look: s.look, mode: s.role === 'rival' ? 'rival' : 'stand', idx: i, react: 0, turn: s.face, bubbleAt: -9, ...(s.work ? {work: s.work} : {}), ...(s.sit ? {sit: true} : {}), ...(s.idle ? {idle: s.idle} : {}), ...(s.cast ? {cast: s.cast, meet: 0, src: s, home: {x: s.x, z: s.z, face: s.face, lx: s.x, lz: s.z, step: 0}} : {})}) })
  const tgt = level.targets[0]
  if (tgt?.kind === 'person' && tgt.look) people.push({x: tgt.x, z: tgt.z, face: Math.PI, look: tgt.look, mode: 'target', idx: 0, react: 0, turn: Math.PI, bubbleAt: -9})
  const N = Math.max(1, people.length)
  const crowd = tParts.map(m => {
    const mat = (m.material as THREE.MeshStandardMaterial).clone(); if (recolour.has(m.userData.role)) mat.color.set('#ffffff')
    keep(mat)
    const im = new THREE.InstancedMesh(m.geometry, mat, N); im.count = people.length; im.frustumCulled = false; im.castShadow = !lite; scene.add(im); return im
  })
  const tops = allowed(TOPS, skin)
  /** a known person keeps his own hair colour; grey hair is the palette's grey, so the clue matches what is drawn */
  // a look's numbers reach the whole palette (they run 0 … 5 and 0 … 4; figure.ts now has twelve tops and eight trousers):
  // the same numbers always the same colours, on the instanced crowd, the stand-in and the skinned body alike
  const topOf = (L: Look) => tops[(L.top + 6 * (L.pants % 2)) % tops.length]!
  const pantsOk = allowed(PANTS, skin), pantsOf = (L: Look) => pantsOk[(L.pants + 5 * (L.tone % 2)) % pantsOk.length]!
  const hairOf = (L: Look) => L.grey ? HAIR[4] : L.hex?.hair ?? HAIR[(L.hair + 6 * (L.top % 2)) % HAIR.length]
  // a known person's own colours, except one the club's page may not show (rival bans apply to every pixel)
  for (const p of level.targets) if (p.look?.hex) p.look.hex = Object.fromEntries(Object.entries(p.look.hex).filter(([, h]) => h && !bannedColour(h, skin)))
  people.forEach((p, i) => tParts.forEach((m, k) => {
    const r = m.userData.role as string
    const rival = p.mode === 'rival'
    const col = r === 'skin' ? (p.look.hex?.skin ?? SKIN_TONES[p.look.tone % SKIN_TONES.length]) : r === 'hair' || r === 'beard' || r === 'brow' ? hairOf(p.look) : r === 'pants' ? (p.look.hex?.pants ?? pantsOf(p.look)) : r === 'top' ? (rival ? '#1d1f24' : p.look.hex?.top ?? topOf(p.look)) : null
    if (col) crowd[k]!.setColorAt(i, C(col))
  }))
  crowd.forEach(im => { if (im.instanceColor) im.instanceColor.needsUpdate = true })
  // Only who is near is drawn, and the instances are packed: a person scaled to nothing still costs every triangle of
  // every part of him, and ninety of those were two million triangles a frame for people nobody could see. A slot
  // remembers whose colours it wears and takes new ones only when somebody else moves into it.
  const pCols = people.map((p, i) => tParts.map((_, k) => { const c = new THREE.Color(); crowd[k]!.instanceColor ? crowd[k]!.getColorAt(i, c) : c.set('#ffffff'); return c }))
  // each part packs its own instances (a cap nobody wears is not a cap scaled to nothing: life-street-weight rule 1)
  const slotOwner = tParts.map(() => new Int16Array(N).fill(-1)), partN = new Int32Array(tParts.length)
  // with the skinned people in, whoever is past FAR_BODY metres is the far body (human/farBody.ts): one draw, ~100 triangles each
  /** how far a person of the street is still drawn, metres squared: the far body past thirty metres */
  const PEOPLE_FAR2 = 85 ** 2
  let lensFar2 = 1e9
  // the lens's frustum, taken where the people and the cars are placed each frame: a phone held upright sees a narrow
  // wedge (about 24 degrees across), so 'in front of him' is not 'in the picture'. The spheres are generous (a turn of the
  // lens between this test and the draw never shows somebody arriving at the edge)
  const lensFr = new THREE.Frustum(), lensPv = new THREE.Matrix4(), lensS = new THREE.Sphere()
  const lensNow = () => { cam.updateMatrixWorld(); lensFr.setFromProjectionMatrix(lensPv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)) }
  const inPicture = (x: number, y: number, z: number, r: number) => { lensS.center.set(x, y, z); lensS.radius = r; return lensFr.intersectsSphere(lensS) }
  const plainFar = troupe ? farBodies(N) : null, plainLook: FarLook[] = [], plainFarFrom2 = FAR_BODY.lite ** 2, plainTopK = tParts.findIndex(m => m.userData.role === 'top'), plainKit = C(skin.p)
  if (plainFar) { keep(plainFar.mesh.geometry); keep(plainFar.mesh.material as THREE.Material); scene.add(plainFar.mesh) }
  // the height of the ground under each of them (see `standOn`), read again only when he has walked on
  const pGx = new Float32Array(N).fill(1e9), pGz = new Float32Array(N).fill(1e9), pGy = new Float32Array(N)
  const duskCrowd = dusk ? dressCrowd({scene, level, skin, detailed: !!districtOf(spec.skin), lite, rnd, keep, allowed: l => allowed(l, skin), figOf, humans: !!troupe, groundAt: (gx, gz) => groundAt(gx, gz)}) : null


  /* ───────────── the quest: who waits for you, what lies on the ground, where to go next ───────────── */
  const rlook = (o: Partial<Look> = {}): Look => ({tone: Math.floor(rnd() * 6), hair: Math.floor(rnd() * 6), top: Math.floor(rnd() * 6), pants: Math.floor(rnd() * 5), kit: rnd() < 0.8, cap: rnd() < 0.2, scarf: true, beard: rnd() < 0.2, size: 0.95 + rnd() * 0.1, ...o})
  // a look is a person: the same numbers always dress the same way, and a crowd is not one man repeated —
  // women with their hair down, denim, glasses, a jacket at night, eyes of their own colour
  /*
   * PEOPLE STAND ON THE GROUND THEY ARE ON (owner, 29.11.2026: "the characters seem to have no feet"). They had: every
   * body was put at height 0, the road's height, and a pavement is a 16 cm slab, so on a pavement the shoes were inside
   * the stone and a trouser leg ended at the paving. The height under a person is now read off the ground itself (a ray
   * down onto the road, slab and crossing meshes), kept until he has moved, and eased over a kerb so nobody pops.
   */
  const standers = new Set<THREE.Object3D>(), stood = new WeakMap<THREE.Object3D, {x: number; z: number; y: number}>()
  let groundMeshes: THREE.Object3D[] | null = null
  const gRay = new THREE.Raycaster(), gFrom = new THREE.Vector3(), gDown = new THREE.Vector3(0, -1, 0), gHits: THREE.Intersection[] = []
  let roomY: ReturnType<typeof roomFloors> | null = null
  /** the act's own ground while one is played (acts/arena.ts): the yard's slab over the kerb */
  let actFloor: number | null = null
  const topAt = new THREE.Matrix4()
  const groundAt = (x: number, z: number): number => {
    if (actFloor !== null) return actFloor
    if (!level.hood) return 0
    // inside the ground the rows go down below the street: their height is the plan's own (places/stand.ts)
    if (level.hood.stand) { const h = standHeight(level.hood.stand, x, z); if (h !== null) return h }
    if (level.hood.hall) { const h = hallHeight(level.hood.hall, x, z); if (h !== null) return h; if (inHall(level.hood.hall, x, z)) return HALL.y /* its floor lies above the street: never wade in it */ }
    if (!groundMeshes) { const mats = new Set<THREE.Material>(Object.values(grounds).flat()); groundMeshes = []; scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !Array.isArray(m.material) && mats.has(m.material)) { m.updateWorldMatrix(true, false); groundMeshes!.push(m) } }); fastRays(groundMeshes) }
    gRay.set(gFrom.set(x, 0.9, z), gDown); gRay.far = 1.2; gHits.length = 0; gRay.intersectObjects(groundMeshes, false, gHits)
    return groundFromHit(Math.max(gHits.length ? gHits[0]!.point.y : 0, (roomY ??= roomFloors(level.hood))(x, z)))
  }
  const standOn = (o: THREE.Object3D, dt: number, snap = false) => {
    let c = stood.get(o); const first = !c || putElsewhere(c, o.position.x, o.position.z)
    if (!c || Math.abs(c.x - o.position.x) + Math.abs(c.z - o.position.z) > 0.1) { c = {x: o.position.x, z: o.position.z, y: o.userData.onPave ? 0 : groundAt(o.position.x, o.position.z)}; stood.set(o, c) }
    // eased up onto a kerb, never left in the air (human/footing.ts); a goal in the stand lifts them on purpose (`hop`)
    o.position.y = standY(o.position.y, c.y, dt, first || snap, !!o.userData.hop)
  }
  /** what everybody but the player wears (lib/life/wardrobe): our own people their own sets, the street its years, the supporters their club */
  let matchToday = false, wearAt = 0
  /** what somebody of ours had on before the wardrobe dressed him: his own, given back when it has nothing for him */
  const ownWear = new WeakMap<THREE.Object3D, Partial<HumanOptions>>()
  const outfits = troupe ? createStreetOutfits({club: spec.skin, p: skin.p, s: scarfOf.s, lite: lite || phone, banned: hx => bannedColour(hx, skin), year: () => streetYear(), match: () => matchToday,
    put: (fig, w) => { const h = humanOf(fig); if (!h) return
      if (!w) { troupe.recast(fig, h.cast, {outfit: null, jersey: null, kitKey: '', ...ownWear.get(fig)}); return }
      if (!h.o.outfit && !ownWear.has(fig)) ownWear.set(fig, {top: h.o.top, pants: h.o.pants, trim: h.o.trim, scarf: h.o.scarf})
      troupe.recast(fig, h.cast, {...w, scarf: scarfWith(w, !!h.o.scarf)}) }}) : null
  /** the knitted scarf goes on when the set has nothing at the neck already */
  const scarfWith = (w: Worn | null, on: boolean) => w ? w.outfit!.scarf || on && !w.outfit!.pieces.some(p => /^(scarf|neckerchief|mask|lanyard|camera|whistle|headphones|sling|chest|drum)/.test(p.id)) ? scarfOf : null : on ? scarfOf : null
  /** the people a scene brings (the gate, the torches, the pitch, a film's child): each has his own line in the wardrobe too, and changes with the years */
  /** clothes with nothing on them: somebody a game brings who may wear nobody's colour */
  const plainWear = (id: string, cut: 'bomber' | 'hoodie', a: string, b: string): Outfit => ({id: `plain-${id}`, key: `plain-${cut}-${a}`, top: {cut, a, b, c: b, long: true}, kit: null, bottom: {cut: 'jeans', a: '#2b2f38', b: '#2b2f38'}, shoes: null, pieces: [], hat: false, scarf: false})
  const sceneFig = (who: string, cast: CastId, o: HumanOptions, old: () => THREE.Group, fits: Wearer = 'man') => {
    if (o.outfit) return troupe!.make(cast, o, old) // what he wears was said by whoever brought him
    const ask = {who, seed: 1, fits, fan: false}, w = outfits!.of(ask), f = troupe!.make(cast, w ? {...o, steward: false, ...w, scarf: scarfWith(w, !!o.scarf)} : o, old)
    outfits!.on(f, ask, w); return f
  }
  type FigOpts = Parameters<typeof makeFigure>[2] & {/** one of our own people: who, and his age now (his own sets, lib/life/wardrobe) */ who?: string; years?: () => number; drop?: readonly string[]; /** a cast-book person: his own face (castWear.ts) */ face?: string; glasses?: boolean; own?: {square?: boolean; moustache?: boolean; hair2?: boolean}; /** how he stands while nobody has his body (hood/streetWear.ts) */ idle?: IdleKind}
  const lookFig = (L: Look, o: FigOpts = {}) => { const f = lookFig0(L, o); standers.add(f); return f }
  const lookFig0 = (L: Look, o: FigOpts = {}) => {
    // a passer-by is a person of his own (owner, 19.12.2026: "everybody looks and dresses the same"): the decade's clothes,
    // the town's people, his own height, build and way of standing, seeded by who he is so he keeps them (hood/streetWear.ts)
    if (troupe && (o.rank ?? 2) >= 2 && !L.hex && !o.cast && o.top === undefined) return streetFig(L, o)
    const h = L.tone * 7 + L.hair * 3 + L.top * 5 + L.pants * 11
    const female = o.female ?? (o.cast ? /^(mother|grandmother|girl)/.test(o.cast) : !L.beard && !L.hex && h % 3 === 0)
    const classic = () => classicFig(L, o, h, female)
    if (!troupe) return classic()
    const cast = (o.cast as CastId | undefined) ?? castFor({child: o.child, female, grey: L.grey && !o.child, heavy: h % 5 === 2, pick: h})
    const ask = o.who && outfits ? {who: o.who, seed: 1, age: o.years?.() ?? 30, fits: 'man' as const, fan: false} : null
    // the people of a small scene (a table, a doorstep, children at a ball) are of the street too: a set of its years, their hands left to the scene
    const scene1 = !ask && outfits && level.hood && (o.rank ?? 2) >= 2 && !L.hex ? outfits.of({seed: seedOf(h, L.size * 997, 0x5ce), fits: wearerOf({child: o.child, female, grey: /^grand/.test(cast), teen: cast === 'teen'}), fan: L.kit || !!(o.scarf ?? L.scarf), noKit: noKit(cast)}) : null
    const worn = ask ? outfits!.of(ask) : scene1?.outfit ? {...scene1, outfit: {...scene1.outfit, pieces: scene1.outfit.pieces.filter(p => !IN_HAND.has(p.id))}} : scene1
    const fig = troupe.make(cast, {top: L.kit ? skin.p : o.top ?? L.hex?.top ?? topOf(L)!, skin: o.skinTone ?? L.hex?.skin ?? SKIN_TONES[L.tone % SKIN_TONES.length], hair: L.grey && !o.child ? undefined : L.hex?.hair ?? (o.rank === 1 ? undefined : HAIR[(L.hair + 6 * (L.top % 2)) % HAIR.length]),
      pants: L.hex?.pants ?? pantsOf(L), height: (o.scale ?? L.size * 0.94 * kidK) * 1.87, child: o.child, scarf: scarfWith(worn, !!(o.scarf ?? L.scarf)), pack: o.pack, noBlob: o.noBlob, rank: o.rank ?? 2, drop: o.drop, face: o.face, idle: worn?.outfit?.idle === 'drum' ? 'drum' : o.idle, wear: {cap: (L.cap || !!o.cap) && !female, beard: L.beard && !female, glasses: o.glasses ?? ((o.rank ?? 2) >= 2 && h % 6 === 0), ...o.own}, ...worn}, o.rank === 3 ? nobody : classic)
    if (ask) outfits!.on(fig, {...ask, get age() { return o.years?.() ?? 30 }}, worn)
    return fig
  }
  // the last looks the street dressed: the next passer-by never repeats one of them (streetNext re-seeds)
  // and once dressed a person keeps his look for the session (the memory must not re-dress him when he streams back in)
  const lookMemory: string[] = [], dressed = new Map<string, StreetWear>()
  const nextWear = (seed: number, child: boolean) => {
    const year = streetYear(), id = `${seed}:${child ? 1 : 0}:${year}`
    let w = dressed.get(id)
    if (!w) { w = streetNext(lookMemory, seed, {year, club: spec.skin, child, banned: hx => bannedColour(hx, skin)}); if (dressed.size > 600) dressed.clear(); dressed.set(id, w) }
    return w
  }
  const noKit = (c: CastId) => drawnBody(c, lite) === 'mother_heavy'
  /** how he stands: the set's own way when it has one, and never a phone or a paper in a hand that is full */
  const idleWith = (w: Worn | null, idle: IdleKind): IdleKind => w?.outfit?.idle ?? (w?.outfit?.pieces.some(p => IN_HAND.has(p.id)) && !HAND_IDLES.has(idle) ? 'weight' : idle)
  const streetFig = (L: Look, o: FigOpts) => {
    const child = !!o.child, seed = seedOf(L.tone, L.hair, L.top, L.pants, L.size * 997, L.kit ? 1 : 0, L.cap ? 1 : 0, L.beard ? 1 : 0, L.scarf ? 1 : 0)
    const w = nextWear(seed, child)
    const female = child ? seed % 4 === 3 : w.female
    const cast = castFor({child, female, grey: w.grey, heavy: w.heavy, pick: seed % 97})
    const height = child ? (o.scale ?? L.size * 0.94 * kidK) * 1.87 : w.height * kidK
    const ask = {seed, fits: wearerOf({child, female, grey: w.grey, teen: cast === 'teen'}), fan: L.kit || !!(o.scarf ?? L.scarf), noKit: noKit(cast)}, worn = outfits!.of(ask), top = worn?.top ?? (L.kit ? skin.p : w.top)
    const fig = troupe!.make(cast, {top, skin: w.skin, hair: w.hair, pants: w.pants, height, child: o.child, scarf: scarfWith(worn, !!(o.scarf ?? L.scarf)), pack: o.pack, noBlob: o.noBlob, rank: o.rank ?? 2, drop: o.drop,
      wear: female || child ? {glasses: w.wear.glasses, square: w.wear.square, beanie: child ? w.wear.beanie : undefined} : w.wear, seed, idle: o.idle ?? idleWith(worn, w.idle), phase: w.phase, pace: w.pace, build: w.build, ...worn},
      o.rank === 3 ? nobody : () => classicFig({...L, cap: !!w.wear.cap, beard: !!w.wear.beard}, {...o, top, pants: worn?.pants ?? w.pants, skinTone: w.skin, hair: w.hair, skirt: SKIRTED.includes(drawnBody(cast, lite)) ? w.pants : undefined}, seed % 1000, female))
    if (worn) outfits!.on(fig, ask, worn)
    if (worn?.outfit?.pieces.some(p => IN_HAND.has(p.id) || p.id === 'drum')) handsFull.add(L)
    return fig
  }
  const classicFig = (L: Look, o: Parameters<typeof makeFigure>[2], h: number, female: boolean) => {
    return figOf({kit: L.kit, scarf: L.scarf, cap: L.cap && !female, mustache: L.beard, hair: hairOf(L), skinTone: L.hex?.skin ?? SKIN_TONES[L.tone % SKIN_TONES.length], top: L.hex?.top ?? topOf(L), pants: L.hex?.pants ?? pantsOf(L), longSleeves: !L.kit, scale: L.size * 0.94 * kidK,
      female, hairStyle: female ? (h % 2 ? 'long' : 'bun') : h % 5 === 0 ? 'curly' : h % 7 === 0 ? 'bald' : 'short', glasses: h % 6 === 0, denim: L.pants % 2 === 0, eyes: L.hair % 5, jacket: !L.kit && night ? (L.top % 2 ? '#2a2f3a' : '#3b3630') : undefined, ...o})
  }
  const tint = C(skin.p).lerp(C('#ffffff'), 0.3)
  const flat = level.place === 'flat' ? dressFlat({scene, keep, level, skin, night, lite, banned: h => bannedColour(h, skin), ground, glowTex,
    person: f => figOf({kit: false, longSleeves: true, hairStyle: f.hairStyle ?? (f.curly ? 'curly' : 'short'), top: f.top, pants: f.pants, hair: f.hair, mustache: !!f.beard, skinTone: f.skinTone ?? SKIN_TONES[1], scale: (f.scale ?? 1) * 0.94, female: f.female, skirt: f.skirt, glasses: f.glasses, denim: f.denim, jacket: f.jacket, eyes: f.eyes, noBlob: true})}) : null
  let lifeDress: LifeDress | null = null
  if (level.hood) { try { lifeDress = dressLife({scene, keep, level, lite, night, primary: skin.p, secondary: skin.s, glowTex, lookFig: (L, o) => lookFig(L, o), rlook}) } catch { lifeDress = null } }
  const named = new Map<string, THREE.Group>()
  /** the scarves that are off their necks for now, and whether they were seen (acts/colours.ts) */
  const inFist = new Map<THREE.Object3D, boolean>()
  let filmKid: THREE.Group | null = null
  /** the people round him in his row (acts3d/chant.ts): a handful of real bodies, each a person of his own, on their own steps */
  const rowFans = new Map<string, THREE.Group>()
  const rowFan = (who: string): THREE.Group | null => {
    const i = Number(who.slice(4)); if (!troupe || (lite && i > 4)) return null
    let f = rowFans.get(who)
    if (!f) { const seed = seedOf(i, 0x7e44), w = nextWear(seed, false), rc = castFor({female: w.female, grey: w.grey, heavy: w.heavy, pick: i}), worn = outfits!.of({seed, fits: wearerOf({female: w.female, grey: w.grey, teen: rc === 'teen'}), fan: true, noKit: noKit(rc)}); f = troupe.make(rc, {top: i % 2 ? w.top : skin.p, skin: w.skin, hair: w.hair, pants: w.pants, height: w.height, scarf: scarfWith(worn, !!(i % 3)), rank: 2, wear: w.female ? {glasses: w.wear.glasses, square: w.wear.square} : w.wear, seed, idle: 'talk', phase: w.phase, pace: w.pace, build: w.build, ...worn}, nobody); scene.add(f); rowFans.set(who, f) }
    return f
  }
  /** the people a film brings near: made the first time it asks, seen only while it casts them */
  const filmExtras = new Map<string, THREE.Group>()
  const cutPoses: (() => void)[] = []
  /** a close-up on somebody's lips: how far they really are from where the film means them (hood/mood.ts → onLips) */
  let lipsOff: LipsOff | null = null, lipsOn = 0; const lipP = new THREE.Vector3(), lipN = new THREE.Vector3()
  // the shirt: plain until it is his; the season's real shirt held up in a film (a plane with the kit's own picture)
  const PLAIN_TOP = pilotCity ? '#ede5d7' : '#7b8088'
  const leadFallback = (age:number) => pilotCity
    ? 'look-hta-pogi-'+(age<9?'8':age<13?'12':age<18?'15':age<19?'18':'adult')
    : undefined
  let shirtOn: boolean | null = null, kitSrc: string | null = null, wornKey = ''
  // the season's shirt on his body: its record in the kit book, painted on the jersey's own cloth (lib/kit/worn, human/jersey.ts)
  const inked = createInk(lite || phone); let inkSaid = '', inkBeat = 0
  const cloths = createCloths({lite: lite || phone}); let wornKit: import('../../kit/worn/record').WornKit | null = null
  const shirtProp = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1.12)), keep(new THREE.MeshBasicMaterial({transparent: true, side: THREE.DoubleSide, alphaTest: 0.2, toneMapped: false})))
  shirtProp.visible = false; shirtProp.userData.dayFixed = true; shirtProp.renderOrder = 4; scene.add(shirtProp)
  const doorLights: THREE.PointLight[] = []
  const hoodDress: HoodDress | null = level.hood ? dressHood({club: spec.skin, detailed: !!districtOf(spec.skin), look: level.hood ? placesLook(spec.skin, level.hood.year) : undefined, lights: doorLights, scene, keep, level, skin, night, lite, banned: h => bannedColour(h, skin), tint, person: (L0, id) => { const nb = neighbourBody(streetYear()), his = heroAgeNow() + 30; /* his father goes grey with the years; a dressed look does it by itself (human.ts period) */ const L = id === 'dad' && his >= 50 ? {...L0, hex: {...L0.hex, hair: his >= 62 ? '#a8a199' : '#6f655b'}} as Look : L0; const f = lookFig(L, {rank: 1, who: id === 'neighbour' && nb.female ? undefined : id ?? undefined, years: () => heroAgeNow() + (id === 'mate' ? 0 : id === 'dad' ? 30 : 45), female: id === 'neighbour' ? nb.female : undefined, cast: id === 'dad' ? 'father' : id === 'kiosk' ? 'father_heavy' : id === 'neighbour' ? nb.cast : id === 'mate' ? 'teen' : undefined, scale: id === 'mate' ? 0.81 : id === 'neighbour' ? nb.height / 1.87 : undefined, drop: id ? NEVER_WORN[id] : undefined, idle: id ? signatureIdle(id, null, streetYear()) : undefined}); if (id) named.set(id, f); return f }, sign: (a, b, c, w, h) => signTex(a, b, c, w, h)}) : null
  // the physical acts' props (acts/arena.ts): built with the street so they are warmed with it
  const arena = level.hood ? createArena({scene, keep, skin, banned: h => bannedColour(h, skin), ground: (x, z) => groundAt(x, z), lite, year: () => streetYear(), paper: () => housePaper({town: townOfClub(spec.skin, skin.town), lite, banned: h => bannedColour(h, skin), own: skin.p, keep})}) : null
  // the flat behind the front door (look/home.ts): part of the street's own scene
  let stroll: StrollDress | null = null; const strollHand = new THREE.Vector3()
  let pets: PetsDress | null = null, petAct: {what: 'stroke-dog' | 'stroke-cat' | 'kick'; t: number} | null = null
  let doorScarf: THREE.Object3D | null = null, courtBall: THREE.Mesh | null = null
  // the one indoor lens takes the ceiling off and cuts the walls nearest it down (look/home.ts, look/school.ts)
  let homeShow: ((on: boolean) => void) | null = null
  /** on a phone: the flat seen only through its door from the street, and the far loose pieces off the lens (look/phoneCull.ts) */
  let flatPortal: ReturnType<typeof homePortal> | null = null, farTick = 0, homeObj: THREE.Group | null = null
  const looseFar = rootFar(scene), farAt = new THREE.Vector3(1e9, 0, 0)
  /** the flat's lamps (by the hour: a lamp at night, low by day) and its window light (by day) */
  let homeLamps: {l: THREE.PointLight; base: number}[] = [], homeWindow: THREE.SpotLight | null = null
  let homeCut: ((on: boolean) => void) | null = null, schoolCut: ((how: SchoolCut) => void) | null = null, cutNow = ''
  const cutAway = (how: 'off' | 'home' | SchoolCut) => { homeCut?.(how === 'home'); if (how === cutNow) return; cutNow = how; schoolCut?.(how === 'home' || how === 'off' ? 'off' : how) }
  /** a room that could not be built keeps the game running, but is never silent (audit 18.12: "only a floor"): stats().failed and one console warning */
  const failed: {room: string; error: string}[] = []
  const builtFail = (room: string, e: unknown) => { const error = String((e as Error)?.message ?? e).slice(0, 200); failed.push({room, error}); console.warn('[LIFE] room not built:', room, error) }
  let roomDressing: ReturnType<typeof dressRoom> | null = null
  if (level.hood?.home) { try { const hd = dressHome({look: placesLook(spec.skin, level.hood.year), /* (his own age and the year it is: every flat was furnished for a boy of eleven, his cassette radio in it at six and his toy box at thirty, 30.12.2026) */ year: streetYear() ?? level.hood.year, age: o.heroAge ?? spec.age, scene, plan: level.hood.home, skin, lite, keep, std, floor: (k, m) => ground(k, m), banned: h => bannedColour(h, skin)}); doorScarf = hd.doorScarf; homeCut = hd.cut; homeShow = hd.show; homeObj = hd.group; arrivals.track('home-rooms', hd.real); homeLamps = hd.lights.map(l => ({l, base: l.intensity}))
    // the window light (ONE look): the hour's daylight through the back wall's windows, gone after dark
    const R = level.hood.home.rooms, w = new THREE.SpotLight('#e4ecff', 0, 14, 0.9, 0.8, 1.4); w.position.set(R.living.x0 + 0.3, level.hood.home.y + 2.4, (R.room.z0 + R.kitchen.z1) / 2); w.target.position.set(R.living.x1, level.hood.home.y, (R.room.z0 + R.kitchen.z1) / 2); scene.add(w, w.target); homeWindow = w
    const hp = scene.getObjectByName('home'); if (hp) roomDressing = dressRoom({parent: hp, plan: level.hood.home, club: bannedColour(skin.p, skin) ? '#8a8f99' : skin.p, second: bannedColour(skin.s, skin) ? '#f3efe6' : skin.s, paper: hd.paper}); if (roomDressing) keep(roomDressing)
    // DUBEL and TUL, the family's dog and cat (hood/pets.ts): they live in the flat
    if (hp) { try { pets = dressPets({parent: hp, plan: level.hood.home, keep}) } catch { pets = null } } } catch (e) { builtFail('home', e) } }
  // the school behind its gate (look/school.ts): the yard, the corridor and one classroom, in the street's own scene
  let schoolDress: {update(clock: number): void; cut(how: SchoolCut): void} | null = null
  if (level.hood?.yard) { try { schoolDress = dressSchool({planted: districtDress?.courtTrees === true, pilotCity, scene, plan: level.hood.yard, skin, lite, night, keep, std, floor: (k, m) => ground(k, m), banned: h => bannedColour(h, skin), rnd: seeded(spec.seed ^ 6045697)}); schoolCut = schoolDress.cut } catch (e) { builtFail('school', e) /* a school that cannot be built leaves the gate a front */ } }
  // the two shops on the street nearest the ground (look/shop.ts): walked into off the pavement, no screen
  const shopDress: Partial<Record<ShopId, ShopDress>> = {}
  // ONE interior light for every shop and place of the neighbourhood, moved into the one he is in (dark when he is out):
  // a light per building would cost every material in the street a dozen more lights
  const roomLight = new THREE.PointLight('#fff1dc', 0, 26, 1.4); roomLight.position.set(0, -50, 0); scene.add(roomLight)
  // each room's own lamp (placeWalls.ts), and the two shops'
  const roomTones: Record<string,string> = {...Object.fromEntries(Object.entries(ROOM).map(([k, r]) => [k, r.light])), club:'#fff4e9', fanlife:'#ffdab9'}
  const roomTone = new THREE.Color()
  // (it stands well above the lifted ceiling: a metre over his head it burnt the top of his hair to skin; the pool under it is softer and the room's far ends get more: 24.12.2026)
  const lightRoom = (x: number, z: number, y: number, frames: number) => { roomLight.position.set(x, y + 3.6, z); roomLight.intensity += ((lite ? 44 : 66) - roomLight.intensity) * (1 - Math.pow(.88, frames)) } // (eased in over a few frames: a door is not a light switch)
  if (level.hood?.shops) for (const id of ['club', 'fanlife'] as const) { try { shopDress[id] = dressShop({scene, plan: level.hood.shops[id], skin, lite, night, keep, std, floor: (k, m) => ground(k, m), banned: h => bannedColour(h, skin), sign: id === 'fanlife' ? 'FAN LIFE STORE' : venueSigns(level.hood?.city?.district.club).club ?? skin.name, swap: id === 'fanlife' ? 'SWAP ROOM' : undefined, rnd: seeded(spec.seed ^ (id === 'club' ? 7120931 : 3318871))}) } catch (e) { builtFail('shop:' + id, e) /* a shop that cannot be built leaves its lot to the street */ } }
  // shopping on foot: the goods on the plan's slots and the body and the lens that handle them (look/shopScene.ts)
  let shopping: ShopScene | null = null
  if (level.hood?.shops) { try { const ok = (h: string, or: string) => (bannedColour(h, skin) ? or : h)
    shopping = createShopScene({scene, plans: level.hood.shops, lite, keep, colours: () => ({p: ok(skin.p, '#8a8f99'), s: ok(skin.s, '#f3efe6'), wood: '#8a5a3a', tag: '#f3efe6', ink: '#1d1c1f', real: '#14161a'})}) } catch (e) { builtFail('shopping', e) } }
  // the rest of the neighbourhood (look/venue.ts): every place of the bible's atlas, walked into
  const venueDress: Partial<Record<VenueId, VenueDress>> = {}
  for (const [id, vp] of Object.entries(level.hood?.venues ?? {}) as [VenueId, NonNullable<NonNullable<typeof level.hood>['venues']>[VenueId]][]) { if (!vp) continue; try { venueDress[id] = dressVenue({year: level.hood?.year ?? null, scene, plan: vp, skin, lite, night, keep, std, floor: (k, m) => ground(k, m), banned: h => bannedColour(h, skin), sign: hoodWord(`hood.place.${id}`), club: level.hood?.city?.district.club}) } catch (e) { builtFail('venue:' + id, e) /* a place that cannot be built leaves its lot to the street */ } }
  // the court beside the second side street (look/court.ts); a court that cannot be built leaves the old painted rectangle
  const kerbs = [...((scene.userData.kerbCars ?? []) as {x: number; z: number; ry: number}[])]
  if (level.hood?.court) { try { kerbs.push(...dressCourt({scene, plan: level.hood.court, skin, lite, night, keep, std, floor: (k, m) => ground(k, m), banned: h => bannedColour(h, skin), rnd: seeded(spec.seed ^ 5190337), town: !!level.hood.city, planted: districtDress?.courtTrees === true, year: level.hood.year ?? 2000, ink: spec.skin === 'hapoel-tel-aviv' ? null : skin.p, alive: () => !gone}).parked) } catch (e) { builtFail('pitch', e) } }
  if (kerbs.length) void (districtDress?.fleet ?? laneFleet)?.park(kerbs)
  // every doorway's door, mat, lamp and the way-out spill (look/thresholds.ts; owner, 17.12.2026: coming in, going out, finding the way)
  let thresholds: Thresholds | null = null
  try { const hd = level.hood, doors: Doorway[] = []
    if (hd?.home) doors.push({id: 'home', x: hd.home.wallX, z: hd.home.door.z, w: 1.2, kind: 'wood', out: {x: 1, z: 0}, y: hd.home.y})
    if (hd?.shops) for (const id of ['club', 'fanlife'] as const) { const sp = hd.shops[id]; doors.push({id: 'shop-' + id, x: sp.door.x, z: sp.door.z, w: sp.door.w, kind: 'glass', out: {x: 0, z: -sp.dir}, y: sp.y}) }
    for (const [id, vp] of Object.entries(hd?.venues ?? {})) if (vp && !vp.rooms[0]?.open) doors.push({id: 'venue-' + id, x: vp.door.x, z: vp.door.z, w: vp.door.w, kind: 'painted', out: {x: 0, z: -vp.dir}, y: vp.y, own: venueDress[id as VenueId] ? doorOf(id, venueDress[id as VenueId]!.ink) : null})
    if (hd?.hall) doors.push({id: 'hall', x: hd.hall.door.x, z: hd.hall.frontZ, w: hd.hall.door.w, kind: 'steel', out: {x: 0, z: 1}, y: 0.16})
    thresholds = dressThresholds({scene, doors, lite, keep, std, banned: h => bannedColour(h, skin)}) } catch (e) { builtFail('thresholds', e) }
  // THE WORKER's places in 3D (look/places.ts): the ground's street front, Tel Aviv's bus canopy, the club hall
  let placesDress: Places | null = null, seatWait = 0
  if (level.hood) { try { placesDress = dressPlaces({planted: districtDress?.courtTrees === true, scene, level, skin, look: placesLook(spec.skin, level.hood.year), lite, night, keep, banned: h => bannedColour(h, skin), rnd: seeded(spec.seed ^ 7368787), floor: m => ground('boards', m)}) } catch (e) { builtFail('places', e); placesDress = null } }
  /** the last picture of an act: how far its lens is turned to keep a face in it, and whose face that may be */
  let faceBy: {dx: number; dy: number; k: number} | null = null; const headP = new THREE.Vector3(), OWN_FACE = /^(hero|dad|mum|mate|kid|neighbour|her|elder|big|boy:0)$/
  // An arena query can precede indoor construction. Collect the completed floors on next use.
  groundMeshes = null
  // QA probes (no effect on play): every era tag in the built scene with its count, and how the places were built
  if (level.hood && typeof window !== 'undefined') Object.assign(window, {
    // On demand only. Root height is a diagnostic proxy, not a skinned sole measurement.
    __hoodRoots: () => Array.from(standers).filter(f => f.visible && f.parent).map(f => {
      const {x, y, z} = f.position, floor = groundAt(x, z)
      return {id: f.id, name: f === hero ? 'hero' : f.name, x, z, y, floor, cm: (y - floor) * 100}
    }),
    __hoodEra: () => { const n: Record<string, number> = {}; scene.traverse(o => { const e = o.userData.era; for (const id of typeof e === 'string' ? [e] : Array.isArray(e) ? e as string[] : []) n[id] = (n[id] ?? 0) + 1 }); return {year: level.hood?.year ?? null, tags: n} },
    __hoodPlaces: () => placesDress?.probe() ?? null })
  const seeThrough: THREE.Object3D[] = []
  /** an act's place is up before its people are shown: which act, how long is left to wait, frames it has been whole */
  let filmWaits: {on: boolean} | null = null, filmWait = 0, filmCalm = false
  let setOf = '', setWait = 0, setHim = 0, setCalm = 0, setRoot: THREE.Object3D | null = null
  /** something of the act's set is still being compiled off the camera (or none of it is there yet) */
  const setHalf = (): boolean => { let half = false, any = false; (setRoot ??= scene.getObjectByName('acts3d') ?? null)?.traverseVisible(o => { if ((o as THREE.Mesh).isMesh) { any = true; if (!o.layers.isEnabled(0)) half = true } }); return half || !any }
  let homeRoom: RoomId | SchoolRoom | 'in' | null = null, homeCorner = -1, inK = 0, wayK = 0, eyesK = 0, eyesBare = renderer.toneMappingExposure, eyesSet = -1, standK = 0, watchK = 0, watchX = 0, armK = 1, nearIn = 0, homeGroup: THREE.Object3D | null = null, flatWallList: ReturnType<typeof flatWalls> | null = null, filmTurn = 0
  /** the flat (places/frame.ts): the room he was last in (a new room turns the lens softly), the arm's share, its walls */
  type Npc = {fig: THREE.Group; step: number; extra: THREE.Group[]; x: number; z: number}
  const npcs: Npc[] = []
  level.steps.forEach((st, i) => {
    if (!st.npc) return
    const px = st.kind === 'stop' ? level.half + 4.4 : st.x, pz = st.z
    const childOf = st.joins && level.escort?.who === 'child'
    const fig = lookFig(st.npc, {child: childOf, scale: childOf ? 0.74 : undefined, cap: st.npc.cap || level.escort?.who === 'elder' && st.joins}); fig.position.set(px, 0, pz); scene.add(fig)
    if(st.joins && level.escort?.who==='elder' && troupe)troupe.wear(fig,storyLook('elder',32,spec.skin,[]))
    const extra: THREE.Group[] = []
    for (let k = 1; k < st.group; k++) { const a = (k / st.group) * Math.PI * 2; const f = lookFig(rlook({kit: true})); f.position.set(px + Math.cos(a) * 1.3, 0, pz + Math.sin(a) * 1.3); scene.add(f); extra.push(f) }
    // whoever waits to talk is never cut for distance on a phone (look/phoneCull.ts keepsFar)
    for (const f of [fig, ...extra]) f.traverse(c => { c.userData.keepFar = true })
    npcs.push({fig, step: i, extra, x: px, z: pz})
  })
  // the next place to go: a column of light and a ring on the ground, in the club's own colour
  const beamTex = keep(canvasTex(16, 128, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h) }))
  const beacon = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.85, 0.85, 26, 20, 1, true)), keep(new THREE.MeshBasicMaterial({map: beamTex, color: tint.clone().multiplyScalar(1.4), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false})))
  beacon.position.y = 13; scene.add(beacon)
  const halo = new THREE.Mesh(keep(chalkRing(0.86, 0.045)), keep(chalkMaterial(0.8)))
  scene.add(halo)
  // the game marks (owner, 18.12.2026: "LIFE's own branding, GTA-style; two arrows to mark destinations"): over the next
  // place stands LIFE's own arrow, the word stacked into a red point aimed at it (public/life/ui/life-arrow.png); over
  // whoever waits to talk, a round "!" badge in the club's colour ringed in cream. Both bob at head height, read from
  // down the street, never dimmed by the hour
  const arrowTex = keep(new THREE.TextureLoader().load('/life/ui/life-arrow.png')); arrowTex.colorSpace = THREE.SRGBColorSpace
  const mark = new THREE.Sprite(keep(new THREE.SpriteMaterial({map: arrowTex, transparent: true, depthWrite: false, toneMapped: false, fog: false})))
  const ARROW_W = 0.5, ARROW_H = ARROW_W * 393 / 256
  mark.scale.set(ARROW_W, ARROW_H, 1); mark.renderOrder = 5; scene.add(mark)
  let markLow = 2.3, markBig = 1
  const badgeTex = keep(canvasTex(128, 128, (g, w) => { const r = w / 2
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(r, r + 4, r - 8, 0, Math.PI * 2); g.fill()
    g.fillStyle = bannedColour(skin.p, skin) ? '#1d2230' : skin.p; g.beginPath(); g.arc(r, r, r - 10, 0, Math.PI * 2); g.fill()
    g.lineWidth = 8; g.strokeStyle = '#f4ead8'; g.stroke()
    g.fillStyle = '#f4ead8'; g.beginPath(); g.roundRect(r - 9, 26, 18, 50, 9); g.fill(); g.beginPath(); g.arc(r, 94, 10, 0, Math.PI * 2); g.fill() }))
  badgeTex.colorSpace = THREE.SRGBColorSpace
  // a speech mark over whoever you have to talk to
  const tag = new THREE.Sprite(keep(new THREE.SpriteMaterial({map: badgeTex, transparent: true, depthWrite: false, toneMapped: false, fog: false})))
  tag.scale.set(0.3, 0.3, 1); tag.renderOrder = 5; scene.add(tag)

  // things on the ground: each its own small object, turning, with a glow — the ones a step needs carry a thin light
  // (a club with no album wing: a disc in its colours on a card of the sticker's shape)
  const stickerTex = keep(canvasTex(128, 180, (g, w, h) => { g.fillStyle = '#f3ecdc'; g.fillRect(0, 0, w, h); g.fillStyle = skin.p; g.beginPath(); g.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2); g.fill(); g.fillStyle = skin.s; g.beginPath(); g.arc(w / 2, h / 2, w * 0.28, 0, Math.PI * 2); g.fill(); g.fillStyle = skin.p; g.font = headFont(w * 0.28); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(skin.initials ?? '', w / 2, h / 2 + 2) }))
  const gumTex = keep(canvasTex(64, 90, (g, w, h) => { g.fillStyle = '#ece5d4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d3c9b2'; g.lineWidth = 1.5; for (let i = -h; i < w; i += 9) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke() } g.fillStyle = skin.p; g.fillRect(w * 0.2, h * 0.44, w * 0.6, h * 0.12) }))
  const scarfTex = keep(canvasTex(128, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? skin.s : skin.p; g.fillRect(i * w / 8, 0, w / 8, h) } }))
  const objOf = (k: PickupKind): THREE.Object3D => {
    const g = new THREE.Group()
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, y = 0) => { const m = new THREE.Mesh(keep(geo), keep(mat)); m.position.y = y; m.castShadow = !lite; g.add(m); return m }
    // THE ALBUM's sticker, its own shape (5:7) and, once the host has said who it is, its own face (setStickers)
    // as it turns, its back is a sticker's back — ruled gum paper — never the man's face the wrong way round
    if (k === 'sticker') { add(new THREE.PlaneGeometry(0.36, 0.504), new THREE.MeshStandardMaterial({map: stickerTex, roughness: 0.5, emissive: C('#ffffff'), emissiveMap: stickerTex, emissiveIntensity: 0.35})); add(new THREE.PlaneGeometry(0.36, 0.504).rotateY(Math.PI), new THREE.MeshStandardMaterial({map: gumTex, roughness: 0.7, emissive: C('#ffffff'), emissiveMap: gumTex, emissiveIntensity: 0.3})) }
    else if (k === 'coin') add(new THREE.CylinderGeometry(0.15, 0.15, 0.035, 20).rotateX(Math.PI / 2), std('#d8dce4', {metalness: 0.9, roughness: 0.25}))
    else if (k === 'bottle') { add(new THREE.CylinderGeometry(0.075, 0.075, 0.24, 14), new THREE.MeshStandardMaterial({color: '#bcd6e6', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.75})); add(new THREE.CylinderGeometry(0.028, 0.06, 0.12, 12), new THREE.MeshStandardMaterial({color: '#bcd6e6', roughness: 0.08, transparent: true, opacity: 0.75}), 0.18) }
    else if (k === 'roll') add(new THREE.CylinderGeometry(0.15, 0.15, 0.95, 16).rotateZ(Math.PI / 2), std('#efe9de', {roughness: 0.8}))
    else if (k === 'bag') { add(new THREE.BoxGeometry(0.52, 0.34, 0.26), std('#2b3550', {roughness: 0.7})); add(new THREE.TorusGeometry(0.14, 0.022, 6, 16, Math.PI), std('#1c2233'), 0.17) }
    else if (k === 'scarf') add(new THREE.BoxGeometry(0.95, 0.05, 0.2), new THREE.MeshStandardMaterial({map: scarfTex, roughness: 0.9}))
    else if (k === 'paint') { add(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 18), std('#c9cdd4', {metalness: 0.6, roughness: 0.35})); add(new THREE.CylinderGeometry(0.152, 0.152, 0.07, 18), std(skin.p), 0.02) }
    else if (k === 'battery') { add(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 14), std('#26272b', {roughness: 0.4}), 0); add(new THREE.CylinderGeometry(0.061, 0.061, 0.08, 14), std(skin.p, {roughness: 0.4}), 0.08); add(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 8), std('#d9dce2', {metalness: 0.9, roughness: 0.2}), 0.135) }
    else if (k === 'cloth') add(new THREE.BoxGeometry(0.55, 0.14, 0.4), std(skin.s, {roughness: 0.95}))
    // the morning paper, folded to its back page; the kitchen scissors; a stick of glue
    else if (k === 'paper') { add(new THREE.BoxGeometry(0.56, 0.035, 0.4), std('#e8e3d6', {roughness: 0.95})); add(new THREE.BoxGeometry(0.4, 0.004, 0.06), std('#5d5a54', {roughness: 0.9}), 0.02) }
    else if (k === 'scissors') { add(new THREE.BoxGeometry(0.05, 0.03, 0.34).rotateY(0.22), std('#c8ccd2', {metalness: 0.8, roughness: 0.3})); add(new THREE.BoxGeometry(0.05, 0.03, 0.34).rotateY(-0.22), std('#c8ccd2', {metalness: 0.8, roughness: 0.3})); add(new THREE.TorusGeometry(0.06, 0.018, 8, 16).rotateX(Math.PI / 2), std(skin.p, {roughness: 0.5}), 0) }
    else if (k === 'glue') { add(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 14), std('#f1efe9', {roughness: 0.6})); add(new THREE.CylinderGeometry(0.058, 0.058, 0.07, 14), std(skin.p, {roughness: 0.5}), 0.12) }
    else add(new THREE.TorusGeometry(0.1, 0.045, 10, 20).rotateX(Math.PI / 2), std('#d9d4c8', {roughness: 0.6}))
    return g
  }
  const pickups = level.pickups.map(p => {
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z); scene.add(g)
    const item = objOf(p.kind); item.position.y = 0.55; g.add(item)
    let shaft: THREE.Mesh | null = null
    const glow = new THREE.Sprite(keep(new THREE.SpriteMaterial({map: glowTex, color: (p.step === null ? C('#ffffff') : tint.clone()).multiplyScalar(p.step === null ? 0.6 : 1.1), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}))); glow.scale.set(1.3, 1.3, 1); glow.position.y = 0.55; g.add(glow)
    if (p.inside !== undefined) glow.visible = false
    if (p.step !== null && p.inside === undefined) { const b2 = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.12, 0.12, 9, 8, 1, true)), keep(new THREE.MeshBasicMaterial({map: beamTex, color: tint.clone(), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}))); b2.position.y = 4.5; g.add(b2); shaft = b2 }
    return {g, item, glow, shaft: shaft as THREE.Mesh | null, /** it hangs from his hand now (`View.hood.carry`) */ taken: false, box: null as THREE.Box3 | null}
  })
  // the street's stickers wear THE ALBUM's faces (look/stickerFace.ts): the nearest one he has not picked up is the man
  // he will find next, the next nearest the one after, re-dealt as he walks — so the one he steps on is the one he gets
  let faces: readonly import('../hood/things').CardThing[] = [], faceWing: import('../hood/things').StickerWing | null = null, faceT = 1
  const faceTex = new Map<string, THREE.CanvasTexture>(), stickerIx = level.pickups.flatMap((p, i) => p.kind === 'sticker' ? [i] : [])
  const faceOfCard = (c: import('../hood/things').CardThing) => { let t = faceTex.get(c.id); if (!t) { const tx: THREE.CanvasTexture = keep(new THREE.CanvasTexture(stickerFace(c, faceWing!, () => { tx.needsUpdate = true }))); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; t = tx; faceTex.set(c.id, t) } return t }
  const dealFaces = (sim: Sim) => {
    const order = stickerIx.filter(i => !sim.got[i]).sort((a, b) => Math.hypot(level.pickups[a]!.x - sim.x, level.pickups[a]!.z - sim.z) - Math.hypot(level.pickups[b]!.x - sim.x, level.pickups[b]!.z - sim.z))
    order.forEach((i, k) => { const m = (pickups[i]!.item.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial, c = faceWing ? faces[k] : undefined, tex = c ? faceOfCard(c) : stickerTex
      if (m.map !== tex) { m.map = tex; m.emissiveMap = tex; m.needsUpdate = true; pickups[i]!.item.userData.face = c?.id ?? null } })
  }
  // what the player steers by reads the same at noon as at night: the day never dims a marker (look/daylight.ts)
  // and a phone never cuts it for distance (look/phoneCull.ts keepsFar)
  const dayFix = (o: THREE.Object3D) => o.traverse(c => { c.userData.keepFar = true; const m = (c as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; for (const k of Array.isArray(m) ? m : m ? [m] : []) k.userData.dayFixed = true })
  ;[beacon, halo, tag, mark, ...pickups.map(p => p.g)].forEach(dayFix)
  // the burst when something is picked up (three in the air at once is plenty)
  const gotSeen = level.pickups.map(() => false)
  const revealT: number[] = level.pickups.map(() => -1)
  const bursts = [0, 1, 2].map(() => {
    const ring = new THREE.Mesh(keep(chalkRing(0.46, 0.035)), keep(chalkMaterial()))
    const flash = new THREE.Sprite(keep(new THREE.SpriteMaterial({map: glowTex, color: tint.clone().multiplyScalar(1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})))
    ring.visible = flash.visible = false; scene.add(ring, flash); dayFix(ring); dayFix(flash)
    return {ring, flash, t: 9}
  })
  // a knot of people singing: a ring on the ground that fills while you stand in it
  const ringMeshes = level.rings.map(r => {
    const m = new THREE.Mesh(keep(chalkRing(r.r - 0.06, 0.05)), keep(chalkMaterial(0.8)))
    m.position.set(r.x, 0.03, r.z); scene.add(m)
    const fillM = new THREE.Mesh(keep(new THREE.CircleGeometry(r.r - 0.14, 40).rotateX(-Math.PI / 2)), keep(new THREE.MeshBasicMaterial({color: C(skin.p).multiplyScalar(1.2), transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false})))
    fillM.position.set(r.x, 0.025, r.z); fillM.scale.setScalar(0.001); scene.add(fillM); dayFix(m); dayFix(fillM)
    return {m, fillM}
  })
  // bins and shutters to bang
  const bins = level.noises.map(n => {
    const g = new THREE.Group(); g.position.set(n.x, 0, n.z); scene.add(g)
    const body = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.34, 0.3, 0.95, 16)), keep(std('#4a4f59', {metalness: 0.55, roughness: 0.45}))); body.position.y = 0.48; body.castShadow = !lite; g.add(body)
    const lid = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.37, 0.37, 0.06, 16)), keep(std('#3a3e47', {metalness: 0.6, roughness: 0.4}))); lid.position.y = 0.98; g.add(lid)
    const wave = new THREE.Mesh(keep(chalkRing(0.68, 0.04)), keep(chalkMaterial(0))); wave.position.y = 0.05; g.add(wave)
    return {g, lid: lid as THREE.Object3D, wave}
  })
  // a good turn: a small boy alone, or a bag left on the pavement with its owner looking about
  const favourFigs = level.favours.map(f => {
    const g = new THREE.Group(); g.position.set(f.x, 0, f.z); scene.add(g)
    const who = lookFig(rlook({kit: f.kind === 'lost-kid'}), {child: f.kind === 'lost-kid', scale: f.kind === 'lost-kid' ? 0.68 : undefined}); g.add(who)
    if (f.kind === 'bag') { const bag = objOf('bag'); bag.position.set(0.7, 0.17, 0.2); g.add(bag) }
    const mark = new THREE.Mesh(keep(new THREE.OctahedronGeometry(0.13, 0)), keep(new THREE.MeshBasicMaterial({color: '#f3efe6', toneMapped: false}))); mark.position.y = f.kind === 'lost-kid' ? 1.55 : 2.15; g.add(mark)
    return {g, mark}
  })
  // a lay-by on the road where a mate waits
  for (const st of level.steps) if (st.kind === 'stop') {
    const lb = new THREE.Mesh(keep(new THREE.PlaneGeometry(4.6, st.r * 2 + 20)), keep(ground('asphalt', new THREE.MeshStandardMaterial({map: asphalt, roughness: 0.5, metalness: 0.15})))); lb.rotation.x = -Math.PI / 2; lb.position.set(level.half + 2.2, 0.006, st.z); lb.receiveShadow = true; scene.add(lb)
    const edge = new THREE.Mesh(box, keep(std('#cfc9bc'))); edge.scale.set(0.14, 0.012, st.r * 2 + 20); edge.position.set(level.half - 0.1, 0.01, st.z); scene.add(edge)
    const pole = new THREE.Mesh(box, keep(std('#2b2f3a'))); pole.scale.set(0.08, 2.6, 0.08); pole.position.set(level.half + 4.9, 1.3, st.z - 2); scene.add(pole)
    const sign = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.9, 0.6)), keep(new THREE.MeshBasicMaterial({map: signTex('P', '#2c4d8a', '#f3efe6', 128, 96), toneMapped: false}))); sign.position.set(level.half + 4.9, 2.5, st.z - 1.94); scene.add(sign)
  }
  // who walks with you, and the ones who fall in behind the banner
  let escFig = level.escort ? lookFig(level.escort.look, {child: level.escort.who === 'child', scale: level.escort.who === 'child' ? 0.74 : undefined}) : null
  if (escFig) { escFig.visible = false; scene.add(escFig) }
  const marchers: THREE.Group[] = []
  const groupSteps = level.steps.filter(x => x.group > 0)
  for (let k = 0; k < Math.min(14, groupSteps.reduce((a, b) => a + b.group, 0)); k++) { const f = lookFig(rlook({kit: true})); f.visible = false; scene.add(f); marchers.push(f) }
  const trail: {x: number; z: number; h: number}[] = []
  let trailT = 0

  // stewards and lookouts: their own figures, in a hi-vis vest (a lookout in black)
  const patrolFigs = (level.place === 'flat' ? [] : level.patrols).map(p => { const f = figOf({kit: false, vest: p.role === 'steward', top: '#22262f', longSleeves: true, pants: '#22262f', hair: HAIR[2], hairStyle: 'short', skinTone: SKIN_TONES[3]}); scene.add(f); return f })
  const coneMat = keep(new THREE.MeshBasicMaterial({color: '#f3efe6', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide}))
  const cones = (level.place === 'flat' ? [] : level.patrols).map(p => {
    const g = keep(new THREE.CircleGeometry(p.range, 24, Math.PI / 2 - p.fov / 2, p.fov)); const m = new THREE.Mesh(g, coneMat.clone()); keep(m.material as THREE.Material)
    m.rotation.x = -Math.PI / 2; scene.add(m); return m
  })

  // the supporter: his own figure, or his car
  const age0 = o.heroAge ?? spec.age
  let child = age0 < 13
  const heroOpts = {kit: true, scarf: true, band: !child && level.verb === 'run', pack: level.verb === 'run' || level.verb === 'find', roll: level.verb === 'carry', pants: '#2f3e5e', denim: true, eyes: 1, hair: HAIR[1], skinTone: SKIN_TONES[1], child, scale: child ? 0.78 : 0.94, noBlob: level.place === 'flat'}
  // the stand-in walks his walk too (heroGait.ts standInStrut), with less sway under reduced motion
  const heroStandIn = () => { const f = figOf(heroOpts); Object.assign(f.userData, {hero: true, reduced}); return f }
  const body0 = level.hood ? heroBody(o.heroAge ?? spec.age) : {cast: child ? 'boy' as const : age0 < 19 ? 'teen' as const : 'father' as const, height: child ? 1.42 : 1.76, child}
  const hero = troupe ? troupe.make(body0.cast, {leadFallback:leadFallback(age0), top: skin.p, height: body0.height, child, scarf: scarfOf, pack: 'pack' in body0 ? body0.pack : true, rank: 0, hero: true, reduced}, heroStandIn) : heroStandIn()
  let bicycle: THREE.Group | undefined, scooter: THREE.Group | undefined
  // riding: the pedals (wheels.ts) and the lean into a bend
  let trauma = 0, shookAt = 0
  const pedals = newPedals()
  let lean = 0, lastHeading = 0
  const bikeSize = () => bikeScale(heroBody(heroAgeNow()).height)
  // getting on and off (hood/riding.ts MOUNT): how far he is on it (0 beside … 1 on), how fast he rides (0 … 1, up on the
  // pedals), and where the bicycle stands from the sim's point, which is his feet: it goes under him, then the two drift back
  // onto the point as they ride. `parked` is where he left it: it waits there
  /** how long he has stood still outdoors */ let heroStood = 0
  let mountK = 0, fastK = 0, riding = false, parked = false
  const bikeOff = {x: 0, z: 0}
  let heldScarf = false
  /** the scarf in his hands is his scarf: he held one out with another round his neck (30.12.2026) */
  const scarfInHand = (thing: import('../hood/film').FilmFrame['thing'] | undefined): boolean => { let q = thing ?? null; while (q && q.id !== 'scarf') q = q.also ?? null; return heldScarf = !!q && (heldScarf || !q.at || Math.hypot(q.at.x - hero.position.x, q.at.z - hero.position.z) < 0.62) }
  const besideHim = () => besideAt(mountK) * bikeSize()
  const onBike = () => ({crank: pedals.crank, size: bikeSize(), push: Math.max(pedals.push, 0.45 * fastK), on: mountK, stand: fastK})
  /** the bicycle stands there whole before his leg goes over it: the first time, it was still being built, and he climbed on nothing
   *  (31.12.2026). He waits beside it: a second and a half of the game's own time, or the twenty pictures its programs take to come two at a
   *  time on a phone that draws slowly (look/programs.ts), whichever is longer. Once he sets off he waits for nothing */
  let bikeWaited = 0, bikeLooks = 0
  const bikeComes = (moves: boolean, dt: number): boolean => {
    if (!bicycle) { bicycle = wheels(false, skin.p); scene.add(bicycle) }
    bikeWaited += dt; bikeLooks++; const ok = scene.userData.settled as Settled | undefined; let whole = true
    if (ok) bicycle.traverse(o => { const m = (o as THREE.Mesh).material; if (m && !([] as THREE.Material[]).concat(m).every(ok)) whole = false })
    return !whole && !moves && (bikeWaited < 1.5 || bikeLooks < 20) }
  const mountTick = (sim: {ride?: 'bike' | 'scooter'; speed: number; sprinting: boolean}, dt: number, h: number, snap: boolean) => {
    const on = sim.ride === 'bike'
    if (on && !riding && mountK === 0) { const s = snap ? 0 : BESIDE * bikeSize(); bikeOff.x = -Math.cos(h) * s; bikeOff.z = Math.sin(h) * s }
    riding = on; if (!on) bikeWaited = bikeLooks = 0
    if (on && mountK === 0 && !snap && bikeComes(sim.speed > 0.4, dt)) return
    mountK = snap ? (on ? 1 : 0) : Math.max(0, Math.min(1, mountK + (on ? dt / MOUNT.on : -dt / MOUNT.off)))
    if (sim.ride === 'scooter') mountK = 0 // straight onto the scooter: no leg over a bicycle that is not there
    fastK += ((on && sim.sprinting && sim.speed > 5 && mountK === 1 ? 1 : 0) - fastK) * Math.min(1, dt * 5)
    if (mountK === 1 || mountK === 0) { const k = Math.exp(-dt * Math.min(3, sim.speed * 0.9)); bikeOff.x *= k; bikeOff.z *= k }
  }
  let heroCast = body0.cast
  if (!heroCar) scene.add(hero)
  // the near crowd as people: whoever comes within a few steps gets a body of his own (the troupe draws the nearest it can afford)
  const extras: (THREE.Group | undefined)[] = [], crowdExtras = new Map<number, THREE.Group>()
  // in the wet road's mirror a stranger past a few metres is a smear: the mirror keeps the ones close to him and lets the
  // rest go (they were being drawn twice, bone for bone). Layers, never `visible`: the frame's own loop owns `visible`.
  const MIRROR_NEAR2 = lite ? 12 : 100, heldBack: THREE.Object3D[] = []
  mirrorPeople = on => {
    if (!on) { for (const o2 of heldBack) o2.layers.enable(0); heldBack.length = 0; return }
    for (const im of crowd) { im.layers.disable(0); heldBack.push(im) }
    // the far bodies are past FAR_BODY metres: never near enough to show in the wet road
    for (const im of lite ? [plainFar?.mesh, troupe?.far] : [plainFar?.mesh]) if (im && im.layers.isEnabled(0)) { im.layers.disable(0); heldBack.push(im) }
    for (const xf of extras) { if (!xf || !xf.visible) continue; const dx = xf.position.x - sim0.x, dz = xf.position.z - sim0.z; if (dx * dx + dz * dz > MIRROR_NEAR2) xf.traverse(c => { if (c.layers.isEnabled(0)) { c.layers.disable(0); heldBack.push(c) } }) }
    // every skinned person the troupe made, the same way (Dad, the kiosk man, the street's people: 66 draws, 180k triangles)
    if (troupe) for (const r of troupe.roots()) { r.getWorldPosition(mirV); const dx = mirV.x - sim0.x, dz = mirV.z - sim0.z; if (dx * dx + dz * dz > MIRROR_NEAR2) r.traverse(c => { if (c.layers.isEnabled(0)) { c.layers.disable(0); heldBack.push(c) } }) }
    // what a dresser marked `noMirror` (the upper floors' kit, the fruit on the trees, the crowd inside the ground): only
    // what does not light; a lit shop front, a door's glow, a TV stays in the wet road
    for (const c of mirrorSkip()) if (c.layers.isEnabled(0)) { c.layers.disable(0); heldBack.push(c) }
    // the full city past the district arrives after the list above was taken: it stays out of the wet road too
    if (districtDress && lite) for (const c of districtDress.group.children) if (c.userData.noMirror && c.name.startsWith('wide-') && c.layers.isEnabled(0)) { c.layers.disable(0); heldBack.push(c) }
  }
  const mirV = new THREE.Vector3()
  let skipList: THREE.Object3D[] | null = null
  const mirrorSkip = (): THREE.Object3D[] => skipList ??= noMirrorList(scene)
  const rimLight = new THREE.PointLight('#cfe0ff', 0, 5, 1.6); if (level.hood) scene.add(rimLight)
  // the banner he takes on the ultras route: rolled cloth in neutral grey and white, never the other club's colours
  const loot = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.14, 0.14, 1.2, 14).rotateZ(Math.PI / 2)), keep(std('#c9c5bd', {roughness: 0.85})))
  loot.visible = false; scene.add(loot)
  const roll = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.16, 0.16, 1.15, 18).rotateZ(Math.PI / 2)), keep(std('#efe9de', {roughness: 0.8}))); roll.visible = false; scene.add(roll)
  // thrown things: a cup, a bottle-shaped plastic — drawn small and pale, never a weapon
  const throwsMesh = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.06, 0.05, 0.16, 8)), keep(std('#e8e3d8', {roughness: 0.5})), 12); throwsMesh.frustumCulled = false; scene.add(throwsMesh)
  const marks = new THREE.InstancedMesh(keep(chalkRing(0.56, 0.04, 40)), keep(chalkMaterial(0.75)), 12); marks.frustumCulled = false; scene.add(marks)

  /* the stand behind the terrace: hundreds of bodies on rising tiers, in the club's colours, singing. Each tier's people
     are ONE merged geometry per pose, instanced — six draw calls for a full end — with vertex colours for skin, hair and
     trousers and the instance colour tinting only the shirt (`aTint`), so a stand is many people and not one man. */
  const stand: {im: THREE.InstancedMesh; ph: number}[] = []
  if (level.place === 'crowd' && !level.kids && spec.template !== 'title-night') {
    const skipRole = new Set(['glint', 'iris', 'eyeW', 'brow', 'blob', 'mouthOpen', 'mouth', 'belt', 'sock', 'cuff', 'hem', 'scarfB'])
    const bake = (fig: THREE.Group, skinC: string, hairC: string, pantsC: string) => {
      fig.updateMatrixWorld(true)
      const parts: THREE.BufferGeometry[] = []
      fig.traverse(o => {
        const m = o as THREE.Mesh; if (!m.isMesh) return
        const role = m.userData.role as string; if (skipRole.has(role)) return
        // a man forty metres off has no fingers, lids or buckles: anything smaller than a fist is left out of the bake
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere()
        if ((m.geometry.boundingSphere?.radius ?? 1) < 0.045) return
        const gm = m.geometry.clone().toNonIndexed(); gm.applyMatrix4(m.matrixWorld)
        const n = gm.attributes.position!.count, col = new Float32Array(n * 3), tint = new Float32Array(n)
        const cc = C(role === 'skin' ? skinC : role === 'hair' || role === 'beard' ? hairC : role === 'pants' ? pantsC : role === 'shoe' ? '#e8e4dc' : role === 'sole' ? '#c9c4b8' : role === 'scarf' ? skin.p : role === 'cap' ? skin.p : role === 'collar' ? skin.s : '#ffffff')
        for (let i = 0; i < n; i++) { col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; tint[i] = role === 'kit' || role === 'top' ? 1 : 0 }
        gm.setAttribute('color', new THREE.BufferAttribute(col, 3)); gm.setAttribute('aTint', new THREE.BufferAttribute(tint, 1))
        for (const k of Object.keys(gm.attributes)) if (!['position', 'normal', 'color', 'aTint'].includes(k)) gm.deleteAttribute(k)
        parts.push(gm)
      })
      const merged = mergeGeometries(parts, false)!; parts.forEach(pg => pg.dispose())
      return keep(merged)
    }
    const standMat = keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.86}))
    standMat.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute float aTint;\n' + sh.vertexShader.replace('#include <color_vertex>', `vColor = vec3(1.0);
        #ifdef USE_COLOR
        vColor *= color;
        #endif
        #ifdef USE_INSTANCING_COLOR
        vColor.xyz = mix(vColor.xyz, vColor.xyz * instanceColor.xyz, aTint);
        #endif`)
    }
    const rows = lite ? 5 : 10, z0 = level.bounds.z0 - 2.2, xw = level.half + 16, gap = lite ? 1.05 : 0.78
    const tiers = new THREE.InstancedMesh(box, keep(std('#7d7a72', {roughness: 0.95})), rows)
    for (let r = 0; r < rows; r++) { m4.makeScale(xw * 2 + 6, 0.5 + r * 0.46, 1.7).setPosition(0, (0.5 + r * 0.46) / 2, z0 - r * 1.7); tiers.setMatrixAt(r, m4) }
    tiers.receiveShadow = true; scene.add(tiers)
    const variants: {geo: THREE.BufferGeometry; ph: number}[] = []
    const poses: Parameters<typeof pose>[1][] = [{speed: 0, scarfUp: true, joy: 1}, {speed: 0, joy: 0.6}, {speed: 0, celebrate: true, joy: 1}]
    poses.forEach((ps, pi) => {
      const f = figOf({kit: pi !== 1, scarf: true, cap: pi === 2, longSleeves: pi === 1, noBlob: true, hairStyle: pi === 0 ? 'short' : pi === 1 ? 'curly' : 'bald'})
      pose(f, ps, pi * 1.3, 0)
      variants.push({geo: bake(f, SKIN_TONES[(pi * 2 + 1) % SKIN_TONES.length]!, HAIR[pi % HAIR.length]!, PANTS[(pi + 1) % PANTS.length]!), ph: pi * 2.1})
      disposeFigure(f)
    })
    const per = Math.floor(xw * 2 / gap), total = per * rows, each = Math.ceil(total / variants.length)
    const shirtCols = allowed([skin.p, skin.p, skin.s, '#2a2d36', '#e8e4dc', '#3a3630'], skin)
    variants.forEach((v, vi) => {
      const im = new THREE.InstancedMesh(v.geo, standMat, each); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true
      let n = 0
      for (let r = 0; r < rows; r++) for (let k = 0; k < per; k++) {
        if ((r * per + k) % variants.length !== vi || n >= each) continue
        const x = -xw + k * gap + (rnd() - 0.5) * 0.3, y = 0.5 + r * 0.46, z = z0 - r * 1.7 + (rnd() - 0.5) * 0.5
        q.setFromAxisAngle(up, (rnd() - 0.5) * 0.5); const sc = 0.9 + rnd() * 0.16
        m4.compose(tmp.set(x, y, z), q, tmp2.set(sc, sc, sc)); im.setMatrixAt(n, m4)
        im.setColorAt(n, C(shirtCols[Math.floor(rnd() * shirtCols.length)]!)); n++
      }
      im.count = n; scene.add(im); stand.push({im, ph: v.ph})
    })
  }

  // the end of a good night in the crowd: flares in the club's colour held up, smoke rolling under the floodlights
  const flareC = bannedColour(skin.p, skin) ? '#f3efe6' : skin.p
  const flareLights: THREE.PointLight[] = [], flareSprites: THREE.Sprite[] = [], smokeSprites: {s: THREE.Sprite; a: number; x: number; z: number}[] = []
  let smokeMat: THREE.SpriteMaterial | null = null
  if (level.place === 'crowd' && !lite) {
    const fm = keep(new THREE.SpriteMaterial({map: glowTex, color: C(flareC).multiplyScalar(2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0}))
    smokeMat = keep(new THREE.SpriteMaterial({map: glowTex, color: C(flareC).lerp(C('#8a8a8a'), 0.6), transparent: true, depthWrite: false, opacity: 0}))
    const sm = smokeMat
    for (let k = 0; k < 4; k++) {
      const pl = new THREE.PointLight(flareC, 0, 14, 1.8); pl.visible = false; scene.add(pl); flareLights.push(pl)
      const sp = new THREE.Sprite(fm); sp.scale.set(2.4, 2.4, 1); sp.visible = false; scene.add(sp); flareSprites.push(sp)
      for (let j = 0; j < 4; j++) { const sk = new THREE.Sprite(sm); sk.visible = false; scene.add(sk); smokeSprites.push({s: sk, a: j / 4 * 4, x: 0, z: 0}) }
    }
  }


  /* ───────────── post ───────────── */
  // every quality gets the grade (one full-screen pass, which is what a phone can afford); bloom and MSAA only on high.
  // The grade runs in linear light before the output pass tone-maps: a filmic S round middle grey, cool shadows and warm
  // highlights (split tone), a touch more saturation, a vignette, grain — the GTA look, not a filter on top of it.
  // a phone in the real streets draws into one smoothed target and finishes it in one pass (look/phonePost.ts); a phone whose
  // picture was already lost once, or that cannot draw into it, keeps the composer
  const canSm = lite && realCity && canSmooth(renderer.getContext() as WebGL2RenderingContext), smooth = canSm && !gpuHurt()
  const passes = smooth ? null : new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, {type: THREE.HalfFloatType, samples: lite || realCity ? 0 : 4}))
  passes?.addPass(new RenderPass(scene, cam))
  const bloomBase = dusk ? 0.32 : night ? 0.55 : 0.22
  const bloom = lite || pilotCity ? null : new UnrealBloomPass(new THREE.Vector2(256, 256), bloomBase, dusk ? 0.5 : 0.6, dusk ? 1.05 : night ? 0.9 : 1.1)
  if (bloom) passes?.addPass(bloom)
  // a phone's grain stands still and is a tenth as strong: only enough to keep a dusk sky from banding. Drawn anew each
  // frame at a phone's drawing scale, a grain is a whole pixel and the picture flickers
  const stillGrain = lite || phone
  const grade = new ShaderPass({
    uniforms: {uGrain: {value: stillGrain ? 0 : 1}, uHalo: {value: 0}, uCity: {value: realCity ? 1 : 0}, tDiffuse: {value: null}, uTime: {value: 0}, uSpeed: {value: 0}, uSwing: {value: 0}, uHeart: {value: 0}, uFlash: {value: 0}, uTint: {value: C(skin.p)}, uAspect: {value: 1}, uNight: {value: dusk ? 0.55 : night ? 1 : 0}, uClose: {value: 0}, uWarm: {value: 0}, uFocus: {value: 0},
      // the grade of the street's years, measured off THE WORKER's plates of the same places (lib/life/hood/era.ts → eraGrade)
      uEraWarm: {value: level.hood ? eraGrade(level.hood.year).warm : 1}, uEraSat: {value: level.hood ? eraGrade(level.hood.year).sat : 1}, uEraLift: {value: level.hood ? eraGrade(level.hood.year).lift : 0}, uEraCon: {value: level.hood ? eraGrade(level.hood.year).con : 1}},
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uGrain,uHalo,uCity,uTime,uSpeed,uSwing,uFlash,uAspect,uHeart,uNight,uClose,uWarm,uFocus,uEraWarm,uEraSat,uEraLift,uEraCon; uniform vec3 uTint; varying vec2 vUv;
      float h(float n){ return fract(sin(n)*43758.5453); }
      void main(){ vec2 p=vUv-.5; p.x*=uAspect; float r=length(p); vec2 dir=normalize(vUv-.5+1e-5);
        // a lens: a hair of colour fringing at the edge always, more at speed
        float ca=(.0004+.0016*uSpeed)*r*r*2.4;
        vec3 c=vec3(texture2D(tDiffuse,vUv+dir*ca).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-dir*ca).b);
        c=max(c,0.);
        // motion, as a shutter leaves it: at a run the rim streams outward, as the lens swings round it smears sideways.
        // The middle, where he is, stays sharp; standing still it costs nothing
        if(uSpeed+abs(uSwing)>.03){ float m=smoothstep(.2,.75,r); if(m>.01){ vec2 v=((vUv-.5)*.055*uSpeed+vec2(uSwing,0.))*m; vec3 b=c;
          for(int i=1;i<6;i++) b+=max(texture2D(tDiffuse,clamp(vUv-v*(float(i)*.2),.001,.999)).rgb,0.);
          c=mix(c,b/6.,m); } }
        // Threshold bright HDR sources in the existing grade. No second framebuffer.
        if (uHalo > .0 && uNight > .05) {
          vec2 off = 2.0 / vec2(textureSize(tDiffuse,0));
          vec3 halo = vec3(0.);
          for (int i=0; i<4; i++) {
            vec2 shift = vec2(i<2 ? -off.x : off.x, (i==0 || i==2) ? -off.y : off.y);
            vec3 source = texture2D(tDiffuse,vUv+shift).rgb;
            halo += clamp(source - vec3(1.25), 0., 2.);
          }
          c += halo * (.025 * uNight);
        }
        // a conversation: what is round the two of them goes soft and a little dark, the way a long lens leaves it
        if(uFocus>.01){ float f=smoothstep(.14,.6,r)*uFocus; vec2 o=vec2(.0035,.0035*uAspect)*(1.+r*2.2);
          vec3 b=texture2D(tDiffuse,vUv+vec2(o.x,0.)).rgb+texture2D(tDiffuse,vUv-vec2(o.x,0.)).rgb+texture2D(tDiffuse,vUv+vec2(0.,o.y)).rgb+texture2D(tDiffuse,vUv-vec2(0.,o.y)).rgb
            +texture2D(tDiffuse,vUv+o*1.6).rgb+texture2D(tDiffuse,vUv-o*1.6).rgb+texture2D(tDiffuse,vUv+vec2(o.x,-o.y)*1.6).rgb+texture2D(tDiffuse,vUv-vec2(o.x,-o.y)*1.6).rgb;
          c=mix(c,max(b,0.)/8.,f); c*=1.-f*.3; }
        // split tone: the shadows go cool, the lights go warm (at night the shadows go ink-blue and the lights stay sodium)
        float l=dot(c,vec3(.2126,.7152,.0722));
        vec3 sh=mix(vec3(.86,.94,1.14),vec3(.78,.86,1.22),uNight), hi=mix(vec3(1.08,1.0,.9),vec3(1.1,.98,.84),uNight);
        c*=mix(mix(sh,hi,smoothstep(.03,.7,l)),vec3(1.),.62*uCity);
        // warmth: the lights go to amber and bloom a little into what is beside them
        c*=mix(vec3(1.),vec3(1.12,1.0,.84),uWarm*.7); c+=vec3(1.,.7,.4)*pow(max(l-.22,0.),1.4)*.3*uWarm;
        // saturation up, then a filmic S round middle grey: blacks that are black, whites that keep their colour
        l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,1.02*uEraSat),0.); c*=vec3(uEraWarm,1.,1./uEraWarm); c+=uEraLift*.18; // a saturated light pushed past zero would be NaN under pow: a black hole
        c=pow(c/.18,vec3(mix(1.1,1.015,uCity)*uEraCon))*.18;
        // tired: a heartbeat that darkens the edge in the club's colour
        float beat=pow(max(0.,sin(uTime*7.5)),6.)*uHeart;
        // the vignette: a real lens falls off at the corners; a close-up tightens it
        c*=mix(1.,1.-smoothstep(.3-beat*.15,1.12-uClose*.2,r),mix(.7,.29,uCity)+uHeart*.18+uClose*.1); c=mix(c,c*uTint*1.5,beat*.25*smoothstep(.3,.9,r));
        // grain, finer in the light
        c+=(h(dot(vUv,vec2(12.9898,78.233))+fract(uTime*7.)*uGrain)-.5)*mix(.035,.012,smoothstep(.0,.6,l))*(1.-.75*uCity)*mix(.1,1.,uGrain);
        c+=uFlash*vec3(.85,.9,1.); gl_FragColor=vec4(c,1.); }`,
  })
  passes?.addPass(grade)
  passes?.addPass(new OutputPass())
  const composer: Pick<PhonePost, 'render' | 'setSize' | 'setPixelRatio' | 'dispose' | 'readBuffer'> & {plain?: () => void} = passes ?? createPhonePost(renderer, scene, cam, grade), covered = new WeakSet<object>()
  // the real city has no MSAA (its memory is what a phone cannot spare): SMAA smooths the edges after the output pass, on
  // display colour, so the approved dusk grade and tone are untouched (rendering polish guide, 19.12.2026)
  const smaa = realCity && !lite ? new SMAAPass(1, 1) : null
  if (smaa) passes?.addPass(smaa)
  const edges = lite && passes ? phoneEdges() : null
  if (edges) passes?.addPass(edges)

  /* ───────────── the day, and what a frame may cost ───────────── */
  // the hood's street turns with the clock (look/daylight.ts); a mission's own stage keeps the hour it was built for
  const day: Daylight | null = duskDress ? createDaylight({pilotCity, streetLight: !!districtOf(spec.skin), scene, renderer, sky: duskDress.sky, hemi, key, lamps: lampLights, fixed: doorLights, gate: gateLight, wet: duskDress.wet, grade: {uNight: grade.uniforms.uNight as {value: number}}, bloom, bakeEnv: duskDress.bakeEnv, dryBelow: lite ? 0.3 : undefined}) : null
  if (level.hood) detail = createDetail(scene, lite)
  const hoodRain = level.hood ? createRain({scene, keep, lite: lite || phone, rnd: Math.random}) : null; let rainK = 0, stormAt = -1
  let clock = 18 * 60 + 40, scanIn = 0, propsIn = 0
  // The governor. A phone that cannot hold the frame gets a softer picture before it gets a slower game: the drawing
  // scale steps down (and the wet road's mirror is redrawn less often), and steps back up when there is room again.
  // Measured on real frames (a moving average of the time between them), never guessed from the device's name.
  // The district's static batches leave the lens by kind inside its own dress (look/district.ts cityDetail, from the
  // player, every `districtDress.update`): one cut, the same one the city bench measures.
  const endGrass = districtDress?.group.getObjectByName('district-pitch-end')
  const outerStand = pilotCity ? districtDress?.group.getObjectByName('district-stadium-exterior') : undefined
  const SCALES: readonly number[] = sharp ? sharp.scales : lite ? [1, 0.85, 0.72, 0.6, 0.5] : [1, 0.88, 0.76, 0.66, 0.56]
  const sharpGov = sharp ? sharpGovernor(sharp) : null
  let slowT = 0, slowCityFrames = 0, gov = sharp ? sharp.start : 0, govMs = 16.7, govHold = 0, mirrorN = lite ? 2 : 1, viewW = 1, viewH = 1, frames = 0, lastCalls = 0, lastTris = 0
  duskDress?.mirrorEvery(mirrorN)
  /** the opening film has the glass: the street may be laid under it, never shown over it */
  let onGlass = false
  const applyScale = () => { if (!onGlass) { renderer.setPixelRatio(dprMax * SCALES[gov]!); renderer.setSize(viewW, viewH, false) } composer.setPixelRatio(dprMax * SCALES[gov]!); composer.setSize(viewW, viewH) }
  const govern = (ms: number) => {
    // a stall (a tab coming back, a shader compiling) is not the device's speed
    // Three consecutive very slow frames are sustained overload. Previously the
    // governor discarded every sample below 4 FPS and never recovered.
    if (ms <= 0 || (realCity && document.hidden)) { slowCityFrames = 0; return }
    if (ms > 250) {
      if (!realCity || ++slowCityFrames < 3) return
      ms = 250
    } else slowCityFrames = 0
    // (a QA film is drawn at one scale, the mirror every frame: a recording never shimmers between frames)
    if ((globalThis as {__lifePin?: boolean}).__lifePin) { if (gov !== 0) { gov = 0; applyScale() } if (mirrorN !== 1) duskDress?.mirrorEvery(mirrorN = 1); return }
    // a phone in a real city: its own ladder picks the sharpness; the mirror and the effects below follow as before
    if (sharpGov) { const g = sharpGov.step(ms); if (g !== gov) { if (g > gov && SCALES[g]! * dprMax <= 1.2 && mirrorN < 3) duskDress?.mirrorEvery(++mirrorN); gov = g; applyScale(); govHold = 50 } if (ms >= 240) return }
    govMs += (ms - govMs) * 0.06; frames++
    if (!sharpGov && realCity && govMs > 55 && frames >= 3 && gov < SCALES.length - 1) {
      gov = Math.min(gov + 2, SCALES.length - 1)
      applyScale(); govHold = 25; govMs = 24
      return
    }
    // the desk's street, already at its softest, still far from smooth: this card is given the light one (look/card.ts)
    if (!lite && realCity) { slowT = gov === SCALES.length - 1 && govMs > 36 ? slowT + ms : 0; if (slowT > 5000) { slowT = -1e9; if (noteSlowCard()) o.onSlow?.() } }
    if (frames < (realCity ? 12 : 45) || --govHold > 0) return
    if (!sharpGov && govMs > 24 && gov < SCALES.length - 1) { gov++; applyScale(); govHold = 50; if (gov >= 2 && mirrorN < 3) duskDress?.mirrorEvery(++mirrorN) }
    else if (govMs > 21 && mirrorN < 2) { duskDress?.mirrorEvery(++mirrorN); govHold = 50 }
    else if (!sharpGov && govMs < (pilotCity ? 17.2 : 13.5) && gov > 0 && fxTier === 0) { gov--; applyScale(); govHold = 160 }
    // the second ladder (owner, 19.12.2026: the highest quality the device holds, with smooth motion): at the bottom of the
    // resolution steps a phone still over a 30 fps frame sheds the costliest effects one at a time (edge smoothing, bloom,
    // then the shadow map redrawn every fourth frame), and wins them back, last shed first, when frames are fast again
    else if (sharpGov ? govMs > 45 && fxTier < 3 : gov === SCALES.length - 1 && govMs > 30 && fxTier < 3) { if (frames - fxAt < 900) fxRest = Math.min(fxRest * 2, 12_800); else fxRest = 200; setFx(shed(fxTier, lite)); fxAt = frames; govHold = 60 }
    // (won back and lost again at once: each try waits twice as long, so the shadows never come and go for ever)
    else if (fxTier > 0 && (!sharpGov || frames - fxAt > fxRest) && govMs < (sharpGov ? 36 : pilotCity ? 17.2 : 17)) { setFx(restore(fxTier, lite)); fxAt = frames; govHold = 200 }
  }
  let fxTier = 0, shadowTick = 0, /** when the effects last changed, and how long they stay off before they are tried again (frames) */ fxAt = -900, fxRest = 200
  /** what a frame costs the processor before it is drawn, and what handing it to the card costs (the owner's report says which) */
  let cpuMs = 0, drawMs = 0, updAt = 0, /** ms from one picture to the next as they came, the long ones too (the governor's own leaves those out) */ paceMs = 0, paceAt = 0
  const onCardTime = cardTime(renderer.getContext() as WebGL2RenderingContext)
  const setFx = (n: number) => { fxTier = n; if (smaa) smaa.enabled = n === 0; if (bloom) bloom.enabled = n < 2; renderer.shadowMap.autoUpdate = n < 3; if (n < 3) renderer.shadowMap.needsUpdate = true }

  /* ───────────── the frame ───────────── */
  let heroWas: {x: number; z: number} | null = null, /** where he was in the picture before this one, and how far he is from there in this */ drawnAt: THREE.Vector3 | null = null, leapt = 0
  let actFar = false, filmed = false, wasFilm = false
  const watchers: THREE.Group[] = []
  /** a person of the cast book in his own body, face, height and clothes (castWear.ts), the colours through the club's policy: the one who stands in the street, and the same one when a film asks for him */
  const bookFig = (id: string, look: Look, off?: number, work?: string): THREE.Group => {
    // a friend of his own age is a child while he is (character audit 18.12.2026: Amit stood 1.76 m beside a boy of eight)
    const cw = youngBody(castWear(id)!, heroAgeNow() + (off ?? 30))
    return lookFig({...look, cap: cw.cap ?? look.cap, beard: cw.beard ?? look.beard, scarf: cw.scarf ?? look.scarf, grey: false,
      hex: {...look.hex, ...Object.fromEntries(Object.entries({hair: cw.hair, top: cw.top, pants: cw.pants}).filter(([, hx]) => hx && !bannedColour(hx, skin)))}},
    {rank: 1, cast: cw.body, own: {square: cw.specs === 'square', moustache: cw.moustache, hair2: cw.hair2}, female: /^(mother|grandmother|girl)/.test(cw.body), scale: cw.height / 1.87, face: id, glasses: !!cw.glasses, pack: false, who: id, years: () => heroAgeNow() + (off ?? 30),
      // his tic is how he stands while he waits (story/givers.ts: a want, a tic and a voice; the cast book's `hands`)
      idle: signatureIdle(id, work ?? CAST_BOOK.find(c => c.id === id)?.motion, streetYear())})
  }
  /** the bodies a scene or a turn asks for by name and the street does not keep: the big one, the men of the street, the yard's other boys */
  const summon = (who: string): void => {
    // the man who keeps the order of the ground, in his bib: at the gate of an act, and on the grass (hood/young-turns.ts)
    if (who === 'steward' && troupe && !named.has(who)) { const g = sceneFig('steward', castFor({female: false, grey: false, heavy: true, pick: 3}), {top: '#1d222b', pants: '#1d222b', height: 1.84, scarf: null, rank: 1, steward: true, drop: ['Acc_glasses_round']}, () => figOf({kit: false, vest: true, top: '#22262f', longSleeves: true, pants: '#22262f', hair: HAIR[2], hairStyle: 'short', skinTone: SKIN_TONES[3]})); scene.add(g); named.set('steward', g); watchers.push(g) }
    // Mum, on her feet in her own home (acts3d, hood/turns.ts)
    if (who === 'mum' && troupe && !named.has('mum')) { const g = sceneFig('rachel', MOTHER.body, {top: MOTHER.top ?? '#8a5a4a', pants: MOTHER.pants, hair: MOTHER.hair, height: MOTHER.height, face: 'rachel', scarf: null, pack: false, rank: 1, seed: 62, drop: ['Acc_glasses_round']}, () => figOf({kit: false, female: true, hairStyle: 'bun', top: '#8a5a4a', longSleeves: true, pants: '#2e3240', hair: HAIR[1], skinTone: SKIN_TONES[2]}), 'woman'); scene.add(g); named.set('mum', g); watchers.push(g); troupe.wear(g, lookOf('mum') ?? null) }
    // one of the cast book's people (hood/team-turns.ts: the coach, the man with the bag, the one with the folder): the very one of the street
    if (troupe && !named.has(who) && castWear(who)) { const c = CAST_BOOK.find(q => q.id === who); if (c) { const k = c.look, g = bookFig(who, people.find(q => q.cast?.id === who)?.look ?? {tone: 0, hair: 0, top: 0, pants: 0, kit: false, cap: !!k.cap, scarf: !!k.scarf, beard: !!k.beard, size: 0.98, grey: !!k.grey, hex: Object.fromEntries(Object.entries({skin: k.skin, hair: k.hair, top: k.top, pants: k.pants}).filter(([, h]) => !bannedColour(h, skin)))}, c.off); scene.add(g); named.set(who, g); watchers.push(g); const row = lookRows.length ? lookOf(who) : null; if (row) troupe.wear(g, row) } }
    // the big one on the second roof (acts3d/roof.ts), and he who takes the ball (hood/turns.ts): fourteen, a coat that was somebody else's first
    if (who === 'big' && troupe && !named.has(who)) { const g = sceneFig('big', castFor({teen: true}), {top: '#46525c', pants: '#2b2f38', /* a head over him and no more: beside a boy of eleven he was a grown man, and the line says two boys */ height: heroAgeNow() < 14 ? 1.58 : 1.66, scarf: null, pack: false, rank: 1, seed: 77, drop: ['Acc_glasses_round']}, () => figOf({kit: false, top: '#46525c', longSleeves: true, pants: '#2b2f38', hair: HAIR[1], hairStyle: 'short', skinTone: SKIN_TONES[2]})); scene.add(g); named.set('big', g); watchers.push(g) }
    // men of the street a window, a queue or a crossing asks for (acts3d/panes.ts): three in the club's colour, two in nobody's
    if (troupe && who.startsWith('man:') && !named.has(who)) { const i = Number(who.slice(4)), ours = i < 3, old = i === 6 /* one of the old men of a row */, g = sceneFig(who, castFor({female: false, grey: old, heavy: false, pick: 2 + i}), {top: ours ? skin.p : '#e3e1da', pants: ours ? skin.s : '#3b414c', height: 1.77 + 0.03 * (i % 3), ...(old ? {hair: HAIR[4]} : {}), scarf: null, pack: false, rank: 2, seed: 60 + i, drop: ['Acc_glasses_round']}, () => figOf({kit: ours, top: ours ? skin.p : '#e3e1da', pants: ours ? skin.s : '#3b414c', hair: old ? HAIR[4] : HAIR[i % 3], hairStyle: 'short', skinTone: SKIN_TONES[i % 3]})); scene.add(g); named.set(who, g); watchers.push(g) }
    // the ones his child plays with (acts3d/ear.ts): small whatever age he is, one in the club's shirt and two in nobody's
    if (troupe && who.startsWith('small:') && !named.has(who)) { const i = Number(who.slice(6)), ours = i === 0, b = heroBody(8), a = ours ? skin.p : '#d9d6cd', c = ours ? '#f2efe8' : '#39414c', outfit: Outfit = {id: who, key: `small-team-${ours}`, top: {cut: 'tee', a, b: c, c, long: i === 2}, kit: null, bottom: {cut: 'shorts', a: c, b: a}, shoes: '#23272f', pieces: [], hat: false, scarf: false}
      const g = sceneFig(who, b.cast, {top: a, pants: c, height: b.height * (0.97 + 0.04 * i), child: true, hair: HAIR[(i + 1) % 3], skin: SKIN_TONES[(i * 2 + 1) % 4], scarf: null, pack: false, rank: 2, seed: 140 + i, outfit}, () => figOf({...heroOpts, kit: ours, scale: 0.72, top: a, pants: c}), 'boy'); scene.add(g); named.set(who, g); watchers.push(g) }
    // the yard's other boys and girls (acts3d/moves.ts, acts3d/colours.ts): his own age whatever it is, in nobody's colours
    if (who.startsWith('boy:') || who.startsWith('girl:')) { const her = who.startsWith('girl:'), i = Number(who.slice(who.indexOf(':') + 1)), mine = heroBody(heroAgeNow()), b = her ? {...mine, cast: mine.child ? 'girl' as const : 'mother' as const} : mine, was = named.get(who); if (was && was.userData.boyOf === b.height) return; if (was) was.visible = false
      // one small body and one grown one each, for the whole life: he grows in it (a stage outlives many years)
      const key = `${who}@${b.child ? 'small' : 'grown'}`, tall = b.height * (0.96 + 0.03 * i), plain = () => figOf({...heroOpts, kit: false, top: BOYS[i % 4]!, pants: '#39414c'}); let g = named.get(key)
      if (!g) { g = troupe ? sceneFig(who, b.cast, {top: BOYS[i % 4]!, pants: '#39414c', height: tall, child: b.child, scarf: null, pack: false, rank: 2, seed: (her ? 180 : 80) + i}, plain, her ? (b.child ? 'girl' : 'woman') : b.child ? 'boy' : 'man') : plain(); scene.add(g); named.set(key, g); watchers.push(g) } else if (troupe) troupe.recast(g, b.cast, {height: tall, child: b.child})
      g.userData.boyOf = b.height; named.set(who, g) }
  }
  const camPos = new THREE.Vector3(level.start.x, 2, level.start.z + 4), camLook = new THREE.Vector3(level.start.x, 1.4, level.start.z - 6)
  let pan = 0, panYaw = 0, hudLift = 0, filmLift = 0
  let t = 0, shake = 0, speedFx = 0, flash = 0, heart = 0, lastHits = 0, lastCaught = 0
  let poleDodge = 0
  // the street's lens has its own direction: it comes round behind the way he walks, lazily (steer.ts → lensYaw)
  let lensFam = '', blendT = 1e9, blendFov = 50, prevFov = 50, blendDoor = false
  const wayEyes = new THREE.Vector3()
  let wayAt: import('../hood/acts3d/types').Anchor | 'near' | undefined, swingOf: {t: number; from: WayLens} | null = null, pushIn: {t: number; from: WayLens; to: P3; at: {look?: P3; close?: number}; /** whose face it goes to: he may still be walking up */ who?: THREE.Object3D; side?: import('../hood/acts3d/entry').FaceSide} | null = null, landT: number | null = null /* the way into an act and through its film (acts3d/entry.ts) */
  /** the way he looks, or the nearest one that is open: with a wall before him the lens would end inside it. Never behind him: the lens would whip round */
  const openWay = (y: number, h: number): number => { if (!occluders) return h; const was = rayCaster.near
    const free = [0, 0.5, -0.5, 1, -1, 1.5, -1.5].find(d => { rayFrom.set(hero.position.x, y, hero.position.z); rayCaster.set(rayFrom, rayDir.set(Math.sin(h + d), 0, Math.cos(h + d))); rayCaster.near = 0.05; rayCaster.far = WAY_IN.open; return !rayCaster.intersectObjects(occluders!, false).length })
    rayCaster.near = was; rayCaster.far = Infinity; return h + (free ?? 0) }
  const plainP = (v: {x: number; y: number; z: number}): P3 => ({x: v.x, y: v.y, z: v.z})
  let filmOn: {who: string | null} | null = null /* whom, or what, a shot at home is on: told at its cut */
  let mast: FloodMast | null = null, mastOn = false
  let filmSide = 0, filmRaw: import('../hood/film').FilmCam | null = null
  let skyPull = {x: 0, z: 0}, skyRise = 1 // (a look up at his sky: how far the lens slides to have it, and how steep it looks at its highest)
  let steerTo: number | null = null, orbT = 1e9, orbSpan = 1, orbTurn = 0, orbFov = 58; const orbPos = new THREE.Vector3(), orbLook = new THREE.Vector3()
  const blendPos = new THREE.Vector3(), blendQ = new THREE.Quaternion(), prevPos = new THREE.Vector3(), prevQ = new THREE.Quaternion()
  let hang: {c: {x: number; z: number}; h: Hang} | null = null, busSeen = false
  const lensAt = {x: 0, z: 0}; let blendEyes = false, /** how far the lens is from between his eyes, while it is on its way there or back */ eyesOff = 1e9
  let lens: LensYaw | null = null, pull = 1, pullWant = 1, occT = 0, freeYaw: number | null = null, freeAsk = 0
  // the player's own look (owner, 19.12.2026: "turn the view to look at a shop window"): a drag turns the lens round him
  // and tips it up or down; the game's own turns (a ball held out, the pitch, the court) wait while he is looking
  let lookPend = 0, lookPitch = 0, lookT = -99
  // through his eyes (hood/eyes.ts): the look is the player's own, and the body under it is his: his arms, his sleeves, his feet
  const eyes = createEyes()
  const chest = new THREE.Vector3(), viewDir = new THREE.Vector3()
  // ONE arrow on the ground ahead of him points the way (owner, 27.12.2026: "the guiding arrow under and over him is not clear"):
  // three thin chevrons blinked at his own feet. A game mark: cream with a dark edge, so it reads on asphalt, sand and at night
  const wayTex = keep(canvasTex(128, 160, g => { g.lineJoin = 'round'; g.beginPath(); g.moveTo(64, 12); g.lineTo(116, 74); g.lineTo(84, 74); g.lineTo(84, 146); g.lineTo(44, 146); g.lineTo(44, 74); g.lineTo(12, 74); g.closePath()
    g.lineWidth = 16; g.strokeStyle = '#1d2230'; g.stroke(); g.fillStyle = '#f4ead8'; g.fill() }))
  wayTex.colorSpace = THREE.SRGBColorSpace
  const wayArrow = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.8, 1).rotateX(-Math.PI / 2).rotateY(Math.PI)), keep(new THREE.MeshBasicMaterial({map: wayTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false})))
  wayArrow.renderOrder = 3; wayArrow.visible = false; dayFix(wayArrow); scene.add(wayArrow); let wayTurn = 0, /** how far the thing he is after was at the last frame */ aimOff = Infinity
  let pairK = 0, talkKey = '', talkT = 0, knotT = 0, /** 1: held out to him, 2: round his neck */ scarfWay = 0, scarfLeft = 0, talkK = 0, leapT = 0, filmAgo = 9, shotKey = '', warm = 0, beatK = 0, talkFov = 40, punchKey = '', punch = 0, talkLens: Lens | null = null, hitKey = '', hitT = 9, talkMed = false
  // a thing that passes from hand to hand while they talk (handThing.ts)
  const clubThing = {a: bannedColour(skin.p, skin) ? '#8a8f99' : skin.p, b: bannedColour(skin.s, skin) ? '#f3efe6' : skin.s}, front = (m: THREE.MeshStandardMaterial) => frontPage(m, {town: townOfClub(spec.skin, skin.town), lite, banned: h => bannedColour(h, skin), own: skin.p, keep}), snap = snapshots(keep), handPass = createHandPass({scene, keep, club: clubThing, front, snap}), shown = createShown({tongue: screenLang, ball: () => ballsFor(keep, lite).mesh(ballOf(streetYear(), 'street', 'yard')), scene, keep, club: clubThing, front, snap}), moodThing = createMood({scene, keep, ink: bannedColour('#d8232f', skin) ? skin.p : null}), hpN = new THREE.Vector3()
  // the light of a first time (hood/firsts.ts → glow): soft behind him, never yellow, and specks that rise through it
  const AURA_MOTES = 26; let aura: {halo: THREE.Sprite; motes: THREE.Points; at: Float32Array; t: number; now: number} | null = null
  const auraAt = (g: number, x: number, y: number, z: number, tall: number, dt: number, live: boolean): void => { if (!aura && g <= 0) return
    if (!aura) { const tint = new THREE.Color(clubThing.a).lerp(new THREE.Color('#ffffff'), 0.62), at = new Float32Array(AURA_MOTES * 3), geo = keep(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.BufferAttribute(at, 3))
      const halo = new THREE.Sprite(keep(new THREE.SpriteMaterial({map: glowTex, color: tint, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false}))), motes = new THREE.Points(geo, keep(new THREE.PointsMaterial({map: glowTex, color: '#ffffff', size: 0.05, transparent: true, depthWrite: false, opacity: 0, fog: false})))
      motes.frustumCulled = false; dayFix(halo); dayFix(motes); scene.add(halo, motes); aura = {halo, motes, at, t: 0, now: 0} }
    const A = aura; A.now += (g - A.now) * Math.min(1, dt * 5); if (!live) A.now = 0; A.t += dt; const on = A.now > 0.01; A.halo.visible = A.motes.visible = on; if (!on) return
    // behind him, from the lens: his outline stands in it
    tmp.set(x - cam.position.x, 0, z - cam.position.z).normalize(); A.halo.position.set(x + tmp.x * 0.55, y + tall * 0.74, z + tmp.z * 0.55); A.halo.scale.setScalar(tall * (1.38 + 0.08 * Math.sin(A.t * 1.7))); A.halo.material.opacity = 0.5 * A.now
    for (let i = 0; i < AURA_MOTES; i++) { const a = (i * 0.618 + A.t * (0.1 + (i % 5) * 0.022)) % 1, w = i * 2.399, r = 0.26 + ((i * 0.414) % 1) * 0.42; A.at[i * 3] = x + Math.cos(w + A.t * 0.25) * r + tmp.x * 0.1; A.at[i * 3 + 1] = y + tall * (0.2 + a * 1.05); A.at[i * 3 + 2] = z + Math.sin(w + A.t * 0.25) * r + tmp.z * 0.1 }
    (A.motes.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true; (A.motes.material as THREE.PointsMaterial).opacity = 0.85 * A.now }
  /** the face of the sticker he takes out, once it has come */
  let gotSrc = '', gotTex: THREE.Texture | null = null
  const gotFace = (src: string | null | undefined): THREE.Texture | null => { if (!src) return null; if (src !== gotSrc) { gotSrc = src; gotTex = null; const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'
    im.onload = () => { if (gone || gotSrc !== src) return; const cv = document.createElement('canvas'); cv.width = 300; cv.height = 400; const g = cv.getContext('2d'); if (!g) return; const k = Math.max(300 / (im.naturalWidth || 300), 400 / (im.naturalHeight || 400)), w = (im.naturalWidth || 300) * k, h = (im.naturalHeight || 400) * k; g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, 300, 400); g.drawImage(im, (300 - w) / 2, (400 - h) / 2, w, h); gotTex = keep(new THREE.CanvasTexture(cv)); gotTex.colorSpace = THREE.SRGBColorSpace }
    im.src = src } return gotTex }
  /** the face of the cast book's person he is talking to (they are drawn with the street's people, not by hood.ts) */
  let castFace: {x: number; y: number; z: number; fig?: THREE.Object3D} | null = null
  let talkFace: {x: number; y: number; z: number; fig?: THREE.Object3D; goes?: {x: number; z: number}} | null = null, ambNow: AmbState | null = null
  const rayCaster = new THREE.Raycaster(), rayFrom = new THREE.Vector3(), rayDir = new THREE.Vector3(), up3 = new THREE.Vector3(0, 1, 0), down3 = new THREE.Vector3(0, -1, 0)
  function visibleBlocker(node: THREE.Object3D) {
    for (let p: THREE.Object3D | null = node; p; p = p.parent) {
      if (!p.visible || p === bicycle || p === scooter) return false
      if (p === scene) return true
    }
    return false
  }
  const shatter = createShatter(scene, keep)
  function smash(): {x: number; z: number; nx: number; nz: number} | null {
    gatherSolids(); if (!occluders) return null
    const look = Math.atan2(camLook.x - camPos.x, camLook.z - camPos.z), hx = hero.position.x, hz = hero.position.z
    const wall = (x: number, z: number, dx: number, dz: number) => { rayFrom.set(x, 1.75, z); rayCaster.set(rayFrom, rayDir.set(dx, 0, dz)); rayCaster.near = 0; rayCaster.far = 20; const h = rayCaster.intersectObjects(occluders!, false).find(q => visibleBlocker(q.object)); rayCaster.far = Infinity; return h ? h.point.clone() : null }
    // what is before his eyes first, then a little to each side
    const half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect)
    for (const turn of [0.5, -0.5, 0.7, -0.7, 0.85, -0.85, 0.3, -0.3, 1.2, -1.2, 1.7, -1.7]) {
      const a = look + turn * half, dx = Math.sin(a), dz = Math.cos(a), sx = -dz * 0.55, sz = dx * 0.55, p = wall(hx, hz, dx, dz); if (!p || Math.hypot(p.x - hx, p.z - hz) < 4) continue
      const l = wall(hx + sx, hz + sz, dx, dz), r = wall(hx - sx, hz - sz, dx, dz); if (!l || !r) continue
      // one flat wall: the three points lie on one line
      const wx = l.x - r.x, wz = l.z - r.z, len = Math.hypot(wx, wz); if (len < 0.4 || len > 2.4 || Math.abs((p.x - r.x) * wz - (p.z - r.z) * wx) / len > 0.04) continue
      let nx = wz / len, nz = -wx / len; if (nx * dx + nz * dz > 0) { nx = -nx; nz = -nz }
      // and nothing stands between it and the lens
      const px = p.x + nx * 0.06, pz = p.z + nz * 0.06, from = cam.position, away = Math.hypot(px - from.x, 1.75 - from.y, pz - from.z)
      rayCaster.set(rayFrom.copy(from), rayDir.set(px - from.x, 1.75 - from.y, pz - from.z).normalize()); rayCaster.far = away - 0.25
      const shut = rayCaster.intersectObjects(occluders!, false).some(q => visibleBlocker(q.object)); rayCaster.far = Infinity; if (shut) continue
      shatter.pane(px, pz, nx, nz, Math.floor(p.x * 31 + p.z * 17)); return {x: px, z: pz, nx, nz}
    }
    return null
  }
  let occluders: THREE.Object3D[] | null = null, occGen = 0, occGeo = -1, occAt = -Infinity, under = false
  /** the solid things a lens may not pass. Gathered again when something new has been drawn since (a building's own model lands
   *  seconds after the street opens: gathered once, the lens went through the walls of Ussishkin; owner, 25.12.2026), at most every SOLIDS_S */
  function gatherSolids() {
    const geo = renderer.info.memory.geometries, now = performance.now() / 1000
    if (occluders && occGen === frontsGen && (geo === occGeo || now - occAt < SOLIDS_S)) return
    occGen = frontsGen; occGeo = geo; occAt = now
    const list: THREE.Object3D[] = []; occluders = list
    scene.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || !m.visible) return
      const mt = m.material as THREE.Material; if (Array.isArray(mt) || mt.transparent || !mt.depthWrite || m.userData.role || m.geometry.attributes.aMask || m.geometry.attributes.aTint) return
      for (let p: THREE.Object3D | null = m; p; p = p.parent) if ((p.userData as {human?: unknown}).human || p === hero) return
      list.push(m) })
    fastRays(list)
  }
  /** the picture of two people while something passes between them: how far off, and how much of the height it holds (upright phone · wide) */
  const PAIR = {off: 3.1, tall: 2.45, wide: 1.9} as const, pairAt = new THREE.Vector3(); let pairOn = false, hhWas = 1.16
  const talkPos = new THREE.Vector3(), talkLook = new THREE.Vector3(), talkWant = new THREE.Vector3(), talkAim = new THREE.Vector3()
  const talkLight = new THREE.PointLight('#ffcdb4', 0, 6, 1.8); let nearLit = 1, backLit = 1; if (level.hood) scene.add(talkLight)
  /** between his eyes, standing on what he stands on, by his own height */
  const eyeAt = () => ({x: stoodAt.x, y: hero.position.y + heroBody(heroAgeNow()).height * 0.925, z: stoodAt.z}); let stoodAt: {x: number; z: number} = {x: 0, z: 0}

  // QA stand only: the lens held on one person (`portrait`)
  let shopLens = false, shopsIn: true | null = null
  let portraitQA: {who: string; yaw?: number; dist?: number; at?: 'face' | 'body'; fov?: number} | null = null
  const portraitFig = (who: string): THREE.Object3D | null => {
    if (who === 'hero') return hero
    const n = named.get(who); if (n) return n
    const kind = who.split(':')[0]
    if (!troupe || (kind !== 'street' && kind !== 'sit' && kind !== 'near')) return null
    // street: a grown walker of rank 2; sit: a café or beach sitter; near: whoever is closest
    const k = +(who.split(':')[1] ?? 0), list = troupe.roots().filter(r => { const h = humanOf(r); return !!h && !!h.model && !!r.parent && r.visible && (kind === 'sit' ? !!r.userData.onPave : kind === 'near' || ((h.o.rank ?? 2) === 2 && !h.o.child)) })
    list.sort((a, b) => a.position.distanceTo(hero.position) - b.position.distanceTo(hero.position))
    return list[k] ?? null
  }
  const pqv = new THREE.Vector3()
  let lastAim: Record<string, unknown> | null = null, portraitNear = 0.03
  const aimPortrait = (p: NonNullable<typeof portraitQA>) => {
    const f = portraitFig(p.who); if (!f) return
    f.updateWorldMatrix(true, true)
    const h = humanOf(f), face = p.at !== 'body'
    const head = humanPoint(f, 'eyes', pqv) ? pqv.clone() : f.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, (h?.o.height ?? 1.7) * 0.92, 0))
    const base = f.getWorldPosition(new THREE.Vector3()), tall = head.y - base.y
    const look = face ? head : base.clone().add(new THREE.Vector3(0, tall * 0.55, 0))
    const yaw = f.getWorldQuaternion(new THREE.Quaternion()), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(yaw); fwd.y = 0; fwd.normalize()
    fwd.applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(p.yaw ?? 0))
    const d = p.dist ?? (face ? 0.9 : tall * 1.9)
    cam.position.copy(look).addScaledVector(fwd, d); cam.position.y = look.y + (face ? 0.02 : tall * 0.08)
    cam.fov = p.fov ?? 35; cam.lookAt(look)
    // whatever stands between the lens and him (a post, a door frame) is in front of the near plane
    portraitNear = Math.max(0.03, d - (face ? 0.42 : 0.6))
    lastAim = {cam: cam.position.toArray().map(v => +v.toFixed(2)), look: look.toArray().map(v => +v.toFixed(2)), base: base.toArray().map(v => +v.toFixed(2)), vis: f.visible && !lensHidden(f), skinned: !!h?.model && !!h.skinned}
  }
  const pushLens = (p: NonNullable<typeof pushIn>, dt: number) => {
    // (somebody on his way over is followed: the lens went where he had been, through him, and waited on a bare wall)
    const e = p.who?.visible ? humanPoint(p.who, 'eyes', wayEyes) : null; if (e) p.to = mixP(p.to, plainP(e), Math.min(1, dt * 6))
    const v = p.side ? toFace(p.from, p.to, p.side, p.t / WAY_IN.push, plainP(hero.position)) : push(p.from, p.to, p.t / WAY_IN.push, p.at)
    camPos.set(v.pos.x, v.pos.y, v.pos.z); camLook.set(v.look.x, v.look.y, v.look.z); cam.fov = v.fov; cam.position.copy(camPos); cam.lookAt(camLook)
  }
  const seam = newSeam(); /** whoever is out of this one picture (only of the drawing: hidden, his body stopped and the next look at him was cut at the chin, 30.12.2026) */ let aloneFig: THREE.Object3D | null = null, /** the lens of the talk is on the boy's own face */ onBoy = false
  let gaitX = 0, gaitZ = 0, gait = 0, ontoDone: View['film'] = null, cutOwed = '', filmCuts = false
  function render(sim: Sim, view: View, dtReal: number) {
    if (view.film && view.film === ontoDone) view = {...view, film: null}
    else if (view.film) ontoDone = null
    // (a film's seconds wait while the street is being laid: what was not drawn is not told, and he loses no picture of it)
    if (view.film?.wait) view.film.wait.on = resting
    // (a cut that falls while the street is being laid is still owed when it is back: it was lost, and the lens drifted to the new picture over a bare pavement, 31.12.2026)
    if (resting && view.film?.cut) cutOwed = `${view.film.id}:${view.film.shot}`
    // (a game whose place is still going up in portions waits with its film: it ran on behind the last picture, 28.12.2026)
    if (resting && view.arena?.hold) view.arena.hold.on = true
    if (resting) return
    if (cutOwed) { if (view.film && !view.film.cut && cutOwed === `${view.film.id}:${view.film.shot}`) view = {...view, film: {...view.film, cut: true}}; cutOwed = '' }
    // the conversation's own clock: a new line starts it again; the scarf going on is held a little longer than life
    const vt = view.hood?.talk ?? null
    if ((vt?.key ?? '') !== talkKey) { talkKey = vt?.key ?? ''; talkT = 0; shotKey = '' }
    talkLens = vt ? cutTo(talkLens, vt.at ?? vt.key, vt.want ?? null) : null
    hitT += dtReal; if ((vt?.hit ?? '') !== hitKey) { hitKey = vt?.hit ?? ''; if (hitKey) hitT = 0 }
    // a short start back and a settle, in whoever hears it
    const start1 = vt && !reduced && hitT > 0.12 && hitT < 1.1 ? Math.sin(Math.min(1, (hitT - 0.12) / 0.98) * Math.PI) : 0
    const beat = vt?.beat === 'scarf'
    const slow = beat && !reduced && talkT > 0.9 && talkT < 3.1 ? 0.5 : 1
    const dt = dtReal * slow
    updAt = performance.now(); frameSent = 0
    renderer.info.reset()
    if (dtReal > 0 && (realCity || !view.brief)) govern(dtReal * (sharpGov && view.halved ? 500 : 1000))
    schoolDress?.update(clock)
    // the way: one arrow on the ground ahead of him, turning with the way; it is gone once the mark over the thing itself is near
    { const wy = view.hood?.way, near = aimOff < 6, show = !!wy && !near && !view.film && !view.arena && !view.hood?.talk && !view.ending && Math.hypot(wy.x - sim.x, wy.z - sim.z) > 0.8
      const mat = wayArrow.material as THREE.MeshBasicMaterial; mat.opacity += ((show ? 0.92 : 0) - mat.opacity) * Math.min(1, dt * 7); wayArrow.visible = mat.opacity > 0.02
      if (show) { const a = Math.atan2(wy!.x - sim.x, wy!.z - sim.z), d = 2.7 + Math.max(0, Math.sin(t * 3)) * 0.22
        wayTurn += Math.atan2(Math.sin(a - wayTurn), Math.cos(a - wayTurn)) * Math.min(1, dt * 9)
        // (seen from behind him it lay right behind his neck, and its two barbs stood out of his shoulders like paper wings all the way down the street, 31.12.2026: when the way runs away from the lens it lies beside him, on the same side always)
        const ux = Math.sin(wayTurn), uz = Math.cos(wayTurn), lx = sim.x - cam.position.x, lz = sim.z - cam.position.z, off = 0.72 * THREE.MathUtils.smoothstep(Math.abs(ux * lx + uz * lz) / (Math.hypot(lx, lz) || 1), 0.55, 0.92)
        wayArrow.position.set(sim.x + ux * d - uz * off, hero.position.y + 0.06, sim.z + uz * d + ux * off); wayArrow.rotation.y = wayTurn; wayArrow.scale.set(0.8, 1, 1.25) } }
    // a goal: the whole ground goes up while the goal's film is past its first shot, and comes down after it
    { // the crowd lives the match it watches: in the air at our goal (and at the goal's film), a breath held near a goal
      groundQuiet = view.hood?.groundFull === false
      const pf = pitchMen?.(view.hood?.match, t) ?? null
      crowdNow = pf ? {danger: pf.danger, since: pf.since, phase: pf.phase} : null
      const ourGoal = !!pf && pf.since !== null && pf.since < 4 && pf.phase === 'celebrate' && (view.hood?.match?.tl.events.filter(e => e.kind === 'goal' || e.kind === 'against').reverse().find(e => e.t <= (view.hood!.match!.sec))?.kind === 'goal')
      // (and the end bounces with the song he leads: the more together it is, the more of it is up on the beat)
      // the end's song as he arrives on a match scene, owed until the lens has the stand in view, then three seconds of it (held.ts)
      surge = surgeTick(surge, {want: !!view.hood?.surge, seen: standSeen(cam.position.z, level.hood?.stand?.wallZ, STAND_SEEN), dt})
      const up = crowdUp({goal: (view.film?.id === 'the-goal' && view.film.shot >= 1) || ourGoal, danger: pf ? pf.danger : 0, chant: view.hood?.chant ?? 0, surge: surge.on}), held = view.film?.roar
      roarK += ((held ?? up) - roarK) * Math.min(1, dt * ((held ?? up) > 0.5 || held !== undefined ? 9 : 1.2)); standDress?.update(t, roarK, cam.position.z, {x: sim.x, y: hero.position.y, z: sim.z}, pf?.ball ?? null, cam.position.x) }
    duskDress?.matchday?.(!!view.hood?.matchday)
    districtDress?.matchday?.(!!view.hood?.matchday)
    // the rain of the scene: it closes in over a few seconds, and is there at once when the picture opens on it
    { /* (a game on the way has its own sky: it goes on raining behind it, and he comes back to the rain he left) */ const want = view.arena ? rainK : view.rain ? 1 : 0, was = rainK; rainK = want === rainK ? rainK : reduced || dt <= 0 ? want : want > rainK ? Math.min(1, rainK + dt / 2.6) : Math.max(0, rainK - dt / (view.film ? 1.2 : 5))
      if (was < 0.6 && rainK >= 0.6 && view.rain?.storm && !reduced) stormAt = t + 1.1
      if (stormAt > 0 && t >= stormAt) { flash = Math.max(flash, 0.55); stormAt = -1 }
      const hm = level.hood?.home; hoodRain?.update({k: reduced ? 0 : rainK, dt, cam, covered: !!view.arena || !!(hm && roomAt(hm, cam.position.x, cam.position.z)) || !!view.roofed, floor: hero.position.y - (view.film?.hero.up ?? 0)}) }
    if (day) { day.set(view.arena?.clock ?? clock, view.arena ? 0 : rainK); if (--scanIn <= 0) { scanIn = 120; day.scan(); detail?.scan(); skipList = null; warmNew() } }
    else if (--scanIn <= 0) { scanIn = 120; warmNew() }
    if (--propsIn <= 0) { propsIn = 12; propKeep.near(sim.x, sim.z) }
    horizon?.update(view.arena?.clock ?? clock, view.arena ? 0 : rainK); horizon?.follow(cam.position.x, cam.position.z)
    // out of the street into the dark under the stand his eyes open, and the ground is white for a moment when he comes out into it
    { const st = level.hood?.stand, dark = reduced || view.arena ? 0 : st && inTunnel(st, sim.x, sim.z) ? wayDark(st.wallZ - sim.z) : level.hood?.hall && inHallWay(level.hood.hall, sim.x, sim.z) ? 0.6 : 0
      eyesK = reduced ? 0 : eyesNow(eyesK, dark, dt); 
      // (the daylight writes the exposure only when the hour moves: the eyes' share is taken off the one they set before it is laid again)
      if (renderer.toneMappingExposure !== eyesSet) eyesBare = renderer.toneMappingExposure
      const k = eyesK > 0.004 ? 1 + EYES.open * eyesK : 1; eyesSet = eyesBare * k; renderer.toneMappingExposure = eyesSet; eyesSet = renderer.toneMappingExposure }
    if (vt) talkT += dt
    // a scarf that is given goes round his neck: it leaves his friend's as it is held out, and is on him when the hands have laid it there
    if (vt ? handPass.now?.thing === 'scarf' && handPass.gave === null : false) scarfWay = 1
    // (the hands that lay it there set off when it is his: it is not taken out of the air)
    if (vt?.gesture !== 'scarfOn') knotT = 0; else if (!scarfWay || (handPass.now?.own ?? 1) >= 1) knotT += dt
    // (he brings it up to his own neck: it did not go from his fists to round his neck by itself)
    { const k = reduced ? 0 : Math.max(0, Math.min(1, (knotT - 0.7) / 0.9)); handPass.raise(k * k * (3 - 2 * k)) }
    if (scarfWay === 1 && knotT > (reduced ? 0 : 1.6)) { scarfWay = 2; handPass.done() }
    if (vt) scarfLeft = 0; else if (scarfWay && (scarfLeft += dt) > 0.5) scarfWay = 0
    { const them = vt ? hoodDress?.figure(vt.who) ?? null : null
      const chest = (f: THREE.Object3D, or: number) => (humanPoint(f, 'neck', hpN) ? (hpN.y - f.position.y) * 0.77 : or)
      // (it starts when they stand at arm's length, and not from down the street)
      handPass.step(vt?.pass ?? null, !!vt, dt, them?.visible ? {x: them.position.x, z: them.position.z, chest: them.position.y + chest(them, 1.1)} : null, {x: hero.position.x, z: hero.position.z, chest: hero.position.y + chest(hero, child ? 0.82 : 1.1), ...(view.hood?.chair?.there ? {over: hero.position.y - CHILD_SEAT + 1.0} : {})}, !!reduced, !vt || !hoodDress || hoodDress.stands(vt.who)) }
    pairK += ((handPass.two ? 1 : 0) - pairK) * Math.min(1, dt * 5) // (both faces are sharp while something passes between them)
    const talkDir: TalkDir | null = vt ? {who: vt.who, mood: vt.mood, gesture: vt.gesture, you: vt.you, shot: vt.shot, beat: vt.beat, speak: vt.speak, tt: vt.beat ? talkT : knotT, jolt: vt.mine ? start1 : 0, hand: scarfWay && knotT > 0 ? null /* (it is out of their hands: his friend's lay it round him) */ : handPass.hands('them'), giving: handPass.busy, seated: vt.who === 'dad' && !!view.hood?.chair} : null
    t += dt
    const heading = sim.heading; stoodAt = sim
    if (view.film || view.arena || view.ending || view.cam !== 'eyes') eyes.close()
    // people
    const J = (tmpl.userData as FigureData)
    let slotDirty = false; partN.fill(0); plainFar?.begin()
    if (plainFar) { lensNow()
      const f = Math.min(lite ? 170 : 280, 1.4 / Math.max(0.003, scene.userData.air ?? (scene.fog as THREE.FogExp2 | null)?.density ?? 0.003)); lensFar2 = f * f }
    // nobody walks between the lens and the one who speaks, or through a film's picture of two people: a passer-by who
    // would cross that line this frame is simply not in it (seen once: a stranger's head across Dad's first line)
    const lensTo = view.film ? view.film.hero : talkK > 0.4 && talkFace ? talkFace : null, lx0 = cam.position.x, lz0 = cam.position.z
    const lvx = lensTo ? lensTo.x - lx0 : 0, lvz = lensTo ? lensTo.z - lz0 : 0, lv2 = lvx * lvx + lvz * lvz || 1
    // and nobody stands among the people of the picture, or before any of them (30.12.2026: "the big kid is slow on his left", and a woman's back was the whole of it): the lines from where the
    // lens is, or is going, to everybody the picture is of
    sights.length = 0
    if (view.film && !view.film.open && view.film.roar === undefined) { const c = view.film.cam; for (const a of [view.film.hero, ...view.film.cast]) sights.push([c.x, c.z, a.x, a.z]) }
    else if (!view.film && talkDir && talkFace) { const q = talkK > 0.02 ? talkPos : cam.position; sights.push([q.x, q.z, talkFace.x, talkFace.z], [q.x, q.z, sim.x, sim.z]) }
    const inSight = (x: number, z: number) => sights.some(([ax, az, bx, bz]) => { const vx = bx - ax, vz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))), ox = x - ax - vx * u, oz = z - az - vz * u; return ox * ox + oz * oz < 0.72 })
    const crewDay = {clock, ground: !groundQuiet}
    // indoors the walls hide the street: only somebody in the rooms, or in the doorway's own view, is drawn
    const hm = level.hood?.home, indoors = !!(hm && roomAt(hm, sim.x, sim.z))
    const inRoom = indoors || Object.values(level.hood?.venues ?? {}).some(v => v?.rooms.some(r => !r.open && sim.x > r.x0 && sim.x < r.x1 && sim.z > r.z0 && sim.z < r.z1)) || !!level.hood?.shops && (['club', 'fanlife'] as const).some(id => inShop(level.hood!.shops![id], sim.x, sim.z))
    // the flat is drawn only while he is in it or within a few steps of its door, or a film looks in (zone visibility)
    homeShow?.(indoors || !!view.film || (!!hm && Math.hypot(hm.door.x - sim.x, hm.door.z - sim.z) < 12))
    if (hm && (indoors || view.film)) { const lit = day ? day.light.lit : night ? 1 : 0.2; for (const h of homeLamps) h.l.intensity = h.base * (0.3 + 0.9 * lit); if (homeWindow) homeWindow.intensity = 60 * Math.max(0, 1 - lit) }
    else if (homeWindow) homeWindow.intensity = 0   // (never hidden: a light that comes and goes recompiles every lit material)
    sim0.x = sim.x; sim0.z = sim.z; duskDress?.mirrorHold(indoors || !!day?.dry)
    // nobody walks through the lens (lens.ts): within a film only the street's people, never the cast
    const lensR = lensReach(cam.near)
    // the clerk comes to the till when he does, and goes back to the folding after
    // ... and lifts his eyes from it when somebody comes in
    { const c = shopping?.clerk() ?? null, inId = level.hood?.shops ? (['club', 'fanlife'] as const).find(id => inShop(level.hood!.shops![id], sim.x, sim.z)) ?? null : null
      greetT = inId === null ? 0 : greetT + dt
      const greets = !c && inId !== null && greetT < 4.5, at = c ? 'till' as const : greets ? 'door' as const : null
      if (clerkIs && clerkIs.at !== at) { Object.assign(clerkIs.p, clerkIs.was); clerkIs = null }
      const w = c ? level.hood!.shops![c.shop].clerk : greets && inId ? level.hood!.shops![inId].clerk : null
      if (at && w && !clerkIs) { const p = people.find(q => q.x === w.x && q.z === w.z); if (p) { clerkIs = {p, at, was: {x: p.x, z: p.z, face: p.face, work: p.work}}; if (c) { p.x = c.x; p.z = c.z; p.face = p.turn = c.face; p.work = {...c.work, kind: 'fold'} } else p.work = undefined } }
      if (clerkIs?.at === 'door') clerkIs.p.face = Math.atan2(sim.x - clerkIs.p.x, sim.z - clerkIs.p.z) }
    if (level.hood?.shops && shopsIn === null) { shopsIn = true; for (const id of ['club', 'fanlife'] as const) people.forEach((p, i) => { if (p.mode === 'stand' && !p.work && !p.cast && inShop(level.hood!.shops![id], p.x, p.z)) shoppers.push({id, p, b: browser(p.x, p.z, p.face, 7919 * (i + 1)), solid: level.standers.find(s => s.x === p.x && s.z === p.z) ?? null}) }) }
    if (shoppers.length) for (const id of ['club', 'fanlife'] as const) { const pl = level.hood!.shops![id], mates = shoppers.filter(o => o.id === id)
      if (!inShop(pl, sim.x, sim.z)) { for (const c of mates) c.p.v = 0; continue }
      // the shop's slots and its own browsers: read once a frame, not once a browser
      const slots = slotsOf(pl), bodies = mates.map(o => o.b)
      for (const c of mates) { browseStep(pl, slots, c.b, sim, bodies, dt); c.p.x = c.b.x; c.p.z = c.b.z; c.p.face = c.b.face; c.p.v = c.b.v; if (c.solid) { c.solid.x = c.b.x; c.solid.z = c.b.z } } }
    const onStand = !!level.hood?.stand && inGround(level.hood.stand, sim.x, sim.z)
    amongThem = onStand || (!!level.hood?.stand && inTunnel(level.hood.stand, sim.x, sim.z))
    castFace = null; peeling?.rest()
    for (let i = 0; i < people.length; i++) {
      const p = people[i]!
      // one of the cast book's people who has something for him leaves his spot and walks over (rule life-they-come-themselves): his own movement is his stride
      const speaks = !!p.cast && !!talkDir && talkDir.who === p.cast.id
      if (p.src && p.home) { const h = p.home, mx = p.src.x - h.lx, mz = p.src.z - h.lz, v0 = dt > 0 ? Math.hypot(mx, mz) / dt : 0
        h.lx = p.src.x; h.lz = p.src.z; p.away = Math.hypot(h.lx - h.x, h.lz - h.z) > 0.3
        // to talk he comes the last step to an arm's length, as the street's own four do (hood.ts)
        const tx = sim.x - h.lx, tz = sim.z - h.lz, td = Math.hypot(tx, tz) || 1, go = speaks && td < 3.2 ? Math.max(0, Math.min(1.5, td - (child ? 1 : 0.92))) : 0, was = h.step
        h.step += Math.max(-1.25 * dt, Math.min(1.25 * dt, go - h.step))
        p.x = h.lx + tx / td * h.step; p.z = h.lz + tz / td * h.step
        p.v = Math.max(v0 < 14 ? v0 : 0, dt > 0 ? Math.abs(h.step - was) / dt : 0)
        if (v0 > 0.3 && v0 < 14) p.face = Math.atan2(mx, mz); else if (!p.away) p.face = h.face }
      if (indoors && hm && !roomAt(hm, p.x, p.z) && (p.x - hm.door.x) ** 2 + (p.z - hm.door.z) ** 2 > 36) { const gone = extras[i]; if (gone) gone.visible = false; continue }
      // the yard's children on a school day, the knot at the gate on a match day (crews.ts)
      if (staged?.(p.x, p.z) && p.mode !== 'target') { const gone = extras[i]; if (gone) gone.visible = false; continue }
      if (crewOf[i] && !crewHere(crewOf[i], crewDay)) { const gone = extras[i]; if (gone) gone.visible = false; continue }
      // the cast book's people are there in their own years only (castBook.ts)
      if (p.cast && (heroAgeNow() < p.cast.from || heroAgeNow() > p.cast.to)) { const gone = extras[i]; if (gone) gone.visible = false; continue }
      // one mother (seen 28.12.2026: she came to take the aerial from him, and stood at the kitchen counter too): whoever a film or a scene has taken is not at her own place as well
      // (one coach, one Barry: the one in the picture is not standing behind it as well)
      if (p.cast && view.film?.cast.some(c => c.who === p.cast!.id)) { const gone = extras[i]; if (gone) gone.visible = false; continue }
      if (p.cast && isMother(p.cast.id) && (view.film?.cast.some(c => c.who === 'mum') || named.get('mum')?.visible)) { const gone = extras[i]; if (gone) gone.visible = false; continue }
      // from the terrace the street behind the far stand is out of sight: nobody passing there is drawn on the grass
      if (p.mode === 'walk' && onStand) { const gone = extras[i]; if (gone) gone.visible = false; continue }
      if (p.mode === 'walk') { const w = walkerAt(level.walkers[p.idx]!, streetT(sim)); p.x = w.x; p.z = w.z; p.face = w.face
        // two people are talking on his pavement: he walks round them, he does not come through the back of the picture at arm's length (30.12.2026)
        if (level.hood && talkK > 0.01 && !inRoom) { const r = roundTalk({x: w.x, z: w.z, face: w.face}, sim, talkK); if (!level.blocks.some(b => r.x > b.x0 - 0.2 && r.x < b.x1 + 0.2 && r.z > b.z0 - 0.2 && r.z < b.z1 + 0.2)) { p.x = r.x; p.z = r.z } } }
      // the street goes to the match, and then there is nobody in it (story/first-day.ts)
      { const own = p.mode === 'walk' ? level.walkers[p.idx] : standOf[i], out = folkOut(view.hood?.folk, p, level.goal) || (!!view.hood?.kept && !!standOf[i]?.atHis); if (own && (own.off ?? false) !== out) own.off = out; if (out) { const gone = extras[i]; if (gone) gone.visible = false; continue } }
      const dx = p.x - sim.x, dz = p.z - sim.z, d2 = dx * dx + dz * dz
      // in a room the lens is a step or two behind him: whoever stands on that line hides all of him (the mother in the
      // kitchen filled the picture, 23.12.2026), so he is not in it until the lens has moved
      if (!speaks && !lensTo && inRoom) { const hx = sim.x - lx0, hz = sim.z - lz0, h2 = hx * hx + hz * hz || 1, u = ((p.x - lx0) * hx + (p.z - lz0) * hz) / h2, ox = p.x - (lx0 + hx * u), oz = p.z - (lz0 + hz * u)
        if (u > -0.1 && u < 1 - 0.35 / Math.sqrt(h2) && ox * ox + oz * oz < 0.17) { const gone = extras[i]; if (gone) gone.visible = false; continue } }
      if (view.film && alonePicture(view.film) && inTheLens(view.film.cam, view.film.hero, p)) { const gone = extras[i]; if (gone) gone.visible = false; continue }
      if (!speaks && p.mode !== 'target' && inSight(p.x, p.z)) { const gone = extras[i]; if (gone) gone.visible = false; continue }
      if (!speaks && lensTo && p.mode !== 'target') { const u = Math.max(0, Math.min(1, ((p.x - lx0) * lvx + (p.z - lz0) * lvz) / lv2)), ox = p.x - (lx0 + lvx * u), oz = p.z - (lz0 + lvz * u); if (ox * ox + oz * oz < 0.8) { const gone = extras[i]; if (gone) gone.visible = false; continue } }
      if (d2 > 900 && p.mode !== 'target') {
        // past thirty metres he is the far body on every phone and desk (one draw for all of them): the street ahead was empty of people (28.12.2026)
        if (plainFar && level.hood && d2 < PEOPLE_FAR2 && !p.sit && !inRoom && !onStand && inPicture(p.x, 0.9, p.z, 2.4)) {
          if (Math.abs(pGx[i]! - p.x) + Math.abs(pGz[i]! - p.z) > 0.3) { pGx[i] = p.x; pGz[i] = p.z; pGy[i] = groundAt(p.x, p.z) }
          plainFar.put(i, p.x, pGy[i]!, p.z, p.face, 1.76 * p.look.size * kidK, p.look.kit && p.mode !== 'rival' ? plainKit : pCols[i]![plainTopK] ?? plainKit, plainLook[i] ??= {pants: pantsOf(p.look), skin: SKIN_TONES[p.look.tone % SKIN_TONES.length], hair: hairOf(p.look)}) }
        continue }
      const cut = p.mode !== 'target' && inLens(cam.position, p.x, level.hood ? pGy[i]! : 0, p.z, 1.75 * p.look.size * kidK, lensR)
      { const xf0 = extras[i]; if (xf0 && !troupe && (cut || lensHidden(xf0))) lensHide(xf0, cut) }
      // he is noticed, or not, once as he comes within three metres: the street's brain decides (seeded: streetBrain.ts)
      if (d2 < 9) { if (!p.near && !sim.ended) { p.near = true; const sc = view.hood?.street
        if (sc) { const r = askStreet(brain, sc, {id: 'p' + i, kind: p.mode === 'rival' ? 'rival' : p.look.size < 0.86 ? 'kid' : 'passer', bond: 0}, sim.t, {words: false}); if (r.body !== 'none') { p.react = 1.6; p.body = r.body } }
        else if (glance(noticeSeed, i, sim.t)) { p.react = 1.6; p.body = undefined } } }
      else if (d2 > 16) p.near = false
      p.react = Math.max(0, p.react - dt)
      const hoodMode = !!level.hood, bd = p.react > 0 ? p.body : undefined
      const response = p.cast && view.hood?.relations ? attention(p.cast.id,view.hood.relations,p.work?.kind) : null
      const lookedUp = !!p.cast && (p.meet ?? 0) > (response ?? (p.cast.id === 'keren' ? 2.0 : 0.8)), faceHero = speaks ? true : p.away ? (p.v ?? 0) < 0.3 && d2 < 16 : p.sit ? false : response!==null && lookedUp && d2<9 ? true : p.work && !lookedUp ? false : hoodMode ? p.mode === 'rival' || (p.mode === 'stand' && (bd === 'turn' || bd === 'wave' || bd === 'glare')) : p.mode === 'stand' || p.mode === 'rival' || p.react > 0
      const yaw = faceHero && p.mode !== 'target' ? Math.atan2(sim.x - p.x, sim.z - p.z) : p.face // (a walker's is the way he goes: every one of them faced north, so half the street walked backwards; owner's report, 23.12.2026)
      { const d = yaw - p.turn; p.turn += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(dt * (speaks || p.away ? 7 : 4), 1) }
      const standing = p.mode !== 'walk', v = standing ? p.v ?? 0 : level.walkers[p.idx]!.v, psc = p.look.size * kidK
      // a stride covers the ground he covers: the phase is the distance walked over the stride's length (no sliding feet)
      J.phase = i * 1.7 + (standing ? 0 : (v * streetT(sim)) / (psc * Math.max(0.9, Math.min(3.3, 0.85 + 0.42 * v / psc))) * Math.PI * 2)
      seedFigure(tmpl, i * 2.39)
      // he notices the boy going by: the head and the eyes follow him, and the face is glad
      const rel = Math.atan2(sim.x - p.x, sim.z - p.z) - p.turn, relY = Math.atan2(Math.sin(rel), Math.cos(rel))
      p.hy = (p.hy ?? 0) + ((hoodMode && bd !== 'away' && d2 < 56 && Math.abs(relY) < 1.75 ? Math.max(-1.05, Math.min(1.05, relY)) : 0) - (p.hy ?? 0)) * Math.min(1, dt * 5)
      if (troupe) {
        let xf = extras[i]
        // a small one is a child in a child's body (the school yard, the school gate): never a short grown man
        // a person of the cast book stands in his own body, face, height and clothes (castWear.ts); the colours through the club's policy
        if ((d2 < 110 || p.away) && !xf) {
          xf = extras[i] = p.cast && castWear(p.cast.id) ? bookFig(p.cast.id, p.look, p.cast.off, p.work?.kind)
            : lookFig(p.look, {rank: 3, child: p.look.size < 0.86 || undefined, pack: false, ...(p.idle ? {idle: p.idle} : {})}); if (p.sit) xf.userData.onPave = true; scene.add(xf) }
        if (xf) {
          if(p.cast && d2 < 110 && lookRows.length){
            const actor=lookOf(p.cast.id)
            if(actor)troupe.wear(xf,actor)
          }
          xf.visible = d2 < 120 || !!p.away
          if (xf.visible) {
            xf.position.set(p.x, xf.position.y, p.z); xf.rotation.y = p.turn
            // a chat to the man beside him now and then, each at his own pace (nobody in the street talks in step)
            const chat2 = p.mode === 'stand' && !p.cast && !p.idle && Math.sin(t * (0.38 + (i % 7) * 0.045) + i * 1.3) > 0.55
            // at a goal everybody inside the ground has his arms up and is off the floor
            const cue = o.terraceCue?.()
            const inSong = !!o.terraceCalendar && !reduced && cue && performance.now()/1000 - cue.time < .8 && (p.x < -2 ? 0 : p.x > 2 ? 2 : 1) === cue.section
            const up = (roarK > 0.25 || !!inSong) && !!level.hood?.stand && underRoar(level.hood.stand, p.x, p.z)
            xf.userData.hop = up
            if (up) xf.position.y += Math.abs(Math.sin(t * 6.4 + i * 1.7)) * 0.14 * roarK
            if (p.cast) { const near = d2 < 6.8; p.meet = response!==null && !near ? THREE.MathUtils.damp(p.meet??0,0,6,dt) : near ? (p.meet ?? 0) + dt : Math.max(0, (p.meet ?? 0) - dt * 2) }
            if (speaks && talkDir) {
              // he stands in front of him and says it: his eyes on the boy's, his hands to the words (as hood.ts does for the street's own four)
              const g = talkDir.gesture, small = child, tallHim = (xf.userData as {tall?: number}).tall ?? (xf.scale.y || 1)
              let down = small ? 0.1 : 0
              if (humanPoint(hero, 'eyes', hp1) && humanPoint(xf, 'eyes', hp2)) down = Math.max(-0.5, Math.min(0.6, Math.atan2(hp2.y - hp1.y, Math.max(0.3, Math.hypot(hp2.x - hp1.x, hp2.z - hp1.z)))))
              pose(xf, {speed: v, mood: talkDir.mood ?? 'warm', gesture: v > 0.3 || g === 'shoulder' || g === 'ruffle' || g === 'scarfOn' || g === 'give' ? null : g ?? null, speak: talkDir.speak, bend: small && tallHim > 0.86 ? 0.16 : 0, lookDown: down * 0.78, gaze: true}, t, dt)
              castFace = humanPoint(xf, 'head', hp1) ? {x: hp1.x, y: hp1.y + 0.085, z: hp1.z, fig: xf} : {x: p.x, y: 1.6 * tallHim, z: p.z, fig: xf}
            } else if (p.work && !p.away && !lookedUp) {
              // hands on their own thing (GOLD §19: he looks at the object first, the player second): a motion per person
              const k = p.work.kind ?? 'fold', ph = t * 2.6 + i, rx = Math.cos(p.turn), rz = -Math.sin(p.turn), fx = Math.sin(p.turn), fz = Math.cos(p.turn), w = p.work
              const put = (o: {x: number; y: number; z: number}, side: number, up: number, fwd = 0) => { o.x = w.x + rx * side + fx * fwd; o.y = w.y + up; o.z = w.z + rz * side + fz * fwd }
              let bend = 0.3, lookDown = 0.55, two = true
              if (k === 'fold') { const sp = 0.16 + 0.12 * (0.5 + 0.5 * Math.sin(ph)), lf = 0.07 * Math.max(0, Math.sin(ph + 1.6)); put(foldR, sp, lf); put(foldL, -sp, lf) }
              else if (k === 'count') { put(foldR, 0.1, 0.05 * Math.max(0, Math.sin(ph * 2.2))); put(foldL, -0.16, 0); bend = 0.25; lookDown = 0.65 }
              else if (k === 'write') { put(foldR, 0.08 + 0.05 * Math.sin(ph * 1.7), 0.01, 0.03 * Math.sin(ph * 4)); put(foldL, -0.2, 0); lookDown = 0.6 }
              else if (k === 'tune') { put(foldR, 0.06 + 0.025 * Math.cos(ph), 0.02 * Math.sin(ph), 0); put(foldL, -0.12, 0.08); bend = 0.18; lookDown = 0.35 }
              else if (k === 'read') { const sw = 0.015 * Math.sin(ph * 0.5); put(foldR, 0.15, sw, -0.1); put(foldL, -0.15, sw, -0.1); bend = 0; lookDown = 0.45 }
              else if (k === 'drum') { put(foldR, 0.12, 0.08 * Math.max(0, Math.sin(ph * 2.4))); put(foldL, -0.12, 0.08 * Math.max(0, Math.sin(ph * 2.4 + Math.PI))); bend = 0.2; lookDown = 0.35 }
              else if (k === 'peel') { const s = stroke(t); put(foldL, -0.075, 0.1 + 0.006 * Math.sin(t * 1.7)); put(foldR, 0.055, 0.105 + (s.on ? 0 : 0.02 * Math.sin(s.k * Math.PI)), 0.03 - 0.05 * s.k * s.k * (3 - 2 * s.k)); bend = 0.1; lookDown = 0.5 } // (look/peeling.ts)
              else if (k === 'phone') { foldR.x = p.x + rx * 0.13 + fx * 0.04; foldR.y = w.y + 0.02 * Math.sin(ph * 0.4); foldR.z = p.z + rz * 0.13 + fz * 0.04; two = false; bend = 0; lookDown = 0.1 }
              else { put(foldR, 0.09, 0, -0.27); put(foldL, -0.09, 0, -0.27); bend = 0; lookDown = 0 } // camera: at the eye
              // (what he works at comes up to him: a kitchen table is lower and further than an arm, and she lay over it with her head on the board, 30.12.2026)
              if (two) for (const [o, side] of [[foldR, 1], [foldL, -1]] as const) nearHand(o, {x: p.x + rx * 0.17 * side, y: xf.position.y + 1.32, z: p.z + rz * 0.17 * side}, k === 'write' ? 0.66 : 0.58)
              pose(xf, {speed: 0, mood: 'warm', bend, lookDown, reach: foldR, ...(two ? {reachL: foldL} : {}), ...(k === 'peel' ? {grip: 0.6} : {})}, t, dt)
              if (k === 'peel') (peeling ??= createPeeling(scene, keep)).show({x: w.x, y: w.y - 0.04, z: w.z}, p.turn, stroke(t).turns, (d, at, ax) => humanGrip(xf!, d, at, ax))
            } else pose(xf, {speed: v, sit: p.sit && !p.away, mood: up ? 'laugh' : p.mode === 'rival' || bd === 'away' || bd === 'glare' ? 'neutral' : Math.abs(p.hy) > 0.15 ? 'smile' : chat2 ? 'laugh' : 'warm', lookY: up ? 0 : p.hy, gaze: !up && Math.abs(p.hy) > 0.1, speak: p.sit ? (up ? 1 : 0) : chat2 || up ? 1 : 0, gesture: p.sit ? null : up ? 'lift' : chat2 ? (i % 3 === 0 ? 'open' : i % 3 === 1 ? 'laugh' : null) : p.react > 0.8 && (bd ? bd === 'wave' : i % 3 === 0) ? 'lift' : null}, t, dt)
            if (isDrawn(xf)) continue
          }
        }
      }
      if (cut) continue
      // past FAR_BODY metres from the lens a plain person is the far body (one draw for all of them), not the template's
      // seventy instanced parts: the same rule as the crowd's and the troupe's (human/farBody.ts)
      if (plainFar && lite && p.mode !== 'target') { const fx = p.x - cam.position.x, fz = p.z - cam.position.z, f2 = fx * fx + fz * fz
        // nobody behind the lens or past the haze is drawn (rule two): his parts would cost their draws for nothing
        if (f2 > 9 && (f2 > lensFar2 || !inPicture(p.x, 0.9, p.z, 2.4))) continue
        if (f2 > plainFarFrom2 && !p.sit) {
          if (hoodMode && Math.abs(pGx[i]! - p.x) + Math.abs(pGz[i]! - p.z) > 0.3) { pGx[i] = p.x; pGz[i] = p.z; pGy[i] = p.sit ? 0 : groundAt(p.x, p.z) }
          if (plainFar.put(i, p.x, hoodMode ? pGy[i]! : 0, p.z, p.turn, 1.76 * p.look.size * kidK, p.look.kit && p.mode !== 'rival' ? plainKit : pCols[i]![plainTopK] ?? plainKit, plainLook[i] ??= {pants: pantsOf(p.look), skin: SKIN_TONES[p.look.tone % SKIN_TONES.length], hair: hairOf(p.look)})) continue
        } }
      const sing = p.mode === 'stand' && (hoodMode ? i % 5 === 0 && p.z < level.goal.z + 60 && Math.sin(t * 0.4 + i) > 0.2 : Math.sin(t * 2 + i) > -0.2 && level.place !== 'yard')
      const chat = hoodMode && p.mode === 'stand' && !sing && Math.sin(t * 0.55 + i * 1.3) > 0.45
      pose(tmpl, {speed: v, sit: p.sit, scarfUp: sing || bd === 'sing' || (!hoodMode && p.react > 0.6 && p.mode !== 'rival'), joy: p.mode === 'rival' ? 0 : standing || p.react > 0 ? 1 : 0.2, talk: !hoodMode && p.react > 0, speak: chat ? 1 : undefined, effort: p.mode === 'rival' ? 0.7 : 0,
        gesture: chat ? (i % 3 === 0 ? 'open' : i % 3 === 1 ? 'laugh' : null) : hoodMode && p.react > 0.8 && (bd ? bd === 'wave' : i % 3 === 0) ? 'lift' : null, mood: hoodMode && p.mode !== 'rival' ? (bd === 'away' || bd === 'glare' ? 'neutral' : Math.abs(p.hy) > 0.15 ? 'smile' : chat ? 'laugh' : 'warm') : undefined, lookY: p.hy, gaze: Math.abs(p.hy) > 0.1}, t, 0)
      if (hoodMode && Math.abs(pGx[i]! - p.x) + Math.abs(pGz[i]! - p.z) > 0.3) { pGx[i] = p.x; pGz[i] = p.z; pGy[i] = p.sit ? 0 : groundAt(p.x, p.z) } // (a sitter is on his chair on the pavement, never on a doorstep beside it)
      tmpl.position.set(p.x, hoodMode ? pGy[i]! : p.mode === 'stand' ? Math.abs(Math.sin(t * 3 + i)) * 0.05 : 0, p.z); tmpl.rotation.y = p.turn
      const sc = p.look.size * kidK; tmpl.scale.set(sc, sc, sc)
      tmpl.updateMatrixWorld(true)
      const pf2 = (p.x - cam.position.x) ** 2 + (p.z - cam.position.z) ** 2
      tParts.forEach((m, k) => {
        if (nearOnly[k] && pf2 > NEAR_PARTS2) return
        const r = m.userData.role as string, L = p.look
        const hide = (r === 'kit' && (!L.kit || p.mode === 'rival')) || (r === 'top' && L.kit && p.mode !== 'rival') || (r === 'collar' && !L.kit) || (r === 'cap' && !L.cap) || (r === 'beard' && !L.beard) || ((r === 'scarf' || r === 'scarfB') && (!L.scarf || p.mode === 'rival')) || ((r === 'mouthOpen' || r === 'mouth') && !m.visible)
        if (hide) return
        const n = partN[k]!; partN[k] = n + 1
        crowd[k]!.setMatrixAt(n, m.matrixWorld)
        if (slotOwner[k]![n] !== i && crowd[k]!.instanceColor) { crowd[k]!.setColorAt(n, pCols[i]![k]!); slotOwner[k]![n] = i; slotDirty = true }
      })
    }
    crowd.forEach((im, k) => { im.count = partN[k]!; im.instanceMatrix.needsUpdate = true; if (slotDirty && im.instanceColor) im.instanceColor.needsUpdate = true })
    plainFar?.end()

    // cars
    if (cars) {
      // a city car faces the way its lane runs (laneAt's head: 0 = toward −z; the car is drawn nose to +x), never sideways or
      // backwards down its street (owner's reports, 19.12.2026: "cars running to the different directions")
      lensNow()
      carEx = cam.position.x; carEz = cam.position.z; carN = 0; barN = 0; lampN = 0; tailN = 0; beams?.begin(); carDirty = false; fleet()?.begin()
      if (laneFleet?.ready && duskDress?.cars) { duskDress.cars.hide(); duskDress.cars.at().forEach((c, i) => laneFleet.drive(nCars + i, c.x, c.z, c.ry)) }
      { const f = Math.min(lite ? 170 : 280, 1.4 / Math.max(0.003, scene.userData.air ?? (scene.fog as THREE.FogExp2 | null)?.density ?? 0.003)); carFar2 = f * f }
      level.cars.forEach((c, i) => { const p = carAt(c, streetT(sim)); placeCar(i, p.x, p.z, c.path && p.head !== undefined ? Math.PI / 2 + p.head : c.axis === 'x' ? (c.dir === 1 ? 0 : Math.PI) : Math.PI / 2, c.police, t, c.brake, c.lean) })
      if (heroCar) placeCar(level.cars.length, sim.x, sim.z, Math.PI / 2 + (sim.heading - Math.PI) * -1, false, t)
      if (level.hood) {
        // a car with no place yet is not drawn at all
        if (famCar) { const at = `${famCar.x.toFixed(2)}:${famCar.z.toFixed(2)}`; if (at !== famAt) { if (famAt) famOn = t + 4; famAt = at }
          if (famPaint !== famCar.colour) { famPaint = famCar.colour; carColour[famIx]!.set(famCar.colour); carOwner.fill(-1) } placeCar(famIx, famCar.x, famCar.z, Math.PI / 2 + (famCar.heading - Math.PI) * -1, false, t) }
      }
      const drawn = fleet() ? 0 : carN; cars.body.count = cars.cab.count = drawn; cars.wheel.count = drawn * 4; cars.head.count = lampN; cars.tail.count = tailN; beams?.end(); cars.bar.count = barN
      for (const m of Object.values(cars)) m.instanceMatrix.needsUpdate = true
      if (carDirty && cars.body.instanceColor) cars.body.instanceColor.needsUpdate = true
      if (tailN && cars.tail.instanceColor) cars.tail.instanceColor.needsUpdate = true
      if (barN && cars.bar.instanceColor) cars.bar.instanceColor.needsUpdate = true
    }


    // the quest: whoever waits, the way to the next step, what is still on the ground
    npcs.forEach(n => {
      const st = level.steps[n.step]!
      const gone = (st.leaves || st.joins) && sim.step > n.step
      n.fig.visible = !gone
      const grouped = st.group > 0 && sim.step > n.step
      n.extra.forEach(f => { f.visible = !grouped })
      if (grouped) n.fig.visible = false
      if (!n.fig.visible) return
      const live = sim.step === n.step
      const nh = lookAt(n.fig, Math.atan2(sim.x - n.x, sim.z - n.z), dt)
      // (he calls, he waits, he calls again; and nobody waves at somebody standing in front of him)
      const dn = Math.hypot(sim.x - n.x, sim.z - n.z)
      pose(n.fig, {speed: 0, wave: live && dn < 14 && dn > 2.8 && (t * 0.15 + n.step * 0.37) % 1 < 0.42, joy: 0.6, talk: live && Math.hypot(sim.x - n.x, sim.z - n.z) < 3, scarfUp: st.group > 0 && Math.sin(t * 2.4 + n.step) > 0, lookY: nh}, t, dt)
      n.extra.forEach((f, k) => { if (f.visible) { const fh = lookAt(f, Math.atan2(sim.x - f.position.x, sim.z - f.position.z), dt); pose(f, {speed: 0, scarfUp: Math.sin(t * 2.4 + k) > -0.3, joy: 1, lookY: fh}, t, dt) } })
    })
    const stepT = view.ending ? null : stepTarget(level, sim), soft = !stepT && !!view.hood?.giver
    const target = stepT ?? (view.ending ? null : view.hood?.giver ?? null)
    const curStep = level.steps[sim.step]
    // (no objective light in a film or across a conversation's lens: it is a game mark, and those are pictures of people)
    const marked = !!target && !(level.place === 'crowd' && curStep?.kind === 'goal') && !view.film && !view.arena && !view.hood?.talk
    // ONE quiet mark at a time (owner, 22.12.2026): far off a thin thread of light says where; nearer, the arrow over the place or
    // the badge over the person; at a place's own foot a fine ring. Nothing is ever drawn across a person.
    const person = soft || curStep?.kind === 'talk'
    aimOff = target ? Math.hypot(target.x - sim.x, target.z - sim.z) : Infinity
    beacon.visible = halo.visible = false
    if (target) {
      const bx = curStep?.kind === 'stop' ? curStep.x + 0.4 : target.x
      beacon.position.set(bx, level.place === 'flat' ? 2.1 : 13, target.z); beacon.scale.y = level.place === 'flat' ? 0.16 : 1; halo.position.set(bx, 0.04, target.z)
      const pulse = 1 + Math.sin(t * 3.2) * 0.12; halo.scale.set(pulse * (curStep?.kind === 'stop' ? 2.2 : 1), 1, pulse * (curStep?.kind === 'stop' ? 6 : 1))
      const away = beaconNear(Math.hypot(sim.x - bx, sim.z - target.z))
      ;(beacon.material as THREE.MeshBasicMaterial).opacity = (0.2 + Math.sin(t * 1.4) * 0.03) * beaconNear(Math.hypot(sim.x - bx, sim.z - target.z))
      beacon.scale.x = beacon.scale.z = 0.26
      beacon.visible = marked && away > 0; halo.visible = false // (a ring at the place's foot read as a ring under him: the arrow alone says it)
      // (its point a hand over the head, bouncing like a game's waypoint: a drop and a little squash at the foot of it)
      const bob = Math.abs(Math.sin(t * 2.8)), squash = 1 + (1 - bob) * 0.06
      // the arrow stays over the thing itself from far to his hand (owner, 27.12.2026): larger with distance so it reads down a
      // street, small and low once he is close, so it never hangs over his own head nor out of the frame
      const off = Math.hypot(sim.x - bx, sim.z - target.z), grow = off < 3.2 ? 0.62 : Math.min(3.4, 0.9 + off * 0.045), low = off < 3.2 ? 1.25 : level.place === 'flat' ? 1.95 : 2.3
      markLow += (low - markLow) * Math.min(1, dt * 8); markBig += (grow - markBig) * Math.min(1, dt * 8)
      mark.position.set(bx, markLow + ARROW_H * markBig / 2 + bob * 0.16, target.z); mark.scale.set(ARROW_W * squash * markBig, ARROW_H / squash * markBig, 1)
    }
    // (standing on the spot itself, the button beside him says what is done there)
    mark.visible = !!target && marked && !person && !view.ending && Math.hypot(sim.x - mark.position.x, sim.z - mark.position.z) > 1.1
    const talkNpc = curStep?.kind === 'talk' ? npcs.find(n => n.step === sim.step) : null
    // the badge over whoever he is after: the one of the step, or the one who has the next thing for him (it had no mark but the thread)
    const whom = talkNpc ?? (person ? target : null), awayW = whom ? Math.hypot(sim.x - whom.x, sim.z - whom.z) : 0, tagBig = Math.min(1.5, 0.3 + awayW * 0.014)
    tag.visible = !!whom && marked && !view.ending && awayW > 2.6   // in reach, the words beside him say it
    if (whom) { tag.scale.set(tagBig, tagBig, 1); tag.position.set(whom.x, (talkNpc?.fig.scale.y || 1) * 2.15 + tagBig / 2 + Math.sin(t * 3) * 0.08, whom.z) }
    // something picked up bursts: a ring and a flash in the club's colour where it was
    pickups.forEach((p, i) => { if (sim.got[i] && !gotSeen[i]) { gotSeen[i] = true; const b = bursts.find(x => x.t > 0.7); if (b) { b.t = 0; b.ring.position.set(p.g.position.x, 0.05, p.g.position.z); b.flash.position.set(p.g.position.x, 0.6, p.g.position.z) } } else if (!sim.got[i]) gotSeen[i] = false })
    bursts.forEach(b => {
      b.t += dt; const k = Math.min(1, b.t / 0.7), on = k < 1
      b.ring.visible = b.flash.visible = on
      if (!on) return
      b.ring.scale.setScalar(0.3 + k * 2.6); (b.ring.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.9
      b.flash.scale.setScalar(0.6 + k * 2.2); (b.flash.material as THREE.SpriteMaterial).opacity = (1 - k) * 0.9; b.flash.position.y = 0.6 + k * 0.8
    })
    faceT += dt; if (faceT > 0.35 && stickerIx.length) { faceT = 0; dealFaces(sim) }
    pickups.forEach((p, i) => {
      // what is hidden in a drawer is never on show: when he finds it, it comes up out of the place into the light
      const hidden = level.pickups[i]!.inside !== undefined
      if (hidden && sim.got[i]) {
        revealT[i] = (revealT[i] ?? -1) < 0 ? 0 : revealT[i]! + dt
        const k = revealT[i]!, on = k < 1.3
        p.g.visible = on
        if (on) { const e = Math.min(1, k / 0.5); p.item.position.y = 0.7 + e * 1.1 + Math.max(0, k - 0.5) * 0.25; p.item.rotation.y = k * 7; p.item.scale.setScalar(0.6 + e * 0.9 - Math.max(0, k - 1) * 3) }
        return
      }
      // (a mission's thing and its light shaft are game marks: not in a film's picture)
      p.g.visible = !sim.got[i] && !hidden && !view.bare && !view.arena && pairK < 0.1 && !(view.film && (level.pickups[i]!.step !== null || !view.film.street)) // (an act has its own things: the street's sticker turned in the air in the middle of a run, 25.12.2026)
      if (!p.g.visible) return
      if (p.taken) { p.taken = false; p.g.position.set(level.pickups[i]!.x, 0, level.pickups[i]!.z); p.item.scale.setScalar(1); p.glow.visible = level.pickups[i]!.inside === undefined }
      // the shaft is for finding it from down the street: near him the thing itself is seen, and five shafts at the kiosk never blind him
      if (p.shaft) { const far = beaconNear(Math.hypot(sim.x - p.g.position.x, sim.z - p.g.position.z)); p.shaft.visible = far > 0.02; (p.shaft.material as THREE.MeshBasicMaterial).opacity = 0.32 * far; p.glow.material.opacity = 0.3 + 0.5 * far }
      p.item.position.y = 0.55 + Math.sin(t * 2.2 + i) * 0.09; p.item.rotation.y = t * 1.6 + i
    })
    ringMeshes.forEach((r, i) => {
      const done = sim.ringDone[i]
      r.m.visible = !done
      const k = Math.min(1, (sim.ringT[i] ?? 0) / 1.6)
      r.fillM.visible = !done && k > 0; r.fillM.scale.setScalar(Math.max(0.001, k))
      ;(r.m.material as THREE.MeshBasicMaterial).opacity = 0.45 + Math.sin(t * 4 + i) * 0.25
    })
    favourFigs.forEach((f, i) => { const done = sim.favoured[i]; f.mark.visible = !done; f.mark.rotation.y = t * 2; f.mark.position.y += Math.sin(t * 3 + i) * 0.004 })
    // the stand sings: each pose group rises and falls on its own beat
    stand.forEach(sg => { sg.im.position.y = Math.abs(Math.sin(t * 2.6 + sg.ph)) * 0.06 })
    // the flares: lit when the night is won, held among the crowd around him
    if (flareLights.length) {
      const on = view.ending && view.outcome !== 'slip', k = on ? Math.min(1, view.endT / 1.5) : 0
      flareLights.forEach((pl, i) => {
        const a = i * 1.57 + 0.6, fx = sim.x + Math.cos(a) * 3.2, fz = sim.z + Math.sin(a) * 2.6
        pl.visible = on; pl.intensity = k * (60 + Math.sin(t * 19 + i) * 14); pl.position.set(fx, 2.6, fz)
        const sp = flareSprites[i]!; sp.visible = on; sp.position.set(fx, 2.5, fz); sp.scale.setScalar(k * (2.2 + Math.sin(t * 23 + i) * 0.4))
        ;(sp.material as THREE.SpriteMaterial).opacity = k * 0.9
        for (let j = 0; j < 4; j++) { const sk = smokeSprites[i * 4 + j]!; sk.a = (sk.a + dt * 0.6) % 4; const u = sk.a / 4; sk.s.visible = on; sk.s.position.set(fx + Math.sin(sk.a * 2 + j) * 0.8 * u + u * 1.5, 2.6 + u * 3.5, fz + Math.cos(sk.a * 1.7 + i) * 0.6 * u); sk.s.scale.setScalar(1 + u * 4) }
      })
      if (smokeMat) smokeMat.opacity = k * 0.22
    }
    bins.forEach((b, i) => {
      const n = sim.noise, hit = n && Math.hypot(n.x - level.noises[i]!.x, n.z - level.noises[i]!.z) < 0.1 ? sim.t - n.t : 99
      const k = hit < 1.2 ? hit / 1.2 : 1
      b.lid.position.y = 0.98 + (hit < 0.4 ? Math.sin(hit * 40) * 0.05 : 0); b.lid.rotation.z = hit < 0.6 ? Math.sin(hit * 30) * 0.2 : 0
      b.wave.scale.setScalar(1 + k * 9); ;(b.wave.material as THREE.MeshBasicMaterial).opacity = hit < 1.2 ? (1 - k) * 0.6 : 0
    })
    // the hood has no escort of its own: the one who walks a PACE with him and is nobody of the street (his own little
    // one) is given a body the first time the sim holds one (the same child figure an escort is)
    if (!escFig && sim.esc && level.hood) { escFig = lookFig(rlook({kit: true, cap: false, beard: false}), {child: true, scale: 0.74}); scene.add(escFig) }
    if (escFig) {
      const e = sim.esc
      escFig.visible = !!e && !(view.cam === 'eyes' && !view.ending && e && Math.hypot(e.x - sim.x, e.z - sim.z) < 0.6)
      if (e) {
        escFig.position.set(e.x, escFig.position.y, e.z)
        if (e.speed > 0.2) escFig.rotation.y = e.heading
        else escFig.rotation.y = Math.atan2(sim.x - e.x, sim.z - e.z)
        pose(escFig, view.ending ? {speed: 0, celebrate: view.outcome !== 'slip', joy: 1} : roarK > 0.75 && standDress && e.speed < 0.6 ? {speed: 0, celebrate: true, joy: 1} : {speed: e.speed, wave: e.lost, joy: e.lost ? 0 : 0.6, talk: e.lost, panting: level.escort?.who === 'elder' && e.speed > 2.5}, t, dt)
      }
    }
    if (marchers.length) {
      trailT += dt
      if (trailT > 0.2) { trailT = 0; trail.unshift({x: sim.x, z: sim.z, h: sim.heading}); trail.length = Math.min(trail.length, 80) }
      const joined = level.steps.reduce((a, st2, i) => a + (st2.group > 0 && sim.step > i ? st2.group : 0), 0)
      marchers.forEach((f, k) => {
        f.visible = k < joined && trail.length > 3
        if (!f.visible) return
        const row = Math.floor(k / 3), col = (k % 3) - 1
        const p = trail[Math.min(trail.length - 1, 4 + row * 4)]!
        const lx = Math.cos(p.h) * col * 1.1, lz = -Math.sin(p.h) * col * 1.1
        f.position.x += (p.x + lx - f.position.x) * Math.min(1, dt * 4); f.position.z += (p.z + lz - f.position.z) * Math.min(1, dt * 4)
        f.rotation.y = p.h
        pose(f, {speed: Math.min(sim.speed, 6), scarfUp: Math.sin(t * 2 + k) > 0.2, joy: 1}, t, dt)
      })
    }

    ambNow = lifeDress ? lifeDress.update(sim, view.hood?.amb ?? null, t, dt, view.hood?.street ?? null) : null
    pedal(pedals, sim.ride ? sim.speed : 0, dt) // (before he is posed: his feet and the pedals are the same moment's)
    // whatever solid stands between a lens and the two people (a post, a tree, a stall, a wall the plan does not know):
    // a ray from the lens to the middle of the pair, against the scene's opaque things, not the people themselves
    const blocked = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, gap = 0.5) => {
      rayFrom.set(ax, ay, az); rayDir.set(bx - ax, by - ay, bz - az); const len = rayDir.length(); if (len < 0.3) return false
      rayCaster.set(rayFrom, rayDir.divideScalar(len)); rayCaster.near = 0; rayCaster.far = len - gap
      gatherSolids()
      const hit = rayCaster.intersectObjects(occluders!, false).some(h => visibleBlocker(h.object)); rayCaster.far = Infinity; return hit
    }
    // A FILM'S SHOT IS NEVER TAKEN THROUGH A THING: his street decides where he stands, and a planter, a car or a balcony may
    // stand where the shot wants its lens. At the cut the whole picture (the lens and the way he faces) turns round him to the
    // first side from which he, and what the shot looks at, can be seen for as long as it lasts; it holds that side to the next cut.
    const film = ((f: import('../hood/film').FilmFrame | null): import('../hood/film').FilmFrame | null => {
      // (a look up at his sky: out from under the balcony over the lens, so the picture is sky and never the underside of a slab)
      if (f?.glide) { if (f.sky) { const c = f.sky, d = Math.hypot(c.lx - c.x, c.ly - c.y, c.lz - c.z) || 1, a0 = Math.atan2(c.lx - c.x, c.lz - c.z), flat = Math.hypot(c.lx - c.x, c.lz - c.z), gy = (stood.get(hero)?.y ?? hero.position.y) + (child ? 1.0 : 1.55)
          const open = (x: number, z: number) => !blocked(f.hero.x, gy, f.hero.z, x, c.y, z, 0) && [0, 0.22, -0.22].every(a => !blocked(x, c.y, z, x + Math.sin(a0 + a) * flat * 1.3, c.y + (c.ly - c.y) * 1.3, z + Math.cos(a0 + a) * flat * 1.3, 0))
          let best = {x: 0, z: 0}; if (d > 1 && !open(c.x, c.z)) search: for (const r of [1, 1.8, 2.6, 3.4, 4.4]) for (const a of [Math.PI / 2, -Math.PI / 2, 0.8, -0.8, 0, 2.2, -2.2, Math.PI]) { const x = Math.sin(a0 + a) * r, z = Math.cos(a0 + a) * r; if (open(c.x + x, c.z + z)) { best = {x, z}; break search } }
          skyPull = best; skyRise = Math.max(0.2, (c.ly - c.y) / d) }
        const c = f.cam, k = Math.max(0, Math.min(1, (c.ly - c.y) / (Math.hypot(c.lx - c.x, c.ly - c.y, c.lz - c.z) || 1) / skyRise)), e = k * k * (3 - 2 * k), x = skyPull.x * e, z = skyPull.z * e
        return {...f, cam: {...c, x: c.x + x, lx: c.lx + x, z: c.z + z, lz: c.lz + z}} }
      if (!f || f.street || !f.span || f.cast.length || (level.hood?.home && roomAt(level.hood.home, f.hero.x, f.hero.z))) return f
      const H = f.hero, gy = stood.get(hero)?.y ?? hero.position.y, spin = (c: import('../hood/film').FilmCam, a: number) => { const cs = Math.cos(a), sn = Math.sin(a), q = (x: number, z: number) => ({x: H.x + (x - H.x) * cs - (z - H.z) * sn, z: H.z + (x - H.x) * sn + (z - H.z) * cs}), p = q(c.x, c.z), l = q(c.lx, c.lz); return {...c, x: p.x, z: p.z, lx: l.x, lz: l.z} }
      if (f.cut) { const raw = filmRaw && Math.hypot(filmRaw.x - f.cam.x, filmRaw.y - f.cam.y, filmRaw.z - f.cam.z) < 0.4 ? [filmSide] : [] // (the same lens again: it stays where it is)
        const lit = (a: number) => { if (f.flood === undefined) return true; const c = spin(f.cam, a), l = Math.hypot(c.lx - c.x, c.lz - c.z) || 1, dir = {x: (c.lx - c.x) / l, z: (c.lz - c.z) / l}; mast ??= keep(floodMast())
          for (let up: number = MAST.from; up <= MAST.to; up += MAST.step) { const p = mast.head(c, dir, up); if (!blocked(c.x, c.y, c.z, p.x, p.y - 2, p.z, 0)) { mast.stand(p, dir, gy); return true } } return false }
        const seen = (far: number) => (a: number) => f.span!.every(c0 => { const c = spin(c0, a), d = Math.hypot(c.lx - c.x, c.ly - c.y, c.lz - c.z) || 1, r = Math.min(0.92, far / d), top = child ? 1.0 : 1.55
          return !blocked(H.x, gy + top, H.z, c.x, c.y, c.z, 0) && !blocked(H.x, gy + top * 0.78, H.z, c.x, c.y, c.z, 0) && (Math.hypot(c.lx - H.x, c.lz - H.z) < 2 || !blocked(c.x, c.y, c.z, c.x + (c.lx - c.x) * r, c.y + (c.ly - c.y) * r, c.z + (c.lz - c.z) * r, 0)) })
        const sides = [...raw, 0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, Math.PI]
        filmSide = (f.flood === undefined ? undefined : sides.find(a => lit(a) && seen(12)(a)) ?? sides.find(a => lit(a) && seen(4)(a))) ?? sides.find(seen(12)) ?? sides.find(seen(4)) ?? 0; mastOn = f.flood !== undefined && lit(filmSide) } // (a look along the street has a street in it, not the wall across it)
      filmRaw = f.cam; if (!filmSide) return f
      return {...f, cam: spin(f.cam, filmSide), hero: {...H, face: H.pose.speed ? H.face : H.face - filmSide}}
    })(level.hood ? view.film ?? null : null)
    if (mast) { if (!mast.root.parent) scene.add(mast.root); if (mastOn && film?.flood !== undefined) mast.light(film.flood); else mast.root.visible = false }
    // THE WAY INTO AN ACT (acts3d/entry.ts): one that stands in another place is entered through the thing in front of him.
    // The street stays in the picture while the lens goes into it; the act and its film wait for that (af.hold)
    const actNow = level.hood && (!film || view.onto) ? view.arena ?? null : null, wayTo = actNow?.anchor ?? (view.into && (!film || view.onto) ? 'near' : undefined)
    if (wayTo !== wayAt) { wayAt = wayTo; swingOf = null; pushIn = null
      if (wayTo && !actNow?.still) { const from: WayLens = {pos: {...plainP(camPos)}, look: {...plainP(camLook)}, fov: cam.fov}
        if (!actNow || Math.hypot(actNow.anchor.x - sim.x, actNow.anchor.z - sim.z) > WAY_IN.far) { if (actNow) void arena?.soon(actNow.scene.k)
          // whoever he stands before, else what is right in front of him
          const ey = hero.position.y + (child ? 1.05 : 1.45), hd = openWay(ey, sim.heading), on = (n: number): P3 => ({x: hero.position.x + Math.sin(hd) * n, y: ey, z: hero.position.z + Math.cos(hd) * n})
          let to = on(2.2), at: {look?: P3; close?: number} = {look: on(WAY_IN.ahead)}, best = 3.6, who: THREE.Object3D | undefined
          const asked = film?.cast.length ? named.get(film.cast[0]!.who) : undefined // (out of a turn: into whoever asked him, not whoever else is in the room)
          for (const f of named.values()) { if (f === hero || !f.visible || (asked?.visible && f !== asked)) continue; const d = Math.hypot(f.position.x - hero.position.x, f.position.z - hero.position.z); if (d < best) { best = d; const e = humanPoint(f, 'eyes', wayEyes); to = e ? {...plainP(e)} : {x: f.position.x, y: f.position.y + 1.5, z: f.position.z}; at = {close: WAY_IN.face}; who = f } }
          pushIn = {t: 0, from, to, at, who, ...(who ? {side: faceSide(from, to, who.rotation.y)} : {})} } else swingOf = {t: 0, from} } }
    if (pushIn && !actNow) pushIn.t = Math.min(WAY_IN.push, pushIn.t + dt) // (a close-up lies over the picture: the lens stays in the thing until it is left)
    if (pushIn && actNow) { pushIn.t += dt; if (actNow.hold) actNow.hold.on = true; // (the other side is built while the lens is on its way; if it is not there yet the lens creeps on in, and never opens on half a place)
      if (pushIn.t >= WAY_IN.push && (!setHalf() || pushIn.t >= WAY_IN.push + WAY_IN.wait)) { if (film) ontoDone = view.film; else { pushIn = null; landT = 0 } } }
    // (an act right here, or one that is cut to: the held picture is let go, and the lens swings on from it)
    if (film && view.onto && actNow && !pushIn) { ontoDone = view.film; if (swingOf) { swingOf = null; wayAt = undefined } }
    const af = pushIn || film ? null : actNow
    if (af?.hold) af.hold.on = false // (held from its first frame, so the card never blinks before the lens has set off; its place may hold it again below)
    arena?.update(pushIn && actNow ? actNow : af, dt, warmOn); if (!af) setOf = ''
    if (view.film || af) heroStood = 0   // he has not been standing about: he was in a film, or in a game
    { const fl = af && arena ? arena.floor(af) : null; if (fl !== actFloor) { actFloor = fl; for (const x of standers) stood.delete(x) } }
    // the act's own ground is his while he plays it: no parked car, cart or passer-by between the lens and the game
    if (af?.act !== stagedAct || af?.anchor !== stagedAt) { stagedAct = af?.act; stagedAt = af?.anchor; const an = af?.anchor, k = af?.scene.k ?? 'kick'
      staged = an ? (x, z) => onStage(k, toLocal(an, {x, z})) : null
      for (const r of rolled) r.rotation.z = 0
      rolled.clear()
      for (const f of [districtDress?.fleet, laneFleet || null, districtDress?.things]) f?.field.clear(staged)
      for (const x of districtDress?.things?.tops ?? []) { const im = x as THREE.InstancedMesh; let on = !staged?.(x.position.x, x.position.z)
        if (im.isInstancedMesh && staged) { on = true; for (let i = 0; i < im.count && on; i++) { im.getMatrixAt(i, topAt); on = !staged(topAt.elements[12]!, topAt.elements[14]!) } } x.visible = on } }
    const room = view.hall
    // Pause on S2's rear landing for the supporter view. Movement gives control straight back.
    const hallPlan = level.hood?.hall
    const atSeat = hallPlan && room && !room.scene && !room.shot && !film && !af && !talkDir && !view.intro && !view.brief &&
      sim.speed < .05 && Math.hypot(sim.x - hallPlan.seat.x, sim.z - hallPlan.seat.z) < .78
    seatWait = atSeat ? seatWait + dt : 0
    const shot = film || af ? undefined : room?.shot ?? (seatWait > .85 ? 'bank' : undefined)
    placesDress?.update(sim.x, sim.z, room && shot !== room.shot ? {...room, shot} : room, reduced ? 0 : t)
    for (const f of coy) f.visible = true
    coy.clear()
    talkFace = hoodDress ? hoodDress.update(sim, view, t, dt, talkDir, ambNow, child, hero, film ? new Set(film.cast.map(c => c.who)) : af ? new Set(af.cast.map(c => c.who)) : null) : null
    if (!talkFace && talkDir) talkFace = castFace
    // a picture of him alone is of him alone: whoever sits or stands between the lens and him, or fills its edge, is not in it (30.12.2026: half of Dad's face in the print of two years)
    if (film && alonePicture(film) && level.hood) for (const p of level.hood.people) { const f = hoodDress?.figure(p.id); if (f?.visible && inTheLens(film.cam, film.hero, f.position)) { f.visible = false; coy.add(f) } }
    // (and in play nobody he knows fills the lens: when the scarf's game closed, a jacket was the whole picture until the talk opened, 30.12.2026)
    else if (!film && !af && !talkDir && level.hood) for (const p of level.hood.people) { const f = hoodDress?.figure(p.id); if (f?.visible && inLens(cam.position, f.position.x, f.position.y, f.position.z, 1.75, LENS_CLEAR)) { f.visible = false; coy.add(f) } }
    // the morning after a loss he lived the kiosk's shutter is half down (streetBrain.ts, from the host's `street:mood`)
    if (hoodDress) { const sc = view.hood?.street; hoodDress.shutter(!!sc && shutterHalf(sc)) }
    duskDress?.update(sim, t, dt, cam.position)
    // The local street envelope and the playable bowl occupy different footprints.
    // Switch behind the tunnel lintel, never on a walk past the side of the stadium.
    if (outerStand && level.hood?.stand) {
      const st = level.hood.stand
      const inStand = sim.z <= st.wallZ && sim.z >= st.terrace.z0 - st.terrace.rows * st.terrace.depth - 1 &&
        Math.abs(sim.x) <= (sim.z > st.walkway.z1 ? st.gate.w / 2 + .3 : st.terrace.x1)
      // (going in, the lens a step before the wall has nothing of the street in front of it any more)
      outerStand.visible = !(inStand && cam.position.z < st.wallZ + (cam.getWorldDirection(viewDir).z < -.8 ? 1.2 : -1))
      if (endGrass) { const y = cam.position.y > 12 ? 0.035 : -40; if (endGrass.position.y !== y) { endGrass.position.y = y; endGrass.updateMatrix(); endGrass.updateMatrixWorld(true) } }
      // Street surfacing is at y=0 while terrace and pitch are below it.
      if(districtDress){
        const outward=cam.getWorldDirection(viewDir).z>.45 && cam.position.z>st.walkway.z0
        districtDress.group.visible=outerStand.visible || outward
      }
    }
    // inside the ground the air is clear: the street's haze lay on the far bank and on the players and not on the grass, so a
    // full ground looked pale and empty from the steps (24.12.2026). It lifts over seven metres of the way in.
    const air = scene.fog as THREE.FogExp2 | null, gst = level.hood?.stand
    if (air && gst) {
      // (how far things are drawn stays on the hour's own haze: `userData.air`)
      if (air.density !== airSet) scene.userData.air = airBase = air.density
      const p = cam.position, k = Math.abs(p.x) < 80 && p.z > gst.pitch.z1 - 70 ? THREE.MathUtils.smoothstep(gst.wallZ + 1 - p.z, 0, 7) : 0
      air.density = airSet = airBase * (1 - .66 * k)
    }
    districtDress?.update(sim.t, busRide, sim, dt)
    flowDress?.update(cam.position)
    if (troupe) crowdExtras.forEach(f => { f.visible = false })
    duskCrowd?.update(sim, t, dt, troupe ? (i, px, pz, yaw, v, sc, col) => {
      let f = crowdExtras.get(i)
      // the match crowd keeps its colours (the shirt is the crowd's), and each one in it is a person of his own (hood/streetWear.ts)
      if (!f) { if (crowdExtras.size > 40) return false; const seed = seedOf(i, 0x5eed), w = nextWear(seed, false), rc = castFor({female: w.female, grey: w.grey, heavy: w.heavy, pick: i}), worn = outfits!.of({seed, fits: wearerOf({female: w.female, grey: w.grey, teen: rc === 'teen'}), fan: true, noKit: noKit(rc), top: '#' + col.getHexString()})
        f = troupe.make(rc, {top: '#' + col.getHexString(), skin: w.skin, hair: w.hair ?? undefined, pants: w.pants, height: sc * (w.female ? 1.64 : 1.76), scarf: scarfWith(worn, i % 4 !== 2), rank: 3,
          wear: w.female ? {glasses: w.wear.glasses, square: w.wear.square} : w.wear, seed, idle: idleWith(worn, w.idle === 'phone' || w.idle === 'paper' ? 'talk' : w.idle), phase: w.phase, pace: w.pace, build: w.build, ...worn}, nobody); scene.add(f); crowdExtras.set(i, f) }
      f.visible = true; f.position.set(px, f.position.y, pz); f.rotation.y = yaw; standers.add(f)
      pose(f, {speed: v, mood: i % 3 ? 'warm' : 'smile', joy: 0.6, speak: v === 0 && Math.sin(t * 0.5 + i) > 0.6 ? 1 : 0, gesture: v === 0 && Math.sin(t * 0.5 + i) > 0.6 ? 'open' : null, lookY: Math.sin(t * 0.3 + i) * 0.3}, t, dt)
      return isDrawn(f)
    } : undefined, (cam.getWorldDirection(eyeDir), {x: cam.position.x, z: cam.position.z, fx: eyeDir.x, fz: eyeDir.z, far: Math.min(280, 1.4 / Math.max(0.003, scene.userData.air ?? (scene.fog as THREE.FogExp2).density)), y: cam.position.y, reach: lensReach(cam.near)}))
    flat?.update(sim, t, dt, view.ending, view.outcome, {x: camPos.x, z: camPos.z, close: closeK})
    // stewards and the ground they can see
    if (level.place !== 'flat') level.patrols.forEach((p, i) => {
      const at = patrolLook(level, sim, i), f = patrolFigs[i]!
      f.position.set(at.x, f.position.y, at.z); f.rotation.y = at.face; standers.add(f)
      pose(f, {speed: p.v, talk: sim.seenBy === i && sim.seen > 0.4}, t, dt)
      const cone = cones[i]!; cone.position.set(at.x, 0.02, at.z)
      cone.rotation.set(-Math.PI / 2, 0, at.face + Math.PI)
      ;(cone.material as THREE.MeshBasicMaterial).opacity = sim.seenBy === i ? 0.12 + sim.seen * 0.3 : 0.1
    })

    // the supporter
    const sp = sim.speed
    // his legs go by the ground he covered since the last picture, after walls and people stopped him, not by the pace he
    // was asked for: a man held by a wall stands, he does not walk on the spot (rule life-body-and-hands)
    { const d = Math.hypot(sim.x - gaitX, sim.z - gaitZ); gaitX = sim.x; gaitZ = sim.z; if (d < 2 && dt > 1e-4) gait += (d / dt - gait) * Math.min(1, dt * 14); else if (d >= 2) gait = sp }
    const gaitSp = Math.min(sp, gait * 1.02 + 0.05)
    const tired = sim.stamina < 0.25
    if (rowFans.size && !(af && arena)) rowFans.forEach(f => { f.visible = false })
    if (ownClothes.size && !(af && arena)) { for (const f of ownClothes) f.userData.whole = false; ownClothes.clear() }
    if (aside.size && !(af && arena)) { for (const [id, f] of aside) f.visible = !goneNow.includes(id); aside.clear() }
    if (watchers.length && !(af && arena)) for (const f of watchers) f.visible = false
    if (filmKid) filmKid.visible = !!film && film.cast.some(c => c.who === 'kid')
    for (const [who, f] of filmExtras) f.visible = !!film && film.cast.some(c => c.who === who || (who.startsWith(c.who + '@') && named.get(c.who) === f)) // (a friend has a small body and a grown one: the one he is now)
    if (!film && terraceHide) terraceHide = null
    // the shirt is on him once it is his — in its own film, from the cut after he has held it up
    if (doorScarf) doorScarf.visible = view.hood?.doorScarf !== false
    { const cb = view.hood?.courtBall ?? null
      if (cb && !courtBall) { courtBall = ballsFor(keep, lite).mesh(ballOf(streetYear(), 'street', 'threshold')); scene.add(courtBall) }
      if (courtBall) { courtBall.visible = !!cb; if (cb) { courtBall.position.set(cb.x, cb.y - 0.06, cb.z); courtBall.rotation.x += 0.2 } } }
    { wearHim(view.hood, !!af?.plain, film?.shirtOn === false)
      const pr = film?.prop ?? null, src = view.hood?.kit ?? null
      // (the kit is an SVG with no size of its own: it is drawn onto a canvas first, a picture a texture can always take)
      if (src && src !== kitSrc) { kitSrc = src; const im = new Image(); im.decoding = 'async'
        im.onload = () => { if (gone || kitSrc !== src) return; const cv = document.createElement('canvas'); cv.width = 512; cv.height = 574; const g = cv.getContext('2d'); if (!g) return
          const ar = im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : 0.9, w = Math.min(512, 574 * ar), h = w / ar; g.drawImage(im, (512 - w) / 2, (574 - h) / 2, w, h)
          const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const m = shirtProp.material as THREE.MeshBasicMaterial; m.map?.dispose(); m.map = tx; m.needsUpdate = true }
        im.src = src }
      shirtProp.visible = !!pr && film?.insert !== 'shirt' && !!(shirtProp.material as THREE.MeshBasicMaterial).map
      if (pr) { shirtProp.position.set(pr.x, pr.y, pr.z); shirtProp.rotation.y = pr.face; shirtProp.scale.setScalar(pr.w) } }
    if (inFist.size && view.arena?.scene.k !== 'colours' && view.arena?.scene.k !== 'ear') { inFist.forEach((on, o) => { o.visible = on }); inFist.clear() }
    if (film) {
      // a film moment: he and whoever is in it stand, walk and feel what the frame says (film.ts); the street goes on round them
      const chest = child ? 0.82 : 1.2, cutNow = film.cut && !film.street && !film.glide // (the game's own frame is not cut to: he turns in it)
      const act = (fig: THREE.Object3D, a: import('../hood/film').FilmActor, isHero: boolean) => {
        fig.position.set(a.x, fig.position.y, a.z); standers.add(fig); if (cutNow) standOn(fig, dt, true)
        if (cutNow) fig.rotation.y = a.face; else turnTo(fig, a.face, dt, 9, 7)
        // (a hand goes to the boy; HIS hand, in a film with his own child in it, goes to the child)
        const kidA = isHero ? film.cast.find(c => c.who === 'kid') : null
        const p = a.pose, him = p.reach && !isHero ? film.hero : null
        // (on the shoulder that is nearer, at its real height: aimed at the middle of a small one it lay on his cheek)
        const r = him ? p.reach === 'chest' ? {x: him.x, y: chest, z: him.z} : shoulderOf(him, heroBody(heroAgeNow()).height, a) : p.reach && kidA ? {x: kidA.x, y: 0.94, z: kidA.z} : null
        // (a film's heights are over its own ground: the street's kerb under him is added)
        const under = (f: THREE.Object3D) => stood.get(f)?.y ?? f.position.y, gy = under(fig), up = (q: import('../hood/film').FilmPoint | null | undefined, over = gy) => (q ? {x: q.x, y: q.y + over, z: q.z} : q)
        // (what he reaches for stands on its own ground: one of them on the kerb and the other in the road)
        const theirs = him ? under(hero) : kidA ? under(filmKid ?? fig) : gy
        const L = film.lips && (film.lips.of === 'hero' ? isHero : a === film.cast[0]) ? {...film.lips, y: film.lips.y + gy} : null; if (isHero && (!film.lips || cutNow)) lipsOff = null
        const hand = (q: import('../hood/film').FilmPoint | null | undefined) => { const v = up(q); return v && L ? onLips(v, L, lipsOff, 0.5) : v }
        const poseOf = () => filmPose(p.handR || p.handL ? {...a, pose: {...p, handR: hand(p.handR), handL: hand(p.handL)}} : a, isHero ? heroBody(heroAgeNow()).height * 0.93 : 1.64, up(r, theirs) ?? null) /* (his shoulder too is over that ground: in the stand, two metres up, Dad went down on his heels to find it) */
        let fp = poseOf()
        // (his lips as they are in this pose: the lens and the hand at his mouth go there)
        const face = () => { if (!L || !humanGrip(fig, 'm', lipP, lipN)) return; const w = Math.atan2(lipN.x, lipN.z) - a.face, now = {x: lipP.x - L.x, y: lipP.y - L.y, z: lipP.z - L.z, a: Math.max(-0.6, Math.min(0.6, Math.atan2(Math.sin(w), Math.cos(w))))}, e = !lipsOff || cutNow ? 1 : Math.min(1, dt * 5), o = lipsOff ?? now
          lipsOn = gy; if (Math.hypot(now.x, now.y, now.z) < 0.4) lipsOff = {x: o.x + (now.x - o.x) * e, y: o.y + (now.y - o.y) * e, z: o.z + (now.z - o.z) * e, a: o.a + (now.a - o.a) * e} }
        if (cutNow && L) { for (let i = 0; i < 6; i++) pose(fig, fp, t, 0.2); face(); fp = poseOf() }
        // a cut opens on the pose the shot is in, never on the way to it from the last one
        if (cutNow) { for (let i = 0; i < 6; i++) pose(fig, fp, t, 0.2); cutPoses.push(() => { for (let i = 0; i < 6; i++) pose(fig, fp, t, 0.2) }) }
        pose(fig, fp, t, dt); face()
      }
      if (film.cut && (film.open !== undefined || film.roar !== undefined)) { const eye = {x: film.cam.x, z: film.cam.z}, folk = [film.hero, ...film.cast], open = !!film.open
        terraceHide = {out: s => {
          if (folk.some(a => Math.hypot(a.x - s.x, a.z - s.z) < 0.62)) return true
          if (open) return false
          // nobody's head between the lens and whoever it is on
          return folk.some(a => { const dx = a.x - eye.x, dz = a.z - eye.z, L = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((s.x - eye.x) * dx + (s.z - eye.z) * dz) / L)), d = Math.hypot(eye.x + dx * k - s.x, eye.z + dz * k - s.z)
            return d < 0.6 && s.y + 1.95 > film.cam.y + (film.cam.ly - film.cam.y) * k })
        }}
        // the people were placed above, for the shot before: once more for the first picture of this one
        cam.position.set(film.cam.x, film.cam.y, film.cam.z); cam.lookAt(film.cam.lx, film.cam.ly, film.cam.lz); standDress?.update(t, roarK, cam.position.z, {x: sim.x, y: hero.position.y, z: sim.z}, null, cam.position.x) }
      act(hero, film.hero, true); hero.visible = true
      // (what he held up in the game is not in the film's hands)
      showHeld(hero, (hero.userData as FigureData).J?.wristR, null, skin.p)
      // the scarf goes on IN the film of it: not there, and then there
      // (a film that does not say is played as the life has it: no scarf on him before the chapter that gives it, reveal.ts)
      { const held = scarfInHand(film.thing), on = film.scarf !== undefined ? !!film.scarf : !!view.hood?.scarf && !held; (hero.userData as FigureData).scarf?.forEach(o => { o.visible = on }) }
      // the child a film brings: one small body, made the first time a film asks for it
      if (!filmKid && troupe && film.cast.some(c => c.who === 'kid')) { const b = heroBody(7); filmKid = sceneFig('kid', b.cast, {top: skin.p, height: b.height, child: true, scarf: scarfOf, pack: false, rank: 1}, () => figOf({...heroOpts, scale: 0.7}), 'boy'); filmKid.visible = false; scene.add(filmKid); named.set('kid', filmKid) }
      // his own friends come round him (triumph.ts): bodies of his age in the club's colours, one small and one grown each for the whole life
      if (troupe) for (const c of film.cast) if (c.who.startsWith('pal:')) { const i = Number(c.who.slice(4)), b = heroBody(heroAgeNow()), key = `${c.who}@${b.child ? 'small' : 'grown'}`, tall = b.height * [1.02, 0.95, 1.05, 0.98][i % 4]!, top = [skin.p, BOYS[i % 4]!, BOYS[(i + 1) % 4]!, skin.p][i % 4]!; let g = named.get(key)
        if (!g) { g = sceneFig(c.who, b.cast, {top, pants: '#39414c', hair: HAIR[i % 3], height: tall, child: b.child, scarf: i % 2 ? scarfOf : null, pack: false, rank: 1, seed: 80 + i}, () => figOf({...heroOpts, kit: false, top, pants: '#39414c'}), b.child ? 'boy' : 'man'); g.visible = false; scene.add(g); named.set(key, g); filmExtras.set(key, g) }
        else if (film.cut && film.shot === 0) troupe.recast(g, b.cast, {height: tall, child: b.child})
        const was = named.get(c.who); if (was && was !== g) was.visible = false
        named.set(c.who, g) }
      if (troupe) for (const c of film.cast) summon(c.who)
      for (const c of film.cast) { const f = named.get(c.who); if (f) { f.visible = true; act(f, c, false) } }
      // nobody stands in a film in a body that is not his: the plain figure stood where his mother should be, arms out, for a breath
      // (28.12.2026). Whoever is not here yet is not shown, and the film waits for them: three seconds of it, and then it goes on
      if (film.wait && troupe) { if (film.wait !== filmWaits) { filmWaits = film.wait; filmWait = 3; filmCalm = false }
        let late = false
        for (const c of film.cast) { const f = named.get(c.who); if (f && c.crowd) { f.visible = troupe.here(f); continue } if (f && filmWait > 0 && (!troupe.here(f) || (!filmCalm && troupe.coming(f)))) { late = true; f.visible = false } }
        // (and for the packet or the bottle itself)
        if (MOOD_LIT.test(film.id) && filmWait > 0 && !moodThing.ready(film.id.slice(6) as MoodNow['of'])) late = true
        if (late) filmWait -= dt; else filmCalm = true
        film.wait.on = late && filmWait > 0 }
      // (the picture he is asked in waits for nobody: whoever is not here yet is not in it, and nobody is there in a plain figure)
      else if (troupe) for (const c of film.cast) { const f = named.get(c.who); if (f && !troupe.here(f)) f.visible = false }
      if (filmKid) (filmKid.userData as FigureData).scarf?.forEach(o => { o.visible = film.kidScarf !== false })
    } else if (af && arena) {
      // an act in the street (acts3d): he and the street's people it casts stand, move and feel what the act's frame says
      const wa = arena.actors(af), seats = af.scene.k === 'cab' || af.scene.k === 'ride' || af.scene.k === 'roof', lifted = af.scene.k === 'up' || af.scene.k === 'bus' || af.scene.k === 'aerial', /* thrown in the air, and people on the steps below him (acts/lift.ts) */ flies = af.scene.k === 'lift' || /* a boy in the box of a cycle (acts/papers.ts), two on the seats of a car (acts/fogged.ts) */ af.scene.k === 'papers' || af.scene.k === 'fogged', onSet = arena.floor(af) !== null, put = (fig: THREE.Object3D, a: typeof wa.hero) => { fig.position.set(a.x, fig.position.y, a.z); /* whoever the act puts on a step of his own stands on it, never on the hero's floor (25.12.2026: they waited for the ball down behind the wall) */ fig.userData.seatY = seats || (lifted && a.y > 0.25) || flies || (onSet && Math.abs(a.y - wa.hero.y) > 0.1) ? a.y : undefined; fig.userData.noFloor = fig === hero && af.scene.k === 'roof' && (af.scene.phase === 'climb' || af.scene.phase === 'hang'); standers.add(fig); turnTo(fig, a.face, dt, 14, 12); pose(fig, {...a.pose, busy: true}, t, dt); if (a.roll || rolled.has(fig)) { fig.rotation.z = a.roll; if (a.roll) rolled.add(fig); else rolled.delete(fig) } }
      put(hero, wa.hero); hero.visible = true
      showHeld(hero, (hero.userData as FigureData).J?.wristR, null, skin.p)
      // he is nobody's: the scarf is off his neck too (it is seen once, in the film, with his hand over it, and then it is inside)
      if (af.plain && !((af.act as string) === 'through-crowd' && af.filmT !== undefined && af.filmT < 2.9)) (hero.userData as FigureData).scarf?.forEach(o => { o.visible = false })
      // the cloth of this act is the act's own, on him and in his father's hands (acts/wind.ts)
      if (af.scene.k === 'wind') (hero.userData as FigureData).scarf?.forEach(o => { o.visible = false })
      // on a Monday it is in his fist and in his mate's, so it is at nobody's neck (acts/colours.ts); it is back when the act is over
      if (af.scene.k === 'colours') for (const f of [hero, named.get('mate')]) (f?.userData as FigureData | undefined)?.scarf?.forEach(o => { if (!inFist.has(o)) inFist.set(o, o.visible); o.visible = false })
      // nobody plays a match with a scarf on (acts/ear.ts)
      if (af.scene.k === 'ear') (named.get('kid')?.userData as FigureData | undefined)?.scarf?.forEach(o => { if (!inFist.has(o)) inFist.set(o, o.visible); o.visible = false })
      // the men with the torches: plain dark coats of nobody's colour, made the first time an act has one
      for (const c of wa.cast) if (troupe && c.who.startsWith('guard:') && !named.has(c.who)) { const i = Number(c.who.slice(6)), g = sceneFig(c.who, castFor({female: false, grey: i === 1, heavy: i !== 1, pick: 5 + i}), {top: ['#2b2f38', '#3a332d', '#2c3633'][i % 3]!, pants: '#1d222b', height: 1.8 + 0.03 * i, scarf: null, rank: 2, drop: ['Acc_glasses_round']}, () => figOf({kit: false, top: '#2b2f38', longSleeves: true, pants: '#22262f', hair: HAIR[2], hairStyle: 'short', skinTone: SKIN_TONES[3]})); scene.add(g); named.set(c.who, g); watchers.push(g) }
      // his mother at the stove and at the table (acts3d/hush.ts), the old man behind his door (acts3d/flight.ts): at home, not in the street, so made here
      if (troupe && !named.has('elder') && wa.cast.some(c => c.who === 'elder')) { const g = sceneFig('barry', BARRY.body, {top: bannedColour(BARRY.top!, skin) ? '#5d5a52' : BARRY.top!, pants: '#33363d', hair: BARRY.hair, height: BARRY.height, face: 'barry', scarf: null, pack: false, rank: 1, seed: 91}, () => figOf({kit: false, top: '#5d5a52', longSleeves: true, pants: '#33363d', hair: '#aea7a0', hairStyle: 'short', skinTone: SKIN_TONES[2]}), 'elder'); scene.add(g); named.set('elder', g); watchers.push(g); troupe.wear(g, lookOf('elder') ?? null) }
      for (const c of wa.cast) summon(c.who)
      // the man on the other side of the square, in a jacket of nobody's colour, and twenty years later three across a gate: sixteen, in hoodies (acts3d/square.ts)
      if (troupe && !named.has('opposite') && wa.cast.some(c => c.who === 'opposite')) { const g = sceneFig('opposite', castFor({female: false, pick: 5}), {top: '#3b4149', pants: '#23272f', height: 1.8, scarf: null, pack: false, rank: 1, seed: 63, drop: ['Acc_glasses_round', 'Acc_beanie', 'Acc_cap_flat'], outfit: plainWear('opposite', 'bomber', '#3b4149', '#262a31')}, () => figOf({kit: false, top: '#3b4149', longSleeves: true, pants: '#23272f', hair: HAIR[2], hairStyle: 'short', skinTone: SKIN_TONES[2]})); g.userData.whole = true; scene.add(g); named.set('opposite', g); watchers.push(g) }
      for (const c of wa.cast) if (troupe && c.who.startsWith('teen:') && !named.has(c.who)) { const i = Number(c.who.slice(5)), top = ['#4b5a66', '#5a5148', '#3d4a50'][i % 3]!, g = sceneFig(c.who, castFor({teen: true}), {top, pants: '#2b2f38', hair: HAIR[i % 3], skin: SKIN_TONES[(i * 2) % 3], height: 1.69 + 0.03 * ((i * 2) % 3), scarf: null, pack: false, rank: 1, seed: 71 + i, drop: ['Acc_glasses_round', 'Acc_beanie', 'Acc_cap_flat'], outfit: plainWear(c.who, 'hoodie', top, '#2b2f38')}, () => figOf({kit: false, top, longSleeves: true, pants: '#2b2f38', hair: HAIR[i % 3], hairStyle: 'short', skinTone: SKIN_TONES[(i * 2) % 3]})); scene.add(g); named.set(c.who, g); watchers.push(g) }
      // she of the balcony (acts3d/flight.ts): the words say she in every year, and the street's neighbour is a man until 2000 (human.ts → neighbourBody)
      if (troupe && !named.has('her') && wa.cast.some(c => c.who === 'her')) { const nb = neighbourBody(null), g = sceneFig('her', nb.cast, {top: '#4a4652', pants: '#2e3240', hair: HAIR[1], height: nb.height, scarf: null, pack: false, rank: 1, seed: 64, drop: ['Acc_glasses_round', 'Acc_beanie', 'Acc_cap_flat', 'Hair_hat']}, () => figOf({kit: false, female: true, hairStyle: 'bun', top: '#4a4652', longSleeves: true, pants: '#2e3240', hair: HAIR[1], skinTone: SKIN_TONES[2]}), 'woman'); scene.add(g); named.set('her', g); watchers.push(g); troupe.wear(g, lookOf('her') ?? null) }
      // the match and the practice ground (acts3d/ballback.ts): two teams, each in its own shirt and shorts and nothing else (25.12.2026: they played in jeans)
      for (const c of wa.cast) if (troupe && c.who.startsWith('play:') && !named.has(c.who)) { const i = Number(c.who.slice(5)), ours = i < 3, a = ours ? skin.p : '#e3e1da', b = ours ? '#f2efe8' : '#39414c', o2: Outfit = {id: c.who, key: `team-${ours}`, top: {cut: 'tee', a, b, c: b, long: false}, kit: null, bottom: {cut: 'shorts', a: b, b: a}, shoes: '#23272f', pieces: [], hat: false, scarf: false}
        const g = sceneFig(c.who, castFor({female: false, grey: false, heavy: false, pick: 2 + i}), {top: a, pants: b, height: 1.77 + 0.03 * (i % 3), hair: HAIR[i % 3], skin: SKIN_TONES[(i * 2) % 4], scarf: null, pack: false, rank: 2, seed: 60 + i, drop: ['Acc_glasses_round', 'Acc_beanie', 'Acc_cap_flat'], outfit: o2}, () => figOf({kit: ours, top: a, pants: b, hair: HAIR[i % 3], hairStyle: 'short', skinTone: SKIN_TONES[i % 3]})); scene.add(g); named.set(c.who, g); watchers.push(g) }
      // the small one who runs through the middle (acts3d/hand.ts): the film's child, made here if no film has asked yet
      if (!filmKid && troupe && wa.cast.some(c => c.who === 'kid')) { const b = heroBody(7); filmKid = sceneFig('kid', b.cast, {top: skin.p, height: b.height, child: true, scarf: scarfOf, pack: false, rank: 1}, () => figOf({...heroOpts, scale: 0.7}), 'boy'); scene.add(filmKid); named.set('kid', filmKid) }
      for (const g of watchers) g.visible = false
      rowFans.forEach(g => { g.visible = false })
      // a hand on him is on his shoulder, on a boy and on a man (project.ts → onShoulder); not when somebody rides on him, and not while he sits or kneels
      { const h = wa.hero, q = h.pose, tall = heroBody(heroAgeNow()).height; if (!lifted && !flies && !q.sit && !q.knees && !((q.crouch ?? 0) > 0.2)) for (const c of wa.cast) { const r = c.pose; if (r.reach) r.reach = onShoulder(r.reach, h, tall, c); if (r.reachL) r.reachL = onShoulder(r.reachL, h, tall, c) } }
      for (const c of wa.cast) { const f = c.who.startsWith('row:') ? rowFan(c.who) : named.get(c.who); if (f) { f.visible = true; /* whoever has a name wears his own clothes at every distance: his mate rode ten metres off in another shirt (26.12.2026) */ if (!f.userData.whole && !c.who.includes(':')) { f.userData.whole = true; ownClothes.add(f) } put(f, c); if (rowFans.has(c.who)) { standers.delete(f); f.position.y = c.y } } }
      for (const [id, f] of named) if (f !== hero && f.visible && staged?.(f.position.x, f.position.z) && !wa.cast.some(c => c.who === id || named.get(c.who) === f)) { f.visible = false; aside.set(id, f) }
      // the place first, then the people: while a table or a wall of it is still being compiled off the camera nobody stands
      // in half a set (his mother sat at no table in the first picture, 24.12.2026); four seconds at most, once an act;
      // and whoever has a face of their own is not shown in another's while theirs is on its way (his mate was one boy in the film and another in the goal, 26.12.2026)
      if (af.act !== setOf) { setOf = af.act; setWait = 4; setHim = 6; setCalm = 0; if (troupe && lookRows.length) for (const c of wa.cast) { const f = named.get(c.who), row = f && lookOf(c.who); if (f && row) troupe.wear(f, row) } } // (asked for here: the street may not have asked for him yet)
      if (setWait > 0) { let half = setHalf() || !!troupe?.coming(hero) // (he too: he stood at the gate in one shirt with his arms out, and played in another, 26.12.2026)
        for (const c of wa.cast) { const f = c.who.startsWith('row:') ? null : named.get(c.who); if (f && troupe?.coming(f)) half = true }
        setWait -= dt; if (setWait <= 0 && setHim > 0 && troupe?.coming(hero)) { setHim -= dt; setWait = 0.01 } /* he is on every frame of it: up to ten seconds for him */ setCalm = half ? 0 : setCalm + 1; if (setCalm > 5) setWait = 0
        if (af.hold) af.hold.on = half && setWait > 0
        if (half) { hero.visible = false; for (const c of wa.cast) { const f = c.who.startsWith('row:') ? rowFan(c.who) : named.get(c.who); if (f) f.visible = false } } }
      // what they hold goes into the hands as they are now (after the pose)
      arena.hold(af, (who, side, at, axis) => humanGrip(who === 'hero' ? hero : named.get(who), side, at, axis))
    } else if (!heroCar) {
      let shopAt: ReturnType<ShopScene['hero']> = null
      const wasOn = mountK; mountTick(sim, dt, hero.rotation.y, !!(reduced || view.film || view.arena || talkDir || view.ending || busRide || famDriving))
      // off it: from here he walks from where he stands beside it
      if (busRide || famDriving) { bikeOff.x = 0; bikeOff.z = 0; if (wasOn > 0) parked = !!bicycle }
      else if (sim.ride === 'scooter') { parked = false; bikeOff.x = 0; bikeOff.z = 0 }
      else if (wasOn > 0 && mountK === 0) { const s = BESIDE * bikeSize(); parked = !!bicycle; bikeOff.x += Math.cos(hero.rotation.y) * s; bikeOff.z -= Math.sin(hero.rotation.y) * s }
      const aside = mountK > 0 || riding ? besideHim() : 0
      hero.position.set(sim.x + bikeOff.x + Math.cos(hero.rotation.y) * aside, hero.position.y, sim.z + bikeOff.z - Math.sin(hero.rotation.y) * aside)
      // he turns the way he goes at a body's pace (the head gets there first, `pose`); in a conversation he turns to whoever he is talking to
      if (!level.hood || view.ending || view.brief) hero.rotation.y = heading
      // (through his eyes his body stands under the look: a step to the side is a step to the side, not a turn)
      if (eyes.on && !sim.ride && mountK <= 0) hero.rotation.y = eyes.yaw
      else if (view.hood?.chair) turnTo(hero, view.hood.chair.face, dt, 9, 7)
      else if (talkDir && talkFace) turnTo(hero, Math.atan2(talkFace.x - sim.x, talkFace.z - sim.z), dt, 7, 6)
      else if (shopping?.shot() && (shopAt = shopping.hero(hero, child, dt))) { hero.position.x = shopAt.x; hero.position.z = shopAt.z; turnTo(hero, shopAt.face, dt, 14, 12) }
      // (out of a film he turns from the lens to his street as the lens comes round him: a body's turn, unless he is already off)
      else if ((lensFam === 'film' || orbT < orbSpan) && sim.speed < 0.6) turnTo(hero, heading, dt, 5, 4.2)
      else turnTo(hero, heading, dt, 18, 14)
      const carrying = (level.verb === 'carry' && sim.holding) || (level.home !== null && sim.back)
      if (view.ending) { hero.rotation.y += (0 - hero.rotation.y) * 0.1; pose(hero, view.outcome === 'slip' ? {speed: 0, knees: true, panting: true, effort: 0.6} : {speed: 0, celebrate: true, joy: 1}, t, dt) }
      else if (view.intro > 0 || view.brief) pose(hero, {speed: 0, joy: 0.4, ticket: level.verb === 'run' && level.place !== 'flat'}, t, dt)
      else if (level.hood) {
        const hs = (hero.userData as FigureData).scarf
        scarfInHand(view.film?.thing)
        const scarfOn = (!!view.hood?.scarf || scarfWay === 2) && !heldScarf && !(beat && talkT < 1.7) && handPass.gave !== 'scarf'
        hs?.forEach(o => { o.visible = scarfOn })
        { const his = named.get('mate'), bare = !!view.hood?.dads || scarfWay > 0; if (his && (bare || his.userData.bare)) { his.userData.bare = bare; (his.userData as FigureData).scarf?.forEach(o => { if (!inFist.has(o)) o.visible = !bare }) } }
        if (shopAt) pose(hero, {speed: 0, mood: 'smile', lookDown: shopAt.lookDown, gaze: true, reach: shopAt.reach, reachL: shopAt.reachL}, t, dt)
        else if (talkDir) {
          const tt = talkT, you: Mood = beat ? (tt < 1.7 ? 'surprised' : tt < 4.3 ? 'smile' : tt < 7 ? 'laugh' : 'proud') : talkDir.you ?? 'warm'
          const up = talkFace ? Math.atan2(talkFace.y - (child ? 1.12 : 1.55), Math.max(0.4, Math.hypot(talkFace.x - sim.x, talkFace.z - sim.z))) : 0
          const hp = handPass.hands('hero')
          pose(hero, {speed: view.hood?.chair && !view.hood.chair.there ? 1.3 : 0, ...(view.hood?.chair?.there ? {sit: true} : {}), mood: you, gaze: !hp || hp.look < 0.5, speak: vt?.mine ?? 0, lean: vt?.mine ? 0 : -0.07 * start1, lookDown: -0.08 * (vt?.mine ? 0 : start1) - Math.min(0.5, up) + (beat && tt > 1.2 && tt < 2.6 ? 0.25 : 0) + (hp ? 0.6 * hp.look : 0), joy: 0.6, gesture: beat && tt > 7.4 ? 'thumb' : hp ? null : vt?.hands ?? null, ...(hp ? {reach: hp.reach, reachL: hp.reachL, palm: true, pass: true, grip: hp.grip} : {})}, t, dt)
        } else if (view.hood?.chair) pose(hero, view.hood.chair.there ? {speed: 0, sit: true, mood: 'warm', gaze: true} : {speed: 1.3, mood: 'warm'}, t, dt)
        else {
          // he looks at whoever calls to him and at the people he knows as he passes them
          let gx = 0, gz = 0, gd = 99
          for (const q of level.hood.people) { if (q.gone) continue; const d = Math.hypot(q.x - sim.x, q.z - sim.z); if (d < 7 && d < gd) { gd = d; gx = q.x; gz = q.z } }
          const cap = ambNow?.captions[ambNow.captions.length - 1], ca = cap ? lifeDress?.anchor(cap.spot) ?? overHead(cap.spot) : null
          if (ca && Math.hypot(ca.x - sim.x, ca.z - sim.z) < 14) { gd = 1; gx = ca.x; gz = ca.z }
          let gy = 0
          if (gd < 99) { const r0 = Math.atan2(gx - sim.x, gz - sim.z) - hero.rotation.y, r1 = Math.atan2(Math.sin(r0), Math.cos(r0)); if (Math.abs(r1) < 2) gy = Math.max(-1, Math.min(1, r1)) }
          const kicked = !!ambNow && ambNow.t - ambNow.kickAt < 0.5; if (kicked && ambNow!.t - ambNow!.kickAt < 0.05) hero.userData.kickShake = 1
          // our goal at the ground: the whole end goes up and he goes up with it, the scarf over his head (matchday audit 18.12.2026)
          // a match scene's thing held up (rule life-matchday-day A): the card down the row, the song he leads, the whistle, the arrival;
          // the flag and the card are drawn in his hand (held.ts), the scarf is his own
          heroStood = sp < 0.15 && !sim.ride && mountK <= 0 && !view.hood?.talk ? heroStood + dt : 0
          const lit = !!view.hood?.smokes && heroStood > 8
          const hp = holdPose({roarK, raise: !!view.hood?.raise || surge.on, slow: sp < 0.6, stand: !!standDress, ride: !!sim.ride || mountK > 0})
          showHeld(hero, (hero.userData as FigureData).J?.wristR, heldShown(view.hood?.hold, hp), skin.p)
          if (hp === 'celebrate') pose(hero, {speed: 0, celebrate: true, scarfUp: scarfOn || !!heldShown(view.hood?.hold, hp), joy: 1}, t, dt)
          else if (hp === 'raise') pose(hero, {speed: 0, scarfUp: true, joy: 1}, t, dt)
          // down on a knee to the dog he met on the street, a hand between his ears
          else if (view.stroll && stroll && view.stroll.pet >= 0 && sp < 0.6) { const u = view.stroll.pet, h = stroll.hand(strollHand); h.y += 0.012 * Math.sin(u * 7); pose(hero, {speed: 0, kneel: Math.min(1, u * 2.6, (2.6 - u) * 2.6), reach: h, mood: 'laugh', lookDown: 0.3}, t, dt) }
          // down to the dog, a hand on the cat, the inside of the foot to the ball: his own steps take him out of it
          else if (petAct && (petAct.t += dt) < (petAct.what === 'kick' ? 0.7 : 2.4) && sp < 0.5) pose(hero, petAct.what === 'kick' ? {speed: 0, gesture: 'kick', mood: 'smile'} : {speed: 0, kneel: petAct.what === 'stroke-dog' ? Math.min(1, petAct.t * 3, (2.4 - petAct.t) * 3) : 0, reach: pets ? petAct.what === 'stroke-dog' ? {x: pets.now().dog.x, y: groundAt(sim.x, sim.z) + 0.6, z: pets.now().dog.z} : {x: pets.now().cat.x, y: groundAt(sim.x, sim.z) + 0.2 + pets.now().cat.up * 0.55, z: pets.now().cat.z} : null, lookDown: 0.3, mood: 'smile'}, t, dt)
          else pose(hero, {cycle: mountK > 0 ? onBike() : null, speed: sim.ride || mountK > 0 ? 0 : sim.stagger > 0 ? 1 : gaitSp, effort: sim.sprinting ? 0.7 : tired ? 0.7 : 0, panting: tired, stumble: sim.stagger > 0.5, lean: mountK > 0 ? 0 : sim.sprinting ? 0.1 : 0, lookY: gy, gaze: gy !== 0, lookDown: gy !== 0 && child && gd < 7 ? -0.18 : 0, mood: gy !== 0 ? 'smile' : 'warm', gesture: kicked ? 'kick' : null, ...(lit && !eyes.on ? {idle: 'smoke' as const} : {}), ...(eyes.on && !kicked && !sim.ride && mountK <= 0 ? {...eyes.hands(eyeAt(), heroBody(heroAgeNow()).height, cam.aspect), gaze: false, lookY: 0} : {})}, t, dt)
        }
      }
      else pose(hero, {speed: sim.stagger > 0 ? 1 : gaitSp, effort: sim.sprinting ? 0.9 : tired ? 0.7 : Math.min(sp / 9, 0.5), panting: tired, stumble: sim.stagger > 0.5, lean: sim.sprinting ? 0.1 : 0, carry: carrying, crouch: level.place === 'yard' && !sim.sprinting ? 0.55 : 0}, t, dt)
      const hd = hero.userData as FigureData
      // going through a place: he faces it, bends to it, and his hands go through it (a drawer is pulled, a coat patted)
      if (sim.searchI >= 0 && !view.ending) {
        const sq = level.searches[sim.searchI]!, low = sq.kind === 'bed' || sq.kind === 'table' || sq.kind === 'shoes' || sq.kind === 'toybox' || sq.kind === 'cushion'
        let dy = sq.face - hero.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); hero.rotation.y += dy * Math.min(1, dt * 10)
        const J = hd.J, w = Math.sin(t * 11), up = sq.kind === 'wardrobe'
        J.spine!.rotation.x = low ? 0.55 : up ? -0.18 : 0.22
        if (low) { J.hipL!.rotation.x = J.hipR!.rotation.x = -0.9; J.kneeL!.rotation.x = J.kneeR!.rotation.x = 1.5; J.pelvis!.position.y *= 0.72 }
        J.shoulderL!.rotation.x = (up ? -2.6 : -1.15) + w * 0.25; J.shoulderR!.rotation.x = (up ? -2.5 : -1.05) - w * 0.25
        J.elbowL!.rotation.x = J.elbowR!.rotation.x = up ? -0.2 : -0.5 + Math.abs(w) * 0.3
        J.head!.rotation.x = low ? 0.35 : up ? -0.4 : 0.25
      }
      if (hd.J.roll) hd.J.roll.visible = level.verb === 'carry' && sim.holding
      hero.visible = true
      loot.visible = !!level.home && sim.back
      if (loot.visible) { loot.position.set(sim.x + Math.sin(heading) * 0.35, 1.3, sim.z + Math.cos(heading) * 0.35); loot.rotation.y = heading }
    }
    roll.visible = level.verb === 'carry' && !sim.holding && !!sim.dropped
    if (roll.visible && sim.dropped) roll.position.set(sim.dropped.x, 0.16, sim.dropped.z)

    // throws: the arc and where it will land
    // packed: only the throws in the air are drawn (never a zero matrix: it still draws)
    let nThrow = 0
    for (let i = 0; i < 12; i++) {
      const th = sim.throws[i]
      if (!th) continue
      const k = Math.min(1, (sim.t - th.t0) / (th.t1 - th.t0))
      m4.makeRotationX(t * 9).setPosition(th.x0 + (th.x - th.x0) * k, 1.6 + Math.sin(k * Math.PI) * 4, th.z0 + (th.z - th.z0) * k); throwsMesh.setMatrixAt(nThrow, m4)
      m4.makeScale(1 - k * 0.4, 1, 1 - k * 0.4).setPosition(th.x, 0.03, th.z); marks.setMatrixAt(nThrow, m4); nThrow++
    }
    throwsMesh.count = nThrow; marks.count = nThrow
    throwsMesh.instanceMatrix.needsUpdate = true; marks.instanceMatrix.needsUpdate = true

    // lights follow him: in an act they stand over the place it is played at (its body, or where he sits when he is not seen), not over the street he left
    const playedAt = af && arena ? (['toss', 'stall', 'cab', 'ride', 'fogged'].includes(af.scene.k) ? af.anchor : hero.position) : null, lx = playedAt?.x ?? sim.x, lz = playedAt?.z ?? sim.z, ly = playedAt ? hero.position.y : 0
    key.position.set(lx - 12, 30 + ly, lz - 40); key.target.position.set(lx, ly, lz)
    if (!night) key.position.set(lx + 20, 40 + ly, lz + 10)
    if (dusk) key.position.set(lx - 10, 16 + ly, lz + 24)
    if (day) key.position.set(lx + day.sun.x, ly + day.sun.y, lz + day.sun.z)
    // the sun's shadow box moves in whole shadow-map texels (texel snapping): walking or riding, the edges of the
    // buildings' and the cars' shadows stand still instead of crawling (owner's list, 19.12.2026, after icurtis1/raycast-vehicle)
    { const cs = key.shadow.camera as THREE.OrthographicCamera, texel = (cs.right - cs.left) / key.shadow.mapSize.x
      SF.subVectors(key.target.position, key.position).normalize(); SR.crossVectors(SF, UPV).normalize(); SU.crossVectors(SR, SF)
      const c = key.target.position, r = c.dot(SR), u = c.dot(SU), dr = Math.round(r / texel) * texel - r, du = Math.round(u / texel) * texel - u
      SD.copy(SR).multiplyScalar(dr).addScaledVector(SU, du); key.position.add(SD); key.target.position.add(SD) }
    // (said anew every frame, whatever the street has: an act raises them below, and once they went on rising until a red burned orange, 25.12.2026)
    { const k = day ? Math.min(1, day.light.lit) : night ? 1 : 0; rim.intensity = 2 + 4 * k; fill.intensity = 1 + 2 * k }
    if (realCity) {
      // Soft bounce and rim follow the actor's floor, including steps and raised rooms.
      const evening = day ? Math.min(1, day.light.lit) : night ? 1 : 0
      districtDress?.setEvening?.(indoors ? 0 : evening); wideCity?.setEvening(evening)
      rim.color.set('#ffdfbf'); fill.color.set('#e5edff')
      rim.intensity = 2.5 + 1.8 * evening
      fill.intensity = (indoors ? 3.8 : 2.8) + (playedAt ? 1.8 : 1) * evening
      rim.position.set(lx + 1.4, hero.position.y + 2.35, lz - 1.2)
      fill.position.set(lx - 1.2, hero.position.y + 2.15, lz + 1.6)
    } else {
      rim.position.set(lx + 1.4, ly + 2.2, lz - 1.2); fill.position.set(lx - 1.2, ly + 1.8, lz + 1.6)
    }
    // (in his own rooms they keep off the walls: a hand from the plaster the fill burned a white sun beside the clock, 29.12.2026)
    { const hr = level.hood?.home, id = hr ? roomAt(hr, lx, lz) : null, q = hr && id ? hr.rooms[id] : null, off = (v: number, a: number, b: number) => b - a < 2.6 ? (a + b) / 2 : Math.max(a + 1.3, Math.min(b - 1.3, v))
      if (q) for (const l of [rim, fill]) { l.position.x = off(l.position.x, q.x0, q.x1); l.position.z = off(l.position.z, q.z0, q.z1) } }
    // in an act the light that follows him is a glow round him, not a lamp a hand away from whoever stands on the next step (a woman of the end burned white, 25.12.2026)
    if (af) { const up = rim.position.y; rim.position.y = up + 1.5; fill.position.y += 1.3; rim.intensity *= 1.7; fill.intensity *= 1.7 }
    if (lampLights.length) { const near = lampZ.filter(z => z < sim.z + 30).slice(0, lampLights.length / 2 + 1); lampLights.forEach((l, k) => { const z = near[Math.floor(k / 2)] ?? -9999; l.position.set((k % 2 ? 1 : -1) * (level.half - 0.2), 6, z) }) }
    towers.forEach((h, i) => h.scale.setScalar(70 + Math.sin(t * 0.7 + i) * 3))
    if (rain) { const a = rain.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * (spec.weather === 'cold' ? 2 : 14); if (y < 0) y += 20; a.setY(i, y) } a.needsUpdate = true; rain.position.set(sim.x, 0, sim.z) }

    // camera
    // a jump of the hero (a save loaded, a cut, the QA stand's teleport): the lens comes with him at once, a step behind
    // and over him, instead of easing across the street through whatever walls lie between
    if (heroWas && Math.hypot(sim.x - heroWas.x, sim.z - heroWas.z) > 6) { troupe?.cut(); leapT = 1.2; const dx = camPos.x - heroWas.x, dz = camPos.z - heroWas.z, d = Math.hypot(dx, dz) || 1; camPos.set(sim.x + dx / d * 2.6, camPos.y, sim.z + dz / d * 2.6); camLook.set(sim.x, 1.2, sim.z)
      // (and the stand's own lens is let go with it: eased out, it kept the picture at the ground for a second after he was home, 28.12.2026)
      standK = watchK = watchX = 0 }
    heroWas = {x: sim.x, z: sim.z}; leapt = drawnAt ? Math.hypot(hero.position.x - drawnAt.x, hero.position.z - drawnAt.z) : 0; (drawnAt ??= new THREE.Vector3()).copy(hero.position)
    if (sim.hits > lastHits) { shake = reduced ? 0 : 0.5; flash = 0.3; lastHits = sim.hits }
    if (sim.caught > lastCaught) { flash = 0.5; lastCaught = sim.caught }
    shake = Math.max(0, shake - dt * 1.5)
    const jx = (Math.random() - 0.5) * shake * shake, jy = (Math.random() - 0.5) * shake * shake
    const breath = reduced ? 0 : Math.sin(t * (tired ? 7 : 2.2)) * (tired ? 0.03 : 0.008)
    // off the ladder his shadow is under him again, however he left it
    if (!af) hero.userData.noFloor = false
    // everybody who is in the picture stands on what is under him (see `standOn`)
    if (level.hood) { standers.add(hero); if (escFig) standers.add(escFig); for (const f of standers) if (f.visible) { const y = af ? f.userData.seatY as number | undefined : undefined; if (y !== undefined) { f.position.y = y; stood.delete(f) } else standOn(f, dt) } }
    // a film may lift him off the ground (film.ts → `up`: the boy on his father's shoulders): set over the ground, never eased
    { const up = level.hood ? view.film ? view.film.hero.up ?? 0 : view.hood?.chair?.there ? CHILD_SEAT : 0 : 0, c = up ? stood.get(hero) : undefined; if (c) hero.position.y = c.y + up }
    // (and the child on HIS shoulders: only the one who is played was ever lifted, and his own child stood hidden inside him, 28.12.2026)
    if (level.hood) for (const m of view.film?.cast ?? []) if (m.up) { const f = named.get(m.who), c = f && stood.get(f); if (f && c) f.position.y = c.y + m.up }
    if (!busRide) busSeen = false
    clipTop.constant = 1e6 // (the chase sets the flat's cutaway below; a film, an act or the eyes never cut)
    if (film && !film.street) {
      let c = film.cam
      if (film.lips && lipsOff) { const to = onLips({x: c.lx, y: c.ly, z: c.lz}, film.lips, lipsOff), from = onLips(c, film.lips, lipsOff); c = {...from, y: from.y + lipsOn, lx: to.x, ly: to.y + lipsOn, lz: to.z} }
      // in his flat a film is shot from inside the room, never from behind a wall (owner, 15.12.2026: "a wall that hides
      // everything"): at each cut the shot turns round him to the side with the most room, then the arm comes in to fit
      const hmF = level.hood?.home && roomAt(level.hood.home, film.hero.x, film.hero.z) ? level.hood.home : null
      if (hmF) { if (!flatWallList) flatWallList = flatWalls(hmF)
        // whoever (or whatever) the shot is ON is what the room is searched round: Dad in the doorway is Dad's picture and his radio
        // the radio's; it is him when the shot looks at him, or at nothing in the room
        if (film.cut) { const near = (a: {x: number; z: number}) => Math.hypot(a.x - c.lx, a.z - c.lz) < 0.75, who = near(hero.position) || !roomAt(hmF, c.lx, c.lz) ? null : film.cast.find(near)?.who ?? null
          filmOn = who ? {who} : film.lens === 'close' && !near(hero.position) && roomAt(hmF, c.lx, c.lz) ? {who: null} : null }
        const him = filmOn?.who ? film.cast.find(a => a.who === filmOn!.who) : null, on = him ? {x: him.x, z: him.z, who: him.who as string | null} : filmOn && !filmOn.who ? {x: c.lx, z: c.lz, who: null} : null
        const H = on ? tmp3.set(on.x, hero.position.y, on.z).clone() : hero.position, chestY = on && !on.who ? H.y + c.ly : H.y + (child && !on ? 0.9 : 1.3), turn = (x: number, z: number, a: number) => { const dx = x - H.x, dz = z - H.z, cs = Math.cos(a), sn = Math.sin(a); return {x: H.x + dx * cs - dz * sn, z: H.z + dx * sn + dz * cs} }
        // (a turn was given its place in the room with everybody in it: the lens stays where it was put, and looks where it was told: hood/turns.ts)
        const placed = film.id.startsWith('turn-')
        if (film.cut) { let best = 0, bestK = -1
          for (const a of placed ? [0] : [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.5, -2.5, Math.PI]) { const q = turn(c.x, c.z, a), k = armInFlat(hmF, {x: H.x, y: chestY, z: H.z}, {x: q.x, y: c.y, z: q.z}, flatWallList).k
            if (k > bestK + 0.08) { best = a; bestK = k } if (k >= 0.95) break }
          filmTurn = best }
        const q = turn(c.x, c.z, filmTurn), l = turn(c.lx, c.lz, filmTurn), A = armInFlat(hmF, {x: H.x, y: chestY, z: H.z}, {x: q.x, y: c.y, z: q.z}, flatWallList)
        // and it looks at HIM: in a room the picture is the boy, not the far side of a street that is not there
        const close = film.lens === 'close', ly = on && !on.who ? H.y + c.ly : H.y + (child && !on ? (close ? 1.05 : 0.85) : (close ? 1.5 : 1.25))
        c = {...c, x: A.x, y: Math.min(hmF.y + hmF.ceiling - 0.2, close ? Math.min(c.y, ly + 0.15) : c.y), z: A.z, ...(placed ? {lx: c.lx, ly: H.y + c.ly, lz: c.lz} : {lx: H.x + (l.x - H.x) * 0.04, ly, lz: H.z + (l.z - H.z) * 0.04})} }
      // (a film that grows out of the game: its lens sets off from the picture he was playing in)
      // (out of a talk whose last picture looked the other way it is a clean cut: the lens swung over a bare pavement to find him, 30.12.2026)
      const awayCut = talkK > 0.4 && film.cut && film.glide && (tmp3.set(0, 0, -1).applyQuaternion(prevQ).add(prevPos), opensBehind(prevPos, tmp3, c, {x: c.lx, z: c.lz}) || throughHim(prevPos, c, hero.position))
      // (he is taken up from another spot: from where the lens stood he was simply gone, and Ofir held the scarf out to nobody, 31.12.2026: that is a cut)
      const leaps = film.cut && leapt > 0.9
      filmCuts = awayCut || leaps || !film.glide
      if (film.cut && film.glide && !awayCut && !leaps && lensFam === 'street' && !hmF && Math.hypot(prevPos.x - hero.position.x, prevPos.z - hero.position.z) < 10 /* (from far away it is a cut) */) { camPos.copy(prevPos); { /* (it already looks as far as he stands: from there it turns round him, and he never leaves the picture) */ camLook.set(0, 0, -1).applyQuaternion(prevQ); const far = Math.max(1.6, Math.min(12, (hero.position.x - prevPos.x) * camLook.x + (hero.position.y + (child ? 0.9 : 1.3) - prevPos.y) * camLook.y + (hero.position.z - prevPos.z) * camLook.z)); camLook.multiplyScalar(far).add(prevPos) } cam.fov = prevFov }
      else if (film.cut) { filmCuts = true /* (from far away, or in his flat: a talk's lens never drifts over the first picture of it) */; camPos.set(c.x, c.y, c.z); camLook.set(c.lx, c.ly, c.lz); cam.fov = c.fov; troupe?.cut() }
      else { camPos.lerp(tmp.set(c.x, c.y, c.z), Math.min(1, dt * 6)); camLook.lerp(tmp3.set(c.lx, c.ly, c.lz), Math.min(1, dt * 6)); cam.fov += (c.fov - cam.fov) * Math.min(1, dt * 5) }
      cam.position.copy(camPos); offHome(cam.position, sim, film.cut ? Infinity : dt); cam.lookAt(camLook)
      // a live scene (triumph.ts) is lit like a conversation: a soft key from the lens's side, so faces in a street's shade are never grey
      { const live = LIVE_LIT.test(film.id), dk = day ? day.dark : night; talkLight.intensity = live ? (dk ? 6.5 : 5) * (1 + 0.3 * (film.glow ?? 0)) : 0; /* (in his flat the wall is a step behind him: the same light would stand on it as a white sun) */ rimLight.intensity = live ? ((dk ? 6 : 2) + 5 * (film.glow ?? 0)) * (hmF ? 0.25 : 1) : 0
        // (a mood cut: a little of the lens's light on his face, and his own match while it burns)
        const by = MOOD_LIT.test(film.id) && !film.street ? named.get(film.cast[0]?.who ?? '') : null, burns = by ? moodThing.fire.k : 0; talkLight.color.set('#ffcdb4')
        if (burns > 0) moodThing.shine(talkLight, camPos)
        else if (by) { talkLight.intensity = dk ? 2.4 : 1.6; talkLight.distance = 7; talkLight.position.set(by.position.x, by.position.y + 1.9, by.position.z).lerp(tmp.set(camPos.x, by.position.y + 1.9, camPos.z), 0.55) }
        if (live) { const hy = hero.position.y + (child ? 1.5 : 1.95); talkLight.position.set(film.hero.x, hy, film.hero.z).lerp(tmp.set(camPos.x, hy, camPos.z), 0.42); talkLight.distance = 7
          rimLight.position.set(film.hero.x - (camPos.x - film.hero.x) * 0.42, hy + 0.2, film.hero.z - (camPos.z - film.hero.z) * 0.42) } }
      // a single piece of his furniture between the lens and him is put away for the shot (as the chase does below)
      for (const o of seeThrough) o.visible = true
      seeThrough.length = 0
      if (hmF) { const hp = homeGroup ??= scene.getObjectByName('home') ?? null
        const sub = filmOn?.who ? film.cast.find(a => a.who === filmOn!.who) ?? film.hero : film.hero
        if (hp && !(filmOn && !filmOn.who)) { chest.set(sub.x, hero.position.y + (child && sub === film.hero ? 0.9 : 1.3), sub.z); rayDir.subVectors(chest, cam.position); const len = rayDir.length()
          if (len > 0.5) { rayCaster.set(cam.position, rayDir.divideScalar(len)); rayCaster.near = 0; rayCaster.far = len - 0.35
            for (const h of rayCaster.intersectObject(hp, true)) { const o = h.object as THREE.Mesh
              if (!o.isMesh || o.userData.role === 'cut' || !o.visible || (o as THREE.InstancedMesh).isInstancedMesh) continue
              if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
              const bb = o.geometry.boundingBox!, hgt = (bb.max.y - bb.min.y) * o.scale.y; if (hgt < 0.35 || hgt > 2.6) continue
              o.visible = false; seeThrough.push(o) }
            rayCaster.far = Infinity } } }
      if (pushIn) pushLens(pushIn, dt)
    } else if (af && arena) {
      // the act's framing: the lens glides there from wherever it was (nothing loads), then holds on the act
      // the last picture: whoever it is about has his whole face in it, over the card, whatever his height (project.ts → keepFace)
      let seen = af
      if (af.last) { const heads: Head3[] = [], floorY = arena.up(af), at = (p: THREE.Vector3) => ({...toLocal(af.anchor, p), y: p.y - floorY})
        for (const a of [{who: 'hero', face: af.hero.face}, ...af.cast]) { const f = a.who === 'hero' ? hero : named.get(a.who); if (!f?.visible || !humanPoint(f, 'crown', headP)) continue
          const crown = at(headP); if (!humanPoint(f, 'head', headP)) continue; headP.y -= 0.02
          const chin = at(headP); heads.push({crown, chin, he: a.who === 'hero', own: OWN_FACE.test(a.who), faces: Math.sin(-a.face) * (af.cam.at.u - chin.u) + Math.cos(a.face) * (af.cam.at.v - chin.v) > 0}) }
        const w = keepFace(af.cam, cam.aspect, heads); if (!faceBy) faceBy = w; else { const q = Math.min(1, dt * 2.5); faceBy = {dx: faceBy.dx + (w.dx - faceBy.dx) * q, dy: faceBy.dy + (w.dy - faceBy.dy) * q, k: faceBy.k + (w.k - faceBy.k) * q} }
        seen = {...af, cam: lensTurned(af.cam, cam.aspect, faceBy)} } else faceBy = null
      const c = arena.cam(seen), k = Math.min(1, dt * c.rate)
      // the end stands out past the city: cut to it, not flown to
      // (and a film's cut is a cut: the first picture after one is there at once)
      const shotNow = c.rate >= 500, turned = shotNow !== filmed, here = {pos: plainP(c.pos), look: plainP(c.look), fov: c.fov}
      // between the film and the lens he plays through nothing is cut: the one goes on into the other (entry.ts → swing)
      if (turned && !af.still && landT !== 0 && camPos.distanceToSquared(c.pos) < 2500) { landT = null; swingOf = {t: 0, from: {pos: {...plainP(camPos)}, look: {...plainP(camLook)}, fov: cam.fov}} }
      const cutTo = shotNow || filmed || leapt > 0.9 /* (he has been put in another spot for it: the lens is there with him, never left looking at where he was) */; filmed = shotNow
      if (landT !== null) { landT += af.hold?.on ? 0 : dt; if (landT >= WAY_IN.land) landT = null; else c.fov = landing(c.fov, landT) }
      if (swingOf && !af.hold?.on) { swingOf.t += dt; const v = swing(swingOf.from, here, plainP(hero.position), swingOf.t / WAY_IN.swing); camPos.set(v.pos.x, v.pos.y, v.pos.z); camLook.set(v.look.x, v.look.y, v.look.z); cam.fov = v.fov; wasFilm = shotNow; if (swingOf.t >= WAY_IN.swing) swingOf = null }
      else if (swingOf) { /* his place is still going up: the lens stays where it was */ }
      else if (cutTo || camPos.distanceToSquared(c.pos) > 2500) { /* between two shots of the act's film too: a look that has just come goes on there, and nobody changes his face while he is watched */ if (!cutTo || !wasFilm || camPos.distanceToSquared(c.pos) > 0.12 || camLook.distanceToSquared(c.look) > 0.2) troupe?.cut(); camPos.copy(c.pos); camLook.copy(c.look); cam.fov = c.fov; wasFilm = cutTo } else { wasFilm = false; camPos.lerp(c.pos, k); camLook.lerp(c.look, k); cam.fov += (c.fov - cam.fov) * k }
      if (Math.hypot(c.pos.x - sim.x, c.pos.z - sim.z) > 200) actFar = true
      cam.position.copy(camPos); cam.lookAt(camLook)
    } else if (pushIn) {
      pushLens(pushIn, dt)
    } else if (actFar) {
      // and cut back to him in the street
      actFar = false; camPos.set(sim.x + 0.4, 2, sim.z + 4); camLook.set(sim.x, 1.4, sim.z - 6); cam.position.copy(camPos); cam.lookAt(camLook); troupe?.cut()
    } else if (view.brief && realCity && level.place !== 'flat') {
      // the drone over his street (cinema/drone.ts): it hangs where the roofs let it see him, never inside a wall
      const hm = level.hood!.home, over = hm && roomAt(hm, sim.x, sim.z) ? hm.door : sim // (at home: over the street at his door)
      if (!hang || Math.hypot(hang.c.x - over.x, hang.c.z - over.z) > 3) { const c = {x: over.x, z: over.z}; hang = {c, h: hangOver(roofsNear(level.hood!.city!.district.buildings, c, 40), c)} }
      const v = hangAt(hang.h, hang.c, reduced ? 0 : t, groundAt(hang.c.x, hang.c.z))
      camPos.set(v.at.x, v.at.y, v.at.z); camLook.set(v.look.x, v.look.y, v.look.z); cam.position.copy(camPos); cam.lookAt(camLook)
      cam.fov += (50 - cam.fov) * Math.min(1, dt * 3)
    } else if (busRide && realCity && level.hood?.city?.district.bus) {
      // the drone over the bus: along the road, behind it and above it; it drops to the stop with the bus
      const v = overBus(busRide.line, busRide.cum, busRide.u, false, busRide.k ?? 0), first = !busSeen || Math.hypot(v.at.x - camPos.x, v.at.z - camPos.z) > 40 /* (the middle of a long way is cut: district/bus.ts → drive) */, e = first ? 1 : 1 - Math.exp(-4 * dt), eye = first ? 1 : 1 - Math.exp(-2.4 * dt); busSeen = true
      camPos.lerp(tmp.set(v.at.x, v.at.y, v.at.z), e); camLook.lerp(tmp.set(v.look.x, v.look.y, v.look.z), eye); cam.position.copy(camPos); cam.lookAt(camLook)
      cam.fov += (v.fov - cam.fov) * (first ? 1 : Math.min(1, dt * 3))
    } else if (view.brief) {
      // the briefing: a slow crane round the place, high, so you see where you are before you are in it
      const a = t * 0.12, R = level.place === 'flat' ? 15 : 22, cx = level.place === 'flat' ? (level.bounds.x0 + level.bounds.x1) / 2 : sim.x, cz = level.place === 'flat' ? (level.bounds.z0 + level.bounds.z1) / 2 : sim.z - 10
      camPos.set(cx + Math.sin(a) * R, level.place === 'flat' ? 17 : 14, cz + Math.cos(a) * R)
      cam.position.copy(camPos); camLook.set(cx, 0, cz); cam.lookAt(camLook)
      cam.fov += (50 - cam.fov) * Math.min(1, dt * 3)
    } else if (level.place === 'flat' && !heroCar) {
      // home: from above, the ceiling off, the way up the screen always the same (the stick never turns with him);
      // the intro comes down from the crane, the ending leans in on his face
      const k = view.ending ? Math.min(view.endT / 1.2, 1) : 0, e = k * k * (3 - 2 * k)
      const drop = Math.max(0, view.intro) / 2.4
      // the distance that shows about a room's width across the screen, a phone held upright or a monitor
      const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * cam.aspect), want = cam.aspect < 1 ? 6.4 : 12
      const dist = Math.min(22, Math.max(9, want / 2 / Math.tan(hf / 2))) * (1 - e * 0.45) + drop * drop * 12
      const high = dist * 0.86, back = dist * 0.5
      // close up: going through a drawer, the camera comes down low beside him and looks at his hands
      const sq = sim.searchI >= 0 ? level.searches[sim.searchI] : null
      closeK += ((sq ? 1 : 0) - closeK) * Math.min(1, dt * (sq ? 3.2 : 2.2))
      // the hands are where the place is: up on the wardrobe, at a coat on its hook, down in a drawer
      if (sq) closeAt.set(sq.x + Math.sin(sq.face) * 0.55, sq.kind === 'wardrobe' ? 1.25 : sq.kind === 'coat' ? 1.2 : sq.kind === 'bed' || sq.kind === 'shoes' || sq.kind === 'toybox' ? 0.45 : 0.75, sq.z + Math.cos(sq.face) * 0.55)
      // the boy is the subject and the place is what he is doing: aim between his chest and his hands, not at the furniture
      if (sq) closeAt.lerp(tmp3.set(sim.x, child ? 0.85 : 1.05, sim.z), 0.45)
      // beside him, a little behind, on the side the camera already is (the open side of the room): his face, his hands and the place in one frame
      // in FRONT of the place and to one side of him (about sixty degrees off its face): further round than that and the lens
      // ends up beside or behind the furniture he is going through — the armchair filled the screen. Of the two sides, the
      // one with open floor between the lens and his hands; then the one the camera is already on.
      let side = 0, cdist = 2.2, closeCap = 0.92
      if (sq) {
        // the lens stays in the room he is in, and nothing stands between it and his hands
        const room = level.rooms.find(r => sim.x >= r.rect.x0 && sim.x <= r.rect.x1 && sim.z >= r.rect.z0 && sim.z <= r.rect.z1)?.rect
        const ok = (a: number, d: number) => { const cx = sim.x + Math.sin(a) * d, cz = sim.z + Math.cos(a) * d
          if (room && (cx < room.x0 + 0.12 || cx > room.x1 - 0.12 || cz < room.z0 + 0.12 || cz > room.z1 - 0.12)) return false
          for (let k = 0; k <= 10; k++) { const x = cx + (closeAt.x - cx) * k / 10, z = cz + (closeAt.z - cz) * k / 10; for (const b of level.blocks) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return false }
          return true }
        const pref = Math.cos(sq.face + Math.PI * 0.33) >= Math.cos(sq.face - Math.PI * 0.33) ? 1 : -1
        let hit = false
        found: for (const d of [2.2, 1.8, 1.5, 1.15]) for (const f of [0.33, 0.2, 0.45, 0]) for (const sg of [pref, -pref]) { const a = sq.face + sg * f * Math.PI; if (ok(a, d)) { side = a; cdist = d; hit = true; break found } }
        // no clean lens in a room this small: stay half way down — a mid shot from above beats a wall of wardrobe doors
        if (!hit) { side = sq.face; cdist = 2.2; closeCap = 0.45 }
      }
      const near = tmp2.set(sim.x + Math.sin(side) * cdist, (child ? 1.45 : 1.7) + (sq?.kind === 'wardrobe' ? 0.75 : 0), sim.z + Math.cos(side) * cdist)
      camPos.lerp(tmp.set(sim.x + jx, high + jy, sim.z + back).lerp(near, closeK * closeCap), Math.min(1, dt * (view.intro > 0 ? 3 : 4.5)))
      cam.position.copy(camPos)
      camLook.lerp(tmp3.set(sim.x, 0.5 + e * 0.6, sim.z - (cam.aspect < 1 ? 1.4 : 0.6) * (1 - e)).lerp(closeAt, closeK), Math.min(1, dt * 6)); cam.lookAt(camLook)
      const fov = 50 + Math.min(sp, 6) * 0.8 - e * 6 - closeK * 8; cam.fov += (fov - cam.fov) * Math.min(dt * 4, 1)
    } else if (view.ending && !heroCar) {
      const k = Math.min(view.endT / 1.2, 1), e = k * k * (3 - 2 * k)
      camPos.lerp(tmp.set(sim.x + 0.6, child ? 1.2 : 1.55, sim.z - 2.4), Math.min(1, dt * (2 + e * 4)))
      cam.position.copy(camPos)
      camLook.lerp(tmp3.set(sim.x, view.outcome === 'slip' ? 1.0 : 1.4, sim.z), Math.min(1, dt * 5)); cam.lookAt(camLook)
      cam.fov += (42 - cam.fov) * Math.min(1, dt * 3)
    } else if (heroCar) {
      const target = tmp.set(sim.x * 0.6 + jx, 3.4 + jy, sim.z + 8.5)
      camPos.lerp(target, Math.min(dt * 5, 1)); cam.position.copy(camPos)
      camLook.lerp(tmp3.set(sim.x * 0.8, 1.2, sim.z - 14), Math.min(dt * 6, 1)); cam.lookAt(camLook)
      const fov = 58 + Math.min(sim.speed, 30) * 0.5; cam.fov += (fov - cam.fov) * Math.min(dt * 3, 1)
    } else {
      // ONE camera everywhere he walks (owner, 15.12.2026: "one camera, identical on every screen: the same picture, the same
      // movement, the same control"): the street's chase rig, the same distance, height, lens and lag in the street, the flat,
      // the school, the shops, the places and the ground. A room is not filmed by its own lens: its ceiling comes off and its
      // walls come down (the dressers' cut), and the same rig looks in over them. No corner lenses, no spring arm, no turn by
      // itself toward a thing, no clamps: the picture moves only because he does.
      const hmIn = level.hood?.home && roomAt(level.hood.home, sim.x, sim.z) ? level.hood.home : null
      const schIn = !hmIn && level.hood?.yard ? schoolRoomAt(level.hood.yard, sim.x, sim.z) : null
      const shopIn = !hmIn && !schIn && level.hood?.shops ? (['club', 'fanlife'] as const).find(id => inShop(level.hood!.shops![id], sim.x, sim.z)) ?? null : null
      const venIn = !hmIn && !schIn && !shopIn && level.hood?.venues ? Object.values(level.hood.venues).find(v => v && inVenue(v, sim.x, sim.z)) ?? null : null
      homeRoom = hmIn || schIn || shopIn || venIn ? 'in' : null; homeCorner = -1
      // through a door the lens comes in close behind him (a zoom-in over 0.8 s) and goes back out the same way
      inK += ((homeRoom ? 1 : 0) - inK) * Math.min(1, dt * 3.2); if (Math.abs(inK - (homeRoom ? 1 : 0)) < 0.002) inK = homeRoom ? 1 : 0
      // (at the wheel of the family car the same rig stands further back and higher: the car and the road ahead are the picture)
      // Real streets have arbitrary bearings. Frame the feet as well as the next
      // turn, and keep the silhouette near the centre in portrait orientation.
      const followCity = realCity && !famDriving && !busRide
      const pace = Math.min(7, sp)
      // (owner, 18.12.2026: "the angle comes from too high". The lens now stands at a man's shoulder, not over his head,
      // and looks along the street rather than down at the paving: about 5 degrees down instead of 13, so the facades,
      // the balconies and the sky are in the picture and the city reads at a person's height, like a street game)
      // Then the owner's own frame (18.12.2026, "this walking angle I like"): the boy in the middle of the picture, seen from
      // behind and a little above his head, about three metres back, the pavement running away to the horizon a third of
      // the way down the screen: about 8.5 degrees down, no shoulder offset
      const outside = {back: (child ? 3.0 : 3.4) + pace * 0.10, high: (child ? 1.95 : 2.25) + pace * 0.02,
        side: 0.08, ahead: 6.0, lookY: child ? 0.6 : 0.85, fov: 56 + pace * 0.75}
      const insideRig = {back: 2.65 + pace * 0.04, high: child ? 1.68 : 1.96,
        side: 0.13, ahead: 1.35, lookY: child ? 0.70 : 0.92, fov: 58 + pace * 0.45}
      const roomMix = inK * inK * (3 - 2 * inK)
      // the hall's corridor and the ways in under its end bank are low: the lens comes in at his shoulder, under their
      // ceiling, so the way ahead is the picture and not the lintel
      const upWay = level.hood?.stand && inTunnel(level.hood.stand, sim.x, sim.z) ? level.hood.stand : null, wayD = upWay ? upWay.wallZ - sim.z : -1
      wayK += (((level.hood?.hall && inHallWay(level.hood.hall, sim.x, sim.z)) || (upWay && wayD < 10.4) ? 1 : 0) - wayK) * Math.min(1, dt * 4)
      const wayRig = {back: 2.2 + pace * 0.03, high: child ? 1.42 : 1.72, side: 0.06, ahead: 3, lookY: child ? 1.02 : 1.36, fov: 60 + pace * 0.4}
      const rig0 = followCity ? mixRig(mixRig(outside, insideRig, roomMix), wayRig, wayK * wayK * (3 - 2 * wayK)) : mixRig(chaseRig(true, child, sp), roomRig(child, sp), roomMix)
      // the bus ride under a drone (owner, 19.12.2026): it rises off the stop, hangs high and behind over the line so the
      // way ahead and the next shelters read, and comes down to the stop he chose (droneK: 0 at the stops, 1 mid-ride)
      const dk = busRide?.k ?? 0
      const rig = famDriving || busRide ? {...rig0, back: rig0.back * (busRide ? 3.2 + 2.6 * dk : 2.3), high: rig0.high * (busRide ? 2.2 + 9 * dk : 1.7), ahead: busRide ? rig0.ahead + 14 * dk : rig0.ahead, fov: busRide ? rig0.fov + 6 * dk : rig0.fov} : rig0, back = rig.back, high = rig.high
      // (over the shoulder by as much as the screen is wide: on an upright phone the offset is narrower, so he is never at its edge)
      const side = rig.side * Math.min(1, cam.aspect)
      // the flat keeps its walls and its ceiling: he is IN a room (the lens is close enough to stay inside it, a short
      // arm against its walls); the school, the shops and the places are bigger rooms and keep their sunk walls
      cutAway(schIn ? (schIn === 'class' ? 'class' : 'corridor') : 'off')
      for (const k of ['club', 'fanlife'] as const) shopDress[k]?.cut(k === shopIn,false,cam.position,sim)
      thresholds?.lock(level.hood?.shut)
      for (const [k, dv] of Object.entries(venueDress)) { dv?.named(!level.hood?.shut?.has(k)); dv?.cut(!!venIn && k === venIn.id,false,cam.position,sim); if (venIn && k === venIn.id) { dv?.outside(day ? day.dark : night); dv?.evening(0) } else dv?.evening(day ? Math.min(1, day.light.lit) : night ? 1 : 0) }
      thresholds?.update(sim.x, sim.z, hmIn ? 'home' : shopIn ? 'shop-' + shopIn : venIn ? 'venue-' + venIn.id : level.hood?.hall && inHall(level.hood.hall, sim.x, sim.z) ? 'hall' : null, day ? day.light.lit : night ? 1 : 0.2, dt, cam.position)
      const roomFrames = Math.min(6, Math.max(0, dtReal * 60))
      if (shopIn || venIn) roomLight.color.lerp(roomTone.set(roomTones[shopIn || venIn!.id] ?? '#fff1dc'),1 - Math.pow(.87, roomFrames))
      if (shopIn) { const pl = level.hood!.shops![shopIn]; lightRoom(sim.x, sim.z, pl.y + pl.ceiling - 0.4, roomFrames) } else if (venIn) lightRoom(sim.x, sim.z, venIn.y + venIn.ceiling - 0.4, roomFrames); else roomLight.intensity *= Math.pow(.85, roomFrames)
      const floorY = hero.position.y
      clipTop.constant = 1e6
      // behind the way the LENS looks, over his right shoulder: the lens follows his walk lazily and comes round in one
      // move when he walks at it (steer.ts); his own turning on the spot never swings the picture. (−fz, fx) is its right hand
      // On the main street the picture is the STREET: the lens looks up it or down it, never square at a facade. A walk
      // across the road is a walk across the picture; only a walk along the street (within sixty degrees) turns the lens.
      let mv: number | null = sp > 0.7 ? heading : null
      if (!realCity && mv !== null && level.hood && Math.abs(sim.x) <= level.walk && !level.crossings.some(c => Math.abs(sim.z - c) < 8) && !(level.hood.stand && sim.z < level.hood.stand.wallZ)) {
        const up = Math.abs(Math.atan2(Math.sin(mv - Math.PI), Math.cos(mv - Math.PI))), down = Math.abs(Math.atan2(Math.sin(mv), Math.cos(mv)))
        mv = up < 1.05 ? Math.PI : down < 1.05 ? 0 : null
        // (a lens left looking at a wall, coming out of a side street, turns up the street as soon as he stands in it)
        if (mv === null && lens) { const a = Math.abs(Math.atan2(Math.sin(lens.yaw - Math.PI), Math.cos(lens.yaw - Math.PI))); if (a > 0.5 && a < Math.PI - 0.5) mv = a < Math.PI / 2 ? Math.PI : 0 }
      }
      // on the way in to the stand the picture is the way: up the stairs or down them, never square at a wall (his stick is read
      // against the picture, so a lens that turned with a side step walked him into the wall beside the stairs)
      if (upWay && mv !== null) mv = Math.cos(mv) < 0.25 ? Math.PI : 0
      // set down somewhere else (a door, a bus, a scene): the lens is behind him there, not where it last looked
      let setDown = false // (and it is there at once: gliding after him it crossed the houses between)
      if (lens && Math.hypot(sim.x - lensAt.x, sim.z - lensAt.z) > 6) { lens = {yaw: heading, at: 0}; freeYaw = null; setDown = true }
      // the opening lands behind his back (film.ts → landing): the street's lens takes over from there, never from where it looked before the film
      if (view.film?.street && view.film.id === 'opening' && lensFam === 'film') { lens = {yaw: sim.heading, at: 0}; freeYaw = null }
      // (and it is left alone for the first seconds he has the stick: nobody's ball turns it away from the open street)
      if (view.film?.street && view.film.id === 'opening') lookT = performance.now() / 1000
      lensAt.x = sim.x; lensAt.z = sim.z
      lens = lensYaw(lens ?? {yaw: Math.cos(heading) > 0.3 ? 0 : Math.PI, at: 0}, mv, dt)
      const lookAge = performance.now() / 1000 - lookT, userLook = lookAge < 4
      if (lookPend && view.cam !== 'eyes') { lens = {yaw: Math.atan2(Math.sin(lens.yaw + lookPend), Math.cos(lens.yaw + lookPend)), at: 0}; lookPend = 0 }
      // the tip eases back to level once he walks on and has not touched the view for a while
      if (lookAge > 2.5 && sp > 0.7) lookPitch *= Math.exp(-dt * 1.5)
      const unled = lens
      // somebody calls him: while the boy holds the ball out for him (and while it is on its way) and he is not walking
      // off down the street, the picture turns to the boy. An invitation outside the picture is an invitation nobody saw.
      { const bl = view.hood?.amb?.ball
        if (bl && lens && !userLook && mv === null && (bl.state === 'offer' || bl.state === 'pass' || bl.state === 'yours') && Math.hypot(bl.homeX - sim.x, bl.z0 - sim.z) < 10) {
          const to = Math.atan2(bl.homeX - sim.x, bl.z0 - sim.z), off = Math.atan2(Math.sin(to - lens.yaw), Math.cos(to - lens.yaw))
          lens = {yaw: lens.yaw + off * Math.min(1, dt * 2.6), at: 0} } }
      // on the walkway, standing, the picture settles on the match: the lens comes round to face the pitch, slowly
      { const sw = level.hood?.stand
        if (sw && lens && !userLook && sp < 0.7 && sim.x >= sw.terrace.x0 && sim.x <= sw.terrace.x1 && sim.z >= sw.terrace.z0 - sw.terrace.rows * sw.terrace.depth && sim.z <= sw.walkway.z1) { const off = Math.atan2(Math.sin(Math.PI - lens.yaw), Math.cos(Math.PI - lens.yaw)); lens = {yaw: lens.yaw + off * Math.min(1, dt * 1.2), at: 0} } }
      const led = lens !== unled // a call or the match turns the picture already: nothing else pulls at it
      // in a narrow room the lens slides round him to the nearest angle with room behind it (a hall, a corner), slowly,
      // the way a lens finds its place in a corridor; it never turns toward a thing, only away from a wall
      if (hmIn && lens && !userLook) { if (!flatWallList) flatWallList = flatWalls(hmIn)
        const chestY = hero.position.y + (child ? 0.9 : 1.3), armAt = (yw: number) => { const f2 = Math.sin(yw), z2 = Math.cos(yw); return armInFlat(hmIn, {x: sim.x, y: chestY, z: sim.z}, {x: sim.x - f2 * rig.back, y: chestY, z: sim.z - z2 * rig.back}, flatWallList!).k }
        if (armAt(lens.yaw) < 0.7) { let best = lens.yaw, bk = armAt(lens.yaw)
          for (const d of [0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.45, -2.45, Math.PI]) { const k2 = armAt(lens.yaw + d); if (k2 > bk + 0.15) { bk = k2; best = lens.yaw + d } if (bk > 0.85) break }
          if (best !== lens.yaw) lens = {yaw: lens.yaw + Math.atan2(Math.sin(best - lens.yaw), Math.cos(best - lens.yaw)) * Math.min(1, dt * 2.2), at: 0} } }
      const fx = Math.sin(lens.yaw), fz = Math.cos(lens.yaw)
      const drop = Math.max(0, view.intro) / 2.4
      const target = tmp.set(sim.x - fx * (back + drop * 6) - fz * side + jx, floorY + Math.max(child ? 0.55 : 0.8, high - lookPitch * 0.9) + jy + breath + drop * drop * 10, sim.z - fz * (back + drop * 6) + fx * side)
      // the first street step after a film: the rig stands at once in its own place, so the handover below knows where it is going
      const handed = lensFam === 'film'
      camPos.lerp(target, handed || setDown ? 1 : followCity ? 1 - Math.exp(-7 * dt) : Math.min(dt * 3.5, 1))
      // the lens never goes into a facade: on the main street it stays inside the pavements (a crossing lets it out)
      if (!realCity && !homeRoom && dusk && level.hood && Math.abs(sim.x) <= level.walk && !level.crossings.some(c => Math.abs(camPos.z - c) < 8)) camPos.x = THREE.MathUtils.clamp(camPos.x, -(level.walk - 0.8), level.walk - 0.8)
      // a lamp post is never between the lens and the boy: if one stands on that line (they are every 16 m along the
      // kerb, look/dusk.ts), the lens slides round it toward the open road, eased so it is a drift and not a jump
      let want = 0
      if (!realCity && dusk && level.hood) for (const sd of [-1, 1]) {
        const px = sd * (level.half + 1.2), base = level.bounds.z1 + 4 + (sd > 0 ? 8 : 0), pz = base - Math.round((base - (camPos.z + sim.z) / 2) / 16) * 16
        const vx = sim.x - camPos.x, vz = sim.z - camPos.z, v2 = vx * vx + vz * vz || 1, u = ((px - camPos.x) * vx + (pz - camPos.z) * vz) / v2
        if (u > 0.04 && u < 0.97) { const ox = px - (camPos.x + vx * u), oz = pz - (camPos.z + vz * u), d = Math.hypot(ox, oz); if (d < 0.55) want = (ox >= 0 ? -1 : 1) * (0.65 - d) / Math.max(0.25, 1 - u) }
      }
      poleDodge += (Math.max(-2.2, Math.min(2.2, want)) - poleDodge) * Math.min(1, dt * 4)
      cam.position.copy(camPos); cam.position.x += poleDodge
      // the flat's short arm: against its walls the lens comes in along its own line (fast in, slow out) and stays under its ceiling
      if (hmIn) { if (!flatWallList) flatWallList = flatWalls(hmIn)
        const A = armInFlat(hmIn, chest.set(sim.x, hero.position.y + (child ? 0.9 : 1.3), sim.z), cam.position, flatWallList)
        // (in at once: a lens still on its way in stood in the wall, and the street was in the picture; out it eases)
        armK = A.k < armK ? A.k : armK + (A.k - armK) * Math.min(1, dt * 3)
        // (the closer the wall brings it, the higher it rises: over his shoulder, then over his head, as a lens does in a corridor)
        cam.position.set(chest.x + (cam.position.x - chest.x) * armK, Math.min(hmIn.y + hmIn.ceiling - 0.25, cam.position.y + (1 - armK) * 0.9), chest.z + (cam.position.z - chest.z) * armK) }
      else armK = 1
      // a wardrobe, a coat rack or a door between the lens and him in the flat is put away while it is in the way (the room is
      // his: the picture never loses him behind his own furniture), and back the moment it is not
      for (const o of seeThrough) o.visible = true
      seeThrough.length = 0; nearIn = 0
      if (hmIn) { const hp = homeGroup ??= scene.getObjectByName('home') ?? null
        if (hp) { chest.set(sim.x, hero.position.y + (child ? 0.9 : 1.3), sim.z); rayDir.subVectors(chest, cam.position); const len = rayDir.length()
          if (len > 0.5) { rayCaster.set(cam.position, rayDir.divideScalar(len)); rayCaster.near = 0; rayCaster.far = len - 0.35
            for (const h of rayCaster.intersectObject(hp, true)) { const o = h.object as THREE.Mesh
              if (!o.isMesh || o.userData.role === 'cut' || !o.visible) continue
              if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
              const bb = o.geometry.boundingBox!, hgt = (bb.max.y - bb.min.y) * o.scale.y; if (hgt < 0.35 || o.position.y < hmIn.y - 0.05 && hgt < 0.4) continue
              // a single piece is put away; a merged set (the room's furniture in one mesh) is cut by the near plane instead
              if (hgt <= 2.6 && !(o as THREE.InstancedMesh).isInstancedMesh) { o.visible = false; seeThrough.push(o) } else nearIn = Math.max(nearIn, Math.min(h.distance + 0.9, len - 0.6)) }
            rayCaster.far = Infinity } } }
      // nothing solid between the lens and him: a stall, a tree, a parked car, a wall. The lens comes in along its own
      // line to just this side of the thing (fast in, slow out) and lifts a little as it comes
      // (in the flat the arm above is the whole answer: the house's upper floors over its ceiling read as an awning over the
      // lens, and pulled it in a second time, onto the top of his head)
      if (hmIn) { pullWant = 1; pull = 1; freeYaw = null; offHome(cam.position, sim, dt) }
      else if (level.hood) {
        chest.set(sim.x, hero.position.y + (child ? 0.9 : 1.3), sim.z)
        occT += dt
        if (occT > 0.07) { occT = 0
          rayDir.subVectors(cam.position, chest); const len = rayDir.length()
          if (len > 1.2) { rayCaster.set(chest, rayDir.divideScalar(len)); rayCaster.near = pilotCity ? 0.08 : 0.35; rayCaster.far = len // (he may stand against the wall itself)
            gatherSolids()
            // (what the flat's cutaway took away blocks nothing; nor does the furniture of the room he is in: a room is seen
            // over its cut walls, and a fridge between the lens and him is a fridge in the picture, not a reason to move the lens)
            const H0 = level.hood, inRoom = (x: number, z: number) => !!homeRoom && !!H0 && ((H0.home && !!roomAt(H0.home, x, z)) || (H0.yard && !!schoolRoomAt(H0.yard, x, z)) || (H0.shops && (['club', 'fanlife'] as const).some(id => inShop(H0.shops![id], x, z))) || (H0.venues && Object.values(H0.venues).some(v => v && inVenue(v, x, z))))
            const kept = (h: THREE.Intersection) => (!pilotCity || (visibleBlocker(h.object))) && h.point.y <= clipTop.constant && !inRoom(h.point.x, h.point.z)
            const hit = rayCaster.intersectObjects(occluders!, false).find(kept)
            // a post or a bicycle is not a wall: the lens comes in only for a thing wide enough to hide him (the same line
            // half a metre to the side is blocked too). Thin things near the lens are cut by its near plane instead.
            let wide = false
            if (pilotCity && hit && (hit.object.name === 'district-buildings' || hit.object.name.startsWith('front:') || hit.object.name === 'envelope' /* the hall's own walls: met at a slant they are walls too */ || hit.object.userData.dayWall)) wide=true
            else if (hit) { const ox = -rayDir.z * 0.5, oz = rayDir.x * 0.5; wide = [-1, 1].every(sd => { rayFrom.set(chest.x + ox * sd, chest.y, chest.z + oz * sd); rayCaster.set(rayFrom, rayDir); return rayCaster.intersectObjects(occluders!, false).some(h => Math.abs(h.distance - hit.distance) < 1.2 && kept(h)) }) }
            // (and at the corner of a stall one of the two sides is open air, and the lens stood inside the kiosk with its counter across the picture, 30.12.2026: a lens that would stand in the thing itself comes in)
            if (pilotCity && hit && !wide && !openGround(level, cam.position.x, cam.position.z)) wide = true
            rayCaster.near = 0
            pullWant = hit && wide ? Math.max(pilotCity ? .48 : 2.4, hit.distance - (pilotCity ? .62 : .4)) / len : 1 /* (a window's bars and its shutters stand out of the wall) */
            if (pilotCity && hit && wide) pull = Math.min(pull,pullWant)
            // (over a stall's counter nothing stands between the two of them, and the counter lay across half the picture, 31.12.2026: with a thing right under it the lens comes in to where the ground is open)
            if (pilotCity && !hit && !openGround(level, cam.position.x, cam.position.z)) { rayFrom.copy(cam.position); rayCaster.set(rayFrom, down3); rayCaster.near = 0; rayCaster.far = 1
              if (rayCaster.intersectObjects(occluders!, false).some(kept)) { let q = 0.9; while (q > 0.4 && !openGround(level, chest.x + (cam.position.x - chest.x) * q, chest.z + (cam.position.z - chest.z) * q)) q -= 0.1; pullWant = q; pull = Math.min(pull, q) } }
            // a balcony slab or an awning over the lens: the underside would fill the picture, so the lens comes forward out from under it
            rayFrom.copy(cam.position); rayFrom.x += poleDodge; rayCaster.set(rayFrom, up3); rayCaster.near = 0; rayCaster.far = 2.4
            under = rayCaster.intersectObjects(occluders!, false).some(kept); if (under) pullWant = Math.min(pullWant, 0.5)
            // he stands with his back to a wall and the lens is pressed to his head: it looks for the nearest side with street
            // behind it, and comes round there slowly. Never while he walks or while the player turns the picture himself
            if (pilotCity && !homeRoom && !upWay && !led && sp < 0.3 && !userLook && lookAge > 0.8 && lens) {
              const occNow = performance.now() / 1000, armAt = (d: number) => { rayDir.set(-Math.sin(lens!.yaw + d) * back, high - chest.y + floorY, -Math.cos(lens!.yaw + d) * back); const l = rayDir.length()
                rayCaster.set(chest, rayDir.divideScalar(l)); rayCaster.near = 0.08; rayCaster.far = l; const h = rayCaster.intersectObjects(occluders!, false).find(kept); rayCaster.near = 0; return h ? h.distance / l : 1 }
              if (pull < 0.6 && freeYaw === null && occNow - freeAsk > 0.5) { freeAsk = occNow; for (const d of [0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6]) if (armAt(d) > 0.85) { freeYaw = lens.yaw + d; break } }
            } else freeYaw = null
            rayCaster.far = Infinity } }
        if (freeYaw !== null && lens) { const left = Math.atan2(Math.sin(freeYaw - lens.yaw), Math.cos(freeYaw - lens.yaw)); if (Math.abs(left) < 0.03 || sp >= 0.3 || userLook || led) freeYaw = null; else lens = {...lens, yaw: lens.yaw + left * Math.min(1, dt * 2.2)} }
        // (on the way in to the stand the lens is kept inside it by its own numbers, below: a beam overhead never pulls it onto his neck)
        { const st = level.hood.stand, c = st ? st.wallZ - cam.position.z : -1; if (st && ((upWay && wayD > 0.5) || (c > 0 && c < 11.6 && Math.abs(cam.position.x) < 3))) pullWant = 1 }
        pull += (pullWant - pull) * (handed ? 1 : pilotCity ? 1 - Math.exp(-dt * (pullWant < pull ? 20 : 2.8)) : Math.min(1, dt * (pullWant < pull ? 16 : 2.2)))
        if (pull < 0.995) { cam.position.lerpVectors(chest, cam.position, pull); cam.position.y += (1 - pull) * (under ? 0.2 : pilotCity ? .5 : 1.1) }
        // beside his own front the lens stays outside the wall: he stands a step from it, too near for the line above to meet it
        offHome(cam.position, sim, dt)
        { const most = level.hood.hall ? hallCornerLens(level.hood.hall, sim.x, sim.z) : null; if (most !== null && cam.position.x > most) cam.position.x = most }
      }
      const ahead = followCity ? rig.ahead * Math.min(1, pull) : rig.ahead
      const rigLook = new THREE.Vector3(sim.x + fx * ahead - fz * side * 0.4, floorY + rig.lookY + lookPitch * 3.2, sim.z + fz * ahead + fx * side * 0.4)
      // up the stairs the lens climbs behind him, low, under the soffit, and looks where the light is; coming down it looks down them
      let lensOut = 1 // how far the lens itself is out of the mouth: it rises over the heads only then, never through the soffit
      if (level.hood?.stand) { const st = level.hood.stand, c = st.wallZ - cam.position.z
        if (upWay) rigLook.y += (waySlope(wayD - fz * (ahead + 0.8)) - waySlope(wayD)) * 0.55
        if (c > -0.4 && c < 11.4 && Math.abs(cam.position.x) < 4) { lensOut = 0; cam.position.x = THREE.MathUtils.clamp(cam.position.x, -2.6, 2.6); cam.position.y = Math.max(waySlope(c) + 0.55, Math.min(wayCeiling(c) - 0.12, cam.position.y)) }
        else if (c >= 11.4 && Math.abs(cam.position.x) < 4) lensOut = Math.min(1, (c - 11.4) / 1.6) }
      // on the walkway at the top of the terrace the picture is the ground: the lens rises a little over the heads in front
      // and looks down the terrace to the pitch while he faces it (it still follows him; it only lifts its eye)
      { const sp0 = level.hood?.stand, onW = !!sp0 && sim.x >= sp0.terrace.x0 && sim.x <= sp0.terrace.x1 && sim.z >= sp0.terrace.z0 - sp0.terrace.rows * sp0.terrace.depth && sim.z <= sp0.walkway.z1
        standK += ((onW ? 1 : 0) - standK) * Math.min(1, dt * 2.5)
        // while the match is on and he stands still, the lens stands back and low: him, whoever is at his shoulder, the rows and the pitch in one picture
        watchK += ((onW && !!view.hood?.match && sp < 0.4 && !userLook ? 1 : 0) - watchK) * Math.min(1, dt * (onW ? 1.4 : 3))
        if (standK > 0.01 && sp0) { const toPitch = Math.max(0, -fz) // facing the pitch (−z): how much
          const e = standK * toPitch, py = sp0.pitch.y + 1.5, far = sim.z - (sp0.walkway.z0 - sp0.pitch.z1) - 12
          const wk = watchK * e * lensOut, lift = STAND_CAMERA[o.standView?.() ?? 'family']
          rigLook.lerp(tmp2.set(sim.x + fx * 14, py - 1.7 * wk, far), e * 0.85); cam.position.y += e * lensOut * (lift + (lift * 0.26 - lift) * wk)
          cam.position.z = Math.min(sp0.walkway.z1 - 0.4, cam.position.z + 1.3 * wk)
          // (and a little to the side of whoever stands with him, so the picture is of the two of them)
          let mate: number | null = null, md = 3.4
          for (const q of level.hood!.people) { const d = q.gone ? 9 : Math.hypot(q.x - sim.x, q.z - sim.z); if (d < md) { md = d; mate = q.x } }
          watchX += ((mate === null ? 0 : THREE.MathUtils.clamp((mate - sim.x) * 0.62, -1.3, 1.3)) - watchX) * Math.min(1, dt * 1.5)
          cam.position.x += watchX * wk; rigLook.x += watchX * wk } }
      // (with the arm well in, the lens looks at him, not past him: his head and shoulders stay in the picture)
      if (hmIn && armK < 0.999) { const kk = THREE.MathUtils.clamp((armK - 0.6) / 0.4, 0, 1), my = hero.position.y + (child ? 1.05 : 1.52) + 0.12; rigLook.set(sim.x + (rigLook.x - sim.x) * kk, my + (rigLook.y - my) * kk, sim.z + (rigLook.z - sim.z) * kk) }
      camLook.lerp(rigLook, handed || setDown ? 1 : followCity ? 1 - Math.exp(-11 * dt) : Math.min(dt * 6, 1)); cam.lookAt(camLook)
      const fov = view.intro > 0 ? 48 + Math.min(sp, 10) * 1.2 : rig.fov + (sim.ride || sim.sprinting ? Math.min(sp, 9) * 0.4 : 0); cam.fov += (fov - cam.fov) * (handed ? 1 : Math.min(dt * 4, 1))
      // THROUGH HIS EYES (hood/eyes.ts): the same rooms, the same doors, the lens in his own head. The street's lens stays behind
      // the look, so coming out of his eyes the picture is already where he was looking
      if (view.cam === 'eyes') {
        if (!eyes.on) eyes.open(lensFam === 'film' || lensFam === '' ? heading : lens?.yaw ?? heading)
        eyes.step(dtReal, view.side ?? 0, sp, sim.sprinting, reduced); eyes.lens(cam, eyeAt())
        if (hmIn) { const q = offWalls(hmIn, cam.position, sim, undefined, flatWallList ??= flatWalls(hmIn)); cam.position.x = q.x; cam.position.z = q.z }
        lens = {yaw: eyes.yaw, at: 0}; lookPitch = 0; camLook.copy(rigLook)
      } else eyes.close()
    }
    // ONE camera (owner, 6.12.2026: "one consistent camera in every space, no jumpy changes"): a change of lens family
    // (the street's chase, the one lens indoors, a mission's corner) is an eased move from where the lens was, lifted a
    // little over the wall it crosses, never a cut. Films and talks keep their own frames; the way into his eyes and out of them is a short move of its own (hood/eyes.ts).
    { const fam = (view.film && !view.film.street) || view.ending ? 'film' : view.cam !== 'chase' ? 'eyes' : 'street' // (one rig: a door is no change of lens)
      if (fam !== lensFam) { const ease = lensFam !== '' && fam !== 'film' && lensFam !== 'film'
        blendEyes = fam === 'eyes' || lensFam === 'eyes'; blendT = ease ? 0 : 1e9; if (ease) { blendPos.copy(prevPos); blendQ.copy(prevQ); blendFov = prevFov } blendDoor = false
        // a film that ends in the street hands the lens over as a move (owner, 25.12.2026: "as if you watch a film that has to go on in the game")
        orbT = lensFam === 'film' && fam === 'street' && !reduced && !!level.hood ? -1 : 1e9; if (orbT < 0) { orbPos.copy(prevPos); orbFov = prevFov; orbLook.set(0, 0, -1).applyQuaternion(prevQ) }
        lensFam = fam }
      // (the street and the flat hand over in a longer glide with no hop: the hop lifted it into the facade over the door;
      // the facade itself is cut by the near plane while the lens passes it, below)
      const doorway = blendDoor, span = blendEyes ? (reduced ? 0.12 : OWN_EYES.move) : reduced ? 0.35 : doorway ? 1.0 : 0.7
      if (blendT < span) { blendT += dtReal; const u = Math.min(1, blendT / span), e = u * u * (3 - 2 * u)
        cam.position.lerpVectors(blendPos, cam.position, e); if (!doorway && !blendEyes) cam.position.y += Math.sin(Math.PI * u) * 0.6
        cam.quaternion.slerpQuaternions(blendQ, cam.quaternion, e); cam.fov = blendFov + (cam.fov - blendFov) * e }
      prevPos.copy(cam.position); prevQ.copy(cam.quaternion); prevFov = cam.fov
      // (his head leaves the picture as the lens comes into it, and is back before it has left)
      { const e = eyeAt(); eyesOff = (fam === 'eyes' || (blendEyes && blendT < span)) ? Math.hypot(cam.position.x - e.x, cam.position.y - e.y, cam.position.z - e.z) : 1e9; eyes.head(hero, eyesOff < OWN_EYES.head, SHADOW_LAYER) } }
    if (level.hood) {
      // THE HANDOVER: from the film's last picture the lens goes round him, at his own height, into the street's place behind
      // his back; he has the stick all the way. The side with a clear view of him is taken; with none, or from far off, it cuts.
      if (orbT < 1e8) { const hx = hero.position.x, hz = hero.position.z, hy = hero.position.y + (child ? 0.95 : 1.35)
        const r0 = Math.hypot(orbPos.x - hx, orbPos.z - hz), r1 = Math.hypot(cam.position.x - hx, cam.position.z - hz), a0 = Math.atan2(orbPos.x - hx, orbPos.z - hz), a1 = Math.atan2(cam.position.x - hx, cam.position.z - hz)
        if (orbT < 0) { orbT = 0; let da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); const y0 = orbPos.y, y1 = cam.position.y
          const clear = (d: number) => [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].every(u => { const a = a0 + d * u, rr = r0 + (r1 - r0) * u; const px = hx + Math.sin(a) * rr, pz = hz + Math.cos(a) * rr; return !blocked(hx, hy, hz, px, y0 + (y1 - y0) * u, pz) && !people.some(p => { const vx = hx - px, vz = hz - pz, q = Math.max(0, Math.min(0.8, ((p.x - px) * vx + (p.z - pz) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(p.x - px - vx * q, p.z - pz - vz * q) < 0.7 }) })
          if (r0 > (Math.abs(da) > 1 ? 6 : 14) || talkDir || view.arena || (orbLook.x * (hx - orbPos.x) + orbLook.z * (hz - orbPos.z)) / (r0 || 1) < 0.6 * Math.hypot(orbLook.x, orbLook.z)) orbT = 1e9; else if (!clear(da)) { da -= Math.sign(da || 1) * 2 * Math.PI; if (Math.abs(da) > 4.4 || !clear(da)) orbT = 1e9 }
          orbTurn = da; orbSpan = 0.75 + 0.3 * Math.abs(da) }
        steerTo = orbT < orbSpan ? a1 + Math.PI : null
        if (orbT < orbSpan) { orbT += dtReal; const u = Math.min(1, orbT / orbSpan), e = u * u * u * (u * (u * 6 - 15) + 10), a = a1 - orbTurn * (1 - e), rr = r0 + (r1 - r0) * e
          tmp3.set(0, 0, -1).applyQuaternion(cam.quaternion).multiplyScalar(r1 + 2).add(cam.position); tmp.copy(orbLook).multiplyScalar(r0).add(orbPos)
          // (the look stays on HIM most of the way round, and goes up the street only when the lens is behind his back)
          if (Math.abs(orbTurn) > 1) { const on = Math.min(1, u * 3), up = Math.max(0, (e - 0.6) / 0.4); tmp.lerp(tmp2.set(hx, hy - 0.1, hz), on * on * (3 - 2 * on)).lerp(tmp3, up * up * (3 - 2 * up)) } else tmp.lerp(tmp3, e)
          cam.position.set(hx + Math.sin(a) * rr, orbPos.y + (cam.position.y - orbPos.y) * e, hz + Math.cos(a) * rr); cam.lookAt(tmp); cam.fov = orbFov + (cam.fov - orbFov) * e } else orbT = 1e9 } else steerTo = null
      // A conversation is held, not watched from the kerb: over the boy's shoulder onto the face that speaks; for a line that
      // matters, round to the side so both of them are in the picture. The lens takes the side that has room (never a facade,
      // never the kiosk), eases in and out, and with reduced motion it cuts.
      const on = talkDir && talkFace && view.cam === 'chase' ? 1 : 0
      // (up in the stand it is a cut: on the way round the whole end comes into the picture at once, and the street is laid in the middle of the move)
      // (a scene that has jumped, from the street into the flat, opens on the face that speaks: on the way there the lens passed through the wall, blue sky and plaster, 30.12.2026)
      leapT = Math.max(0, leapT - dtReal)
      // (the talk's lens lets go over most of a second: over a film's first picture it was a flight across the table from the last face to it, however plainly that picture was cut to, 31.12.2026)
      if (view.film?.cut && filmCuts) talkK = 0
      // (and out of a film at a table the next word is a cut to who says it: the way there was a flight past the boy's ear, 31.12.2026)
      filmAgo = view.film ? 0 : filmAgo + dtReal; if (on && filmAgo < 1 && view.hood?.chair?.there) leapT = Math.max(leapT, 0.3)
      const talkWas = talkK
      talkK = reduced || (on === 1 && leapT > 0) || (on === 1 && (stood.get(hero)?.y ?? hero.position.y) > 0.5) || (window as unknown as {__talkStep?: object}).__talkStep /* a talk stepped by hand (the frames job) has no seconds to ease in */ ? on : talkK + (on - talkK) * Math.min(1, dtReal * (on ? 2.4 : 2.0))
      if (on && talkFace) {
        // (a line called from afar is never the reverse shot: the boy is not there to be looked at)
        /* (called over to the table he is on his way: the look is on the one who calls until he sits. The boy's own face was filmed from where he had stood, and it was a picture of the pavement, 31.12.2026) */ const onWay = !!view.hood?.chair && !view.hood.chair.there, farT = onWay || Math.hypot(talkFace.x - sim.x, talkFace.z - sim.z) > 3.2, shot = farT || (child && vt?.beat && (talkDir!.gesture === 'shoulder' || talkDir!.gesture === 'ruffle')) /* (a man's sleeve on its way to a small boy's shoulder goes over his mouth: that look is on the man, 30.12.2026) */ ? 'two' : vt?.beat ? talkDir!.shot ?? 'two' : talkLens?.on === 'hero' ? 'close' : 'two', medium = !farT && !vt?.beat, both = farT || view.hood?.chair /* (across a table the two are too far apart for one narrow picture: both faces were cut by its edges. Over his shoulder, and the thing comes to the lens, 31.12.2026) */ ? null : handPass.two, key = both ? 'pass:' + handPass.at : talkKey + shot + (farT ? ':far' : '') + (view.hood?.chair?.there ? ':sat' : '')
        // somebody calling to him from down the street (the first line of the game is Dad, eight metres off) is still a
        // close shot of the one who speaks: the lens stands where the boy WOULD stand for a talk, on the line between them
        const dR = Math.hypot(talkFace.x - sim.x, talkFace.z - sim.z) || 1, ax = (talkFace.x - sim.x) / dR, az = (talkFace.z - sim.z) / dR, px = az, pz = -ax
        const farTalk = dR > 3.2, hx = farTalk ? talkFace.x - ax * 1.25 : sim.x, hz = farTalk ? talkFace.z - az * 1.25 : sim.z
        // (his eyes are over the ground he stands on: up in the stand a talk with a boy was filmed from under the terrace, 28.12.2026)
        const under = stood.get(hero)?.y ?? hero.position.y, satAt = view.hood?.chair?.there && key !== shotKey && humanPoint(hero, 'eyes', headP) ? headP.y : null, hh = satAt ?? (view.hood?.chair?.there ? hhWas : (child ? 1.16 : 1.58) + (under > 0.5 ? under : 0)) /* (on a chair his eyes are where they are, and not where he would stand: the picture of his face was a picture of the street over his head, 31.12.2026) */, mx = (hx + talkFace.x) / 2, mz = (hz + talkFace.z) / 2
        hhWas = hh
        if (key !== shotKey) {
          shotKey = key; occluders = null
          talkFov = shot === 'close' ? 40 : 44
          const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(talkFov) / 2) * cam.aspect)
          const dist = Math.max(2.1, Math.min(4.0, 1.1 / (2 * Math.tan(hf / 2))))
          const hmT = level.hood.home && roomAt(level.hood.home, sim.x, sim.z) ? level.hood.home : null
          const free = (x: number, z: number) => {
            // a talk at home is filmed from inside the flat (round 4: never through its walls)
            if (hmT) { if (!roomAt(hmT, x, z) || x > hmT.wallX - 0.3 || !seesInFlat(hmT, x, z, talkFace!.x, talkFace!.z) || !seesInFlat(hmT, x, z, hx, hz)) return false }
            else if (!level.crossings.some(c => Math.abs(z - c) < level.half) && Math.abs(x) > level.walk - 0.9) return false
            // nothing across the speaker's face, the boy's head or the middle of the pair
            const cy = hh + 0.25
            if (blocked(x, cy, z, mx, (hh + talkFace!.y) / 2, mz) || blocked(x, cy, z, talkFace!.x, talkFace!.y, talkFace!.z) || blocked(x, cy, z, hx, hh, hz)) return false
            // and nothing solid right at the lens's sides (a stall or a box filling half the frame)
            for (const [ox, oz] of [[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]] as const) if (blocked(x + ox, cy, z + oz, talkFace!.x, talkFace!.y, talkFace!.z)) return false
            // (the line to the middle of the pair, and the line to the face that speaks: a post across either is a post in the picture)
            for (const [tx, tz] of [[mx, mz], [talkFace!.x, talkFace!.z]] as const) for (let k = 0; k <= 8; k++) { const qx = x + (tx - x) * k / 8, qz = z + (tz - z) * k / 8; for (const b of level.blocks) if (qx > b.x0 - 0.45 && qx < b.x1 + 0.45 && qz > b.z0 - 0.45 && qz < b.z1 + 0.45) return false
              // the dusk street's lamp posts (look/dusk.ts lays them every 16 m, the right side 8 m on): never a post across the lens
              if (dusk && Math.abs(Math.abs(qx) - (level.half + 1.2)) < 0.6) { const off = qx > 0 ? 8 : 0, r = ((level.bounds.z1 + 4 + off - qz) % 16 + 16) % 16; if (r < 0.7 || r > 15.3) return false } }
            return true }
          // two: over the boy's shoulder onto the face that speaks. close: the reverse — past the speaker's shoulder and hands onto the boy's own face
          const at = (sg: number, k: number) => shot === 'close' ? talkWant.set(talkFace!.x + ax * 0.55 * k + px * sg * 1.45 * k, talkFace!.y - 0.08, talkFace!.z + az * 0.55 * k + pz * sg * 1.45 * k) : talkWant.set(hx - ax * 1.95 * k + px * sg * (cam.aspect < 0.8 ? 1.05 : 0.72), hh + 0.2, hz - az * 1.95 * k + pz * sg * (cam.aspect < 0.8 ? 1.05 : 0.72))
          // the side with room: the street's side first
          const pref = Math.abs(mx + px) < Math.abs(mx - px) ? 1 : -1
          if (farT) {
            // called from down the street: a plain medium shot of the one who speaks, from the boy's side of him
            // (nearer than that he is between the lens and the man: it stands in front of him, on the side he does not walk by)
            const off = Math.max(1.3, Math.min(2.6, dR - 0.4)), side = (sg: number) => ({x: talkFace!.x - ax * off + px * sg * 0.6, z: talkFace!.z - az * off + pz * sg * 0.6}), seat = onWay ? level.hood.people.find(q => q.id === 'dad')?.seat : null, first = seat && throughHim(sim, acrossFrom(seat), side(pref), 0.5) ? -pref : pref
            for (const sg of [first, -first]) { const q = side(sg); talkWant.set(q.x, talkFace.y + 0.05, q.z); if (free(talkWant.x, talkWant.z)) break }
            talkAim.set(talkFace.x, talkFace.y - 0.14, talkFace.z); talkFov = cam.aspect < 0.8 ? 46 : 40
            talkPos.copy(talkWant); talkLook.copy(talkAim)
          } else {
          let hit = false
          // something passes from hand to hand: the lens stands beside the two of them, both faces and both hands in the picture
          if (both) {
            const d0 = PAIR.off
            pickP: for (const k of [1, 0.82, 0.66]) for (const an of [1.2, 1.45, 0.95]) for (const sg of [pref, -pref]) {
              const c0 = Math.cos(an), s0 = Math.sin(an), vx = mx - (ax * c0 - px * sg * s0) * d0 * k, vz = mz - (az * c0 - pz * sg * s0) * d0 * k, vy = hero.position.y + 1.05
              if (level.blocks.some(b => vx > b.x0 - 0.2 && vx < b.x1 + 0.2 && vz > b.z0 - 0.2 && vz < b.z1 + 0.2) || (hmT && (!roomAt(hmT, vx, vz) || vx > hmT.wallX - 0.3 || !seesInFlat(hmT, vx, vz, mx, mz)))) continue
              if (blocked(vx, vy, vz, talkFace.x, talkFace.y, talkFace.z) || blocked(vx, vy, vz, hx, hh, hz) || blocked(vx, vy, vz, mx, hh - 0.3, mz)) continue
              talkFov = Math.max(24, Math.min(72, THREE.MathUtils.radToDeg(2 * Math.atan((cam.aspect < 0.8 ? PAIR.tall : PAIR.wide) / 2 / (d0 * k))))); talkPos.set(vx - mx, vy, vz - mz); pairAt.copy(talkPos).y = 0; talkPos.x = vx; talkPos.z = vz; talkLook.set(mx, vy - 0.06, mz); hit = true; pairOn = true; break pickP }
            talkMed = false
          } else pairOn = false
          // a medium shot over the shoulder of the one who listens onto the face that speaks (or hears it). Head to
          // waist fills the height, the face stands in the upper third with the bubble over it; the boy's side of it is low, looking up.
          // The angle follows the distance the street leaves, so one face is always the same size
          if (medium && !hit) {
            // (he may still be on his way over: the lens is set for where he will stand, an arm's length off, and `talkLook` rides on his face)
            const near1 = Math.min(dR, child ? 1 : 0.92), goes = farTalk ? undefined : talkFace.goes /* (up from his chair he stands beside it, not on the line he sat on: his sleeve was the picture of the boy in the scarf, 30.12.2026) */, fx = goes?.x ?? hx + ax * near1, fz = goes?.z ?? hz + az * near1, gR = Math.hypot(fx - hx, fz - hz)
            const ux = gR > 0.3 ? (fx - hx) / gR : ax, uz = gR > 0.3 ? (fz - hz) / gR : az
            const his = shot === 'close', sx = his ? hx : fx, sy = his ? hh : talkFace.y, sz = his ? hz : fz, ex = his ? fx : hx, ez = his ? fz : hz, sgn = his ? 1 : -1
            const wide = cam.aspect >= 0.8, tall = (his && child ? MEDIUM.child : MEDIUM.adult) * (wide ? MEDIUM.wide : 1), man = his || !child ? 'adult' as const : 'child' as const, side = MEDIUM.side[man], back = MEDIUM.back[man], y = his ? sy + (child ? 0.2 : 0.04) : child ? hh + 0.1 : sy - 0.02
            // hard: inside something, through a wall of the flat, or something across his face. Soft: a post or a corner near the glass
            const near0 = (x: number, z: number, m: number) => level.blocks.some(b => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m)
            let best = Infinity
            const look = (x: number, z: number, cost: number) => {
              if (cost >= best || near0(x, z, 0.12) || (hmT && (!roomAt(hmT, x, z) || x > hmT.wallX - 0.3 || !seesInFlat(hmT, x, z, sx, sz)))) return
              if (blocked(sx, sy, sz, x, y, z) || blocked(x, y, z, sx, sy, sz)) return
              const c = cost + (near0(x, z, 0.45) ? 0.6 : 0)
              if (c < best) { best = c; talkWant.set(x, y, z); hit = true }
            }
            for (const [i, k] of [1, 0.8, 0.6].entries()) for (const sg of [pref, -pref]) look(ex + sgn * ux * back * k + uz * sg * side, ez + sgn * uz * back * k + -ux * sg * side, i * 0.3 + (sg === pref ? 0 : 0.1))
            // no room behind him: from the side of the face, half in front of it, nearer and nearer
            for (const [i, r] of [1.9, 1.4, 1].entries()) for (const sg of [pref, -pref]) look(sx + sgn * ux * r * 0.7 + uz * sg * r * 0.72, sz + sgn * uz * r * 0.7 + -ux * sg * r * 0.72, 1 + i * 0.3)
            if (hit) {
              const d = talkWant.distanceTo(tmp.set(sx, sy, sz))
              talkFov = Math.max(20, Math.min(70, THREE.MathUtils.radToDeg(2 * Math.atan(tall / 2 / d)))); talkAim.set(sx, sy + (wide ? -0.2 : 0.06), sz)
              talkPos.copy(talkWant); talkLook.copy(talkAim)
            }
            talkMed = hit
          }
          if (!hit) {
          // (an upright phone films the two side by side, in profile: over a shoulder, the boy's back fills a narrow frame and hides the face that speaks)
          if (!(cam.aspect < 0.8 && shot !== 'close')) pick: for (const k of [1, 0.8, 0.62]) for (const sg of [pref, -pref]) { at(sg, k); if (free(talkWant.x, talkWant.z)) { hit = true; break pick } }
          let sideOn = false
          if (!hit) {
            // no room behind either of them (he stands between the speaker and a wall): from the side, the street's side first
            sideOn = true
            for (const sg of [pref, -pref]) { talkWant.set(mx + px * sg * Math.max(2.6, dist * 0.8), hh + 0.4, mz + pz * sg * Math.max(2.6, dist * 0.8)); if (free(talkWant.x, talkWant.z)) { hit = true; break } }
            // still nothing: round the pair at three distances, the first clear lens wins
            if (!hit) ring: for (const r of [3.2, 2.4, 4.4]) for (let k = 0; k < 12; k++) { const an = k * Math.PI / 6; talkWant.set(mx + Math.cos(an) * r, hh + 0.4, mz + Math.sin(an) * r); if (free(talkWant.x, talkWant.z)) { hit = true; break ring } }
            // (in the flat never through a wall, whatever else is in the way: the nearest open floor the face can be seen from)
            if (!hit && hmT) flat: for (const r of [2.2, 1.7, 1.2, 0.9]) for (let k = 0; k < 16; k++) { const an = k * Math.PI / 8, x = talkFace.x + Math.cos(an) * r, z = talkFace.z + Math.sin(an) * r; if (x < hmT.wallX - 0.3 && Math.hypot(x - hx, z - hz) > 0.45 && seesInFlat(hmT, x, z, talkFace.x, talkFace.z) && !level.blocks.some(b => b.h > 1.2 && x > b.x0 - 0.2 && x < b.x1 + 0.2 && z > b.z0 - 0.2 && z < b.z1 + 0.2)) { talkWant.set(x, hh + 0.4, z); hit = true; break flat } }
            if (!hit) talkWant.set(mx - Math.sign(mx || 1) * 3.2, hh + 0.4, mz + 0.9)
          }
          // from the side the lens aims between them; an upright phone, or a line called from afar, leans it to the one who speaks
          if (sideOn) { const q = farT ? 1 : cam.aspect < 0.8 ? 0.8 : 0.5; talkAim.set(hx + (talkFace.x - hx) * q, (hh + talkFace.y) / 2 + (farT ? 0.15 : 0), hz + (talkFace.z - hz) * q); talkFov = farT ? 46 : 54 }
          else if (shot === 'close') talkAim.set(hx + ax * 0.22, hh - 0.1, hz + az * 0.22); else talkAim.set(hx + (talkFace.x - hx) * 0.82, talkFace.y * 0.72 + hh * 0.28, hz + (talkFace.z - hz) * 0.82)
          talkPos.copy(talkWant); talkLook.copy(talkAim)
          }
          }
        }
        // the first look of a talk that lies behind the lens is cut to: turned to, it swept the street and its passers while the first words were said to nobody (30.12.2026)
        if (on === 1 && talkWas < 0.3 /* (as it was before this frame: a slow one brought it past the mark at once, and it swung) */ && opensBehind(camPos, camLook, talkPos, talkLook)) talkK = 1
        // (two people never stand quite still: the picture of the pair rides on where they stand, softly)
        if (both && pairOn) { const q = Math.min(1, dtReal * 5); talkLook.x += (mx - talkLook.x) * q; talkLook.z += (mz - talkLook.z) * q; talkPos.x = talkLook.x + pairAt.x; talkPos.z = talkLook.z + pairAt.z }
        if (medium && talkMed) { const h0 = shot === 'close', q = Math.min(1, dtReal * 4); talkLook.lerp(tmp.set(h0 ? hx : talkFace.x, (h0 ? hh : talkFace.y) + (cam.aspect >= 0.8 ? -0.2 : 0.06), h0 ? hz : talkFace.z), q) }
        // (the boy's own face while the other speaks: a dark sleeve came into its corner as Dad opened his hands, 30.12.2026. Only when the lens is truly on the boy: where there was no room for that look it was on the man, and he was gone from his own picture)
        onBoy = shot === 'close' && !both && Math.hypot(talkLook.x - hx, talkLook.z - hz) < 0.45
        if (onBoy && talkK > 0.9) aloneFig = talkFace.fig ?? null
        // (over a table it stands higher and nearer the lens: an arm above the board it burned the wood and the seat of the chair white, 31.12.2026)
        { const sat = !!view.hood?.chair?.there, near1 = sat ? 0.85 : 0.45; talkLight.position.set(mx + (talkPos.x - mx) * near1, troupe ? talkFace.y + (sat ? 0.8 : 0.35) : 2.3, mz + (talkPos.z - mz) * near1) }
      }
      if (talkK > 0.002) {
        const e = talkK * talkK * (3 - 2 * talkK)
        cam.position.lerpVectors(camPos, talkPos, e); offHome(cam.position, sim); cam.lookAt(tmp.copy(camLook).lerp(talkLook, e)); cam.fov += (talkFov - cam.fov) * e
      }
      // a cry knocks the lens once: a little closer and back, never with reduced motion
      if ((vt?.punch ?? '') !== punchKey) { punchKey = vt?.punch ?? ''; if (punchKey && !reduced) punch = 1 }
      if (punch > 0.004) { cam.fov *= 1 - 0.045 * punch * talkK; cam.rotateZ(0.012 * punch * talkK * Math.sin(punch * 9)); punch *= Math.exp(-dtReal * 9) }
      const darkNow = day ? day.dark : night
      talkLight.intensity = talkK * (darkNow ? (troupe ? /* at 11 a club's red burned to orange on a night street (25.12.2026) */ 6.5 : 7) : 2)
      // somebody who has walked over stands an arm from it: as strong on a near face as on one a step and a half away, never burnt to white
      // (whoever the lens is on: on the boy's look up at his father it was measured to his father, and his own forehead was white, 30.12.2026)
      if (talkFace && troupe) nearLit = Math.min(1, (talkLight.position.distanceTo(onBoy ? tmp.set(sim.x, talkLook.y, sim.z) : tmp.set(talkFace.x, talkFace.y, talkFace.z)) / 1.6) ** 1.8)
      // (at home his own lamps are on over him: both together burned his forehead white as he looked up, 30.12.2026)
      talkLight.intensity *= nearLit * (indoors && darkNow ? 0.4 : 1)
      // the yard after dark: the lamp over the goal lights whoever keeps it (he stood there as a shape, 25.12.2026)
      talkLight.distance = 6
      if (af?.scene.k === 'kick' && darkNow) { const g = af.scene.posts?.[0]?.v ?? af.scene.wall?.v ?? 6, p = toWorld(af.anchor, {u: 0.7, v: g - 2.2}); talkLight.position.set(p.x, 3, p.z); talkLight.distance = 8; talkLight.intensity = 16 }
      // two behind a fogged window: the lamps of the road find their faces, and the one at home stays on them
      if (af?.scene.k === 'fogged') { const g = af.scene, p = toWorld(af.anchor, {u: 1.5, v: 1.0}), by = Math.abs(((g.road / 6.5) % 1) - 0.5) * 2; talkLight.position.set(p.x, arena!.up(af) + 1.85, p.z); talkLight.distance = 7; talkLight.intensity = g.home > 0 ? 7 + 3 * g.home : 5 + 3 * by * (1 - g.red) }
      // his mother's kitchen is lit: the lamp over the table is a lamp (it was a grey room with a drawing of one, 30.12.2026); late, with the fridge open, it is off and only a little comes in
      if (af?.scene.k === 'hush' && (af.scene.v === 'kitchen' || af.scene.v === 'scarf')) { const p = toWorld(af.anchor, {u: 0, v: 1.55}); talkLight.position.set(p.x, arena!.up(af) + 2.1, p.z); talkLight.distance = 9; talkLight.intensity = af.scene.v === 'kitchen' ? 15 : 5 }
      // faces in a conversation: a soft warm key from the lens's side and a cool rim from behind, so skin is never flat or grey
      if (troupe && talkFace) { const bx = talkFace.x - cam.position.x, bz = talkFace.z - cam.position.z, bl = Math.hypot(bx, bz) || 1; rimLight.position.set(talkFace.x + bx / bl * 1.1, talkFace.y + 0.55, talkFace.z + bz / bl * 1.1) }
      // it is a line round the back of his head: where he looks away from the lens it would stand in front of his face, and burn it and the wall beside him
      if (troupe && talkFace) { const lx = rimLight.position.x - talkFace.x, lz = rimLight.position.z - talkFace.z, gx = sim.x - talkFace.x, gz = sim.z - talkFace.z, c = (lx * gx + lz * gz) / (Math.hypot(lx, lz) * Math.hypot(gx, gz) || 1); backLit = 1 - 0.9 * THREE.MathUtils.smoothstep(c, -0.75, 0.1) }
      rimLight.intensity = troupe ? talkK * (darkNow ? 9 : 3) * backLit * (level.hood?.home && roomAt(level.hood.home, sim.x, sim.z) ? 0.25 : 1) : 0
      // standing still, the picture breathes with whoever is holding the camera
      if (!reduced && !view.brief) { const still = 1 - Math.min(1, sp / 1.5); cam.position.x += (Math.sin(t * 0.71) * 0.016 + Math.sin(t * 1.93) * 0.006) * still; cam.position.y += Math.sin(t * 0.87 + 1) * 0.012 * still; cam.rotateZ(Math.sin(t * 0.53) * 0.0028 * still) }
      // warmth: home is the warmest place on the street, a conversation warms the picture, and the scarf going on warms it most
      const hd = level.hood.door, homeK = Math.max(0, 1 - Math.hypot(sim.x - hd.x, sim.z - hd.z) / 26)
      beatK += ((beat && talkT > 0.8 && talkT < 5 ? 1 : 0) - beatK) * Math.min(1, dtReal * 1.6)
      warm += (Math.max(homeK * 0.32, talkK * 0.4, beatK) - warm) * Math.min(1, dtReal * 3)
      grade.uniforms.uWarm!.value = warm; grade.uniforms.uFocus!.value = realCity && !view.film && !view.hood?.talk ? 0 : Math.max(talkK * 0.75 * (1 - 0.85 * pairK), beatK)
      if (bloom) bloom.strength = (day?.bloomBase ?? bloomBase) + beatK * 0.4 + talkK * 0.08
    }
    if (shopping && !view.film) { shopping.tick(sim.x, sim.z); shopping.follow(hero, (hero.userData as FigureData).J?.wristR, child); if (shopping.lens(cam, hero, child, dtReal, reduced)) { shopLens = true } else shopLens = false } else shopLens = false
    if (portraitQA) aimPortrait(portraitQA)
    // THE LAST WORD ON WHERE THE LENS STANDS IN THE FLAT: whatever moved it here (the arm, a glide out of a film, the way out of his
    // eyes, a sway), it is on his side of every wall, or the street is seen from the kitchen (owner, 31.12.2026)
    { const hm = level.hood?.home
      if (hm && view.cam === 'chase' && !(view.film && !view.film.street) && !view.arena && !view.brief && !view.ending && !view.hood?.talk && !portraitQA && !shopLens && roomAt(hm, sim.x, sim.z)) {
        const A = armInFlat(hm, tmp3.set(sim.x, hero.position.y + (child ? 0.9 : 1.3), sim.z), cam.position, flatWallList ??= flatWalls(hm))
        if (A.k < 0.98) { cam.position.x = A.x; cam.position.z = A.z } } }
    // over his shoulder in the street, whatever stands within arm's reach of the lens (a post, a bike, an awning's edge) is not in the picture
    // an act has its own lens: the street's and the home's cuts would take him, the bus and the ball out of the picture
    // (a film that keeps the street's lens has the street's cuts too: its print of the street is the picture he plays in)
    { const ownLens = !!view.film && !view.film.street
      let near = portraitQA ? portraitNear : shopLens ? 0.08 : level.hood && ownLens ? view.film!.cam.near ?? 0.05 : level.hood && view.arena ? 0.3 : level.hood && view.cam === 'chase' && !view.hood?.talk && !view.brief ? (homeRoom !== null ? Math.max(0.45, nearIn) : wayK > 0.02 ? 0.25 /* the hall's ways in are 1.4 wide: a far near plane cut their walls open */ : 1.6) : 0.05
      // the flat's front wall between the lens and him (the hand-over at the door, a talk on the step): the near plane
      // stands just past the facade, so the lens films through it instead of filming its plaster
      const hmF = level.hood?.home
      if (hmF && !ownLens && !view.arena && !portraitQA && Math.abs(sim.z - hmF.door.z) < 8 && (sim.x < hmF.wallX) !== (cam.position.x < hmF.wallX)) { cam.getWorldDirection(viewDir)
        const t = (hmF.wallX - cam.position.x) / (Math.abs(viewDir.x) > 0.05 ? viewDir.x : NaN), toHim = Math.hypot(sim.x - cam.position.x, sim.z - cam.position.z)
        if (t > 0 && t + 0.15 < toHim - 0.5) near = Math.max(near, t + 0.15) }
      // ONE camera in the flat (owner, 15.12.2026): the lens stands where the street's rig puts it, often outside the home
      // block; everything between it and the flat (the block's own plaster, its balconies, the next wall) is cut by the near
      // plane, which stands where its line of sight enters the flat. Nothing in the flat is ever cut, nothing outside is moved.
      if (hmF && !ownLens && !view.arena && !portraitQA && view.cam === 'chase' && roomAt(hmF, sim.x, sim.z)) {
        const rs = Object.values(hmF.rooms), x0 = Math.min(...rs.map(r => r.x0)) - 0.2, x1 = Math.max(hmF.wallX, ...rs.map(r => r.x1)) + 0.2, z0 = Math.min(...rs.map(r => r.z0)) - 0.2, z1 = Math.max(...rs.map(r => r.z1)) + 0.2
        const px = cam.position.x, pz = cam.position.z
        if (px < x0 || px > x1 || pz < z0 || pz > z1) { cam.getWorldDirection(viewDir)
          // the slab method on the flat's footprint, along the view's ground direction, then back to a distance along the view
          const g = Math.hypot(viewDir.x, viewDir.z) || 1, dx = viewDir.x / g, dz = viewDir.z / g
          const tx0 = (x0 - px) / dx, tx1 = (x1 - px) / dx, tz0 = (z0 - pz) / dz, tz1 = (z1 - pz) / dz
          const tin = Math.max(Math.min(tx0, tx1), Math.min(tz0, tz1)), tout = Math.min(Math.max(tx0, tx1), Math.max(tz0, tz1))
          if (Number.isFinite(tin) && tin > 0 && tin < tout) near = Math.max(near, tin / g * 0.9) }
      }
      // In an alley the chase arm can be shorter than the normal 1.6 m near plane.
      if (pilotCity && !homeRoom && !ownLens && !view.arena && !portraitQA && view.cam==='chase' && pull<.995) {
        near=Math.min(near,Math.max(.06,Math.hypot(cam.position.x-sim.x,cam.position.z-sim.z)*.32))
      }
      // (a film hands over from an arm's length of him: until the lens is behind his back again nothing of him is cut. He was a
      // hollow shell for its first second, 30.12.2026)
      if (orbT < orbSpan && !ownLens && !view.arena && !portraitQA) near = Math.min(near, Math.max(0.06, Math.hypot(cam.position.x - hero.position.x, cam.position.z - hero.position.z) * 0.32))
      // (between his shoulder and his eyes the lens passes through the back of him: nothing of him is cut on the way)
      if (eyesOff < 1e8) near = THREE.MathUtils.clamp((eyesOff - 0.35) * 0.45, 0.05, 1.6)
      // no wall of the flat is ever cut open by it
      if (hmF && !ownLens && !portraitQA && !view.arena && cam.position.x < hmF.wallX && roomAt(hmF, cam.position.x, cam.position.z) && roomAt(hmF, sim.x, sim.z)) { cam.getWorldDirection(viewDir)
        near = nearInFlat(hmF, cam.position, viewDir, Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect), near, flatWallList ??= flatWalls(hmF)) }
      if (cam.near !== near) cam.near = near }
    // a conversation on an upright phone: the picture rides up so the two faces sit in the top third, clear of the talk
    // panel that fills the foot of the screen (owner, 18.12.2026: Dad was hidden behind the boy's head and the panel)
    // walking the street on an upright phone it rides up a little too: his feet stand clear of the buttons under them
    // (a film that grows out of the game's picture takes the lift with it and lets it go on the way: nothing jumps as it opens, and a cut has none)
    { const own = !!view.film && !view.film.street, street = !own && view.cam === 'chase' && !view.arena && !view.brief && !view.ending && !portraitQA && !homeRoom ? 1 : 0; hudLift += (street - hudLift) * Math.min(1, dt * 3)
      if (own && view.film!.cut && !view.film!.glide) hudLift = filmLift = 0
      const talkLift = talkK * (0.22 - 0.17 * pairK /* two people from head to foot, and no panel under them: the tall one's head stays in */)
      filmLift = own ? filmLift * Math.exp(-dt * 3) : view.film ? 0 : talkLift
      const lift = cam.aspect < 0.8 ? Math.max(filmLift, hudLift * 0.07) : 0
      if (lift > 0.002) cam.setViewOffset(1000 * cam.aspect, 1000, 0, 1000 * lift, 1000 * cam.aspect, 1000)
      else if (cam.view?.enabled) cam.clearViewOffset() }
    if (shot && level.hood?.hall && placesDress) hallCamera(cam, level.hood.hall, shot)
    else cam.updateProjectionMatrix()
    matchToday = !!view.hood?.matchday
    if (outfits && !film && (wearAt += dtReal) > 0.4) { wearAt = 0; cam.getWorldDirection(viewDir); outfits.tick(f => { const x = f.position.x - cam.position.x, z = f.position.z - cam.position.z, d = Math.hypot(x, z); return !f.visible || d > 60 || d > 3 && (x * viewDir.x + z * viewDir.z) / d < 0.2 }) }
    { const th = film?.thing ?? null, by = th?.of === 'other' ? named.get(film!.cast[0]?.who ?? '') ?? hero : hero
      // (a thing's height is over the film's own ground too, as the hands' are; what lies or rolls on the street keeps the street's)
      const under = th?.at ? stood.get(hero)?.y ?? hero.position.y : 0, over = under > 0.5 ? under : under * Math.min(1, Math.max(0, ((th?.at?.y ?? 0) - 0.2) / 0.4))
      shown.place(over && th?.at ? {...th, at: {...th.at, y: th.at.y + over}} : th, (d, at) => humanGrip(by, d, at, hpN), cam.position, {photo: film?.photo, kit: (shirtProp.material as THREE.MeshBasicMaterial).map, name: view.hood?.got?.name, card: th?.id === 'packet' ? gotFace(view.hood?.got?.card) : null}, heroBody(heroAgeNow()).height); moodThing.place(film?.mood ?? null, (d, at, ax) => humanGrip(named.get(film!.cast[0]?.who ?? ''), d, at, ax), cam.position, (d, at, ax) => humanGrip(hero, d, at, ax)); auraAt(film?.glow ?? 0, hero.position.x, hero.position.y, hero.position.z, heroBody(heroAgeNow()).height, dt, !!film); if (film) gotFace(view.hood?.got?.card) }
    { const who = vt ? hoodDress?.figure(vt.who) : null; handPass.place((w, s, at) => humanGrip(w === 'hero' ? hero : who, s, at, hpN), (w, at) => !!humanPoint(w === 'hero' ? hero : who, 'eyes', at), cam.position) }
    // what he is to bring he brings: the last two things he picked up hang from his hands, one in each (30.12.2026: "you are carrying", and his hands were empty)
    if (view.hood?.carry && !view.film && !view.bare && !view.arena && hero.visible && !sim.ride) {
      const mine = level.pickups.flatMap((q, i) => sim.got[i] && q.step !== null && q.inside === undefined ? [i] : []).slice(-2)
      mine.forEach((i, n) => { const p = pickups[i]!; if (!humanGrip(hero, n ? 'l' : 'r', loadAt, loadAxis)) return
        if (!p.taken) { p.taken = true; p.item.position.set(0, 0, 0); p.item.rotation.set(0, 0, 0); p.item.scale.setScalar(1); p.box = new THREE.Box3().setFromObject(p.item).translate(loadOff.copy(p.item.getWorldPosition(loadOff)).negate()); const h = p.box.max.y - p.box.min.y; p.item.scale.setScalar(Math.min(1, 0.3 / Math.max(0.01, h), 0.34 / Math.max(0.01, p.box.max.x - p.box.min.x))) }
        const side = n ? 1 : -1, r = hero.rotation.y
        p.g.visible = true; p.glow.visible = false; if (p.shaft) p.shaft.visible = false
        p.g.position.set(loadAt.x + Math.cos(r) * 0.05 * side, loadAt.y - p.box!.max.y * p.item.scale.y + 0.02, loadAt.z - Math.sin(r) * 0.05 * side); p.item.rotation.y = r + Math.PI / 2 })
    }
    troupe?.update(cam.position, talkDir ? talkFace?.fig ?? null : /* whoever the lens goes into stays in the picture */ pushIn?.who ?? null, portraitQA || /* (in the car the lens sits between the two of them) */ view.arena?.scene.k === 'fogged' ? undefined : {reach: lensReach(cam.near), minRank: view.film ? 2 : 1, keep: view.film ? who => view.film!.cast.some(c => named.get(c.who) === who) : undefined}, cam)
    // whoever a cut has just brought into the picture has his body only now: put in the shot's pose before he is drawn
    if (cutPoses.length) { for (const f of cutPoses) f(); cutPoses.length = 0 }
    // where he got off, it waits on its stand until he is far from it
    if (bicycle) { bicycle.visible = parked && !view.film && !view.arena && Math.hypot(bicycle.position.x - cam.position.x, bicycle.position.z - cam.position.z) < 60; if (parked) bicycle.rotation.z += (-0.09 - bicycle.rotation.z) * Math.min(1, dt * 7) }
    hero.rotation.z = 0
    pets?.update({x: sim.x, z: sim.z, view: viewYaw(), matchday: !!view.hood?.matchday}, dt, sim.t, view.film ? {x: cam.position.x, z: cam.position.z, near: cam.near} : null)
    if (view.stroll) (stroll ??= dressStroll({scene, keep, lite, eye: cam, pose, groundAt, man: () => { const c = CAST_BOOK.find(q => q.id === 'yosef')!, k = c.look, f = bookFig('yosef', {tone: 0, hair: 0, top: 0, pants: 0, kit: false, cap: false, scarf: false, beard: true, size: 1, grey: false, hex: {skin: k.skin}}, c.off, 'wait'); scene.add(f); named.set('yosef', f); return f }})).update(view.stroll, sim, t, dt)
    streetLife?.update(streetT(sim), {x: cam.position.x, z: cam.position.z})
    { let dh = sim.heading - lastHeading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); lastHeading = sim.heading
      const want = sim.ride && dt > 0 ? Math.max(-0.32, Math.min(0.32, -(dh / dt) * sim.speed * 0.06)) : 0; lean += (want - lean) * Math.min(1, dt * 6) }
    if (scooter) scooter.visible=false
    if ((sim.ride || mountK > 0) && hero.visible && !famDriving && !busRide && !view.film && !view.arena && !talkDir && !view.ending) {
      const bike = sim.ride !== 'scooter', vehicle = bike ? (bicycle ??= wheels(false, skin.p)) : (scooter ??= wheels(true, skin.p))
      if (!vehicle.parent) scene.add(vehicle)
      vehicle.visible=true
      if (bike) parked = false
      vehicle.position.copy(hero.position); vehicle.position.y = stood.get(hero)?.y ?? 0
      if (bike) { vehicle.position.x = sim.x + bikeOff.x; vehicle.position.z = sim.z + bikeOff.z }
      vehicle.rotation.y=hero.rotation.y; vehicle.rotation.z = 0
      vehicle.scale.setScalar(bike ? bikeSize() : heroAgeNow() < 13 ? .78 : 1)
      ;(vehicle.userData.turn as ((c: number, d: number) => void) | undefined)?.(pedals.crank, pedals.rolled / vehicle.scale.x)
      // he sits on it by himself (human.ts rideBike); the two lean into a turn as one, the way a rider's weight takes it
      // (riding fast it rocks under him against his feet)
      if (bike) { hero.position.y = vehicle.position.y; vehicle.rotation.z = lean - Math.sin(pedals.crank) * 0.05 * fastK; hero.rotation.z = lean }
      if(sim.ride==='scooter') hero.position.y=(stood.get(hero)?.y ?? 0)+.15
    }
    if (famDriving || busRide) { hero.visible = false }
    speedFx += (((sim.sprinting || (heroCar && sim.speed > 20)) ? 1 : sp > 7 ? 0.8 : sp > 4 ? 0.35 : 0) * (reduced ? 0 : 1) - speedFx) * Math.min(dt * 4, 1)
    heart += ((tired && !view.ending ? 1 : 0) - heart) * Math.min(dt * 3, 1)
    flash = Math.max(0, flash - dt * 2.4)
    grade.uniforms.uHalo!.value = pilotCity && !lite && gov === 0 && fxTier === 0 && !reduced ? 1 : 0
    shatter.step(dt); shatter.show(view.film?.id !== 'turn-window' /* (the kick, told: nothing is broken yet) */); if (shatter.there && Math.hypot(shatter.there.x - sim.x, shatter.there.z - sim.z) > 70) shatter.clear()
    { // how far the lens swings while the shutter is open (half a 60th), in widths of the picture; a cut is not a swing
      const e = cam.matrixWorld.elements, yaw = Math.atan2(e[8]!, e[10]!), by = Math.atan2(Math.sin(yaw - panYaw), Math.cos(yaw - panYaw)); panYaw = yaw
      const rate = dt > 0 && Math.abs(by) < 0.25 && !view.film && !reduced ? by / dt : 0, wide = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect)
      pan += (THREE.MathUtils.clamp(rate / 120 / wide, -0.03, 0.03) - pan) * Math.min(1, dt * 14); grade.uniforms.uSwing!.value = Math.abs(pan) < 0.002 ? 0 : pan }
    grade.uniforms.uSpeed!.value = view.ending || view.film ? 0 : speedFx; grade.uniforms.uHeart!.value = reduced ? 0 : heart; grade.uniforms.uFlash!.value = flash * 0.5; grade.uniforms.uTime!.value = t; grade.uniforms.uClose!.value = Math.max(closeK, view.ending ? 1 : 0)
    // something arrived this frame (a look, a passer-by, a board): built off the camera before it is ever drawn
    if (warmOn && !warmBusy && addGen !== seenGen && warmGap <= 0) { seenGen = addGen; warmGap = 3; warmNew() } else if (warmGap > 0) warmGap--
    // the lens feels the hits (owner, 19.12.2026): trauma from a knock, the ground going up at a goal and a hard kick,
    // played as smooth noise (summed sines, never a random jitter), squared so small ones stay small; none with reduced motion
    if (sim.stagger > 0.45 && !shookAt) { trauma = Math.min(1, trauma + 0.55); shookAt = 1 } else if (sim.stagger <= 0) shookAt = 0
    if (roarK > 0.8) trauma = Math.max(trauma, 0.32)
    if (hero.userData.kickShake !== undefined && hero.userData.kickShake > 0) { trauma = Math.max(trauma, 0.22); hero.userData.kickShake = 0 }
    trauma = Math.max(0, trauma - dt * 1.4)
    const jolt = reduced || view.film ? 0 : trauma * trauma, shX = jolt * 0.11 * (Math.sin(t * 23.1) + Math.sin(t * 37.7 + 1.3) * 0.5), shY = jolt * 0.08 * (Math.sin(t * 29.3 + 2.1) + Math.sin(t * 41.9) * 0.5), shR = jolt * 0.02 * Math.sin(t * 19.7 + 0.7)
    if (jolt > 0.0005) { cam.position.x += shX; cam.position.y += shY; cam.rotation.z += shR }
    if (fxTier >= 3 && (++shadowTick & 3) === 0) renderer.shadowMap.needsUpdate = true
    // a phone leaves out what cannot be seen (look/phoneCull.ts): the flat but for what shows through its open door while
    // he is in the street, and the places' loose pieces far down the route
    if (lite) {
      const hmP = level.hood?.home
      if (hmP && homeObj && !flatPortal) flatPortal = homePortal(homeObj, {wallX: hmP.wallX, z0: hmP.door.z - 0.6, z1: hmP.door.z + 0.6, y0: hmP.y, y1: hmP.y + 2.3})
      flatPortal?.update(cam.position, !!view.film || !!(hmP && roomAt(hmP, sim.x, sim.z)), thresholds?.probe().home === 0)
      // every eighth frame, and at once when the lens jumps (a cut, a teleport, a chapter's start): never a frame drawn
      // with the last place's cuts
      if ((++farTick & 7) === 0 || farAt.distanceToSquared(cam.position) > 64) { looseFar.update(cam.position); farAt.copy(cam.position) }
    }
    detail?.update(cam.position) // (after the camera is set: a hard cut drew one frame with the last place's small things)
    if (districtDress?.things) districtDress.things.field.him = view.film || view.ending ? null : {x: sim.x, z: sim.z}
    districtDress?.view(cam); laneFleet?.update(cam)
    if (aiming) { laidAt.copy(cam.position); laidTurn.copy(cam.quaternion); laidOnce = true; return }
    // more for the first time than one frame may send (his first street, a new place, a cut across the town, a crane that lifts
    // over the roofs): laid in portions, and shown when it is whole (look/layIn.ts). The picture before it stays until then.
    // Pictures count as well as shapes, and a lens that glides is asked again and again, not only one that jumps (28.12.2026: the
    // turn of the day closed the page). Asked before cold.frame, which sends what the lens shows in that very frame
    if (picCap && warmOn && !warming && !resting) {
      const jump = !laidOnce || laidAt.distanceToSquared(cam.position) > 400 || laidTurn.angleTo(cam.quaternion) > 0.7
      laidOnce = true; laidAt.copy(cam.position); laidTurn.copy(cam.quaternion)
      let n = 0; if (cold && !warmBusy) for (const t of cold.due()) if (!uploaded.has(t)) n += stream.due(t)
      if (n <= BREATH && (jump || (view.film && (++laidTick & 7) === 0))) n += lay.owed()
      // (never twice in a row for a lens that only glides: what could not be laid is then drawn on first use, and he goes on)
      // (whoever has just come into the street brings all he wears: several together were 16.5 MB in the frame that first drew them)
      // (and their bodies: three who came round a corner at once were 15 MB of shapes in the one frame that first drew them, 29.12.2026)
      if (jump && n <= BREATH && gate && gate.owed() > 3) n = BREATH + 1 // (another place: its programs are built before it is shown)
      const body = troupe ? lay.bodies(troupe.roots(), BODIES) : 0, worn = crowdOwes() + (body > BODIES ? body : 0); n += worn
      // a cut, a film and an act wait for their picture. In his own street nothing stands still for what is new: it steps in when it is ready (stepOut, newcomers)
      if (n > BREATH && (jump || ((view.film || view.arena) && (worn > BREATH || performance.now() - laidEnd > 400)))) { if (view.film?.wait) view.film.wait.on = true; if (view.arena?.hold) view.arena.hold.on = true; void layNow(); return }
    }
    // a computer too: the cut out of the opening film handed over 50 MB in one frame (29.12.2026). The picture before it stays the few frames it takes
    if (!picCap && cold && warmOn && !warming && !resting) {
      const far = laidOnce ? laidAt.distanceToSquared(cam.position) : 0
      laidOnce = true; laidAt.copy(cam.position); laidTurn.copy(cam.quaternion)
      // (out of a film and into his own street: what the other place left on the card is given back first, it stayed there most of a minute)
      if (far > 14400 && !view.film) cold.tidy(performance.now() / 1000, 0, true)
      // whatever this very picture shows and the card does not hold, after a cut or as he walks: at the size it is seen, never whole on
      // first use (ten of them, 40 MB, went up inside the first picture of a talk)
      const due = lensOwes(); let n = 0; for (const t of due) n += whole(t)
      if (n > DESK_BREATH) { if (view.film?.wait) view.film.wait.on = true; if (view.arena?.hold) view.arena.hold.on = true; void sendCut(due); return }
      for (const t of due) sendSeen(t)
    }
    const quiet = picCap && warmOn && !warming && !resting && !view.film && !view.arena
    if (cold && warmOn && !warmBusy && !resting) { const wait = cold.frame(performance.now() / 1000, picCap && !warming ? {bytes: quiet ? PORTION.bytes : TOGETHER /* (a film too: what the lens showed right after a laying went up at once, however much it was. The night's film sent 17.8 MB so, 31.12.2026) */, of: t => (uploaded.has(t) ? 0 : stream.due(t))} : undefined); for (const o of mayWait(wait, troupe?.roots() ?? [])) stepOut(o) }
    if (warmOn && !resting) { const now = performance.now() / 1000; if (!cold && now > planAt) { planAt = now + 1; stream.plan(now) } stream.step(now) }
    if (gate && warmOn && !warming && !resting && performance.now() >= calmTill) gate.frame()
    if (quiet) newcomers(); else { cutPeople(); if (picCap && warmOn && troupe) for (const r of troupe.roots()) if (r.visible && r.parent) admitted.add(r) }
    if (aloneFig) { const f = aloneFig; aloneFig = null; f.traverse(stepOut); if (troupe) for (const r of troupe.roots()) if (r.parent === f) r.traverse(stepOut) }
    // between a film and the talk after it there is a frame that belongs to neither: the lens stood in the wall of the house, and Dad was gone from the room. The last picture stays until the next one is ready (seam.ts)
    if (seam.keep({film: !!view.film || !!view.arena, talk: !!vt, face: !!talkFace, dt: dtReal})) { /* the glass keeps what it shows */ } else {
      onCardTime.begin()
      if (picCap && warmOn && !warming && !resting) lastLook()
      { const a = performance.now(); composer.render(); const b = performance.now(); onCardTime.end(); drawMs += (b - a - drawMs) * 0.05; if (paceAt && b - paceAt < 20_000 && !document.hidden) paceMs += (b - paceAt - paceMs) * (paceMs ? 0.05 : 1); paceAt = b; if (updAt) cpuMs += (a - updAt - cpuMs) * 0.05 }
    }
    stepBack()
    if (quiet) { const at = performance.now(), gap = Math.round(at - late.last), n = renderer.info.programs?.length ?? 0; if (late.last && gap > 350 && gap < 20_000 && !document.hidden) { late.n++; if (gap > late.worst) { late.worst = gap; late.at = `${Math.round(cam.position.x)},${Math.round(cam.position.z)} draw ${Math.round(drawMs)} programs +${n - lateProgs}` } } late.last = at; lateProgs = n } else late.last = 0
    if (jolt > 0.0005) { cam.position.x -= shX; cam.position.y -= shY; cam.rotation.z -= shR }
    lastCalls = renderer.info.render.calls; lastTris = renderer.info.render.triangles
  }

  function resize(w: number, h: number) {
    viewW = w; viewH = h
    renderer.setSize(w, h, false)
    composer.setSize(w, h)
    duskDress?.resize(w, h)
    cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix()
    grade.uniforms.uAspect!.value = w / Math.max(1, h)
  }

  const pv = new THREE.Vector3()
  const steerYaw = (facing: number) => (lensFam === 'film' ? facing : steerTo === null ? viewYaw() : Math.atan2(Math.sin(steerTo), Math.cos(steerTo)))
  function viewYaw() { cam.getWorldDirection(viewDir); return Math.hypot(viewDir.x, viewDir.z) > 0.05 ? Math.atan2(viewDir.x, viewDir.z) : lens?.yaw ?? Math.PI }
  function project(x: number, y: number, z: number) {
    pv.set(x, y, z).project(cam)
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight
    return {x: (pv.x * 0.5 + 0.5) * w, y: (-pv.y * 0.5 + 0.5) * h, visible: pv.z < 1}
  }

  // the loom ground (surfaces.ts): laid on when it arrives, never waited for; textures are shared by every run, so not disposed here
  let gone = false
  // the road and the pavement wear the street's own PBR sets when they load (surfaces.ts → SCN), the loom tiles otherwise
  // Before the boot's warm (settle waits for them) they are laid on and compiled with everything else. One that comes later
  // (past the card's cap) has its textures uploaded and its program built on a hidden copy first, so the swap is a
  // change of picture and never a compile in the frame (owner's report, 21.12.2026: "the entry flickers")
  const groundIn = (name: SurfaceName, s2: NonNullable<Awaited<ReturnType<typeof loadSurface>>>, scn: boolean) => {
    // the two towns' street has its own ground already (look/cityKit.ts cityGround)
    const own = grounds[name].filter(m => !m.userData.cityGround); if (!own.length) return
    if (gone) return
    const lay = () => { if (gone) return; own.forEach(m => dressSurface(m, name, s2, wet, scn)); day?.again() }
    if (!warmOn) { lay(); return }
    for (const t of Object.values(s2)) if (t && (t as THREE.Texture).isTexture) upload(t as THREE.Texture)
    const mats = new Set<THREE.Material>(own), probe = new THREE.Group(), kinds = new Set<string>(), copies: THREE.Material[] = []
    scene.traverse(o => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined, im = (o as THREE.InstancedMesh).isInstancedMesh
      if (!m || Array.isArray(m) || !mats.has(m) || kinds.has(m.uuid + (im ? 'i' : 'm'))) return
      kinds.add(m.uuid + (im ? 'i' : 'm'))
      const c = (m as THREE.MeshStandardMaterial).clone(); dressSurface(c, name, s2, wet, scn); copies.push(c)
      probe.add(im ? new THREE.InstancedMesh((o as THREE.Mesh).geometry, c, 1) : new THREE.Mesh((o as THREE.Mesh).geometry, c))
    })
    probe.traverse(o => o.layers.disable(0)); probe.updateMatrixWorld(true)
    // lay first, drop the copies only after two frames: the real material must take the cached program (usedTimes 2)
    // before the copy releases it, or three destroys it and the swap compiles in the frame after all
    const frame = (f: () => void) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => f()) : setTimeout(f, 0))
    // the copies go only once every real ground material has taken its program (frames can skip the draw: a held
    // dialogue frame, a hidden tab), capped so a material that never draws doesn't keep them for ever
    const drop = () => { probe.children.forEach(c => (c as THREE.InstancedMesh).dispose?.()); copies.forEach(c => c.dispose()) }
    // "taken" = the real material now draws with one of the copies' programs; its old program doesn't count, it holds
    // that until its next draw
    const prog = (m: THREE.Material) => (renderer.properties.get(m) as {currentProgram?: unknown}).currentProgram
    let want = new Set<unknown>(), waitN = 0
    const took = () => own.every(m => want.has(prog(m)))
    const wait = () => { if (gone || took() || ++waitN > 600) drop(); else frame(wait) }
    void compileSafe(probe, cam, scene).finally(() => { want = new Set(copies.map(prog).filter(Boolean)); lay(); frame(wait) })
  }
  for (const name of Object.keys(grounds) as SurfaceName[]) if (grounds[name].length) arrivals.track('ground-' + name, (SCN[name] && level.hood ? loadScn(name, lite ? 512 : 1024) : Promise.resolve(null)).then(sc => sc ? {s2: sc, scn: true} : loadSurface(name).then(s2 => ({s2, scn: false}))).then(({s2, scn}) => { if (s2) groundIn(name, s2, scn) }))
  // the kiln models (props.ts) take the place of the drawn pickups and bins when they arrive; the sticker keeps its printed face
  void loadProps().then(lib => {
    if (!lib || gone) return
    const mats = new Map<string, THREE.Material>(), paint2 = {p: skin.p, s: skin.s}
    pickups.forEach((p, i) => {
      const kind = level.pickups[i]?.kind, src = kind && kind !== 'sticker' ? lib.items.get(kind) : undefined
      if (!src) return
      p.item.clear(); p.item.add(propCopy(src, paint2, mats, keep, !lite))
    })
    if (lib.bin) bins.forEach(b => {
      const copy = propCopy(lib.bin!, paint2, mats, keep, !lite), lidSrc = copy.getObjectByName('binlid') ?? copy.children[0]
      if (!lidSrc) return
      b.g.children.filter(c => c !== b.wave).forEach(c => b.g.remove(c))
      const holder = new THREE.Group(); holder.position.y = 0.98
      lidSrc.removeFromParent(); lidSrc.position.y -= 0.98; holder.add(lidSrc)
      b.g.add(copy, holder); b.lid = holder
    })
  })

  const vp = new THREE.Vector3(), hp1 = new THREE.Vector3(), hp2 = new THREE.Vector3()
  function handsAt() {
    const out: {who: string; side: 'l' | 'r'; x: number; y: number; r: number}[] = []
    for (const [who, f] of [['hero', hero] as const, ...named]) if (f.visible) for (const side of ['l', 'r'] as const) {
      if (!humanGrip(f, side, hp1, hp2)) continue
      const at = project(hp1.x, hp1.y, hp1.z), d = hp1.distanceTo(cam.position)
      if (at.visible) out.push({who, side, x: at.x, y: at.y, r: 0.2 * renderer.domElement.clientHeight / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * Math.max(0.3, d))})
    }
    return out
  }
  /** the body of one of the cast book's people, where he stands or walks */
  function castFig(who: string) { const i = people.findIndex(q => q.cast?.id === who); return i < 0 ? null : extras[i] ?? null }
  function voiceAt(who: string) {
    // (not a voice: the place where a thing goes from hand to hand now, so no words are laid over it)
    if (who === 'hands') { const q = handPass.two; if (!q) return null; vp.set(q.x, q.y, q.z); const at = project(q.x, q.y, q.z)
      return at.visible ? {x: at.x, y: at.y, r: 0.2 * renderer.domElement.clientHeight / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * Math.max(0.3, vp.distanceTo(cam.position)))} : null }
    const f = who === 'hero' ? hero : hoodDress?.figure(who) ?? castFig(who); if (!f || !f.visible) return null
    if (!humanPoint(f, 'head', vp)) { const tall = (f.userData as {tall?: number}).tall ?? (f.scale.y || 1); f.getWorldPosition(vp); vp.y += who === 'hero' ? (child ? 1.1 : 1.5) : 1.5 * tall }
    const hm = level.hood?.home, hx = hero.position.x, hz = hero.position.z
    // another room, or the far end of the street: his voice comes from the edge of the picture, not from a point behind a wall
    if (who !== 'hero' && (Math.hypot(vp.x - hx, vp.z - hz) > 13 || (hm && !!roomAt(hm, vp.x, vp.z) !== !!roomAt(hm, hx, hz)))) return null
    const d = vp.distanceTo(cam.position), y = vp.y + 0.05, at = project(vp.x, y, vp.z)
    return at.visible ? {x: at.x, y: at.y, r: 0.135 * renderer.domElement.clientHeight / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * Math.max(0.3, d))} : null
  }
  /** over the head of one of the street's own people (he walks about: his body, not his mark) */
  function overHead(who: string) {
    // (somebody in the row in front of him in the stand: `row:<metres to his side>`, story/match-stand.ts)
    if (who.startsWith('row:')) { const sp = level.hood?.stand; return sp ? {x: hero.position.x + Number(who.slice(4)), y: hero.position.y + 1.45, z: sp.terrace.z0 - 0.9} : null }
    const f = hoodDress?.figure(who) ?? castFig(who); return f?.visible ? {x: f.position.x, y: f.position.y + ((f.userData as {tall?: number}).tall ?? (f.scale.y || 1)) * 1.95, z: f.position.z} : null }
  function captionAt(spot: string) { const a = lifeDress?.anchor(spot) ?? overHead(spot); return a ? project(a.x, a.y, a.z) : null }
  function dispose() {
    propKeep.end()
    standDress?.dispose?.()
    cloths.dispose(); inked.dispose()
    bills?.dispose(); edge?.dispose(); horizon?.dispose(); wideCity?.dispose()
    gone = true
    scene.traverse(o2 => { const m = o2 as THREE.Mesh; if (m.isMesh) { m.geometry?.dispose?.() } })
    flowDress?.dispose()
    arena?.dispose()
    disposables.forEach(d => { try { d.dispose() } catch { /* already gone */ } })
    crowd.forEach(im => im.dispose()); plainFar?.dispose()
    outfits?.dispose(); troupe?.dispose()
    composer.dispose()
    renderer.dispose()
    try { renderer.forceContextLoss() } catch { /* a lost context is a closed one */ }
  }

  // The key people in the clothes of their decade (owner, 28.11.2026). The looks are dressed bodies of about 1.4 MB each:
  // the boot card waits for the player's and Dad's (rule life-hero-waited-for), asked for first so nobody else competes for
  // the line; everyone else opens on the plain body and changes when his look arrives, at a moment nobody sees. A phone
  // dresses the two faces the story is about (the boy and his father); a full machine dresses the whole street corner.
  let lookRows: LookRow[] = [], heroAge = o.heroAge ?? spec.age
  const billYear = (): number | null => (level.hood && typeof level.hood.year === 'number' ? level.hood.year + (heroAge - 11) : null)
  const decadeNow = () => (level.hood && typeof level.hood.year === 'number' ? decadeOfYear(level.hood.year + (heroAge - 11)) : null)
  // a look of a LATER decade than the street's never dresses anybody (owner, 1.12.2026: nothing out of its decade); the plain body stands in
  const inDecade = <T extends {decade: string}>(row: T | null): T | null => { const d = decadeNow(); return row && d && ERA_DECADES.indexOf(row.decade as never) > ERA_DECADES.indexOf(d) ? null : row }
  const dressHero = () => {
    if(!troupe || !level.hood || !lookRows.length)return
    const age = heroAge
    // Keep the head, hair and silhouette while swapping the shirt material.
    troupe.wear(hero, heroRow(lookRows, {club: spec.skin, year: typeof level.hood.year === 'number' ? level.hood.year : null, age}))
  }
  // Dad first (the first voice), then the others, who wait until the player's and Dad's looks are in or the cap is past
  let othersDue = false
  const order = () => [...named].filter(([id]) => id === 'dad' || othersDue).sort((a, b) => Number(b[0] === 'dad') - Number(a[0] === 'dad'))
  const MOTHER = CAST_WEAR.rachel!, BARRY = CAST_WEAR.barry!
  /** his mother's one look, at home, in the street and in every scene (hood/looks.ts isMother) */
  const motherLook = () => lookFor(lookRows, {role: 'mother', club: spec.skin, decade: decadeNow()})
  /** THE look of a person now, by who he is: the one place the street, a film and every mini-game take it from, so whatever is
   *  mended on a person is mended in all of them at once (rule life-games-one-cast). Undefined: he is nobody of ours */
  const lookOf = (id: string): LookRow | null | undefined => {
    if(isMother(id))return motherLook()
    if(id==='elder')return storyLook(id,heroAge,spec.skin,lookRows)
    if(id==='her')return lookRows.find(r=>r.id==='hta-neighbour')??null
    const role=ROLE_OF[id]
    if(!role)return storyLook(id,heroAge,spec.skin,lookRows) ?? undefined
    if(id==='neighbour')return neighbourBody(streetYear()).female ? lookRows.find(r=>r.id==='hta-neighbour')??null : storyLook('ilan',heroAge,spec.skin,lookRows)
    return storyLook(id,heroAge,spec.skin,lookRows) ?? (id==='mate' && heroAge>=13 ? null : inDecade(lookFor(lookRows, {role, club: spec.skin, decade: decadeNow()})))
  }
  const dressPeople = () => {
    if(!troupe || !level.hood || !lookRows.length)return
    for(const [id,f] of order()){const row=lookOf(id);if(row!==undefined)troupe.wear(f,row)}
  }
  // the player's own look and the first to speak to him (Dad) hold the boot card up to HERO_CAP_MS; nobody opens on the
  // code-built figure unless the files truly failed (owner, 22.12.2026); the rest come in behind the card's usual cap
  if (troupe && level.hood) {
    const dressed = lookIndex().then(ix => { if (gone) return; lookRows = ix; dressHero(); dressPeople() })
    const hero1 = dressed.then(() => troupe.dressing(hero)), dad = named.get('dad'), dad1 = dad ? dressed.then(() => troupe.dressing(dad)) : Promise.resolve()
    arrivals.track('looks', hero1, HERO_CAP_MS)
    if (dad) arrivals.track('first-voice', dad1, HERO_CAP_MS)
    Promise.race([Promise.allSettled([hero1, dad1]), new Promise(r => setTimeout(r, HERO_CAP_MS))]).then(() => { if (gone) return; othersDue = true; dressPeople(); })
  }
  function makeHorizon() {
    if (!level.hood || !duskDress) return
    const y = streetYear() ?? 2026, d = Math.floor(y / 5)
    if (horizon && d === horizonDecade) return
    horizon?.dispose(); horizonDecade = d
    try { horizon = dressHorizon({scene, level, clubId: spec.skin, year: y, keep, banned: h => bannedColour(h, skin), ring: isQuarter(cityClub) ? {open: (px, pz) => atSea(level.hood?.city?.district.sea, {x: px, z: pz})} : undefined}); horizon?.focus(horizonFocus); horizon?.update(clock) } catch { horizon = null }
  }
  /** a cast person's body at his age now: a child's under thirteen, a youth's under seventeen, else his own sheet */
  function youngBody<T extends {body: CastId; height: number}>(cw: T, age: number): T {
    if (age >= 17) return cw
    const girl = /^(mother|grandmother|girl)/.test(cw.body), b = heroBody(Math.max(6, age))
    if (age < 13) return {...cw, body: girl ? 'girl' : 'boy', height: b.height * (girl ? 0.98 : 1)}
    return {...cw, body: girl ? cw.body : 'teen', height: Math.min(cw.height, girl ? 1.6 : b.height + 0.04)}
  }
  /** the mate's own denim, once he is too old for the club's colours of a boy */
  const MATE_TOP = '#3d4c66'
  const setAge = (age: number) => {
    if (!troupe || !level.hood) return
    const b = heroBody(age)
    heroCast = b.cast
    troupe.recast(hero, b.cast, {leadFallback:leadFallback(age), height: b.height, child: b.child, pack: b.pack})
    // his mate is his own age (reveal.ts audit: a teen beside a boy of six, a teen beside a man of forty): the same body as his, a little shorter
    // (from thirteen they share a body, so they are told apart by build and by what he wears: a head taller, in his own denim, never the boy's shirt —
    //  character audit 18.12.2026: at thirteen he was the hero's twin but for the shirt's colour)
    { const mf = named.get('mate'), top = bannedColour(MATE_TOP, skin) ? '#4a4f5a' : MATE_TOP; if (mf) troupe.recast(mf, b.cast, b.child ? {height: b.height * 0.97, child: b.child, pack: false} : {height: b.height * 1.05, child: false, pack: false, top}) }
    child = b.child
    // the years pass for everybody: the boy's own look by his age, the street's people in the next decade's clothes
    const was = decadeNow(), nbWas = neighbourBody(streetYear()).cast, grew = (heroAge < 13) !== (age < 13) || (heroAge < 19) !== (age < 19); heroAge = age; dressHero()
    // Ilan becomes Batya at 2000 (and back, if the story goes back): the neighbour's body follows the street's year
    const nb = neighbourBody(streetYear()), nf = named.get('neighbour'); if (troupe && nf && nb.cast !== nbWas) troupe.recast(nf, nb.cast, {height: nb.height})
    if (decadeNow() !== was || nb.cast !== nbWas || grew) dressPeople()
    bills?.paper({town: townOfClub(spec.skin, skin.town), year: billYear()})
    outfits?.aged()
    makeHorizon()
  }
  const setClock = (minutes: number) => { clock = minutes }
  const setGone = (ids: readonly string[]) => { goneNow = ids; for (const [id, f] of named) f.visible = !ids.includes(id) }
  // the bill frames on the lamp posts of the open street (look/boards.ts)
  if (level.hood && duskDress && !level.hood.city) {
    bills = dressBoards({scene, level, lite, banned: h => bannedColour(h, skin), town: townOfClub(spec.skin, skin.town), year: billYear()})
    // the end of the main street closes behind a building: no void past the last block (look/edge.ts)
    // a club with a real city keeps its real landmarks (look/horizon.ts), not the town's stock silhouette at the street's ends
    try { edge = dressEdge({scene, level, night, keep, banned: h => bannedColour(h, skin), landmark: cityOf(spec.skin) ? null : townRow(CLUB_TOWN[spec.skin] ?? skin.town ?? null).landmark}) } catch { edge = null }
    makeHorizon()
    bills.blockers(duskDress.blockers()); bills.fronts(billFronts ?? duskBlocks.map(b => ({s: Math.sign(b.x), zc: b.z, W: b.w})))
  }
  // the real district has its own walls (look/district.ts): its horizon is the real city's, as on the made-up street
  if (level.hood?.city) makeHorizon()
  /* ───────────── warming: nothing is uploaded or compiled while he walks ───────────── */
  // a material three has not built a program for yet, and the textures it reads (maps and shader uniforms)
  const warmed = new WeakSet<THREE.Material>(); let uploaded = new WeakSet<object>()
  const texOf = (m: THREE.Material, out: THREE.Texture[]) => {
    for (const v of Object.values(m)) if (v && (v as THREE.Texture).isTexture) out.push(v as THREE.Texture)
    // (a built-in material whose own shader reads more pictures says which: look/cityKit.ts)
    const own = m.userData.pictures as (() => THREE.Texture[]) | undefined; if (typeof own === 'function') out.push(...own())
    const u = (m as THREE.ShaderMaterial).uniforms
    if (u) for (const x of Object.values(u)) { const v = x?.value as unknown; if (v && (v as THREE.Texture).isTexture) out.push(v as THREE.Texture); else if (Array.isArray(v)) for (const y of v) if (y && (y as THREE.Texture).isTexture) out.push(y as THREE.Texture) }
  }
  /** the largest a loaded picture may be on this device (look/diet.ts); 0: as it is */
  const picCap = pictureCap(phone, gpuHurt())
  const onCard = (t: THREE.Texture) => !!(renderer.properties.get(t) as {__webglTexture?: unknown}).__webglTexture
  /** each picture on the card as large as it is seen, and all of them under one ceiling (look/stream.ts) */
  const stream = pictureStream({onCard, init: t => renderer.initTexture(t), initAt: (t, side) => sendAt(t, side, () => renderer.initTexture(t)), cap: t => capFor(t, picCap), ceiling: Math.min(ceilingFor(phone, gpuHurt(), (navigator as Navigator & {deviceMemory?: number}).deviceMemory, !phone && onSmallDesk()), phone || small ? readRoom(shelf(), Date.now()).room ?? Infinity : Infinity)})
  /** the pictures of a street that has only just come up stay lower for a while, and nothing else is made beside its first pictures (look/calm.ts) */
  let calmTill = 0, rising = 0
  const riseIn = (ms: number, calm: number) => { if (!picCap) return; calmTill = performance.now() + calm; const my = ++rising; setTimeout(() => { if (my === rising && restRun >= 0) stream.ease(Infinity) }, ms) }
  if (picCap && level.hood) stream.ease(LOADING)
  storeFor('boot')
  /** pixels a metre fills on the glass at one metre */
  const perM = () => renderer.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360))
  let planAt = 0
  /** what this one picture has already sent before its last look (lastLook), which counts from there */
  let frameSent = 0
  const upload = (t: THREE.Texture): boolean => {
    if (uploaded.has(t)) return false
    if (t.userData.size) { uploaded.add(t); try { return stream.put(t) } catch { return true } } // (look/painted.ts)
    const img = t.image as {width?: number; data?: unknown} | null | undefined, rt = (t as THREE.Texture & {isRenderTargetTexture?: boolean}).isRenderTargetTexture
    if (rt || !img || (!img.width && !img.data && !(t as THREE.CubeTexture).isCubeTexture)) return false // not arrived yet: the next look takes it
    uploaded.add(t)
    try { const sent = stream.put(t); if (picCap && onCard(t)) putDown(t); return sent } catch { return true /* drawn on first use instead */ }
  }
  /** what nobody has looked at for a while leaves the card, and comes back before it is seen (look/cold.ts) */
  const cold: Cold | null = level.hood ? coldKeeper({tight: gpuHurt(), wide: !phone && !small, scene, cam, me: () => ({x: hero.position.x, z: hero.position.z}), pictures: texOf, onCard, send: t => { const w = stream.due(t); if (upload(t)) frameSent += w }, ask: (t, w, far, span) => stream.ask(t, asked(w, far, perM(), t.userData?.print ? span * 0.12 : span), far), round: now => stream.plan(now), forget: (t, by) => { uploaded.delete(t); stream.off(t); for (const m of by) { uploaded.delete(m); upWhole.delete(m) } }}) : null
  const nextFrame = () => new Promise<void>(r => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => r()) : setTimeout(r, 0)))
  /** a phone's card is given its work in portions: the next one waits until it has finished the last (look/layIn.ts) */
  const pause = () => (stops.breaths++, picCap ? breathe(renderer.getContext() as WebGL2RenderingContext, nextFrame) : nextFrame())
  const lay = layIn({portion: phone ? PORTION : DESK_PORTION, renderer, scene, cam, target: () => composer.readBuffer, frame: nextFrame, pictures: picCap ? {of: m => { const ts: THREE.Texture[] = []; texOf(m, ts); return ts }, due: t => (onCard(t) ? 0 : stream.due(t)), put: t => upload(t)} : undefined}), laidAt = new THREE.Vector3(), laidTurn = new THREE.Quaternion()
  let laidOnce = false, laidTick = 0, /** when the last laying ended (ms) */ laidEnd = -1e9, warming = false, /** the lens is set where he will stand, and nothing is drawn */ aiming = false
  /** what people wear, a portion a frame */
  const sendWorn = async (stop: () => boolean): Promise<void> => { let sent = 0; while (wornDue.length) { if (stop()) return; const w = stream.due(wornDue[0]!); if (sent && sent + w > PORTION.bytes) { await pause(); sent = 0; continue } sent += w; putCrowd(1) } }
  // (whose rest it is: a card lost while a cut is being laid is rebuilt in portions like any other loss, not in the next frame)
  let layRun = -1
  /** how often the picture stood while something was laid, and for how long (ms) */
  const stops = {n: 0, ms: 0, worst: 0, /** where that time went (ms), and how often the card was waited for */ by: {} as Record<string, number>, breaths: 0}, /** pictures that came late by themselves: more than a third of a second after the one before */ late = {n: 0, worst: 0, at: '', last: 0}
  // (a look at another app is not a late picture: no picture is asked for while the page is away, and 13 and 17 seconds stood in the phone's reports with a draw of 12 ms, 31.12.2026)
  if (typeof document !== 'undefined') { const away = () => { late.last = 0 }; document.addEventListener('visibilitychange', away); keep({dispose: () => document.removeEventListener('visibilitychange', away)}) }
  const layNow = async (): Promise<void> => { const run = layRun = ++restRun; resting = true; const since = performance.now(); phase = 'laying'; let from = since
    const part = (k: string) => { const at = performance.now(); stops.by[k] = Math.round((stops.by[k] ?? 0) + at - from); from = at }
    if (gate) { await gate.first(() => run !== restRun, pause); if (run !== restRun) return }
    part('programs'); await sendWorn(() => run !== restRun); if (run !== restRun) return
    part('worn'); await sendStreet(() => run !== restRun); part('street')
    if (cold) { let n = 0, sent = 0; for (const t of cold.due()) { if (run !== restRun) return; const w = stream.due(t); if (n && sent + w > PORTION.bytes) { await pause(); n = sent = 0 } if (upload(t)) { n++; sent += w } } }
    part('back')
    // (whoever came into the picture while the rest was being laid is laid too, before it is drawn: on a slow card that takes seconds)
    for (let i = 0; i < 4 && (!i || lay.owed() > BREATH); i++) { await lay.lay(null, () => run !== restRun); if (run !== restRun) return }
    // (and nobody else draws the street in the same frame: twice was 1,365 draws in one breath)
    // (nor what came while it was laid: its pictures go up in portions too)
    part('shapes'); frameSent = 0; if (!onGlass) for (let i = 0; i < 8 && lastLook(); i++) { stepBack(); await pause(); if (run !== restRun) return }
    renderer.shadowMap.needsUpdate = true; if (!onGlass) composer.render(); stepBack(); await nextFrame(); if (run !== restRun) return; resting = false; laidEnd = performance.now(); stops.n++; stops.ms += Math.round(laidEnd - since); stops.worst = Math.max(stops.worst, Math.round(laidEnd - since)); part('drawn') }
  /** the pictures this very lens shows and the card does not hold. The street's round (look/cold.ts) goes over it a part at a time: on a slow
   *  computer it had not come to them yet. Asked every frame, so a cloth that is all up is looked at once, until something of it is put down */
  let upWhole = new WeakSet<THREE.Material>(), /** what the card would not take is not asked again and again: the picture never waits for it */ refused = new WeakSet<THREE.Texture>()
  /** and the picture itself says when it leaves the card, whoever put it down. The round's own list of who wears what was behind: the floor of a home stood as
   *  "all up" with its three pictures gone, and they went up on first use, 12.6 MB beside all the rest of that frame (17.8, the gate, 31.12.2026) */
  const wearers = new Map<THREE.Texture, Set<THREE.Material>>()
  const leftCard = (e: {target: unknown}) => { const t = e.target as THREE.Texture; t.removeEventListener('dispose', leftCard); for (const x of wearers.get(t) ?? []) upWhole.delete(x); wearers.delete(t) }
  const allUp = (x: THREE.Material): void => { upWhole.add(x); const own: THREE.Texture[] = []; texOf(x, own); for (const t of own) { let w = wearers.get(t); if (!w) { wearers.set(t, w = new Set()); t.addEventListener('dispose', leftCard) } w.add(x) } }
  // (pictures are shared from one street to the next: none of them keeps this one)
  keep({dispose: () => { for (const t of wearers.keys()) t.removeEventListener('dispose', leftCard); wearers.clear() }})
  const sendSeen = (t: THREE.Texture): boolean => { const w = whole(t); uploaded.delete(t); const up = upload(t); if (w && !onCard(t)) refused.add(t); return up }
  const lensOwes = (): THREE.Texture[] => { const f = new THREE.Frustum(), ts = new Set<THREE.Texture>(); cam.updateMatrixWorld(); f.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    scene.traverseVisible(o => { const m = o as THREE.Mesh; if (!m.material || !m.geometry) return
      const all = Array.isArray(m.material) ? m.material : [m.material]; if (all.every(x => upWhole.has(x)) || !m.layers.test(cam.layers) || m.frustumCulled && !f.intersectsObject(m)) return
      let owes = false; for (const x of all) { const own: THREE.Texture[] = []; texOf(x, own); const off = own.filter(t => !onCard(t) && !refused.has(t) && !(t as THREE.Texture & {isRenderTargetTexture?: boolean}).isRenderTargetTexture); if (off.length) { owes = true; for (const t of off) ts.add(t) } else allUp(x) }
      if (owes) cold?.want(m) })
    return [...ts] }
  /** a phone's last look before a picture: no thing in it is drawn on first use, wherever it came from. What the card does not hold goes up
   *  a portion a picture and the rest steps out of this one. A thing that came in the middle of the film of the day brought six pictures of a
   *  thousand pixels, 25 MB, in the very frame that first drew it (the gate, 30.12.2026). True: something had to step out */
  const comeV = new THREE.Vector3(), lookB = new THREE.Sphere(new THREE.Vector3(), 1.3), lookF = new THREE.Frustum(), lookM = new THREE.Matrix4(), lookOwn: THREE.Texture[] = [], lookMap = new WeakMap<THREE.Material, THREE.Texture | null | undefined>()
  /** nothing of it is still on its way */
  const whole1 = (x: THREE.Material): boolean => { const own: THREE.Texture[] = []; texOf(x, own); return own.every(t => onCard(t) || (t as THREE.Texture & {isRenderTargetTexture?: boolean}).isRenderTargetTexture) }
  /** the one of the people a mesh belongs to, when he has been drawn already */
  const bodyOf = (m: THREE.Object3D): THREE.Object3D | null => { for (let p: THREE.Object3D | null = m; p && p !== scene; p = p.parent) if (admitted.has(p)) return p; return null }
  /** in which look each of them was last in the picture, and whoever comes into it now with all he wears */
  let looks = 0; const lastIn = new WeakMap<THREE.Object3D, number>(), coming = new Map<THREE.Object3D, {w: number; far: number; ts: THREE.Texture[]}>()
  /** what the people who come into one picture may bring to it: the next of them come a picture later, each of them whole */
  const TOGETHER = 6e6
  const owing: {m: THREE.Mesh; w: number; ts: THREE.Texture[]}[] = []
  const lastLook = (): boolean => { let sent = frameSent, left = false; frameSent = 0; owing.length = 0; coming.clear(); looks++; cam.updateMatrixWorld(); lookF.setFromProjectionMatrix(lookM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    scene.traverseVisible(o => { const m = o as THREE.Mesh; if (!m.material || !m.geometry || !m.layers.test(cam.layers)) return
      // (a cloth that is all up is looked at once, until something of it is put down or another picture is put on it)
      const all = Array.isArray(m.material) ? m.material : [m.material]; lookOwn.length = 0; let known = true
      for (const x of all) if (x.visible && !(upWhole.has(x) && lookMap.get(x) === (x as THREE.MeshStandardMaterial).map)) { known = false; texOf(x, lookOwn) }
      if (known) return
      let n = 0; for (const t of lookOwn) { const im = t.image as {width?: number; data?: unknown} | null | undefined; if (im && (im.width || im.data) && !onCard(t) && !refused.has(t) && !(t as THREE.Texture & {isRenderTargetTexture?: boolean}).isRenderTargetTexture) lookOwn[n++] = t }
      lookOwn.length = n; if (!n) { for (const x of all) if (x.visible && whole1(x)) { allUp(x); lookMap.set(x, (x as THREE.MeshStandardMaterial).map) } return }
      if (m.frustumCulled && !lookF.intersectsObject(m)) return
      cold?.want(m); let w = 0; for (const t of lookOwn) w += stream.due(t)
      // (somebody who is in the picture already is never taken out of it in parts: his coat came in its near cut and for one picture his hair and his eyes stood in the air, 30.12.2026. His goes up first, and the walls wait)
      // (that is for who was in the last picture. When the night's film cut to another street everybody in it was new at once, and all they wore was 17.8 MB in one frame: they come whole, so many a picture, the nearest first. The gate, 31.12.2026)
      const who = bodyOf(m)
      if (who && (who === hero || who.parent === hero || (lastIn.get(who) ?? -9) >= looks - 1)) { lastIn.set(who, looks); sent += w; for (const t of [...lookOwn]) sendSeen(t); return }
      if (who) { let c = coming.get(who); if (!c) coming.set(who, c = {w: 0, far: who.getWorldPosition(comeV).distanceToSquared(cam.position), ts: []}); c.w += w; c.ts.push(...lookOwn); return }
      owing.push({m, w, ts: [...lookOwn]}) })
    for (const [who, c] of [...coming].sort((a, b) => a[1].far - b[1].far)) { if (c.w && sent && sent + c.w > TOGETHER) { left = true; who.traverse(stepOut); continue } sent += c.w; for (const t of c.ts) if (!onCard(t)) sendSeen(t) }
    // (and who has nothing to bring is in the picture too)
    for (const r of troupe?.roots() ?? []) if (r.visible && r.parent && r.layers.mask) { r.getWorldPosition(lookB.center); lookB.center.y += 0.9; if (lookF.intersectsSphere(lookB)) lastIn.set(r, looks) }
    for (const {m, ts} of owing) { let w = 0; for (const t of ts) if (!onCard(t)) w += stream.due(t) // (two walls may share one: what the first has just sent is owed no more)
      if (w && sent && sent + w > PORTION.bytes) { left = true; stepOut(m); continue } sent += w; for (const t of ts) if (!onCard(t)) sendSeen(t) }
    owing.length = 0; return left }
  /** the pictures of a computer's cut, so much a frame, and each as large as this lens sees it: sent whole, and made smaller seconds
   *  later, they stood on the card beside everything else (393 MB where the street asks for 330, 29.12.2026) */
  const DESK_BREATH = 12e6, whole = (t: THREE.Texture) => stream.due(t)
  const sendCut = async (due: readonly THREE.Texture[]): Promise<void> => { const run = layRun = ++restRun; resting = true; let sent = 0
    for (const t of due) { if (run !== restRun) return; const w = whole(t); if (sent && sent + w > DESK_BREATH) { await nextFrame(); sent = 0 } if (sendSeen(t)) sent += w }
    if (run === restRun) { resting = false; laidEnd = performance.now() } }
  const streetPictures = () => { const ts: THREE.Texture[] = []; scene.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (m) for (const x of Array.isArray(m) ? m : [m]) texOf(x, ts) }); return new Set(cold ? ts.filter(t => !cold.isCold(t)) : ts) }
  /** the pictures of what is in reach that are not up yet, two at a time, before anything that wears them is drawn */
  const sendStreet = async (stop: () => boolean): Promise<void> => { let n = 0; for (const t of streetPictures()) { if (stop()) return; if (upload(t) && ++n % 2 === 0) await pause() } }
  let resting = false
  /** pictures that arrive for a wall already standing: sent cut, one a frame, before the wall reads them */
  async function sendPictures(ts: THREE.Texture[]) { for (const t of ts) { if (restRun < 0) return; if (!resting && upload(t)) await nextFrame() } }
  const forgetCard = () => { uploaded = new WeakSet(); cold?.reset(); stream.reset(); lay.reset(); wornDue.length = 0; upWhole = new WeakSet(); refused = new WeakSet() }
  /** everything in reach goes up again, a few a frame, and only then is the street drawn. Only what is in reach: the whole
   *  town in one breath, straight after the phone had taken the card, is what closed the page (reports of 25.12.2026) */
  const sharpen = async (run: number | null): Promise<void> => { const t0 = performance.now(); cold?.look(t0 / 1000)
    while (performance.now() - t0 < 2000 && stream.soft(30) && (run === null || run === restRun)) { stream.step(performance.now() / 1000, 4); await nextFrame() } }
  const comeBack = async (run: number): Promise<void> => {
    let n = 0, sent = 0
    cold?.look(performance.now() / 1000)
    // (again until nothing is new: the houses' own pictures may arrive while these go up)
    for (let more = true; more;) { more = false; for (const t of streetPictures()) { if (run !== restRun) return; const w = stream.due(t); if (n && (sent + w > PORTION.bytes || n >= 6)) { await pause(); n = sent = 0 } if (upload(t)) { more = true; n++; sent += w } } }
    await sharpen(run)
    // a card the phone took away has no programs either: made by the handful and drawn once in portions, never all of it in
    // the first frame (28.12.2026: 187 of them in one frame closed the page three seconds after the card was given back)
    if (emptied && run === restRun) { duskDress?.bakeEnv(); applyScale(); gate?.reset(); await firstPrograms(undefined, () => run !== restRun); await lay.lay(o => cold?.near(o, ROUND) ?? false, () => run !== restRun); if (run === restRun) { emptied = false; renderer.shadowMap.needsUpdate = true } }
    if (run === restRun) { applyScale(); resting = false } // the canvas is cleared last, and drawn again at once
  }
  // a card given back starts empty
  /** longer than the longest wait of look/calm.ts and the laying after it: the loading card never goes over a card that is away */
  const AWAY_CAP = 150_000
  let emptied = false, /** the card is away: nothing is drawn and nothing is sent until it is back and the street is laid again */ away: Promise<void> | null = null, home = () => {}
  { const taken = () => { if (restRun < 0) return; emptied = true; /* a weak computer learns from it as a phone does: its card is the computer's own memory (it was taken in the middle of a scarf, 31.12.2026) */ if ((picCap || small) && !document.hidden) { const r = noteFall(shelf(), Date.now(), stream.bytes()); stream.hold(Math.min(ceilingFor(phone, true, undefined, small), r.room ?? Infinity)); stream.ease(LOADING); cold?.tighten(); composer.plain?.() } if (!away) away = new Promise<void>(r => { home = r }); if (!resting || lightRest || layRun === restRun) { ++restRun; lightRest = false; resting = lostRest = true } }
    // (the last one back opens the loading, not an earlier one that was cut off; and a card that comes home while the street is being laid was empty until now)
    let backs = 0
    const again = () => { if (restRun < 0) return; emptied = true; forgetCard(); const mine = ++backs, done = () => { if (mine !== backs || lostRest) return; away = null; home() }; if (resting && !lightRest && !lostRest && layRun !== restRun) { done(); return } lightRest = lostRest = false; resting = true; const run = layRun = ++restRun; void hush(run).then(() => comeBack(run)).then(() => { if (run === restRun) riseIn(RISE_MS * 2, 8_000) }).finally(done) }
    // (a third fall within half a minute closes the page: after the second one the card is left alone until it is over)
    const hush = async (run: number): Promise<void> => { if (!picCap) return; for (let ms = quietFor(readRoom(shelf(), Date.now()), Date.now()); ms > 0 && run === restRun; ms = quietFor(readRoom(shelf(), Date.now()), Date.now())) { phase = 'quiet'; await new Promise<void>(r => setTimeout(r, Math.min(ms, 1000))) } }
    canvas.addEventListener('webglcontextlost', taken); canvas.addEventListener('webglcontextrestored', again); keep({dispose: () => { canvas.removeEventListener('webglcontextlost', taken); canvas.removeEventListener('webglcontextrestored', again); home() }}) }
  /** the lens is in the dark sky and another place comes: what the last one left on the card is given back first */
  const tidy = () => { if (picCap && cold && warmOn && !resting) cold.tidy(performance.now() / 1000, 3) }
  /** a film plays over the street in a picture of its own: on a phone the street gives the card back until it ends (owner,
   *  22.12.2026: it falls in the film or in the street after it), then everything goes up again, cut, before it is drawn */
  let restRun = 0
  let lightRest = false, /** it stands still because the card was taken, not because a film plays */ lostRest = false
  const rest = (on: boolean, light = false, /** a computer gives its card up too: the opening is a whole world of its own */ all = false): Promise<void> | null => {
    if ((!picCap && !all) || (!on && !resting)) return null
    const run = ++restRun; if (!on) layRun = run // (the street coming back after a film: lost again meanwhile, it is laid again)
    if (on && light && !resting && !gpuHurt()) { resting = lightRest = true; composer.setSize(32, 32); return Promise.resolve() }
    if (!on && lightRest) { lightRest = false; applyScale(); resting = false; return null }
    lightRest = false
    if (on) { resting = true; for (const t of streetPictures()) if (!(t as THREE.Texture & {isRenderTargetTexture?: boolean}).isRenderTargetTexture) t.dispose(); forgetCard(); composer.setSize(32, 32); lostRest = false; return Promise.resolve() }
    return (async () => {
      await new Promise<void>(r => setTimeout(r, 250)) // the film's card is given back a moment after its picture closes
      await comeBack(run)
    })()
  }
  keep({dispose: () => { restRun = -1e9 }})
  /** a person dressed since the last frame is drawn in this one (never hidden for it), so his pictures go up cut before it */
  /** what the people in the street wear and the card does not hold yet */
  const wornDue: THREE.Texture[] = []
  const meetCrowd = (all = false) => { if ((picCap || all) && warmOn && troupe) for (const r of troupe.roots()) if (r.visible && r.parent) sendUnder(r, uploaded, t => { wornDue.push(t) }) }
  const crowdOwes = (): number => { meetCrowd(); return wornDue.reduce((n, t) => n + stream.due(t), 0) }
  const putCrowd = (many = Infinity) => { for (const t of wornDue.splice(0, many)) try { frameSent += stream.due(t); stream.put(t) } catch { /* drawn on first use instead */ } }
  const cutPeople = () => { meetCrowd(); putCrowd() }
  /** out of this one picture, and back right after it */
  const stepped: [THREE.Object3D, number][] = [], stepOut = (o: THREE.Object3D) => { if (!o.layers.mask) return; stepped.push([o, o.layers.mask]); o.layers.mask = 0 }, stepBack = () => { for (let i = stepped.length; i--;) stepped[i]![0].layers.mask = stepped[i]![1]; stepped.length = 0 }
  /** who has been drawn before, and who is being made ready off the camera. The street used to stand still for everybody who came round a
   *  corner, and for every new wall, several times a minute (owner, 30.12.2026: "it gets stuck all the time, without a crash") */
  const admitted = new WeakSet<THREE.Object3D>(), arriving = new WeakMap<THREE.Object3D, {built: boolean}>()
  let making = false, lateProgs = 0
  /** builds what a person shows, and nothing of what he carries unseen (a hat, glasses, a beard: each was a program) */
  const wornPrograms = async (r: THREE.Object3D): Promise<void> => { const lot = phone ? 4 : 12, worn: THREE.Object3D[] = []; r.traverseVisible(o => { if ((o as THREE.Mesh).material) worn.push(o) })
    // (a few at a time: a dressed man is thirteen programs, and a card that had just come back got them all in one frame. The gate, 30.12.2026)
    const tops = worn.filter(o => { for (let q = o.parent; q && q !== r; q = q.parent) if ((q as THREE.Mesh).material) return false; return true })
    for (let i = 0; i < tops.length && restRun >= 0; i += lot) { if (i) await nextFrame()
      const root = new THREE.Group(); root.children = tops.slice(i, i + lot); const done = compileSafe(root, cam, scene); root.children = []; await done } }
  const soonF = new THREE.Frustum(), soonM = new THREE.Matrix4(), soonB = new THREE.Sphere(new THREE.Vector3(), 1.6)
  /** in the picture, or near enough to walk into it: whose programs a phone builds now */
  const soonSeen = (r: THREE.Object3D): boolean => { r.getWorldPosition(soonB.center); if (soonB.center.distanceTo(cam.position) < 12) return true; soonB.center.y += 0.9; return soonB.center.distanceTo(cam.position) < 70 && soonF.setFromProjectionMatrix(soonM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsSphere(soonB) }
  const newcomers = () => { if (!troupe) return
    // (what somebody who is already here puts on goes up before it is drawn, as ever)
    const old: THREE.Texture[] = [], wait: THREE.Object3D[] = []
    for (const r of troupe.roots()) { if (!r.visible || !r.parent) continue
      if (r === hero || hero.children.includes(r)) admitted.add(r)
      if (admitted.has(r)) sendUnder(r, uploaded, t => { old.push(t) }); else { wait.push(r); sendUnder(r, uploaded, t => { wornDue.push(t) }) } }
    for (const t of old) try { stream.put(t) } catch { /* drawn on first use instead */ }
    let sent = 0; while (wornDue.length) { const w = stream.due(wornDue[0]!); if (sent && sent + w > PORTION.bytes) break; sent += w; putCrowd(1) }
    let room = !wornDue.length
    for (const r of wait) { let a = arriving.get(r); if (!a) arriving.set(r, a = {built: false})
      if (!a.built && !making && (!gate || soonSeen(r))) { making = true; const me = a; void (gate ? wornPrograms(r) : compileSafe(r, cam, scene)).finally(() => { me.built = true; making = false }) }
      // (one body a picture: he is nearly five million bytes)
      if (a.built && room) { room = false; admitted.add(r); arriving.delete(r); continue }
      r.traverse(stepOut) } }
  // what has been through it and stands on the camera: a real piece takes over from its stand-in only then (look/props.ts)
  const settled = new WeakSet<THREE.Material>()
  scene.userData.settled = ((m) => !warmOn || settled.has(m)) as Settled
  let warmBusy = false, warmOn = false, seenGen = -1, warmGap = 0, /** materials compiled off the camera after the boot card (QA) */ lateWarm = 0
  /** content that arrived since the last look (a look, a Flow face, a board): uploaded and compiled while hidden, then shown */
  const warmNew = () => {
    if (warmBusy || !warmOn || warming) return // (the loading card builds its programs by the handful: never all of them at once here)
    lightKeeper.adopt()
    const fresh: THREE.Object3D[] = [], texs: THREE.Texture[] = [], freshTex: THREE.Texture[] = [], scanned = new Set<THREE.Material>()
    scene.traverse(o => {
      const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined
      if (!mat) return
      let isNew = false
      for (const m of Array.isArray(mat) ? mat : [mat]) { if (!warmed.has(m)) { warmed.add(m); isNew = true; texOf(m, freshTex) } if (!scanned.has(m)) { scanned.add(m); texOf(m, texs) } }
      if (isNew) fresh.push(o)
    })
    if (cold && fresh.length) { cold.look(performance.now() / 1000); for (let i = freshTex.length; i--;) if (cold.isCold(freshTex[i]!)) freshTex.splice(i, 1) }
    let n = 0
    for (const tx of texs) if (!cold?.isCold(tx) && upload(tx) && ++n >= 6) break // a few a look: an upload is never a hitch of its own
    if (!fresh.length) return
    lateWarm += fresh.length
    if (gate) { gate.look(); return } // (a phone builds it when it is near enough to be seen: look/programs.ts)
    // held off the camera's layer (never `visible`: the game's own show/hide stays the game's; rush-render/lens.ts)
    // a person's new part is compiled where it stands (lens.ts inPerson): half a body is worse than one compile in a frame,
    // and the swaps that bring new parts already happen when nobody sees (human/swap.ts)
    const shown = fresh.filter(o => o.layers.isEnabled(0) && !inPerson(o))
    shown.forEach(o => o.layers.disable(0))
    warmBusy = true
    // by the handful, a frame between: eighty new things sent to the compiler at once are a hitch of their own (29.12.2026).
    // `root` is a view of them for the compiler, never parented: their own parents stay theirs
    const root = new THREE.Group(), built = (async () => { for (let i = 0; i < fresh.length; i += 8) { if (i) await nextFrame(); root.children = fresh.slice(i, i + 8); const done = compileSafe(root, cam, scene); root.children = []; await done } })()
    // and its own pictures uploaded a few a frame before it is shown (a look's 1.4 MB, a facade's picture): shown un-uploaded,
    // they were uploaded inside the frame that first drew them
    built.then(async () => { let k = 0
      // (what has no picture to wait for is ready now)
      for (const o of shown) { const own: THREE.Texture[] = []; for (const m of ([] as THREE.Material[]).concat((o as THREE.Mesh).material)) texOf(m, own); if (!own.length) o.layers.enable(0) }
      for (const t of new Set(freshTex)) if (upload(t) && ++k % 3 === 0) await nextFrame() }).catch(() => undefined)
      .finally(() => { shown.forEach(o => o.layers.enable(0)); for (const o of fresh) for (const m of ([] as THREE.Material[]).concat((o as THREE.Mesh).material)) settled.add(m); warmBusy = false; detail?.again() })
  }
  /** three's compileAsync, without its two traps (engine round, 15.12.2026: the soak caught both): a material whose program
   *  is gone by the time it is checked threw inside a timer ("reading 'isReady'"), and then the promise never settled, so
   *  whatever awaited it (the boot's warm) waited for ever. Here a missing program counts as ready and the wait is capped. */
  const compileSafe = (obj: THREE.Object3D, c: THREE.Camera, target?: THREE.Scene, capMs = 6000): Promise<void> => {
    let mats: Set<THREE.Material>
    if (smooth) plainCutouts(obj, covered)
    obj.traverse(o => { for (const m of ([] as THREE.Material[]).concat((o as THREE.Mesh).material ?? [])) bothSidesAtOnce(m) })
    // compiled against the composer's own target: the frame draws through RenderPass into it (no tone mapping, linear),
    // so a compile against the screen (ACES, sRGB) keys a different program and the frame would build its own after all
    const prevTarget = renderer.getRenderTarget()
    try { renderer.setRenderTarget(composer.readBuffer); mats = renderer.compile(obj, c, target ?? null) as unknown as Set<THREE.Material> } catch { return Promise.resolve() } finally { renderer.setRenderTarget(prevTarget) }
    const t0 = performance.now()
    return new Promise(res => {
      const check = () => {
        try { for (const m of [...mats]) { const pr = (renderer.properties.get(m) as {currentProgram?: {isReady?: () => boolean}}).currentProgram; if (!pr || !pr.isReady || pr.isReady()) mats.delete(m) } } catch { mats.clear() }
        if (!mats.size || performance.now() - t0 > capMs) { res(); return }
        setTimeout(check, 16)
      }
      check()
    })
  }
  /** everything that is drawn, sent to the compiler a handful at a time, what stands nearest first. `hour`: the lamps as they
   *  will be at the other hour. `budget`: after so long (ms) the loading waits no more; what is left comes back in the answer */
  /** where the loading is now, for a report that comes from the middle of it */
  let phase = ''
  const spreadCompile = async (hour: (() => () => void) | null, onK?: (k: number) => void, many = 36, gapMs = 0, budget = Infinity): Promise<THREE.Object3D[]> => {
    const list: THREE.Object3D[] = [], met = new Set<string>()
    scene.traverse(o => { const mesh = o as THREE.Mesh, mat = mesh.material as THREE.Material | THREE.Material[] | undefined; if (!mat) return
      // what else makes a program besides its material: how the thing is moved, what its shape carries, whether a shadow falls on it
      const how = [(o as THREE.SkinnedMesh).isSkinnedMesh, (o as THREE.InstancedMesh).isInstancedMesh, !!(o as THREE.InstancedMesh).instanceColor, o.receiveShadow, o.type, Object.keys(mesh.geometry?.attributes ?? {}).join(), !!mesh.morphTargetInfluences?.length].join('|')
      let fresh = false; for (const m of Array.isArray(mat) ? mat : [mat]) { if (gate?.waits(m)) continue; const k = m.uuid + how; if (!met.has(k)) { met.add(k); fresh = true } }
      if (fresh) list.push(o) })
    if (budget < Infinity) { const far = new Map(list.map(o => [o, inPerson(o) || cold?.near(o as THREE.Mesh, ROUND) ? 0 : cold?.near(o as THREE.Mesh, ROUND * 5) ? 1 : 2])); list.sort((a, b) => far.get(a)! - far.get(b)!) }
    const t0 = performance.now(), built = () => (renderer.info as THREE.WebGLInfo & {programs?: unknown[] | null}).programs?.length ?? 0
    const handful = (from: number, n: number) => { const root = new THREE.Group(); root.children = list.slice(from, from + n) // a view of them, never their parent
      const back = hour?.(), done = compileSafe(root, cam, scene, budget < Infinity ? budget : 6000); back?.(); root.children = []; return done }
    for (let i = 0; i < list.length;) {
      if (restRun < 0 || renderer.getContext().isContextLost()) return []
      if (performance.now() - t0 > budget) return list.slice(i)
      phase = `programs ${built()}, ${i}/${list.length}`
      await handful(i, many); i += many
      onK?.(Math.min(1, i / list.length)); if (gapMs) await new Promise(r => setTimeout(r, gapMs)); await pause()
    }
    phase = 'programs done'; return []
  }
  /** a phone builds a program when its thing is about to be seen, and gives back what nobody is near (look/programs.ts). So does a computer
   *  whose card sits inside its processor: a third of a second a program there, and the whole town asked for 206 of them (report 20261231061737) */
  const gate = (phone || onSmallDesk()) && level.hood ? programGate({scene, cam, many: phone ? 4 : 12, near: (o, m) => !(o as THREE.Mesh).geometry || (cold?.near(o as THREE.Mesh, m) ?? true), person: inPerson, told: o => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (q.name === 'acts3d') return true; return false }, held: () => (renderer.info as THREE.WebGLInfo & {programs?: unknown[] | null}).programs?.length ?? 0,
    compile: list => { const root = new THREE.Group(); root.children = list; const done = compileSafe(root, cam, scene); root.children = []; return done },
    frame: nextFrame, ready: m => { settled.add(m) },
    pictures: m => { const own: THREE.Texture[] = []; let n = 0; texOf(m, own); for (const t of own) { if (cold?.isCold(t) || uploaded.has(t)) continue; const w = stream.due(t); if (n && n + w > PORTION.bytes) break; if (upload(t)) n += Math.max(1, w); if (n > PORTION.bytes) break } return n }}) : null
  /** the people who are near and all that his first picture shows; the rest is built as he comes to it */
  const firstPrograms = async (onK: ((k: number) => void) | undefined, stop: () => boolean): Promise<void> => {
    const breath = async () => { phase = `programs ${(renderer.info as THREE.WebGLInfo & {programs?: unknown[] | null}).programs?.length ?? 0}`; await pause() }, dead = () => stop() || renderer.getContext().isContextLost()
    const people: THREE.Object3D[] = []; for (const r of troupe?.roots() ?? []) if (r.visible && r.parent && soonSeen(r)) people.push(r)
    // (only what they show: a body carries a hat, glasses and a beard it does not wear, and each was a program)
    for (const r of people) { if (dead()) return; await wornPrograms(r); await breath() }
    await gate?.first(dead, breath, onK)
  }
  let joinRun = 0, joinBack: (() => void) | null = null
  /** what a slow computer had not built when its loading was up: it waits off the camera and joins the street when it is ready,
   *  so the picture never stands still for it (29.12.2026: the opening film waited minutes for the whole town) */
  const joinLater = async (list: THREE.Object3D[], many = 4): Promise<void> => {
    const my = ++joinRun; joinBack?.()
    // (the list names each material once: everything that wears one of them waits with it)
    const matsOf = (o: THREE.Object3D) => ([] as THREE.Material[]).concat((o as THREE.Mesh).material ?? []), waits = new Map<THREE.Material, THREE.Object3D[]>()
    for (const o of list) for (const m of matsOf(o)) waits.set(m, [])
    const off = new Set<THREE.Object3D>(); if (waits.size) scene.traverse(o => { if (!o.layers.isEnabled(0) || inPerson(o)) return; for (const m of matsOf(o)) { const w = waits.get(m); if (w) { w.push(o); off.add(o) } } }); off.forEach(o => o.layers.disable(0))
    const back = (o: THREE.Object3D) => { if (off.delete(o)) o.layers.enable(0) }
    joinBack = () => { [...off].forEach(back); joinBack = null }
    const left = [...list]
    try { while (left.length && restRun >= 0 && my === joinRun) {
      // (never beside the loading, a film, or a street that is being laid)
      if (picCap && (warming || resting || away || performance.now() < calmTill)) { await nextFrame(); continue }
      const part = left.splice(0, many), root = new THREE.Group(); root.children = part
      const done = compileSafe(root, cam, scene, 120_000); root.children = []; await done; part.forEach(o => matsOf(o).forEach(m => waits.get(m)?.forEach(back)))
      await nextFrame() } } finally { if (my === joinRun) joinBack?.() }
  }
  /** what a computer's street may hold while the opening ends beside it and the lens comes down over the whole town, in bytes */
  const FILM_BESIDE = 330 * 1048576
  const opening = ((): Stage['opening'] => {
    let live: import('./birthLive').BirthLive | null = null, wanted: Promise<boolean> | null = null, turn = 0, coming: Promise<void> | null = null
    const lost = () => !!away || renderer.getContext().isContextLost()
    const back = () => { coming ??= (rest(false, false, true) ?? Promise.resolve()).catch(() => undefined) }
    const end = () => { turn++; wanted = null; live?.dispose(); live = null; if (onGlass) { onGlass = false; if (!resting) applyScale() } }
    keep({dispose: end})
    return {
      ready(facts) { if (wanted) return wanted
        const my = ++turn, stop = () => my !== turn || restRun < 0 || lost()
        return (wanted = (async () => {
          coming = null; await rest(true, false, true); if (stop()) return false
          const {birthLive, FILM_CARD} = await import('./birthLive'); if (stop()) return false
          const shared = new Set<THREE.Texture>()
          live = birthLive({renderer, facts, phone, ceiling: gpuHurt() ? FILM_CARD.tight : phone ? FILM_CARD.phone : FILM_CARD.desk, banned: h => bannedColour(h, skin), pictures: texOf, onCard, initAt: (t, side) => sendAt(t, side, () => renderer.initTexture(t)), cap: t => capFor(t, picCap ? 1024 : 0) /* (the film looks at a face and a scarf from an arm's length) */,
            size: () => ({w: renderer.domElement.width, h: renderer.domElement.height}), pause, frame: nextFrame, shared: () => { shared.clear(); for (const t of streetPictures()) shared.add(t); return shared },
            worn: () => { const on = new Set<THREE.Material>(); scene.traverse(o => { for (const m of ([] as THREE.Material[]).concat((o as THREE.Mesh).material ?? [])) on.add(m) }); return on }})
          return await live.lay(stop) && !stop() })().catch(() => false)) },
      frame(t, dt) { if (!live || lost()) return false; onGlass = true; renderer.info.reset(); live.frame(t, dt); lastCalls = renderer.info.render.calls; lastTris = renderer.info.render.triangles; return true },
      back() { live?.only(['stand', 'table', 'window']); stream.lend(phone ? CARD.phone - (live?.mb() ?? 0) * 1048576 - 6 * 1048576 : FILM_BESIDE); back() },
      home: () => !resting && !away, mb: () => live?.mb() ?? 0,
      async off() { end(); renderer.shadowMap.needsUpdate = true; if (resting) back(); await coming; await away
        // (what was seen only from over the roofs is put down by then: look/cold.ts)
        if (phone) stream.lend(Infinity); else setTimeout(() => stream.lend(Infinity), 60_000) },
    }
  })()
  const lateLamps = (lamps: readonly THREE.Light[]) => { if (!lamps.length || gate) return // (their number never changes, lightKeeper.ts: on a phone this only built what nobody had come near)
    const later = setTimeout(() => { const swap = () => { const was = lamps.map(l => l.visible), on = !was.some(Boolean); lamps.forEach(l => { l.visible = on }); return () => lamps.forEach((l, i) => { l.visible = was[i]! }) }
      void spreadCompile(swap, undefined, 10, 700).catch(() => undefined) }, gpuHurt() ? 45_000 : 20_000)
    keep({dispose: () => clearTimeout(later)}) }
  const DESK_COMPILE_MS = 20_000
  const warmUp = async (onProgress?: (k: number) => void, first?: {sim: Sim; view: View}): Promise<WarmReport> => {
    const t0 = performance.now(), texs: THREE.Texture[] = []
    warmOn = warming = true
    lightKeeper.adopt()
    // (the floodlight of the film into a matchday: made here, hidden, so its first cut compiles nothing)
    if (level.hood?.home && !mast) { mast = keep(floodMast()); mast.root.visible = false; scene.add(mast.root) }
    // where he will stand when the card goes, so what is laid ahead is what he sees first
    const aim = (dt: number) => { if (!first || !level.hood) return; aiming = true; try { render(first.sim, first.view, dt) } catch { /* the first frame lays it then */ } finally { aiming = false } }
    aim(0)
    scene.updateMatrixWorld(true)
    scene.traverse(o => { const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (mat) for (const m of Array.isArray(mat) ? mat : [mat]) if (!warmed.has(m)) { warmed.add(m); settled.add(m); texOf(m, texs) } })
    // on a phone only what is in reach of his eyes goes up now; the rest of the town goes up as he comes to it (look/cold.ts)
    cold?.look(performance.now() / 1000)
    // (what was painted once and is not on the card yet does not wait for it as a canvas either: look/painted.ts)
    if (picCap) { let n = 0; for (const t of new Set(texs)) if (putDown(t) && ++n % 12 === 0) await nextFrame() }
    const uniq = [...new Set(texs)].filter(t => !cold?.isCold(t)), scanEnd = performance.now()
    // on a phone the programs come first, while the card is still empty: built on top of a hundred megabytes of pictures is where it was taken
    const onHand = phone && !!level.hood
    if (onHand && gate) {
      // (what leaves out the unseen looks round a little at a time: it is let finish first, drawing nothing, so what is only a speck asks for no program)
      detail?.scan(); detail?.again(); farAt.set(1e9, 0, 0); for (let i = 0; first && i < 16 && restRun >= 0; i++) { aim(0.1); await nextFrame() }
      phase = 'programs'; await firstPrograms(k => onProgress?.(0.5 * k), () => restRun < 0)
    }
    // a weak computer opens on what he is about to see, as a phone does: the programs of his first picture, then the pictures those things
    // wear, and the town comes while he plays (look/programs.ts sends a thing's pictures before it shows it). The pictures of the whole town
    // used to go up before the first program: 24 seconds on the owner's laptop, and the street in front of him was built last (31.12.2026)
    const firstOnly = small && !!level.hood && !!gate && !!first
    if (firstOnly) { const t = performance.now(); phase = 'programs'; await firstPrograms(k => onProgress?.(0.45 * k), () => restRun < 0 || !!away || performance.now() - t > DESK_COMPILE_MS)
      const own: THREE.Texture[] = []; scene.traverseVisible(o => { const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (mat && !inPerson(o)) for (const m of Array.isArray(mat) ? mat : [mat]) if (!gate.waits(m)) texOf(m, own) })
      const now = new Set(own); uniq.splice(0, uniq.length, ...uniq.filter(t => now.has(t))) }
    const picsAt = performance.now(), from = onHand ? 0.5 : firstOnly ? 0.45 : 0, part = onHand ? 0.3 : firstOnly ? 0.3 : 0.5
    let sliceStart = picsAt, batch = 0
    for (let i = 0; i < uniq.length && !away; i++) { upload(uniq[i]!); if (++batch >= 12 || performance.now() - sliceStart >= 5) { onProgress?.(from + part * (i + 1) / uniq.length); phase = `pictures ${i}/${uniq.length}`; await pause(); batch = 0; sliceStart = performance.now() } }
    await sharpen(null); storeFor('play')
    const uploadEnd = performance.now()
    onProgress?.(from + part)
    // both lamp states: the lamps and door lights come on and go off with the hour, and a light count is a program key
    const lamps: THREE.Light[] = [...lampLights, ...doorLights], was = lamps.map(l => l.visible)
    // on a phone the hour's own lamps only, a few things at a time: the whole street sent to the compiler twice in one breath,
    // on top of its pictures, is where a phone lost the card (25.12.2026: 181 programs, two and a half seconds after the
    // pictures). The other hour's programs are made later, while he plays, one handful a second
    if (onHand) {
      phase = 'shapes'
      // and every shape within reach is drawn once here, so his first frame sends nothing new
      const near = (o: THREE.Mesh) => cold?.near(o, ROUND) ?? false, stop = () => restRun < 0 || !!away
      if (!away) await lay.lay(near, stop, k => onProgress?.(0.8 + 0.15 * k))
      // what came to the street while the card was up (a car, a neighbour): it used to be held back, and pop in seconds after
      // the card had gone. It is made ready and laid here too
      warming = false; seenGen = -1; warmGap = 0
      for (let i = 0; first && i < 3 && !stop(); i++) { aim(1 / 60); await nextFrame() }
      for (const till = performance.now() + 5000; first && warmBusy && !stop() && performance.now() < till;) await nextFrame()
      if (!stop()) { cold?.look(performance.now() / 1000); await sendStreet(stop) }
      if (!stop()) await lay.lay(near, stop, k => onProgress?.(0.95 + 0.05 * k))
      // the phone took the card in the middle of it: the loading card stays until the street is laid again (comeBack above)
      if (away) await Promise.race([away, new Promise<void>(r => setTimeout(r, AWAY_CAP))])
      // his first whole picture is drawn here too, at its full size and with its shadows, and the card is asked whether it stands:
      // (the way the street draws every frame, with all that he cannot see left out)
      // on High the phone took it 0.6 s after the loading had gone (report 20261228140648). If it falls it falls under the loading card
      // (what leaves out the unseen looks round a little at a time: it is let finish first, drawing nothing. Measured: 1,439 draws in this frame without it, 700 with it)
      detail?.scan(); detail?.again(); farAt.set(1e9, 0, 0); for (let i = 0; first && picCap && i < 16 && !stop(); i++) { aim(0.1); await nextFrame() }
      // (and the lens has come to rest by then: what it shows from there goes up in portions too, before the picture is drawn whole)
      if (first && picCap && !stop()) { await sendStreet(stop); if (!stop()) await lay.lay(null, stop) }
      // a phone that took the card in these last portions is waited for here as well (reports of 29.12.2026: taken 15.7 s into the
      // loading, and the loading card went 3 ms later over a street with no card under it; the page was closed while it was built again)
      if (away) await Promise.race([away, new Promise<void>(r => setTimeout(r, AWAY_CAP))])
      if (first && picCap && !stop()) { for (let i = 0; i < 2 && !stop(); i++) { while (resting && !stop()) await nextFrame(); detail?.again(); try { render(first.sim, first.view, 1 / 60) } catch { /* drawn on first use instead */ } await pause() }
        for (const till = performance.now() + STANDS_MS; !stop() && performance.now() < till;) await nextFrame()
        if (away) await Promise.race([away, new Promise<void>(r => setTimeout(r, AWAY_CAP))]) }
      lateLamps(lamps)
    }
    // a computer too gets them by the handful, and its loading ends when what is round him is ready: the whole town in one breath,
    // with the wait given up after six seconds, left the opening film standing on it for minutes (29.12.2026)
    const deskHood = !onHand && !!level.hood; let shapesAt = 0, wornAt = 0
    if (firstOnly) { /* they are built */ }
    else if (deskHood && gate) { const t = performance.now(); phase = 'programs'; await firstPrograms(k => onProgress?.(0.5 + 0.25 * k), () => restRun < 0 || !!away || performance.now() - t > DESK_COMPILE_MS) }
    else if (deskHood) void joinLater(await spreadCompile(null, k => onProgress?.(0.5 + 0.25 * k), 12, 0, DESK_COMPILE_MS)).catch(() => undefined)
    // and what his first picture shows goes to its card in portions too, behind the loading: 246 shapes, shadows and faces used to go
    // up inside the first frame of the film, and it stood still
    if (deskHood && first && !away) { const stop = () => restRun < 0 || !!away; phase = 'shapes'; detail?.scan(); aim(1 / 60); await nextFrame(); await lay.lay(null, stop, k => onProgress?.(0.75 + 0.15 * k)); shapesAt = performance.now()
      // (and what the people in it wear: sixteen pictures of a megapixel each went up inside that first frame)
      phase = 'worn'; if (!stop()) { meetCrowd(true); await sendWorn(stop) }
      phase = 'first picture'; onProgress?.(0.93); wornAt = performance.now()
      if (!stop()) { warming = false; try { render(first.sim, first.view, 1 / 60) } catch { /* drawn on first use instead */ } await breathe(renderer.getContext() as WebGL2RenderingContext, nextFrame) } }
    const states = onHand || deskHood ? [] : lamps.length ? [true, false] : [true]
    for (let k = 0; k < states.length; k++) {
      lamps.forEach(l => { l.visible = states[k]! })
      await compileSafe(scene, cam)
      onProgress?.(0.6 + 0.4 * (k + 1) / states.length)
      await nextFrame()
    }
    lamps.forEach((l, i) => { l.visible = was[i]! })
    warming = false; riseIn(gpuHurt() ? RISE_MS * 2 : RISE_MS, gpuHurt() ? 8_000 : 2_000)
    // from here a look waits for a moment nobody sees (human/swap.ts)
    troupe?.unseen(false)
    const info = renderer.info as THREE.WebGLInfo & {programs?: unknown[] | null}
    return {scanMs: Math.round(scanEnd - t0), uploadMs: Math.round(uploadEnd - scanEnd), compileMs: Math.round(performance.now() - uploadEnd), ...(shapesAt && wornAt ? {steps: {programs: Math.round(firstOnly ? picsAt - scanEnd : 0), pictures: Math.round(uploadEnd - picsAt), shapes: Math.round(shapesAt - uploadEnd), worn: Math.round(wornAt - shapesAt), picture: Math.round(performance.now() - wornAt)}} : {}), textures: uniq.length, programs: info.programs?.length ?? 0, ms: Math.round(performance.now() - t0)}
  }
  const footV = new THREE.Vector3()
  const peopleProbe = (r = 30): ReturnType<Stage['people']> => {
    if (!troupe) return null
    const feet: {x: number; z: number; off: number; rank: number}[] = [], looks = new Set<string>(), idles: Record<string, number> = {}
    let n = 0, sk = 0
    for (const root of troupe.roots()) {
      if (!root.visible || !root.parent) continue
      const dx = root.position.x - hero.position.x, dz = root.position.z - hero.position.z; if (dx * dx + dz * dz > r * r) continue
      const h = humanOf(root); if (!h) continue
      n++; looks.add([h.o.top, h.o.pants, h.o.skin, h.o.hair, h.cast, JSON.stringify(h.o.wear ?? {}), h.o.idle].join('|'))
      const ik = h.o.idle ?? '-'; idles[ik] = (idles[ik] ?? 0) + 1
      if (h.model && h.skinned) {
        sk++; root.updateWorldMatrix(true, true); let lo = Infinity
        for (const b of ['ball_l', 'ball_r', 'foot_l', 'foot_r']) { const bn = h.b[b]; if (bn) lo = Math.min(lo, bn.getWorldPosition(footV).y) }
        if (lo < Infinity) feet.push({x: +root.position.x.toFixed(1), z: +root.position.z.toFixed(1), off: +(lo - groundAt(root.position.x, root.position.z)).toFixed(3), rank: h.o.rank ?? 2})
      }
    }
    return {n, skinned: sk, looks: looks.size, idles, feet}
  }
  const stats = (): StageStats => ({stood: {...stops, by: {...stops.by}}, late: {n: late.n, worst: late.worst, at: late.at}, phase, failed: failed.slice(), lateWarm, warming: warmBusy, programs: (renderer.info as THREE.WebGLInfo & {programs?: unknown[] | null}).programs?.length ?? 0, calls: lastCalls, triangles: lastTris, ms: Math.round(govMs * 10) / 10, fps: Math.round(1000 / Math.max(1, govMs)), scale: sharp ? SCALES[gov]! * dprMax : SCALES[gov]!, mirror: mirrorN, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, cold: cold?.count(), card: (c => ({...c, mb: c.mb + opening.mb()}))(stream.stats()), dry: !!day?.dry, wet: day ? Math.round(day.light.wet * 100) / 100 : undefined, cpu: Math.round(cpuMs * 10) / 10, draw: Math.round(drawMs * 10) / 10, pace: Math.round(paceMs), cardMs: onCardTime.ms(), smooth, held: {hurt: gpuHurt(), can: canSm, top: sharp ? sharp.max : dprMax}, lens: {x: +cam.position.x.toFixed(2), y: +cam.position.y.toFixed(2), z: +cam.position.z.toFixed(2), near: +cam.near.toFixed(2), fov: +cam.fov.toFixed(1), arm: +armK.toFixed(2)}})
  /** the match the ground watches, this frame: how near a goal the ball is, for the stand's sound (HoodHost) */
  let crowdNow: {danger: number; since: number | null; phase: string} | null = null
  const pickAt = (nx: number, ny: number) => {
    const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(nx, ny), cam)
    return rc.intersectObjects(scene.children, true).filter(h => h.object.visible).slice(0, 6).map(h => {
      const names: string[] = []; for (let p: THREE.Object3D | null = h.object; p && p !== scene; p = p.parent) names.push(p.name || p.type)
      const g = (h.object as THREE.Mesh).geometry
      const mc = ((h.object as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined)?.color, o = h.object
      return {path: names.join(' < '), d: +h.distance.toFixed(2), role: (h.object.userData.role as string) ?? null, col: mc?.getHexString?.() ?? null, at: [o.position.x, o.position.y, o.position.z, o.scale.x, o.scale.y, o.scale.z].map(v => +v.toFixed(2)), ud: Object.keys(o.userData).join(','), tris: g?.index ? g.index.count / 3 : (g?.attributes?.position?.count ?? 0) / 3}
    })
  }
  const profile = (byCalls = false) => {
    const rows = new Map<string, {name: string; tris: number; n: number; skinned: boolean}>()
    // only what this camera draws: on its layer and inside its frustum (what costs a call in the main pass)
    const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    scene.traverseVisible(o2 => {
      const m = o2 as THREE.Mesh & {count?: number; isInstancedMesh?: boolean; isSkinnedMesh?: boolean}
      if (!(m.isMesh || (o2 as THREE.Points).isPoints) || !m.geometry) return
      if (!o2.layers.test(cam.layers) || (o2.frustumCulled && !(m.isSkinnedMesh ? true : fr.intersectsObject(o2)))) return
      const g = m.geometry, per = (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3, inst = m.isInstancedMesh ? m.count ?? 1 : 1
      let par: THREE.Object3D | null = o2, path = ''
      for (let d = 0; par && d < 4; d++, par = par.parent) path = (par.name || par.type) + (path ? '/' + path : '')
      const key = `${path}|${g.type}|${Math.round(per)}`, r = rows.get(key) ?? {name: `${path} ${g.type} ${Math.round(per)}t${m.isInstancedMesh ? ' x' + inst : ''}`, tris: 0, n: 0, skinned: !!m.isSkinnedMesh}
      r.tris += per * inst; r.n++; rows.set(key, r)
    })
    return [...rows.values()].sort((a, b) => byCalls ? b.n - a.n : b.tris - a.tris).slice(0, byCalls ? 400 : 40).map(r => ({...r, tris: Math.round(r.tris)}))
  }
  const programs = () => ((renderer.info as THREE.WebGLInfo & {programs?: {name: string; cacheKey: string}[] | null}).programs ?? []).map(p => `${p.name}|${p.cacheKey.length}`)
  const textures = () => { const out = new Set<string>(); scene.traverse(o => { const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (mat) for (const m of Array.isArray(mat) ? mat : [mat]) { const t: THREE.Texture[] = []; texOf(m, t); for (const x of t) { const im = x.image as {width?: number; height?: number; src?: string} | null; out.add(`${x.uuid.slice(0, 6)} ${o.name || (o.parent?.name ?? '')} ${m.type} ${im?.src ? im.src.split('/').slice(-2).join('/') : `${im?.width ?? 0}x${im?.height ?? 0}`}`) } } }); return [...out] }
  const actSoon = (kind: import('../hood/acts3d/types').ArenaFrame['scene']['k']) => { /* who is in the scene has his look here before it opens: nobody changes in front of him */ if ((kind === 'hush' || kind === 'flight') && troupe && lookRows.length) for (const m of [kind === 'hush' ? motherLook() : null, storyLook('elder', 32, spec.skin, lookRows)]) if (m) void loadLook(m, !lite).catch(() => undefined)
    void arena?.soon(kind).then(g => { if (g) return compileSafe(g, cam, scene) }).catch(() => undefined) }
  /** what he has on, put on him: every frame, and by hand while the street behind a screen stands still (`dress`) */
  const wearHim = (hood: {shirt?: boolean; wear?: import('../hood/kitWear').KitWear | null; ink?: HoodInk | null} | null | undefined, unknown: boolean, held: boolean): void => {
    const want = !unknown && (hood?.shirt !== false || !!shopping?.shot()?.wear) && !held
    // his own clothes (closet.ts) are on him whether or not he has a shirt yet
    const own = hood?.wear ?? null, kw = want ? shopping?.shot()?.wear ?? own : null, mine = unknown ? null : kw ? kw.outfit ?? null : own?.outfit?.parts ? own.outfit : null, kk = kw?.key ?? mine?.key ?? (unknown ? 'unknown' : '')
    if (troupe && level.hood && (want !== shirtOn || kk !== wornKey)) { shirtOn = want; wornKey = kk; const over = mine, tex = kw && !kw.bare && !over?.print ? cloths.of(kw.worn, kw.print) : null, last = wornKit; wornKit = kw?.worn ?? (held ? own?.worn : null) ?? null; troupe.recast(hero, heroCast, {top: want ? (kw ? (kw.bare && !over?.parts?.top ? PLAIN_TOP : kw.main) : skin.p) : unknown ? '#59636f' : PLAIN_TOP, outfit: over, jersey: tex && kw ? {neck: kw.worn.neck, tex} : null, kitKey: tex ? kk : '', trim: kw && tex ? kw.collar : pilotCity && !want && !unknown ? skin.p : undefined}); dressHero(); if (last && last.id !== wornKit?.id) cloths.forget(last) }
    // (held out to him, not on him yet: its print is made ready, or he would put on a plain one)
    if (held && own?.worn && !own.bare && !own.outfit?.print) cloths.of(own.worn, own.print)
    // his tattoos: looked at when they change and a few times a second besides, because a shirt that has just arrived is a new arm
    { const ink = unknown || !level.hood ? null : hood?.ink ?? null, k = ink ? inkKey(ink.marks) : ''; if (k !== inkSaid || k && inkBeat++ % 12 === 0) { inkSaid = k; inked.wear(humanOf(hero)?.model, ink?.marks ?? [], ink?.facts ?? null) } }
  }
  const dress = (hood: Parameters<typeof wearHim>[0]): void => { wearHim(hood, false, false); const t = performance.now() / 1000; for (let i = 0; i < 6; i++) pose(hero, {speed: 0}, t + i * 0.05, 0.05); troupe?.update(cam.position, hero, undefined, cam) }
  const heroPhoto = (alone = false, at?: InkPart, big = false): string | null => {
    // alone: everything but him and the lights leaves the picture for one frame, and comes back
    const gone: THREE.Object3D[] = [], sky = scene.background, bright = renderer.toneMappingExposure
    const clear = () => { let at: THREE.Object3D = hero; while (at.parent) { for (const c of at.parent.children) if (c !== at && c.visible && !(c as THREE.Light).isLight && !(c as THREE.Camera).isCamera && !c.getObjectByProperty('isLight', true)) { c.visible = false; gone.push(c) } at = at.parent } }
    const was = {p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, near: cam.near, shown: hero.visible}
    try {
      hero.visible = true; if (alone) { clear(); renderer.toneMappingExposure = Math.max(bright, 1.12) }
      const all = o.canvas.height, seen = Math.min(all, o.canvas.width / .74) // (the lens is as wide as the part of the canvas that is kept)
      aimPortrait({who: 'hero', at: 'body', yaw: 14, dist: child ? 2.3 : 3.05, fov: THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(17)) * all / seen))}); cam.near = portraitNear
      if (at === 'neck') for (const s of (hero.userData as FigureData).scarf ?? []) if (s.visible) { s.visible = false; gone.push(s) }
      { const m = at ? humanOf(hero)?.model : null, q = m && at ? inked.view(m, at) : null; if (q) { const k = at === 'neck' ? 4.2 : at === 'calfL' || at === 'calfR' ? 1.75 : 2.7; cam.position.copy(q.p).addScaledVector(q.out, q.long * k); cam.position.y += q.long * 0.35; cam.lookAt(q.p); cam.near = 0.05 } }
      cam.updateProjectionMatrix(); cam.updateMatrixWorld()
      // (a phone sends him only. A round of the whole street here, with everything but him put out of sight, brought all that stands behind
      //  the doors round him in one frame: 34 MB, the gate on a slow machine, 30.12.2026)
      if (picCap) hero.traverseVisible(o => { const m = o as THREE.Mesh; if (!m.material || !m.geometry) return; cold?.want(m); const own: THREE.Texture[] = []; for (const x of Array.isArray(m.material) ? m.material : [m.material]) texOf(x, own); for (const t of own) if (!onCard(t) && !refused.has(t) && !(t as THREE.Texture & {isRenderTargetTexture?: boolean}).isRenderTargetTexture) sendSeen(t) })
      else cold?.look(performance.now() / 1000)
      const {width: W, height: H} = o.canvas, h = Math.min(H, W / .74), k = h * .74, c = document.createElement('canvas'), PW = big ? 888 : 444, PH = big ? 1200 : 600; c.width = PW; c.height = PH
      const g = c.getContext('2d', {willReadFrequently: alone})!, shot = () => { if (picCap && warmOn) lastLook(); composer.render(); stepBack(); g.clearRect(0, 0, PW, PH); g.drawImage(o.canvas, (W - k) / 2, (H - h) / 2, k, h, 0, 0, PW, PH) }
      if (alone) { // before a light wall and a dark one: what changes between them is wall, what stays is him
        scene.background = new THREE.Color('#ffffff'); shot(); const A = g.getImageData(0, 0, PW, PH).data; scene.background = new THREE.Color('#000000'); shot(); const pic = g.getImageData(0, 0, PW, PH), B = pic.data, wall = Math.max(24, A[1]! - B[1]!)
        for (let i = 0; i < B.length; i += 4) { const a = 1 - Math.min(1, Math.max(0, (A[i + 1]! - B[i + 1]!) / wall)); if (a > 0.02) { for (let q = 0; q < 3; q++) B[i + q] = Math.min(255, B[i + q]! / a) } B[i + 3] = a > 0.02 ? a * 255 : 0 }
        g.putImageData(pic, 0, 0); return c.toDataURL('image/webp', .9) }
      shot()
      return c.toDataURL('image/jpeg', .88)
    } catch { return null } finally { for (const g of gone) g.visible = true; if (alone) { scene.background = sky; renderer.toneMappingExposure = bright }
      hero.visible = was.shown; cam.position.copy(was.p); cam.quaternion.copy(was.q); cam.fov = was.fov; cam.near = was.near; cam.updateProjectionMatrix(); cam.updateMatrixWorld() }
  }
  /** the supporters of a flat game (hood/acts/people.ts), made the first time an act asks: plain clothes of nobody's colour, the top takes the scene's */
  const paperFolk = new Map<string, THREE.Group>()
  const paperBody = (who: import('../hood/acts/people').StillWho): THREE.Object3D | null => {
    if (who === 'me') return hero
    if (who === 'dad') return named.get('dad') ?? null
    const had = paperFolk.get(who); if (had || !troupe) return had ?? null
    const F = PAPER_FOLK[who], cast = castFor(F.is), neutral = '#59626d'
    const outfit: Outfit = {id: `paper-${who}`, key: `paper-${who}`, top: {cut: F.cut, a: neutral, b: '#efe8da', c: '#efe8da', long: F.long}, kit: null, bottom: {cut: F.legs ?? 'jeans', a: F.pants, b: F.pants}, shoes: null, pieces: F.cap ? [{id: 'cap', a: skin.p, b: '#efe8da'}] : [], hat: !!F.cap, scarf: !!F.scarf}
    const f = sceneFig(`paper:${who}`, cast, {top: neutral, pants: F.pants, skin: SKIN_TONES[F.tone % SKIN_TONES.length], hair: F.is.grey ? BARRY.hair : HAIR[F.hair % HAIR.length], height: F.height, child: F.is.child, scarf: F.scarf ? scarfOf : null, pack: false, noBlob: true, rank: 1, seed: F.seed, wear: {beard: F.beard, glasses: F.glasses, hair2: F.hair2}, drop: ['Acc_beanie', 'Acc_cap_flat', ...(F.glasses ? [] : ['Acc_glasses_round'])], outfit},
      () => figOf({kit: false, top: neutral, longSleeves: F.long, pants: F.pants, hair: HAIR[F.hair % HAIR.length], hairStyle: 'short', skinTone: SKIN_TONES[F.tone % SKIN_TONES.length]}))
    f.visible = false; scene.add(f); paperFolk.set(who, f); return f
  }
  // nobody is photographed on the small copy of his picture that a far man stands with (look/stream.ts): his own is asked for first, for a moment at the most
  const askedAt = new WeakMap<THREE.Object3D, number>()
  const soft = (f: THREE.Object3D): boolean => {
    const t0 = askedAt.get(f) ?? performance.now(); askedAt.set(f, t0); if (performance.now() - t0 > 4000) return false
    let wait = false; const ts: THREE.Texture[] = []; f.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; for (const x of Array.isArray(m) ? m : m ? [m] : []) texOf(x, ts) })
    for (const t of new Set(ts)) { upload(t); if (!stream.sharp(t, 1024)) wait = true }
    return wait
  }
  const photographer = troupe && level.hood ? createStills({renderer, scene, hemi, key, body: paperBody, coming: f => troupe!.coming(f) || soft(f), choose: c => troupe!.update(c.position, null, undefined, c), send: f => { if (picCap) sendUnder(f, uploaded, t => { try { stream.put(t) } catch { /* drawn on first use instead */ } }) }}) : null
  if (photographer) keep(photographer)
  const stills = (asks: readonly import('../hood/acts/people').StillAsk[], fine = false) => photographer && !resting ? photographer.shoot(asks, fine) : []
  return {tidy, returned: () => away, opening, laying: () => resting, heroPhoto, stills, dress, actSoon, peopled: () => (!level.hood?.stand || !troupe ? 2 : peopled), crowd: () => crowdNow, pick: pickAt, photo: () => { try { composer.render(); return o.canvas.toDataURL('image/jpeg', 0.86) } catch { return null } }, shopping, setShopHeld: (shop, url) => { for (const k of ['club', 'fanlife'] as const) shopDress[k]?.held(k === shop ? url : null) }, setShops: o => { for (const k of ['club', 'fanlife'] as const) { const u = o[k]; if (u) shopDress[k]?.setShirts(u) } }, warm: warmUp, rest, settle: (capMs?: number) => arrivals.settle(capMs), programs, textures, render, resize, viewYaw, steerYaw, look: (dy, dp) => { if (eyes.on) { eyes.by(dy, dp); return } lookPend += dy; lookPitch = THREE.MathUtils.clamp(lookPitch + dp, -0.45, 0.6); lookT = performance.now() / 1000 }, pet: () => { const p = pets?.now(); return p ? {x: p.dog.x, z: p.dog.z, mode: p.dog.mode, asks: p.dog.act === 'wait', cat: {x: p.cat.x, z: p.cat.z, up: p.cat.up}} : null },
    petPlay: what => { pets?.play(what, {x: hero.position.x, z: hero.position.z, face: what === 'kick' ? viewYaw() : hero.rotation.y}); petAct = {what, t: 0} },
    ray: (nx, ny) => { cam.updateMatrixWorld(); const v = new THREE.Vector3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize(); return {o: [cam.position.x, cam.position.y, cam.position.z], d: [v.x, v.y, v.z]} }, project, personAt: id => hoodDress?.at(id) ?? null, captionAt, voiceAt, handsAt, setAge, setRoom: d => roomDressing?.set(d), setGone, setClock, setFamilyCar: (c, driving) => { famCar = c; famDriving = !!c && driving }, leaveBike: () => { parked = false; mountK = 0; fastK = 0; riding = false; bikeOff.x = 0; bikeOff.z = 0 }, setBusRide: r => { busRide = r }, smash, cityFocus: id => { horizonFocus = id; horizon?.focus(id) }, cityHorizon: () => horizon?.probe() ?? null, setBoards: (urls, crest) => bills?.show(urls, crest), setStickers: (list, wing) => { faces = list; faceWing = wing ?? null; faceT = 1 }, shirt: () => wornKit?.id ?? '', stickerFaces: () => stickerIx.map(i => (pickups[i]!.item.userData.face as string | null | undefined) ?? null), bills: () => bills?.probe() ?? null, people: peopleProbe, street: () => hoodDress ? {shutter: hoodDress.shut, bodies: lifeDress?.bodies() ?? {}} : null, stats, profile, portrait: p => { portraitQA = p; const f = p ? portraitFig(p.who) : null, h = humanOf(f); f?.updateWorldMatrix(true, true); if (!h) return null
    // the face in numbers, from the posed, skinned geometry in the world (metres): skull top (Head mesh), eye line and one
    // eyeball (Eyes mesh), hair top, feet; head height = 2 × (skull top − eye line) (the eyes sit half way down a head)
    const wbox = (name: string) => { const o = h.model?.getObjectByName(name); if (!o) return null; const bx = new THREE.Box3(); o.updateWorldMatrix(true, true); o.traverse(n => { const sm = n as THREE.SkinnedMesh; if (!sm.isMesh) return; if (sm.isSkinnedMesh) { sm.computeBoundingBox(); bx.union(sm.boundingBox!.clone().applyMatrix4(sm.matrixWorld)) } else { sm.geometry.computeBoundingBox(); bx.union(sm.geometry.boundingBox!.clone().applyMatrix4(sm.matrixWorld)) } }); return bx.isEmpty() ? null : bx }
    let m: Record<string, number> | null = null
    // measured in the bind pose (a pitched head would move the eye line): the skeleton is posed, its given scales put back
    const skel = (() => { let k: THREE.Skeleton | null = null; h.model?.traverse(n => { const sk = (n as THREE.SkinnedMesh).skeleton; if (sk && !k) k = sk }); return k as THREE.Skeleton | null })()
    const keep3 = skel ? skel.bones.map(b => [b.position.clone(), b.quaternion.clone(), b.scale.clone()] as const) : []
    if (skel && p!.at !== 'body') { skel.pose(); skel.bones.forEach((b, i) => b.scale.copy(keep3[i]![2])); h.model?.updateMatrixWorld(true) }
    if (h.model && p!.at !== 'body') { const hd = wbox('Head'), ey = wbox('Eyes'), hr = wbox('Hair'), foot = f!.getWorldPosition(new THREE.Vector3()).y
      const sh = wbox('Shoes') ?? wbox('Body'); void foot
      if (hd && ey && sh) { const eyeLine = (ey.min.y + ey.max.y) / 2, skull = hd.max.y, headH = 2 * (skull - eyeLine), H = Math.max(skull, hr?.max.y ?? 0) - sh.min.y
        const eyeD = Math.min(ey.max.y - ey.min.y, (ey.max.z - ey.min.z) * 1.0), span = Math.max(ey.max.x - ey.min.x, ey.max.z - ey.min.z)
        m = {H: +H.toFixed(3), headH: +headH.toFixed(3), headsTall: +(H / headH).toFixed(2), headFrac: +(headH / H).toFixed(3), eyeD: +eyeD.toFixed(4), eyeFrac: +(eyeD / headH).toFixed(3), eyeSpanFrac: +(span / headH).toFixed(3), hairOver: +(((hr?.max.y ?? skull) - skull) / headH).toFixed(3)} } }
    // the skeleton back as the clips left it (the mixer writes only what changes: a posed bone would stay posed)
    if (skel && p!.at !== 'body') { skel.bones.forEach((b, i) => { b.position.copy(keep3[i]![0]); b.quaternion.copy(keep3[i]![1]); b.scale.copy(keep3[i]![2]) }); h.model?.updateMatrixWorld(true) }
    const mats: Record<string, {e: string; ei: number; c: string; r: number}> = {}
    h.model?.traverse(n => { const mm = (n as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (mm && (n as THREE.Mesh).isMesh && !Array.isArray(mm) && !mats[mm.name]) mats[mm.name] = {e: mm.emissive?.getHexString() ?? '', ei: mm.emissiveIntensity ?? 0, c: mm.color?.getHexString() ?? '', r: mm.roughness} })
    const at = (bn: string) => { const b = h.b[bn]; if (!b) return null; const w = b.getWorldPosition(new THREE.Vector3()); return f!.worldToLocal(w).toArray().map(v => +v.toFixed(4)) }
    const pts = h.model ? {handR: at('hand_r'), handL: at('hand_l'), head: at('head'), chest: at('spine_03'), idxR: at('index_03_r'), pelvis: at('pelvis'), pos: f!.getWorldPosition(new THREE.Vector3()).toArray().map(v => +v.toFixed(3)), t: performance.now()} : null
    return {cast: String(h.asset?.id ?? h.cast), rank: h.o.rank ?? 2, skinned: !!h.model && h.skinned, height: h.o.height, scale: h.scale, m, mats, aim: lastAim, pts} }, dispose}
}
