'use client'
import {failWhy, fetched} from '@/lib/life/hood/fetched'
import {hasStreet} from '@/lib/life/hood/pilots'
import {facesReady} from '@/lib/life/type'
import {streetIndex} from '@/lib/life/hood/district/streetIndex'
import {StreetSignal} from './StreetSignal'
import {LifeReport} from './LifeReport'
import {nearby as signalAt} from '@/lib/life/hood/district/secrets'
/**
 * LIFE · the hood — the game. A full shell around the open neighbourhood: title, new life, intro cinematic, pause, district map,
 * kit bag, conversations, job card. `lib/life/hood/shell.ts` is the flow, `run.ts` the street's rules, `talk.ts` the conversations,
 * `rush-render/stage.ts` the picture. This file owns the input and wires them; every string comes from `lib/life/hood/words.ts`.
 * Nothing here ends the game: a device that cannot draw the street shows a card, nothing else is a fail state.
 */
import {leaveBeside,leaveCompany,stayBeside,walkTogether,type Beside,type Company, halfStepBack} from '@/lib/life/hood/district/company'
import {deadline, fare, rides, type Ride} from '@/lib/life/hood/journey'
import {ScreenHead, type KitTab} from './ScreenHead'
import {firstUse, FIRST_USE_MS, replayTips, type FirstUse} from '@/lib/life/hood/firstUse'
import {idsOfYears, yearsOfSave} from '@/lib/life/hood/kitIds'
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {HOOD, hoodLevel, hoodSpec, type HoodClub} from '@/lib/life/hood/level'
import {approachBand, approachCue} from '@/lib/life/hood/streetApproach'
import {cityLevel} from '@/lib/life/hood/district/level'
import {busLanes, laneAt} from '@/lib/life/hood/district/footprints'
import {beside, cumOf, drive, droneK, lineOf as busWay, passed, shelterOf, rideClock, rideFrom, rideTo, stopNear} from '@/lib/life/hood/district/bus'
import {openStep, personNear, startHood, stepHood, type HoodEvent, type HoodRun} from '@/lib/life/hood/run'
import {HOOD_WORDS, hoodWord, type HoodKey} from '@/lib/life/hood/words'
import {offGrass, onGrass as gatherGrass, type OnGrass} from '@/lib/life/hood/district/grass'
import {HIS_MATCH} from '@/lib/life/hood/story/his-match'
import {byOf} from '@/lib/life/hood/story/givers'
import {byTheRadio, calledBack, goesIn, outInto, ownDoor, yesInside} from '@/lib/life/hood/district/indoors'
import {metThere, THERE} from '@/lib/life/hood/story/whose-line'
import {bringTo, canCome, COMES, comesStep, homeward, letGo, putBack, setOff, staysWith, whoComes, type Comes} from '@/lib/life/hood/district/comes'
import {IDLE, STEP, doorReturn, handBack, openGround, standSpot, stepTarget, streetOn, streetYawAt, walkPace, type Input} from '@/lib/life/rush/sim'
import {bootAge, heroBody} from '@/lib/life/rush-render/human/age'
import {packetRoom} from '@/lib/life/hood/firsts'
import {answerFilm} from '@/lib/life/hood/answers'
import {atHome, echoFilm, echoReply, endFilmOf, endOf, endSays, isEcho, isEnd, isFamily, isLook, liesIn, lookFilm, momentFilm, momentReply, saidWhole} from '@/lib/life/hood/family-turns'
import {saysOf} from '@/lib/life/hood/family-says'
import type {Say} from './FilmSay'
import {acrossFrom, besideSeat, calledOver, stepToChair, tableOf as dadTableAt} from '@/lib/life/hood/district/dadTable'
import {atTheTable, inTheStand, TURN_FILM_IDS, TURN_FILMS, TURN_HOME, TURN_SHOTS, turnRoom, type TurnFilmId} from '@/lib/life/hood/turns'
import {STAND_WITH, askSpot} from '@/lib/life/hood/stand-turns'
import {guideFlag, guideNext, type GuideId} from '@/lib/life/hood/guide-first'
import {QUIET as WON_QUIET, WON, WON_COUNT, wonAfter, wonFilm, wonRoom, saidOnly, type Won} from '@/lib/life/hood/triumph'
import type {PersonId, PlaceId} from '@/lib/life/hood/types'
import {accentFor, brandAccent, hotFor, inkFor, cleanName, initialShell, isCrane, isFull, reduce, type Shell, type ShellEvent} from '@/lib/life/hood/shell'
import {advance, choose, feelOf, nodeOf, talkScript, type TalkChoice, type TalkNode, type TalkScript} from '@/lib/life/hood/talk'
import {AIM, THREE_FLAG, ballAim, ballYours, hoodAmbient, oneBall, say as sayInStreet, stepAmbient, type AmbState} from '@/lib/life/hood/ambient'
import {callsNow} from '@/lib/life/hood/meet'
import {bagOf} from '@/lib/life/hood/bag'
import {hudTarget, metresTo, ringProgress, routeTo} from '@/lib/life/hood/district'
import {forgetGpuHurt, gpuHurt, noteGpuHurt} from '@/lib/life/rush-render/look/sharp'
import {cardName, deskCard} from '@/lib/life/rush-render/look/card'
import {lightStreet, onPhone as handheld} from '@/lib/life/rush-render/look/diet'
import {keepSpot, sign, takeSpot} from '@/lib/life/hood/spot'
import {AWAY_MS, LOST_MS, backWhy, noteBack, takeBack} from '@/lib/life/hood/comeBack'
import {Sorry, type SorryWhy} from './Sorry'
import {bootPrefs, pickQuality} from '@/lib/life/hood/bootPrefs'
import {boxReport, openBox, RAN_BEATS, ranKey, ranReport, readBox, sendBox} from '@/lib/life/hood/blackbox'
import {BEAT_MS, chose, fell, markUp, openOn, sessionOf, tabName, type Rung} from '@/lib/life/hood/spare'
import type {SettleReport} from '@/lib/life/rush-render/arrivals'
import {browserStore, DEFAULT_SETTINGS, markOpen, outOfShut, parseSave, readSave, restore, snapshot, writeSave, writeSettings, type HoodSave, type HoodSettings} from '@/lib/life/hood/save'
import {choose as chooseLife, claimSigned, pullLife, syncLife} from '@/lib/life/hood/cloud'
import {CloudCard} from './CloudCard'
import type {Quality, Stage} from '@/lib/life/rush-render/stage'
import {drawAtlasMini} from '@/lib/life/hood/map/mini'
import {Hud, paintActions, pressAct, RING_LEN, type Banner} from './Hud'
import {AimPath, PowerArc} from './kit/Kit'
import {HudSettings} from './HudSettings'
import {PeopleWork} from './PeopleWork'
import {peopleWorkOf} from '@/lib/life/hood/people'
import {applyPrint, readPrint} from '@/lib/life/hood/print'
import {afterPick, castBookName, castEntry, castHere, castMeet} from '@/lib/life/hood/castBook'
import {localVars} from '@/lib/life/hood/story/drama/local'
import {localShown} from '@/lib/life/hood/local-words'
import {DRAMAS, FARES, dramaActDone, dramaById, lineKey, dramaChoose, dramaFor, dramaScript, dramaStay, parseDramaEffect, type DramaOutcome} from '@/lib/life/hood/story/drama'
import {dramaFace} from '@/lib/life/hood/story/drama/faces'
import {portraitOf} from '@/lib/life/hood/portraits'
import {WORKER_CLUB, WORKER_PLACES, fillPorted, loadWorker, workerDrama, workerFor, workerNext, workerTalkNow} from '@/lib/life/hood/story/drama/worker'
import {registerBuilt} from '@/lib/life/hood/story/drama'
import {addHoodWords} from '@/lib/life/hood/words'
import {addStoryWords, storyKnown, STORY_WORDS} from '@/lib/life/hood/story/words'
import {playerMeet, playerFace, signedKeepWords, type MeetPlace} from '@/lib/life/hood/story/drama/players'
import {greatAt, nightDays, waitingNow, greatKeepWords, greatRowsOf, greatWatch, greatYears} from '@/lib/life/hood/story/drama/great'
import {checkInDue, CHECK_INS} from '@/lib/life/hood/story/drama/checkins'
import {entryHook, exitHook, sayHook, withHook} from '@/lib/life/hood/story/drama/hooks'
import {LIFE_DECISIONS} from '@/lib/life/hood/story/drama/love'
import type {CastSpot} from '@/lib/life/hood/castPlace'
import {CareerDesk} from './CareerDesk'
import {deskOf, settleDesk, type DeskKind} from '@/lib/life/hood/desk'
import {CHECKPOINT_MS, lifeOf, onHide, wakeWanted} from '@/lib/life/hood/lifecycle'
import {makeWake, type WakeNav} from '@/lib/life/hood/wake'
import {realShopOf, type Leave} from '@/lib/life/hood/realShop'
import {LeaveCard} from './LeaveCard'
import {GIVE_TO, canGive, give, type GiveTo} from '@/lib/life/hood/give'
import {CardBtn, LgCard} from './card/Card'
import {ShopModal, type ShopMode} from './ShopModal'
import {ShopFloor, type FloorApi} from './ShopFloor'
import {floorLives, floorMoves, floorOwns} from '@/lib/life/hood/shopFloor'
import {openTo} from '@/lib/life/hood/merchants'
import {commit, kindFlag, storeOf, type ShirtItem} from '@/lib/life/hood/stores'
import {inShop, shopUse, type ShopId, type ShopSpot, type ShopUse} from '@/lib/life/hood/places/shop'
import {inVenue, frontHeld, venueUse, type VenueSpot} from '@/lib/life/hood/places/venue'
import {MOUNT, noRide, type NoRide} from '@/lib/life/hood/riding'
import {atTicketOffice, STUB_KEEP, ticketHand, ticketUse, tornAtGate, tornFlag} from '@/lib/life/hood/places/ticketOffice'
import {swapHref, swapRail, wearReal, type RealShirt} from '@/lib/life/hood/swapRoom'
import {homeVenue} from '@/lib/life/hood/story/grownup'
import {venueSigns} from '@/lib/life/hood/places/venueSigns'
import {inkHim, inkOn, inkWall, INK_FROM, INK_PARTS, INK_ROOM, type InkFacts, type InkMark, type InkPart} from '@/lib/life/hood/ink'
import {atDoor, heldAt, homesShut, SHUTTABLE} from '@/lib/life/hood/homesShown'
import {bringMax, ADOPT_AGE, ADOPT_MAX, adopt, adoptedCount} from '@/lib/life/hood/pets'
import {petLine, petLineFlag} from '@/lib/life/hood/petMind'
import {TAP, isTap, pathTo, touched, type Touchable} from '@/lib/life/hood/touch'
import {fixtureUse, usable} from '@/lib/life/hood/places/fixtures'
import {DEFAULT_HUD, denyFor, greetingKey, overFace, promptAt, readHud, rectsMeet, scrimNow, scrimPct, TEXT_SCALE, writeHud, type HudPrefs} from '@/lib/life/hood/hud'
import {measureUnder} from './glassProbe'
import {wearLivery} from '@/lib/club-livery'
import {Talk, type Said} from './Talk'
import {Remark} from './Bubble'
import {rowSpot, standFlag, standKey, standLine, type StandWhen} from '@/lib/life/hood/story/match-stand'
import {beatsOf, runMs, unquote, type Beat as Breath} from '@/lib/life/hood/speech/speech'
import {beatSaid, STAND_TALKS} from '@/lib/life/hood/speech/staged'
import {onPhone} from '@/lib/life/hood/speech/where'
import {besideHim, ourSide, talkView} from '@/lib/life/hood/speech/view'
import {isMother} from '@/lib/life/hood/looks'
import {Cinematic, Pause, Settings, StoryCard, type StoryCardView} from './Screens'
import {Boot, NameEntry, Title, Walk} from './Walk'
import {walkEra} from '@/lib/life/hood/walk'
import {MapScreen, type MapGiver} from './MapScreen'
import {cityBeat} from '@/lib/life/hood/city/beats'
import {sightAt, sightsOf, type SightId} from '@/lib/life/hood/district/sights'
import {WatchCard} from '../watch/WatchCard'
import {slateDate, watchForNight, watchWord, type WatchKey} from '@/lib/life/watch'
import {knows, view} from '@/lib/life/hood/spoiler'
import {ask as askStreet, lastLived, moodFlag, newBrain, type Reaction, type StreetCtx} from '@/lib/life/hood/streetBrain'
import {loadStep} from '@/lib/life/hood/matchday'
import {mapStep, savedLayout} from '@/lib/life/hood/story/pace'
import {studioBusy} from '@/lib/life/hood/acts/scenes/sprites'
import {clothOf as kitRed} from '@/lib/life/hood/acts/scenes/look'
import {NIGHT_TOLD} from '@/lib/life/hood/story/matchday-day'
import {onTheRadio, chapterEnd, liveFlag, liveKeep, liveKept, due as liveDue, liveCue, liveLine, minuteAt, momentAt, matchClock, LEAVE_AFTER, timeline, MATCH_SECONDS, BIG_MATCH_SECONDS, type LiveEv, type Timeline, type Way as LiveWay} from '@/lib/life/hood/liveMatch'
import {chapter as chapterOf, MATCHDAY, missionById, stageOf as stageOfAge, storyWord} from '@/lib/life/hood/story'
import {SET_OFF, setOff as setsOff, setOffInput, setOffStep, type SetOff} from '@/lib/life/hood/setOff'
import {looseIx, bringerOf, ON_THE_LINE, bringTalk, holdAfter, withoutDrop, walkTo, walkToTalk, startAt as lifeAt, applyEffect, beatsAfter, carried, closeTalk, complicationTalk, turnKey, finishStory, dueNow, homeAfter, missionWaits, owesTurn, turnNow, whistleOwed, focusOf, giversOf, keepOff, newPlay, openingBeat, planKey, planWay, stepDone, storyLevel, storyTalk, syncOffers, wantsClose, wantsComplication, type Beat, type StoryPlay} from '@/lib/life/hood/story/play'
import {castFace, loadFlow, pick, PLATE_HINT, urlOf, type FlowManifest} from '@/lib/life/hood/flowRef'
import {CLUB_TOWN, TOWN_PEOPLE} from '@/lib/life/flowArtSpec'
import type {ArchiveRef} from '@/lib/life/universal/types'
import {WORKER_PAPER, workerDoc, workerFace, workerPlate} from '@/lib/life/hood/workerArt'
import {insertOf, ITEM_ART} from '@/lib/life/hood/keepArt'
import {noteOfKeep} from '@/lib/life/hood/keepFrom'
import {enLine, thingOnCard} from '@/lib/life/hood/saidThing'
import {fresh as notJustShown} from './lately'
import {cameNow, keepKey, keepLook, keepYear} from '@/lib/life/hood/keepName'
import {CAST_OF_PERSON, CAST_WHO, castName, type CastWho, castPlate, castWhoAt, packNamesOf} from '@/lib/life/hood/cast'
import {BagScreen} from './BagScreen'
import {FoundCard} from './FoundCard'
import {COLD_OPEN, feelAfterCards, feelEffect, feelFinish, feelHud, feelInside, feelStart, feelStep, feelVars, newFeel, type FeelHud, type FeelNote, type FeelState} from '@/lib/life/hood/story/feel/session'
import {heartOf, recapOf} from '@/lib/life/hood/story/feel/voice'
import {goneWord, OPEN, openMeasure, openingShows, slateKey as slateKeyOf, slateMayFire} from '@/lib/life/hood/accept'
import {rainOf} from '@/lib/life/hood/rain'
import {dragOf, EYES, eyesStep} from '@/lib/life/hood/eyes'
import {crossed, maybeCome, newRoam, passes, passedFlag, ROAM, roaming, roamStep, wordDue, type Roam} from '@/lib/life/hood/roam'
import {mayPassBy} from '@/lib/life/hood/story/order'
import {clockAfter, clockLabel, dayPart, FIRST_CLOCK, missionStart, wrapDay} from '@/lib/life/hood/daylight'
import {GATES_FILL, groundFull, lastWhistle} from '@/lib/life/hood/groundDay'
import {crewsNow} from '@/lib/life/hood/crews'
import {cityAir, greenAt, roomKind, soundScene} from '@/lib/life/hood/soundScene'
import {direct, moodOf, musicGain, musicMoment, musicPlace, type MusicPlace} from '@/lib/life/hood/music'
import {setSfxSink} from '@/lib/life/hood/sfx'
import {townOfClub} from '@/lib/life/hood/bills'
import {streetLine, type StreetWho} from '@/lib/life/hood/streetTalk'
import {passedBar, WAY, wayOpen, wayX} from '@/lib/life/hood/places/wayIn'
import {atBarrier, inStand, inTunnel, onWalkway, pitchCentre, standHeight, throughGate, walkwaySpot} from '@/lib/life/hood/places/stand'
import {terraceFlags, type Terrace} from '@/lib/life/hood/terrace'
import {concourseOf, metFlag} from '@/lib/life/hood/concourse'
import {rivalNight, RIVALS, type RivalId} from '@/lib/life/hood/rivals/ground'
import {awayNight, endNameKey, nightGround, routeCallback, routeFlags, routeFor, routeOfMission, standAtGate, standRoute, turnBack, type Stand, type StandRoute} from '@/lib/life/hood/standRoute'
import {ConcourseBar} from './StandBars'
import {CityMap} from './CityMap'
import {CITY_TODAY, cityOf, seaClose} from '@/lib/life/hood/city'
import {TravelSheet} from './TravelSheet'
import {BusSheet, BusStrip} from './BusSheet'
import {Icon} from './Icons'
import bs from './bus.module.css'
import type {EntryHandoff} from '@/lib/life/entry'
import {steerFrame, toWorld, wayTo, type SteerFrame, type Way} from '@/lib/life/hood/steer'
import {TOLD_R, TV_DWELL, TV_R, eveningSeconds, fixtureOf, goalDue, goalFlag, isLate, knewHow, ourGoals, radioTonight, toldBy, tonightOf, tvTonight, workTonight} from '@/lib/life/hood/matchday'
import {afterLines, remembered} from '@/lib/life/hood/story/remember'
import {endSaid} from '@/lib/life/hood/story/script/answers'
import {heistLines, heistOf, TICKET_PRICE, versionOf, wasOf} from '@/lib/life/hood/story/heist'
import {lungsOf, smokes} from '@/lib/life/hood/story/habits'
import {endCard, LAST, LAST_SHOT} from '@/lib/life/hood/story/ending'
import {EndCard} from './EndCard'
import {TableCard} from './TableCard'
import {tableOpenFor, tableView} from '@/lib/life/hood/story/heist'
import {BACK_IN_TIME, dayLines} from '@/lib/life/hood/story/matchday-day'
import {KEPT_SEE_LINE, TITLE_NIGHT, arrivalLine, besideNow, companyOn, keptBack, keptFlag, keptPhase, metFlag as titleMet, titleTick, viewOwed} from '@/lib/life/hood/story/title-night'
import {RAISE_FOR, arrivesAt, holdWord, isMatchScene, nightAtEnd, raiseNow, sceneOfId, surgeNow} from '@/lib/life/hood/story/matchday-scenes'
import {COUNTS_IT_IN, IN_THE_END} from '@/lib/life/hood/story/challenge/table'
import {barrierSpot, CAST_SAYS, holdsAtBarrier, sliceLine, sliceOf, voiceOf} from '@/lib/life/hood/story/job'
import {hearsFrom, nextUp, restOf, stepsBehind, upBreath, upSlate, type NextUp} from '@/lib/life/hood/story/next-up'
import {livedAs, livedFlag, livedMark, metAt, turnInMatch} from '@/lib/life/hood/story/lived'
import {busySec, handedOn, matchHour, onGrass, SEES_IT, sliceAge, sliceHour, sliceMatch, secondOf, sliceSec, SLICES, type Slice} from '@/lib/life/hood/story/slice'
import {MATCH_CLOSINGS, MATCH_RESTS, MATCH_MIND, MATCH_VOW, besideOnNight, closingDue, echoAnswer, matchEcho, echoSaid, halfRow, halfSaid, halfTalk, lastMatch, mindAnswer, mindOf, noteMatch, vowLine, withEcho} from '@/lib/life/hood/story/match-stays'
import {ahead as aheadOf, applyEffects, midMatchday, landsOn, nextMissions as offersOf, nextOfMorning, inMorning, toMatchday, visitHeard, visitNow} from '@/lib/life/hood/story/director'
import {radioFlag, radioNow, seasonOnRadio} from '@/lib/life/hood/streetRadio'
import {STREET_KEEPS, mendedOf, oldManNight, rivalAtTheEnd} from '@/lib/life/hood/streetPeople'
import {homeUse, radioIn, roomToStand, roomAt, type HomeUse} from '@/lib/life/hood/places/home'
import {inYard, schoolRoomAt, schoolUse, type SchoolUse} from '@/lib/life/hood/places/school'
import {SWAP_FLAG, deskIsHis, swapKey, swapState} from '@/lib/life/hood/school'
import {CLIP_PAY, clipFlag, morningAfter} from '@/lib/life/hood/home'
import {coveredAt, viewOf} from '@/lib/life/hood/paper/engine'
import {paperOf, type PaperId} from '@/lib/life/hood/paper/films'
import {Paper} from './paper/Paper'
import {DAY_HOLD, DAY_SEEN, daySeen, heldClock, NOON_HOLD, turnFor, turnTo, turnYes, TURN, type Turn} from '@/lib/life/hood/dayTurn'
import {AFTER_YES, ROAD} from '@/lib/life/hood/story/hours'
import {openSkyDue, openSkyFlag, twoFacesDue, twoFacesFlag} from '@/lib/life/hood/kept-shots'
import {cutInto, dayCutPlace, DAY_CUT_SAYS, isDayCut, type DayCutId} from '@/lib/life/hood/day-cuts'
import {AT_THE_TABLE, CALLED_OUT, chairKept, dadsScarf, dayGoesOn, FIRST_DAY, folkNow, nextOfFirstDay, othersMeet, tableLine, tableTalk, tableToday, toTheChair} from '@/lib/life/hood/story/first-day'
import {isMood, moodDue, moodCutSeen, moodRoom, MOOD_DAY, WON_DAY, type MoodFilmId} from '@/lib/life/hood/mood'
import {filmAbsent, filmSees, nobodyElse, turnHeld, BRIDGE_MAX, AGE_FILM, MATCH_FILMS, REST_WHISTLE, filmShots, bridgeLive, turnFilm, askYear, isDayTurn, isLater, BRIDGE_GAP, BRIDGE_NEXT, bridgeKept, bridgeNote, bridgeDue, bridgeHolds, bridgeYears, filmEnds, bridgeForAge, bridgeForDay, isMorningBridge, bridgeTitle, saysHour, bridgesAlive, dayIndex, filmAfter, filmCues, filmFrame, filmLength, filmLive, filmNightOf, filmWay, filmHasScore, filmSeen, filmWaiting, filmScoreAt, filmWith, isBridge, paperOfFilm, walkHomeOf, yearFilm, yearSeen, type BridgeAsk, type BridgeId, type FilmFrame, type FilmId, type FilmWorld} from '@/lib/life/hood/film'
import {FILMS, type Film as FilmPlan, type FilmCam} from '@/lib/life/hood/film'
import {buyShirt, cupboardOf, stubKept, type KeepSource, type Stub} from '@/lib/life/hood/cupboard'
import {slipKey, slipOf} from '@/lib/life/hood/slip'
import {MISSIONS} from '@/lib/life/hood/story'
import {Film, type FilmGlass} from './Film'
import {FirstGuide} from './FirstGuide'
import {Cupboard} from './Cupboard'
import {Slip} from './Slip'
import {echoFor, momentOf, MOMENTS} from '@/lib/life/hood/story/moments'
import {lentCoat, onTheChair, underCoat} from '@/lib/life/hood/lentCoat'
import {closetWear, clothOf, garment, onFlag, SLOTS, toggleWear, wearFlag, type ClosetState, type Slot} from '@/lib/life/hood/closet'
import {mixOf, railOf, saleOf, wonBy, type Tile} from '@/lib/life/hood/dressing'
import {wearKey} from '@/lib/life/hood/stores'
import {Dressing} from './Dressing'
import {TattooRoom} from './TattooRoom'
import {PacketCounter} from './PacketCounter'
import {COLLECTOR_FROM_AGE, SEED_FLAG, afterLoose, looseCard, looseFound, openPack, packsAt, packsLeft, swapsAt, type Life as StickerLife} from '@/lib/life/hood/packets'
import {intoShirt, ownedPrints, shopWear, togglePrint, wornHat, wornPrint as wornDesign} from '@/lib/life/hood/shopWear'
import {kitCard, loadKitWear, type KitWear} from '@/lib/life/hood/kitWear'
import {buyAtKiosk, kioskWindow, reserveShirt, chooseShirt, luckyLine, outcomeOf, recordNight, retireShirt, setLucky, wardrobe, wearAgain, type WardState, type WardrobeView} from '@/lib/life/hood/wardrobe'
import {cardFound, cardsHeld, kitOfYear, yearOf, type CardThing} from '@/lib/life/hood/things'
import {DOUBLES_FLAG, handOf, intoHand, outOfHand, stuckOn, afterFind, afterSwapDouble, albumPages, doublesOf, madeWhole, pageNow, pageOfCard} from '@/lib/life/hood/album'
import {decidedOf} from '@/lib/life/hood/decided'
import {HALL_NIGHTS, hallShot, hallVisit} from '@/lib/life/hood/places/hallStory'
import {ClubBreak, type SaveRound} from './ClubBreak'
import {afterGame,played,recordOf,RUMBLE_FLAG} from '@/lib/life/hood/rumbleTable'
import {managerOf} from '@/lib/life/hood/managerTable'
import {writeSlate} from '@/lib/life/hood/slate'
import {SEAT_AT, type CafeThing} from '@/lib/life/hood/cafe'
import {CafeRoom} from './Cafe'
import {AlbumScreen} from './AlbumScreen'
import {NotebookScreen} from './NotebookScreen'
import {NoteCard} from './NoteCard'
import {ShirtEyeCard} from './ShirtEyeCard'
import {PlayGlass} from './PlayGlass'
import {glassBar, glassEsc, glassEventWord, glassHold, glassLeave, glassMeter, glassPick, glassPress, glassSig, glassStart, glassStep, glassView, type Glass, type GlassEvent, type GlassView} from '@/lib/life/hood/playGlass'
import {PACE, canHand} from '@/lib/life/hood/pace'
import {carry, carryHome, carryTo, paceFrom, type Carrier} from '@/lib/life/hood/companion'
import {playDone, playOwed, outcomeOf as wayOutcome, type PlayAsk} from '@/lib/life/hood/story/challenge/run'
import {EYE_RIGHT, eyeFlag, shirtEye} from '@/lib/life/hood/shirtEye'
import {seasonLabel} from '@/lib/life/hood/album'
import {CaptionCard} from './CaptionCard'
import {captionFlag, captionFor} from '@/lib/life/hood/caption'
import {carryOn, missCardFor, missNow, witnessFlag, witnessOf, type Fail} from '@/lib/life/hood/story/miss'
import {matchdayCard, matchdayLines, mdText} from '@/lib/life/hood/story/matchday-card'
import {KNOWING, knowledgeOf, otherHeard, WHISTLE} from '@/lib/life/hood/story/knowing'
import {MissedCard} from './MissedCard'
import {Indicators} from './Indicators'
import {INDICATOR_MAX, INDICATOR_MS, STAMP_MS, fresh, indicatorsFor, stampFor, type Indicator, type Stamp} from '@/lib/life/hood/story/indicators'
import {trackOfMission} from '@/lib/life/hood/story/tracks'
import type {Mission} from '@/lib/life/hood/story/types'
import {localOf} from '@/lib/life/hood/story/script/clubs'
import {ARRIVAL_FLAG, arrivalDue, openingFilm, WALK_IN_AT_GATE, walkInFlag} from '@/lib/life/hood/arrival'
import {childCutDue, CUT_MS, cutDue, cutSpot} from '@/lib/life/hood/cut'
import {clubShown, manShown, stopNames} from '@/lib/life/hood/i18n/archive'
import {addPortLines, clubLang, langDir, loadLang, setScreenLang, workerSpeaks, screenLang, type Lang} from '@/lib/life/hood/lang'
import {flaresAllowed} from '@/lib/life/hood/flares'
import {carOwner, carPaint, homeCar, mayDrive, pedalsOf, roadsOf, stepCar, stepOut, wheelAt, kmh, type CarState} from '@/lib/life/hood/drive'
import {CinemaLayer, type CinemaHandle} from './CinemaLayer'
import {gateNumber, GATE_MISSIONS, halfTicket} from '@/lib/life/hood/cinema/gate'
import {atStreetGate, districtGates as groundGates, doorGates, gateLanding} from '@/lib/life/hood/district/standGates'
import {groundEra} from '@/lib/life/hood/district/groundEra'
import {gatedKey} from '@/lib/life/hood/story/tracks/scenes'
import {actCut, chapterCut, chapterOf as cinemaChapter, cardGate, gateAfter, gateCut, gateOnArrive, gateTears, gateOnRoute, headCut, lostNight, meetCut, nightKindOf, rideCut, roadCut, stageCut, takeCut, voCut} from '@/lib/life/hood/cinema'
import {PATHS} from '@/lib/life/hood/story/script/paths'
import {kitWearNow} from '@/lib/life/hood/kitWear'
import {bannedColour} from '@/lib/life/rush-render/colour'
import {BRIDGES as BRIDGE_HOW, bridgeKey, leadKey, chapterCard, coachDone, plateTime, unsureAges, firstHint, lifeSoFar, newlyOpen, previously, whoCard, FIRST, type FirstHint as FirstHintId} from '@/lib/life/hood/entry'
import {roomDress, stubNights} from '@/lib/life/hood/room'
import {albumHeld, has as hasThing, revealFlag, revealsIn, revealStamp, revealStampSub, type RevealId} from '@/lib/life/hood/reveal'
import {ThingYear} from './KeepObject'
import {EntryCard, FirstHint, LifeSoFar, type EntryView} from './EntryCard'
import {SprayWall} from './SprayWall'
import {setSwapDeck, swapDeck, swapSettle} from '@/lib/life/hood/swapDeck'
import {SWAP_WALL} from '@/lib/life/hood/acts3d/swap'
import {SHELTER_SHIFT} from '@/lib/life/hood/acts3d/shelter'
import {PrideShare, PrideTable} from './PrideTable'
import {codeOf, friendsOf, tableLife, linkOf, myId, part, prideOf, STOOD_FLAG, tableOf} from '@/lib/life/hood/prideTable'
import {cardBus, useHoldLane} from './card/bus'
import {DisplayDesk, DisplayShare, clubDye, hangDisplay, type Bench as DisplayBench} from './DisplayDesk'
import {drawsFirst, SHOWS_IT} from '@/lib/life/hood/story/display'
import {lightOf, potsOf} from '@/lib/life/hood/studio'
import {CAPO_LEAD} from '@/lib/life/hood/acts3d/capo'
import {CLUB_SPELLINGS} from '@/lib/clubs/spellings'
import {POT_BLACK, POT_WHITE} from '@/lib/life/hood/displayArt'
import {CLOTH_ROLL} from '@/lib/life/hood/acts3d/cloth'
import {asksFlare, FLARE_DONE, FLARE_FAIL, FLARE_OUT} from '@/lib/life/hood/story/flare'
import {TEEN_WALL} from '@/lib/life/hood/story/tracks/wall'
import {ActCard} from './ActCard'
import {ActWorld} from './acts3d/ActWorld'
import {FLARE_AGE, GATE_FLARE} from '@/lib/life/hood/acts3d/frisk'
import {ultraTalk, ACT_FROM, ULTRAS, broughtTo, ultraAsk, ultraDone, ultraFirst, ultraEffects, ultraOf, ultraV, withUltra, type UltraJob} from '@/lib/life/hood/story/ultras'
import {trackOf} from '@/lib/life/hood/acts3d/film'
import {anchorFor, anchorInCity, def3d, isInWorld, setOf, toLocal, type ArenaFrame} from '@/lib/life/hood/acts3d'
import {actVariant, type ActId} from '@/lib/life/hood/story/script'
import {OWED, OWED_TURN, OWED_ULTRA, askAgain, owed, owedCall, turnAct, ASKED, CALL_NO, CALL_YES, HERE, asksHim, callEffects, callScript, endCall, leadsIt, standingFor, tonightEffects} from '@/lib/life/hood/story/call'
import {freshAct, RECENT, recentOf, withRecent} from '@/lib/life/hood/story/fresh-act'
import {radioOf} from '@/lib/life/hood/story/radio'
import {AERIAL_ID} from '@/lib/life/hood/acts3d/aerial'
import {plugAct} from '@/lib/life/hood/acts3d/plugs'
import {closeFlag, closingBefore, closingOwed} from '@/lib/life/hood/story/closing'
import {asksInside, gameAfterTalk, saidYes, wayAct, wayActNow, wayActVariant, wayStage} from '@/lib/life/hood/story/way-acts'
import {actLevel, type ActResult} from '@/lib/life/hood/acts/acts'
import {missionActEffects} from '@/lib/life/hood/story/script/act-owner'
import {bareWall, designOf, reactionKey, sprayPalette, type SprayResult} from '@/lib/life/hood/spray'
import {decalFlag, sprayedFlag, wallDue} from '@/lib/life/hood/story/tracks'
import {yellowBanned} from '@/lib/brand/yellowBan'
import {isYellowHex} from '@/lib/isYellow'
import type {MissSnap} from '@/lib/life/hood/save'
import {thoughtOf} from '@/lib/life/hood/resume'
import {OWED_FLAG, echoAt, echoFlag, sceneAt, sceneById, sceneFlag, sceneView, type SceneAt} from '@/lib/life/hood/scenes'
import {inCourt} from '@/lib/life/hood/places/court'
import {DREAM_FLAG, canDream, dreamNews, dreamOf, dreamSaid, dreamView, type DreamLife} from '@/lib/life/hood/dream'
import {GestureCard} from './GestureCard'
import {AFTER_LOSS_VIEW, ENDING, LONG_WAY, LONG_WAY_VIEW, atTheDoor, comfortAfter, comfortFlag, comfortFor, type Comfort, longWayAfter, longWayNow, wayHomeAfter, wayHomeNow, wayHomeView, type LongWay, type WayHome} from '@/lib/life/hood/gesture'
import {noteFlag, noteHow, noteOf} from '@/lib/life/hood/note'
import {BEEN, knowsPlace, notebookOf, TOLD, placeAt, tracksGiver} from '@/lib/life/hood/notebook'
import {offerNow, openLook, openSpot, stepSpot} from '@/lib/life/hood/opening'
import {stickAt as stickPush, STICK} from '@/lib/life/hood/stick'
import {strollShare, strutStart, strutStep} from '@/lib/life/hood/strut'
import {hoodWay} from '@/lib/life/hood/way'
import {GUIDE, edgeAt, sideOf, guideStep, isLost, newGuide, tipKey, whatNow, type Guide, type GuideEv} from '@/lib/life/hood/guide'
import {CHANT, CHANT_BEST, canChant, chantAim, chantFlag, chantPress, chantStart, chantStep, type Chant, type ChantEvent} from '@/lib/life/hood/chant'
import {THRESHOLD, thresholdBall, thresholdHis, thresholdStart, thresholdStep, type Threshold} from '@/lib/life/hood/threshold'
import {COURT_ACT, courtAnchor, courtEnd, inCircle} from '@/lib/life/hood/courtGame'
import {breadAfter, breadAsk, breadFlag, breadHold, breadHome, breadNow, breadStart, type Bread, type BreadEnd} from '@/lib/life/hood/bread'
import {FRAMES_KEPT, SHUTTER, canShoot, frameFlag, printed, shutterAim, shutterPress, shutterStart, shutterStep, type Angle, type FrameKind, type Shutter} from '@/lib/life/hood/shutter'
import {CLEAN_LIFTS, DISPLAY, canLift, displayAim, displayFlag, displayPress, displayStart, displayStep, type Display, type DisplayEvent} from '@/lib/life/hood/display'
import {SEATS, TRIP, TRIP_ARRIVED, TRIP_OWED, tripEnd, tripFlag, tripKept, tripNow, waysOpen, type Seat, type Way as TripWay} from '@/lib/life/hood/trip'
import {boardsFor} from '@/lib/life/hood/boards'
import {DOOR_SCARF, MUM_LINE, doorScarfThere, tuneAt, tunePress, tuneStart, tuneZone, tunedFlag, type Tune} from '@/lib/life/hood/tune'
import {nextMissions} from '@/lib/life/hood/story'
import {LifeSound} from '../sound'
import {voiceStop as hushVoices} from '../voicePipe'
import {takeSound} from '../soundPrime'
import css from './hood.module.css'
import {InstallButton, type InstallLabels} from '@/components/pwa/Install'
import {ArchivePreview} from './ArchivePreview'
import {PerfMeter} from './PerfMeter'
import {SoundCap} from './SoundCap'
import {HelpGuide} from './HelpGuide'
import {useVoice} from '../useVoice'
import {narrate, speaksOver} from '@/lib/life/hood/story/narrator'
import {KeyBindsRow} from './KeyBindsRow'
import {FullscreenRow} from './FullscreenRow'
import {backStep, holdsBack, popGuard, stickOf, translate, type KeyBinds} from '@/lib/life/hood/keymap'
import {BIRTH_WAIT, birthBack, birthSetEnd, birthWords} from '@/lib/life/hood/birthFilm'
import {birthFacts} from '@/lib/life/hood/birthClubs'
import {OpeningFilm} from './OpeningFilm'
import {ClipFilm} from './ClipFilm'
import {CLIPS, clipFlag as clipSeenFlag, gateClip, type ClipId} from '@/lib/life/hood/clips'
import {lookPrompt} from '@/lib/life/hood/help/prompts'
import {capOf, capShowing, crowdRose, type Cap, captionWanted} from '@/lib/life/hood/soundCaption'
import {kitPictures, openPreview, reopen, ticketOf, TICKET_KEY, type Preview} from '@/lib/life/hood/archivePreview'

/** the places walked into through a door (a door sound each time he comes in) */
const INDOOR = new Set(['club-store', 'fanlife-store', 'cafe', 'workshop', 'ticket', 'office', 'media', 'station', 'business', 'hall', 'adult_home', 'flat_cheap', 'flat_average', 'flat_luxury', 'tattoo'])
/** ms before the act's title leaves the glass at which somebody may set off for him: they arrive as it goes, never under it */
const TITLE_TAIL = 2600
/** where on the lens's way down (0 to 1) the street is drawn under the opening's light, before the light clears */
const LANDS = [0, 0.2, 0.4, 0.6, 0.8, 1]
export type HoodHostProps = {/** the version the server wrote this page with (hood/fresh.ts) */ build?: string | null; entry?: EntryHandoff; club: HoodClub; rehearsal?:string; /** the owner's session: shows the Report button (rule life-admin-desk) */ owner?: boolean; /** the real district (lib/life/hood/district, `?city=1` while round 1 is reviewed): the hood stands on the club's real streets */ district?: import('@/lib/life/hood/district/build').District | null; /** the mark of the edition this page is served as (FAN LIFE's roundel; THE WORKER's badge only on Hapoel's own host: rule two-logos) */ mark?: string | null; seed?: number; time?: 'day' | 'night' | 'dusk'; /** the QA stand only: hold the street's clock at this minute of the day (the light does not move) */ clockAt?: number; quality?: Quality; reduced?: boolean; /** `classic` keeps the code-built figures (the skinned people are the default) */ people?: 'human' | 'classic'; /** the QA stand only: exposes the run as `window.__hood` and the shell as `window.__hoodShell` */ probe?: boolean; /** the QA stand only: start the story at this chapter (the director is walked on without the street) */ chapterAt?: string; /** `play`: skip the title and start roaming (the QA stand) */ start?: 'title' | 'play'}

/** where the intro's camera subject stands on each beat: along the main street, mid-block, never on a crossing */
const INTRO_Z = [8, -48, -108, -270]

/** LIFE's own install words (lib/life/hood/words.ts), for the title screen's Install button. */
const lifeInstall = (w: (k: string) => string): InstallLabels => ({install: w('hood.install'), iosTitle: w('hood.install.ios.title'), iosShare: w('hood.install.ios.share'), iosAdd: w('hood.install.ios.add'), close: w('hood.install.close'), bannerTitle: w('hood.install.banner.title'), bannerBody: w('hood.install.banner.body'), later: w('hood.install.later')})

// one alias map for the name plate, the face and the lips: Ofir is the mate, never the hero's child
const SPEAKER_ALIAS: Readonly<Record<string, string>> = {kobi: 'dad', ofir: 'mate', pogi: 'hero', shopkeeper: 'kiosk'}
/** his walk's share of the street's pace (strut.ts), worked out once per age and level, never on every fixed step */
function strollOf(m: {age: number; level: unknown; share: number}, age: number, lv: Parameters<typeof walkPace>[0]): number {
  if (m.age !== age || m.level !== lv) { m.age = age; m.level = lv; m.share = strollShare(heroBody(age), walkPace(lv)) }
  return m.share
}

/** the shop's props whose use is a thing on a slot now: taken with his hands (ShopFloor.tsx), never a card */
const FLOOR_USES: ReadonlySet<ShopUse> = new Set(['window', 'display', 'table', 'rack', 'hanger', 'price', 'scarves', 'caps'])

/** the picture on this canvas was taken by the browser and is not back */
const stageLost = (c: HTMLCanvasElement): boolean => { try { return !!c.getContext('webgl2')?.isContextLost() } catch { return false } }

/** a loading that takes longer than this offers a way out (31.12.2026: a street stood at 99% for minutes and only a reload helped) */
const STUCK_MS = 75_000
/** the most the loading waits for his own dressed body before the street is built without it */
const HIMSELF_MS = 6_000
export function HoodHost({club, build = null, entry: launchChoice, rehearsal, owner = false, district = null, mark = null, seed = 1, time = 'dusk', clockAt, quality, reduced = false, probe, start = 'title', people = 'human', chapterAt}: HoodHostProps) {
  if(rehearsal){chapterAt=rehearsal;start='play'}
  const takeRef=useRef<HoodSave|null>(null)
  const lookPtr = useRef<{id: number; x: number; y: number}>({id: -1, x: 0, y: 0})
  const [canRestore,setCanRestore]=useState(false)
  const discoverCity = process.env.NEXT_PUBLIC_LIFE_DIRECTION !== 'off' && !!district && hasStreet(club.id)
  // the street with every story plan laid in once (story/play.ts): the picture is built once, the story moves through it
  const sl = useMemo(() => storyLevel(district ? cityLevel(hoodLevel(club, seed), district, seed) : hoodLevel(club, seed)), [club, seed, district])
  // the city's bus (lib/life/hood/district/bus.ts): the stop he stands at, and the ride he is on
  const busLine = sl.level.hood?.city?.district.bus ?? null, busCum = useMemo(() => busLine ? cumOf(busLine.line) : [], [busLine])
  // the real district's sights (district/sights.ts): each says its line once, the first time he comes to it; the sea's
  // wash grows as he nears the shore
  const cityD = sl.level.hood?.city?.district ?? null, sights = useMemo(() => cityD ? sightsOf(cityD) : [], [cityD]), sightSeen = useRef(new Set<SightId>())
  const coastPts = useMemo(() => (cityD?.coast ?? []).flat(), [cityD])
  const companyRef=useRef<Company|null>(null)
  /** the one beside him on the title night (district/company.ts → stayBeside, story/title-night.ts → besideNow) */
  const besideRef=useRef<Beside|null>(null), /** the QA stand's title beat (`__hoodTitle`): who it put beside him */ qaBeside=useRef<string|null>(null)
  const rideMode = useRef<Ride>('walk'), /** why he is on foot although he rides (riding.ts), whether he sits on it, and how long he stands to get on or off */ rideNow = useRef<{no: NoRide | null; on: boolean; hold: number}>({no: null, on: false, hold: 0})
  const [, refreshRide] = useState(0)
  const race = useRef<{id:PlaceId; left:number; half:number; close:boolean; band:number; x:number; z:number} | null>(null)
  const busRef = useRef<{from: number; to: number; t0: number; at: number; dur: number; way: {line: {x: number; z: number}[]; cum: number[]}; lanes: number[]} | null>(null)
  // the stop chooser (owner, 19.12.2026: "let him choose where to get off") and the strip over the ride
  const [busPick, setBusPick] = useState<number | null>(null), busPickRef = useRef<number | null>(null); busPickRef.current = busPick
  const busDark = useRef<HTMLElement>(null)
  const [busView, setBusView] = useState<{from: number; to: number; k: number} | null>(null)
  const busStopAt = (x: number, z: number) => busLine ? stopNear(busLine, busCum, x, z) : null
  const level = sl.level
  const streets=useMemo(()=>discoverCity?streetIndex(level):null,[discoverCity,level])
  // the roads of this street (drive/): lanes by the town's traffic side; the family car waits at its bay by the door
  const roads = useMemo(() => roadsOf(level, club.id), [level, club.id]), roadsNow = () => roads
  // the street is always built as the dusk street: the day turns on it (look/daylight.ts), so `time` only names the hour it opens at
  const spec = useMemo(() => hoodSpec(club.id, seed, 'dusk'), [club.id, seed])
  const clock0 = clockAt ?? (time === 'day' ? 12 * 60 + 30 : time === 'night' ? 21 * 60 + 30 : FIRST_CLOCK)
  const clockRef = useRef<number>(clock0)
  /** THE DAY TURNS (dayTurn.ts): the last day whose morning he has seen, how long the street has been free since something ended,
   *  the turn a yes is waiting for, and the scenes whose lead he has already been told */
  const daySeenRef = useRef<number | null>(null), turnIdle = useRef(0), yesTurn = useRef<Turn | null>(null), leadSaid = useRef<Set<string>>(new Set()), roadDone = useRef(''), loadedAt = useRef(false), /** the second of the film of a day going by at which its line has been read (17 letters a second) */ leadRead = useRef(0), /** the line of a mood cut, said when its last look opens */ lineLate = useRef<(() => void) | null>(null), /** the small moments of the matchday he is living are not over: the clock waits for them */ midDay = useRef<number | null>(null)
  const playTurnRef = useRef<(t: Turn, inRoom?: boolean) => void>(() => {}), turnWantRef = useRef<() => Turn | null>(() => null)
  const runRef = useRef<HoodRun | null>(null)
  if (!runRef.current || runRef.current.level !== level) runRef.current = startHood(level)
  const canvasRef = useRef<HTMLCanvasElement | null>(null), stageRef = useRef<Stage | null>(null)
  // A quick tap can begin and end between fixed simulation steps. Consume its
  // leading edge exactly once, without extending held movement on release.
  const pendingMove = useRef(new Set<string>())
  const stickPaint = useRef(false)
  const keys = useRef<Record<string, boolean>>({}), act = useRef(false), stick = useRef({id: -1, ox: 0, oy: 0, x: 0, y: 0})
  const roamRef = useRef<Roam>(newRoam('', {x: 0, z: 0})), roamSay = useRef<(n: number) => void>(() => {}), /** the clock at the last step of the street, and his own door */ roamWas = useRef<{clock: number | null; door: {x: number; z: number} | null; n: number}>({clock: null, door: null, n: 0}), eyesLive = useRef(false)
  const camRef = useRef<'chase' | 'eyes'>('chase'), sprintRef = useRef(false)
  // his own walk (strut.ts): a step, a half push or the stick held all the way is a walk; only sprint goes faster
  const strutRef = useRef(strutStart()), strutIn = useRef<Input>({...IDLE})
  // his walk's share of the street's pace, worked out once per age (and level), never on every fixed step
  const strollMemo = useRef<{age: number; level: unknown; share: number}>({age: -1, level: null, share: 0})
  const hud = {arrow: useRef<HTMLElement | null>(null), dist: useRef<HTMLElement | null>(null), map: useRef<HTMLCanvasElement | null>(null), ring: useRef<SVGCircleElement | null>(null), clock: useRef<HTMLElement | null>(null), acts: useRef<HTMLDivElement | null>(null), use: useRef<HTMLDivElement | null>(null)}

  const shellRef = useRef<Shell>(initialShell)
  const [shell, setShell] = useState<Shell>(initialShell)
  // the end card (story/ending.ts): open after the last shot has played
  const [endOpen, setEndOpen] = useState(false)
  const endOpenRef = useRef(false); endOpenRef.current = endOpen
  // the kitchen table of a big night (TableCard): open from Dad's line at home, or from the HUD while the night is ahead
  const [tableOn, setTableOn] = useState(false)
  // the first render keeps the defaults (it must match the server's: hydration); the saved settings, the pointer and the OS's
  // reduced motion are read in the start effect, and the picture waits for them (`prefsOn`, bootPrefs.ts): it used to start
  // building on the defaults and be built a second time on a new canvas when the real ones came
  const [settings, setSettings] = useState<HoodSettings>(DEFAULT_SETTINGS)
  const [prefsOn, setPrefsOn] = useState(false), /** this opening is lighter than he asked for (spare.ts): said once, on the first screen */ loweredRef = useRef(false), tabRef = useRef(''), /** when the page was last brought back: a context lost in the background is told only then, and is no lesson */ shownAt = useRef(-1e9)
  // the texts on the screen in his own language (lang.ts); the game, films and voices stay English. Until a table is in, English.
  const langEff: Lang = settings.lang ?? clubLang(club.id)
  const [langGen, setLangGen] = useState(0)
  useEffect(() => { let on = true; loadLang(langEff, club.id === WORKER_CLUB).then(t => { if (!on) return; setScreenLang(langEff, t); setLangGen(n => n + 1) }).catch(() => { if (on) { setScreenLang('en', {}); setLangGen(n => n + 1) } })
    return () => { on = false } }, [langEff, club.id])
  // the narrator is heard to the end: a film holds its last frame while his line is still being spoken (up to 6 s)
  const speaking = useRef(false), onSpeaking = useCallback((v: boolean) => { speaking.current = v }, [])
  const voicePlayer = useVoice(settings.sound && settings.voices !== false, onSpeaking), voiceSay = useRef(voicePlayer.say), voiceStop = useRef(voicePlayer.stop)
  voiceSay.current = voicePlayer.say; voiceStop.current = voicePlayer.stop
  /** leaving for the real shop: the checkpoint first (realShop.ts) */
  const [leave, setLeave] = useState<Leave | null>(null)
  // U09: the archive preview over the heritage case (archivePreview.ts)
  const [archiveP, setArchiveP] = useState<Preview | null>(null), archiveRef = useRef<Preview | null>(null), leaveRef = useRef<Leave | null>(null), closeShopRef = useRef<() => void>(() => {})
  archiveRef.current = archiveP; leaveRef.current = leave
  /** the last checkpoint failed to reach storage: Pause says so instead of saved */
  const [unsaved, setUnsaved] = useState(false)
  /** U34: the save failed (once per run of failures, unless he chose to play on offline); U30: the last session was cut off */
  const [saveFail, setSaveFail] = useState(false), failSeen = useRef(false), offline = useRef(false)
  /** two lives for one account (audit 14.12, P0-04): the other device's copy has lived further; he chooses, nothing is overwritten quietly */
  const [cloudFork, setCloudFork] = useState<{save: HoodSave; rev: number} | null>(null)
  /** SORRY, WE CRASHED (Sorry.tsx): why, and whether he pressed the way back before the street was there */
  const [sorry, setSorryState] = useState<SorryWhy | null>(null), sorryRef = useRef<SorryWhy | null>(null), [goingBack, setGoingBack] = useState(false), goingRef = useRef(false)
  const setSorry = useCallback((y: SorryWhy | null) => { sorryRef.current = y; setSorryState(y) }, [])
  /** U28 → U08: the thing he is giving away, and to whom */
  const [giving, setGiving] = useState<{thing: string; to: GiveTo | null} | null>(null)
  /** U13: the shop hub (Virtual shop / Real shop / Club seller): where the shops are, walked to */
  const [hub, setHub] = useState(false)
  const [peopleOpen, setPeopleOpen] = useState(false)
  const [desk, setDesk] = useState<DeskKind | null>(null)
  /** a sheet over the game (U11, U13, U38): Escape and back close the sheet only, never the screen under it */
  // the café's table (rumbleTable.ts): Gate 9, against the same friend, whenever he sits down
  const [cafeTable, setCafeTable] = useState<CafeThing | null>(null)
  // stickers on the counter (packets.ts): the kiosk's envelopes, or the swap at the school wall
  const [packAt, setPackAt] = useState<'packs' | 'swaps' | null>(null)
  const stickerLife = (): StickerLife => { const s = playRef.current.state; return {things: club.things, born: club.born, age: s.age, week: s.week, have: cardsRef.current, flags: s.flags} }
  // the tattoo room (hood/ink.ts): the part under the lamp, and the drawing laid on it before the needle
  const [inkAt, setInkAt] = useState<InkPart | null>(null), [inkTry, setInkTry] = useState<InkMark | null>(null), closeInk = useCallback(() => { setInkAt(null); setInkTry(null) }, [])
  const inkOpen = useRef(false); inkOpen.current = inkAt !== null || packAt !== null
  const sheetRef = useRef(false); sheetRef.current = peopleOpen || hub || desk !== null || cafeTable !== null || inkAt !== null || packAt !== null
  /** U27 photo mode: the HUD away, Capture or Exit; the last frame he took, to keep */
  const [photoMode, setPhotoMode] = useState(false), [shot, setShot] = useState<string | null>(null)
  /** the shop he is standing in and what is open over it (places/shop.ts, stores.ts, ShopModal) */
  const shopSpotRef = useRef<{shop: ShopId; spot: ShopSpot} | null>(null)
  const venueSpotRef = useRef<VenueSpot | null>(null)
  /** the cast book's person beside him (castBook.ts): his meeting once, then a gesture that remembers it */
  const castSpotRef = useRef<CastSpot | null>(null)
  const [shopNow, setShopNow] = useState<{shop: ShopId; mode: ShopMode} | null>(null)
  /** shopping on foot (ShopFloor.tsx): what he faces, holds and carries; the shell's 'store' screen holds the walk while a hand is busy */
  const floorApi = useRef<FloorApi | null>(null), floorHit = useRef(false), floorBusy = useRef(false)
  // his HUD layout (hud.ts): thumb side, text size, how thick the glass is; the glass and the knock's length are read every frame
  const [hudPrefs, setHudPrefs] = useState<HudPrefs>(DEFAULT_HUD), hudPrefsRef = useRef<HudPrefs>(DEFAULT_HUD), knockOf = useRef(0), nearNow = useRef(false), underRef = useRef<number | null>(null), underK = useRef<(number | null)[]>([null, null, null])
  const [osReduced, setOsReduced] = useState(false), [touch, setTouch] = useState(false), [coarse, setCoarse] = useState(false)
  const [stuck, setStuck] = useState(false), [bootK, setBootK] = useState(0), [leftAge, setLeftAge] = useState<number | null>(null), bootT0 = useRef(typeof performance !== 'undefined' ? performance.now() : 0), warmRep = useRef<{textures: number; programs: number; ms: number; boot: number; at: number; /** what the card waited for (arrivals.ts) */ settle?: SettleReport | null} | null>(null)
  const [cam, setCam] = useState<'chase' | 'eyes'>('chase'), [error, setError] = useState(false), [ready, setReady] = useState(false), [bootGone, setBootGone] = useState(false), [opening, setOpening] = useState(false), openAt = useRef<number | null>(null), lastOpen = useRef<number | null>(null)
  const [sprintOn, setSprintOn] = useState(false), [ghost, setGhost] = useState(true), [stickAt, setStickAt] = useState<{x: number; y: number; dx: number; dy: number} | null>(null)
  const [jobState, setJobState] = useState<HoodRun['job']>('idle'), [objIx, setObjIx] = useState(-1)
  const [place, setPlace] = useState<string | null>(null), [nearId, setNearId] = useState<PersonId | null>(null), [useAt, setUseAt] = useState<HomeUse | SchoolUse | 'court' | 'scene' | 'ball' | 'chant' | 'bread' | 'camera' | 'display' | 'shop' | 'venue' | 'cast' | 'car' | 'bus' | 'dog' | 'cat' | null>(null), useRef_ = useRef<HomeUse | SchoolUse | 'court' | 'scene' | 'ball' | 'chant' | 'bread' | 'camera' | 'display' | 'shop' | 'venue' | 'cast' | 'car' | 'bus' | 'dog' | 'cat' | null>(null)
  const [banner, setBanner] = useState<Banner | null>(null)
  const [talk, setTalk] = useState<{script: TalkScript; id: string} | null>(null)
  const [waypoint, setWaypoint] = useState<PlaceId | null>(null), [wear, setWear] = useState(true), [mapKey, setMapKey] = useState(0)
  const [savedName, setSavedName] = useState(''), [coach, setCoach] = useState(true)
  // the account (cloud.ts): 'off' in a build without one; the cloud's revision this browser agrees with; held when the cloud has a life that has lived further than this one
  const speakerRef = useRef<(sp: string) => string>(() => '')
  const claimedRef = useRef(new Set<string>()), signedNewRef = useRef<string[] | null>(null)
  const [cloud, setCloud] = useState<'off' | 'out' | 'in'>('off'), [cloudOpen, setCloudOpen] = useState(false), cloudRef = useRef<'off' | 'out' | 'in'>('off'), cloudRev = useRef(0), cloudHold = useRef(false), cloudT = useRef(0)
  // the story: the director's state and the open plan (a ref for the loop, a state for the screen), the cards waiting to be shown
  const playRef = useRef<StoryPlay>(newPlay()), [play, setPlayState] = useState<StoryPlay>(playRef.current)
  // the homes the story has not come to yet (homesShown.ts): one answer for the door, the sign, the map and the notebook
  const shutHomes = useMemo(() => homesShut({age: play.state.age, flags: play.state.flags, mission: play.plan?.split('/')[0] ?? null}), [play.state.age, play.state.flags, play.plan]), shutSaid = useRef<string | null>(null)
  if (level.hood) level.hood.shut = shutHomes
  // what a choice did, on the glass (story/indicators.ts): one event, one reward id; a life loaded or begun is not news
  const [inds, setInds] = useState<Indicator[]>([]), [stamp, setStamp] = useState<Stamp | null>(null), seenInd = useRef<Set<string>>(new Set()), muteInd = useRef(false)
  const setPlay = useCallback((next: StoryPlay) => {
    const prev = playRef.current
    // what came to him now, with the age it came at (keepName.ts): the Box says when for good, whoever gave it
    const came = muteInd.current || next.state.keeps === prev.state.keeps ? null : cameNow(prev.state, next.state)
    const p = came && Object.keys(came).length ? {...next, state: {...next.state, flags: {...next.state.flags, ...came}}} : next
    playRef.current = p; setPlayState(p)
    if (muteInd.current || prev === next) return
    const cause = p.plan?.split('/')[0] ?? prev.plan?.split('/')[0] ?? `street:${p.state.week}:${p.state.day}`
    // (a chapter's own card shows what it left, and the gate shows the stub it tore: said once)
    const carded = p.state.done.length > prev.state.done.length
    const f = fresh(indicatorsFor(prev.state, p.state, cause).filter(i => i.kind !== 'keep' || !(carded || i.id.endsWith(`:${STUB_KEEP}`))), seenInd.current)
    seenInd.current = f.seen
    if (!f.show.length) return
    setInds(list => [...list, ...f.show].slice(-INDICATOR_MAX))
    const ids = new Set(f.show.map(i => i.id))
    window.setTimeout(() => setInds(list => list.filter(i => !ids.has(i.id))), INDICATOR_MS)
  }, [])
  const [beats, setBeats] = useState<Beat[]>([]), [flow, setFlow] = useState<FlowManifest | null>(null)
  const nights: Readonly<Record<string, ArchiveRef>> = useMemo(() => club.nights ?? {}, [club.nights])
  /** the ages at which no year is said beside a recorded night of another year (entry.ts) */
  const unsure = useMemo(() => unsureAges(club.born, nights, missionById), [club.born, nights])
  const [caps, setCaps] = useState<{id: number; spot: string; key: string}[]>([]), [kick, setKick] = useState(false), [shoot, setShoot] = useState(false), aimEl = useRef<HTMLDivElement | null>(null), /** his hand is on the dial (tune.ts) */ lateRef = useRef<string | null>(null), /** the song he is leading at the barrier (chant.ts) */ chantRef = useRef<Chant | null>(null), [chanting, setChanting] = useState(false), /** the ball at the threshold (threshold.ts): `due` once the first talk is over */ threshRef = useRef<Threshold | 'due' | null>(null), threshPress = useRef(false), /** the screenplay scene that is there where he stands (scenes.ts) */ sceneRef = useRef<string | null>(null), [sceneNow, setSceneNow] = useState<string | null>(null), /** a directed moment waiting for the film to end (gesture.ts) */ gestureRef = useRef<{id: 'long-way'; mission: string} | null>(null), /** Mum's loaf (bread.ts) */ breadRef = useRef<Bread | null>(null), /** the card he holds as the end counts to three (display.ts) */ dispRef = useRef<Display | null>(null), [lifting, setLifting] = useState(false), /** a match scene's thing held up for a moment: after the card goes up, as he arrives (matchday-scenes.ts → raiseNow) */ raiseRef = useRef<{until: number; lifted: boolean}>({until: 0, lifted: false}), /** the test stand's match scene (`__hoodSurge`) */ qaScene = useRef<string | null>(null), /** the camera lifted in the stand (shutter.ts), and where he stands with it */ shutRef = useRef<Shutter | null>(null), angleRef = useRef<Angle>('barrier'), [shooting, setShooting] = useState(false), insideRef = useRef(true), tvSince = useRef<number | null>(null), tuneRef = useRef<Tune | null>(null), [tuning, setTuning] = useState(false), /** the game that is open is the one to two, on the court (courtGame.ts) */ twoRef = useRef(false)
  // the play glass (playGlass.ts): a mission way that is PLAYED. The machine lives in a ref and is stepped with the street;
  // the component hears only of a new view, and what moves every frame is written straight onto its element
  const pgRef = useRef<Glass | null>(null), pgEl = useRef<HTMLDivElement | null>(null), pgSig = useRef(''), pgHold = useRef(false), [pgView, setPgView] = useState<GlassView | null>(null)
  const pgApply = useRef<(r: {g: Glass; ev: GlassEvent[]}) => void>(() => {})
  // the one who walks a PACE with him (companion.ts): the hood's own person is taken along and put back home after;
  // somebody the street has no person for (his little one) is the sim's escort, which the stage already draws walking
  const pgCarry = useRef<{c: Carrier | null; sim: {esc: unknown}} | null>(null)
  const pgWalk = useRef<(run: {sim: {esc: unknown}; level: {hood?: {people: {id: string; x: number; z: number}[]} | null; standers: {x: number; z: number}[]}}) => void>(() => {})
  pgWalk.current = run => {
    const g = pgRef.current, e = glassEsc(g)
    if (!e || !g) { const k = pgCarry.current; if (k) { if (k.c) carryHome(k.c); k.sim.esc = null; pgCarry.current = null } return }
    if (!pgCarry.current) pgCarry.current = {c: carry(g.ask.who ?? '', run.level.hood?.people ?? [], run.level.standers), sim: run.sim}
    const k = pgCarry.current
    if (k.c) carryTo(k.c, e.x, e.z); else run.sim.esc = e
  }
  pgApply.current = r => {
    pgRef.current = r.g
    for (const e of r.ev) {
      const key = glassEventWord(e)
      if (e.k === 'end') { const ch = feelRef.current.ch; if (ch) playDone(ch, e.result ?? 'part'); pgRef.current = null; pgHold.current = false; cue(e.result === 'part' ? 'click' : 'stamp-pass') }
      else cue(e.k === 'hand' || e.k === 'found' || e.k === 'shared' || e.k === 'shot-in' ? 'objective' : 'click')
      if (key && e.result !== 'skipped') showBanner('minor', hoodWord(key))
      // the mission's last step was done before its game: now it may end (challenge/run.ts → playOwed)
      if (e.k === 'end' && (pendingDone.current || pgStood.current)) window.setTimeout(() => pgBack.current(), 900)
    }
  }
  const pgOpen = useRef<(ask: PlayAsk) => void>(() => {}), pgBack = useRef<() => void>(() => {}), /** where he stood when a game of the end began (challenge/table.ts → IN_THE_END): he is on his step for it, and given back after */ pgStood = useRef<{x: number; z: number; heading: number; key: string} | null>(null)
  pgBack.current = () => {
    const run = runRef.current, from = pgStood.current, 
      // the end of the mission waits for a paused street, an open map, a hidden page: it is asked for again until the street is back
      on = (): void => { if (!pendingDone.current || !run || runRef.current !== run) return; if (shellRef.current.screen === 'playing') afterwardRef.current(); else window.setTimeout(on, 600) }
    if (!run || !from) { on(); return }
    const back = () => { if (runRef.current !== run) return; pgStood.current = null; run.sim.x = from.x; run.sim.z = from.z; run.sim.heading = from.heading; run.sim.vx = 0; run.sim.vz = 0; on() }
    // the end has counted the first ball in: it rolls (once a matchday)
    const ps = playRef.current.state, key = `w${ps.week}d${ps.day}`
    if (from.key !== COUNTS_IT_IN || ps.flags['stand:kick-off'] === key) { back(); return }
    setPlay({...playRef.current, state: {...ps, flags: {...ps.flags, 'stand:kick-off': key}}}); kicked.current = run.sim.t; cue('whistle'); cue('swell'); playFilmRef.current?.('kick-off', back)
  }
  pgOpen.current = ask => {
    const run = runRef.current!, ps = playRef.current.state
    const g = glassStart(ask, {from: paceFrom(run.level.hood!.people.find(q => q.id === ask.who), run.sim, PACE.far), eye: ask.skill === 'eye' ? shirtEye({things: club.things, born: club.born, age: ps.age, week: ps.week, flags: {}}) : null, bonds: ps.bonds, money: ps.money})
    const key = feelRef.current.ch?.key ?? '', spot = IN_THE_END.has(key) && !g.result ? barrierSpot(level) : null
    if (spot && !pgStood.current) { const mid = pitchCentre(level.hood!.stand!); pgStood.current = {x: run.sim.x, z: run.sim.z, heading: run.sim.heading, key}
      run.sim.x = spot.x; run.sim.z = spot.z; run.sim.heading = Math.atan2(mid.x - spot.x, mid.z - spot.z); run.sim.vx = 0; run.sim.vz = 0; cue('swell') }
    pgApply.current({g, ev: g.result ? [{k: 'end', result: g.result}] : []})
  }
  const ambRef = useRef<AmbState | null>(null), talkRef = useRef<{script: TalkScript; id: string} | null>(null), typingRef = useRef(false), capEls = useRef<Record<number, HTMLElement | null>>({}), capsRef = useRef<{id: number; spot: string; key: string}[]>([])
  const waypointRef = useRef<PlaceId | null>(null), wayLabelRef = useRef(''), pendingDone = useRef(false), /** the last whistle of a night the archive has no row for, heard; and the minutes before it */ whistled = useRef<string | null>(null), between = useRef(false), slateRef = useRef<(force?: boolean) => void>(() => undefined), unwritten = useRef<(id: string) => void>(() => undefined), wholeMatch = useRef<(id: string) => void>(() => undefined), /** the game on the grass of such a night: no goal in it, from the second `base` at sim.t `t0` */ wholeOn = useRef<{tl: Timeline; base: number; t0: number} | null>(null), wearRef = useRef(true), /** a new life woke in his room: the first offer waits until he is out beside its giver (opening.ts) */ wokeRef = useRef(false)
  const actOneRef = useRef(false)
  const storeRef = useRef<ReturnType<typeof browserStore>>(null)
  const timers = useRef<{banner: number; place: number; voice: number; what?: number; first?: number; /** a drama's act and bridge, 700 ms after its talk */ act?: number; bridge?: number}>({banner: 0, place: 0, voice: 0}), bannerId = useRef(0)
  // the feel layer (feel/session.ts): the mission's challenge, his voice, the era; the HUD's clock; the sound when allowed
  const feelRef = useRef<FeelState>(newFeel({born: club.born, country: club.country}))
  /** the missions whose threshold beat has played in this sitting (cinema/gate.ts): once per arrival */
  const gateRef = useRef(new Set<string>())
  /** the other street gate (Gate 7 at Bloomfield, the street trigger into `enterRoute`): sim.t of the last cut (reset with the run) and the nights
   *  it has already let him in on (once a night) */
  const gateCutAt = useRef(-1e9), gateNights = useRef(new Set<string>())
  /** the stand he watches from (rule life-stand-gates): settled in the street by who he goes with and the story, and fixed
   *  by the gate he really walks through (standRoute.ts). There is no choice in the tunnel. */
  const standMode=useRef<Stand>('family')
  // a night at a rival's real ground (hood/rivals/ground.ts): he is behind the goal there, whichever stand is his at home
  const awayAt=useRef<RivalId|null>(null), awayTonight=(mission:string|null|undefined)=>{const n=liveM.current?.night??(mission?nights[mission]:null); return n?.match&&['away','moved'].includes(nightGround(n))?rivalNight(n.match.home,n.on):null}
  const routeRef = useRef<{night: string; locked: boolean; called: boolean} | null>(null), [routeNow, setRouteNow] = useState<StandRoute | null>(null), [inGround, setInGround] = useState(false)
  /** sim.t of the last time a gate turned him back (a child at the end's gate): the line once every few seconds */
  const turnAt = useRef(-1e9)
  const [feelHudV, setFeelHud] = useState<FeelHud | null>(null), [voice, setVoice] = useState<{id: number; text: string; who?: string; thing?: Banner['thing']} | null>(null)
  /** GUIDANCE (guide.ts): the clock of no progress, the edge glow, the what-now line and what each guide event does */
  const guideRef = useRef<Guide>(newGuide()), edgeRef = useRef<HTMLDivElement | null>(null), guideEv = useRef<(e: GuideEv) => void>(() => {}), [whatOn, setWhatOn] = useState<{id: number; text: string; way: boolean; /** hours stand between him and it: he can let them go by */ wait?: boolean} | null>(null), objRef = useRef<string | null>(null)
  /** the stand's breath at the live match: rising (an attack on), its peak, when it last rose */
  const nearThingNow = useRef(false), crowdBeat = useRef({up: false, peak: 0, at: -1e9}), /** the stand talks while he watches (story/match-stand.ts): what the ball just did, when and who spoke last, our last goal he saw */ standTalk = useRef<{key: string; ball: 'up' | 'miss' | null; was: StandWhen | null; lastAt: number; lastBy: string | null; sawAt: number | null}>({key: '', ball: null, was: null, lastAt: -99, lastBy: null, sawAt: null})
  /** he was inside the ground's wall at the last sound frame (the turnstile sounds once, on the way in) */
  const gateWas = useRef(false)
  const soundRef = useRef<LifeSound | null>(null), soundOn = useRef(true), voicesOnRef = useRef(true), /** the place the street last named (run events), for the score */ atPlaceRef = useRef<string | null>(null), musicVol = useRef(0.8)
  // THE ALBUM's stickers found in the street (things.ts): kept with the life, shown in the kit bag
  // the cupboard's rail (kit years bought), the last slip's day, and the film that is playing (film.ts)
  const wardRef = useRef<{view: WardrobeView; state: WardState} | null>(null)
  // the street's brain (streetBrain.ts): who he is to the street right now, rebuilt only when the life, the clothes or the part of the day change
  const brainRef = useRef(newBrain()), brainLog = useRef<({t: number; who: string} & Reaction)[]>([]), streetMemo = useRef<{key: unknown; wear: boolean; part: string; ctx: StreetCtx} | null>(null)
  const streetNow = useCallback((): StreetCtx => {
    const ps = playRef.current.state, part = dayPart(clockRef.current), on = wearRef.current && !underCoat(playRef.current.plan), m = streetMemo.current
    if (m && m.key === ps && m.wear === on && m.part === part) return m.ctx
    const wv = wardRef.current?.view, shirt = on && hasThing(ps, 'shirt')
    const ctx: StreetCtx = {wear: {shirt, year: shirt ? wv?.worn ?? null : null, lucky: shirt && !!wv && wv.worn !== null && wv.worn === wv.lucky, scarf: on && hasThing(ps, 'scarf')}, last: lastLived(ps.flags, ps), part, matchday: ps.day === 6, rep: ps.rep, deeds: {three: Number(ps.flags[THREE_FLAG]) || 0}, seed}
    streetMemo.current = {key: ps, wear: on, part, ctx}
    return ctx
  }, [seed])
  const shirtsRef = useRef<number[]>([]), [shirts, setShirts] = useState<number[]>([]), slipRef = useRef<string | null>(null)
  // MISSED IT (story/miss.ts): the life as it stood before the decision now being played, the card when it slipped, and the rest of the ending it holds back
  const missRef = useRef<MissSnap | null>(null), /** his scarf lies on the chair by the door (lentCoat.ts) */ chairRef = useRef(false), [missFail, setMissFail] = useState<Fail | null>(null), missLand = useRef<((witness: boolean) => void) | null>(null), /** the way he went on with after it slipped */ wentLate = useRef<string | null>(null), /** the rain of the scene (rain.ts) */ rainRef = useRef<ReturnType<typeof rainOf>>(null)
  /** the opening's set: on its way to the card, there, or not to be had; over, and the street not back yet */
  const openingAt = useRef<'wait' | 'ready' | 'failed' | 'over'>('wait'), openingBack = useRef(false), /** how many of the street's frames under the light are drawn */ underLight = useRef(0), /** the QA stand's software card waits for the set however long it takes */ patient = useRef(probe && typeof window !== 'undefined' && window.location.search.includes('filmwait')), /** its first second has been shown */ openingSeen = useRef(false), controlRef = useRef<(titled: boolean) => void>(() => {})
  const filmRef = useRef<{/** the stage holds it while a body of it is not here yet */ wait?: {on: boolean}; id: FilmId; t: number; world: FilmWorld; shot: number; cues: {at: number; cue: string; seen?: boolean}[]; /** seconds its first picture has waited */ held?: number; frame: FilmFrame | null} | null>(null), [glass, setGlass] = useState<FilmGlass | null>(null), afterFilm = useRef<(() => void) | null>(null), /** bridges waiting for the street to be free (film.ts → BRIDGES), what each was played for, and the body's turn under an age cut */ bridgeQ = useRef<BridgeAsk[]>([]), bridgeSeen = useRef(new Set<string>()), /** sim.t when the last film ended (a bridge never follows a film at once) */ filmEnd = useRef(-1e9), bannerBusy = useRef(0), turnRef = useRef<(() => void) | null>(null), dayWas = useRef<{week: number; day: number} | null>(null), [filmTitle, setFilmTitle] = useState<{/** the paper film that plays, and the two years on its prints */ paper?: {id: PaperId; from: string; to: string; year: number | null} | null; title: string | null} | null>(null)
  const coldRef = useRef({t: 0, shot: -1})
  // the street as the way-finder reads it: the main road, its side streets, and the places with one way in
  const way = useMemo<Way>(() => hoodWay(level), [level])
  // the person he chose to look for (the notebook): the only way the glass points at somebody who has a chapter for him, after the first
  const [looking, setLooking] = useState<string | null>(null), lookingRef = useRef<string | null>(null)
  /** the entry (entry.ts): the card over the street (who you are, previously), the first minutes' one hint, the chapters he has already heard of */
  const shownCard = useRef<string | null>(null), hintRef = useRef<FirstHintId | null>(null)
  // THE NARRATOR (story/narrator.ts): his line over a film, and the voice that says it (voice.ts)
  const [narr, setNarr] = useState<{key: string; text: string; thing?: Banner['thing']} | null>(null), narrLast = useRef<string | null>(null), lastDone = useRef<{id: string; day: number} | null>(null)
  const filmRate = useRef(probe && typeof window !== 'undefined' ? (q => (q === '0' ? 0 : Number(q) || 1))(new URLSearchParams(window.location.search).get('filmrate')) : 1)
  const hintLater = useRef(false), backRef = useRef(false), bindsRef = useRef<KeyBinds>({}), padRef = useRef({a: false, start: false, on: false})
  const [entry, setEntry] = useState<EntryView | null>(null), [hint, setHint] = useState<{step: FirstHintId; text: string} | null>(null), firstRef = useRef<{t0: number; x: number; z: number; moved: number; talked: boolean} | null>(null), heardRef = useRef<string[] | null>(null)
  const shirtRef = useRef<string | null>(null)
  const steerRef = useRef<SteerFrame | null>(null), wayRef = useRef<{x: number; z: number} | null>(null)
  const liveM = useRef<{key: string; of: string; night: ArchiveRef; tl: Timeline; /** sim.t of kick-off, once he has been to the barrier */ t0: number | null; /** events already lived */ sent: number; filmed: boolean} | null>(null), lateEvs = useRef<LiveEv[]>([]), holdRef = useRef<string | null>(null), matchEnd = useRef<'full-time' | 'left' | null>(null), outSince = useRef<number | null>(null), halfAt = useRef<number | null>(null), /** the last line of a night lived in the stand, owed by the one beside him (story/lived.ts) */ lastWord = useRef<{by: PersonId; key: string} | null>(null), [matchMin, setMatchMin] = useState<number | null>(null), goalScore = useRef<string | null>(null), goalLine = useRef<string | null>(null), [filmGoal, setFilmGoal] = useState<string | null>(null), kicked = useRef(-1e9), [filmNight, setFilmNight] = useState<{date: string; line: string} | null>(null)
  /** the piece of a match a small moment of a matchday happens in (story/slice.ts): on from the gate, and on after it until he leaves the ground */
  /** the mission he said yes to in the middle of a match he was already standing in (story/next-up.ts) */
  const upYes = useRef<string | null>(null)
  /** the hours the rest of a match takes (film.ts → MATCH_REST) */
  const restHours = useRef<{from: number; to: number} | null>(null)
  const sliceRef = useRef<{of: string; s: Slice; tl: Timeline; came: number | null; t0: number | null; /** when he came to the rail: he sees the grass before anybody speaks */ rail: number | null; base: number; /** (slice.ts → sliceSec) */ least?: number; /** the second of the match its last sound was given for */ heard: number; /** what is said in his ear there, and by whom (job.ts → sliceLine) */ line: ReturnType<typeof sliceLine>; /** the word, then the way's own game: owed from the gate on, over before the moment goes on */ word: 'owed' | 'saying' | 'over'} | null>(null), [sliceNow, setSliceNow] = useState<'soon' | 'now' | 'break' | 'after' | null>(null)
  /** the next moment of the match he is standing in (story/next-up.ts): who has it for him, since when he stands there again (`t`), and that it has been said. `home`: he has said yes to the way out, and the street is next */
  const upRef = useRef<(NextUp & {t: number | null; said: boolean; home?: boolean}) | null>(null)
  /** a match he is at has not been whistled off: what comes after it (the way home) is not pointed at yet, by the arrow, the map or the way cut short (story/lived.ts) */
  const watching = () => !!holdRef.current && !matchEnd.current
  const aimAt = (r: HoodRun, to: PlaceId | null, giver: string | null = null) => watching() && !to ? null : hudTarget(r, to, giver)
  const cardsRef = useRef<string[]>([]), [cards, setCards] = useState<string[]>([]), [found, setFound] = useState<{card: CardThing; double: number | null} | null>(null), foundT = useRef(0), handDue = useRef<string[]>([])

  /** a cue, when sound is on (every cue is one of the game's own recordings, with a synthesised fallback) */
  // U10: story sounds as words, sound on or off (soundCaption.ts)
  const capOn = useRef(true), [cap, setCap] = useState<Cap>(null), capRef = useRef<Cap>(null)
  const caption = useCallback((name: string) => { if (!capOn.current || !captionWanted(name, soundOn.current)) return; const c = capOf(name, performance.now() / 1000, capRef.current); if (c !== capRef.current) { capRef.current = c; setCap(c) } }, [])
  const cue = useCallback((name: string, /** the picture already says what it is */ seen = false) => { if (soundOn.current) soundRef.current?.play(name); if (!seen) caption(name) }, [caption])
  /** the cinema layer (rule life-cinema-layer): the game played as the screenplay book's film */
  /** the family car (drive/): where it stands or goes, and whether he is at the wheel; the stick as he last held it */
  const carRef = useRef<{car: CarState; driving: boolean} | null>(null), rawRef = useRef({x: 0, y: 0})
  /** where he was one street step ago: the picture is drawn between it and now (smooth on any screen rate) */
  const prevSim = useRef<{x: number; z: number; heading: number; t: number} | null>(null)
  if (!carRef.current) { const hc = homeCar(roads); if (hc) carRef.current = {car: hc, driving: false} }
  const cinemaRef = useRef<CinemaHandle | null>(null), cinemaAct = useRef<string | null>(null), cinemaAfter = useRef<string | null>(null), /** the act of the life he was last seen in (null: a life just begun or loaded, set silently), and the one whose title is still to come */ stageWas = useRef<string | null>(null), stageDue = useRef<string | null>(null)
  const reducedEff = reduced || settings.reduced || osReduced
  const reducedRef = useRef(reducedEff); reducedRef.current = reducedEff
  /** makes the game's sound and wakes it: the first touch, or the switch that ends a silence */
  const wakeSound = useRef<(() => void) | null>(null), silentWas = useRef(false)
  const touchRef = useRef(touch); touchRef.current = touch
  soundOn.current = settings.sound; voicesOnRef.current = settings.voices !== false; musicVol.current = settings.music; capOn.current = settings.captions !== false; bindsRef.current = settings.keys ?? {}
  useEffect(() => {
    // synthesised cues only (sound.ts); browsers refuse audio nobody asked for, so the first gesture wakes it
    { const s = takeSound(); if (s) { if (soundOn.current) { soundRef.current = s; s.set(true); s.musicVolume(musicVol.current) } else s.close() } }
    const wake = wakeSound.current = () => { if (!soundOn.current) return; if (!soundRef.current) { soundRef.current = new LifeSound(); soundRef.current.set(true); soundRef.current.musicVolume(musicVol.current) } soundRef.current.wake() }
    window.addEventListener('pointerdown', wake, {once: true}); window.addEventListener('keydown', wake, {once: true})
    // the one door for every other sound in the game (sfx.ts): the story's stamps, popups and indicators call it by name
    setSfxSink(name => { if (soundOn.current) soundRef.current?.play(name) })
    return () => { setSfxSink(null); window.removeEventListener('pointerdown', wake); window.removeEventListener('keydown', wake); wakeSound.current = null; soundRef.current?.close(); soundRef.current = null }
  }, [])
  // (heard as he presses it: the game rests behind the settings, and nothing else would tell the score until he is back)
  useEffect(() => { soundRef.current?.musicVolume(settings.music) }, [settings.music])
  // the mute is the whole game's, at once: what already sounds stops too (31.12.2026: only new sounds obeyed it, and the street and the score played on)
  // (a game opened silent has no sound yet: the switch he turns it on with is the tap that makes it. The café's table, a page in a frame, reads the mute from here: highlights/seat.ts)
  useEffect(() => { soundRef.current?.set(settings.sound); if (!settings.sound) hushVoices() }, [settings.sound])
  useEffect(() => {
    document.documentElement.dataset.lifeSound = settings.sound ? 'on' : 'off'
    if (settings.sound && silentWas.current && !soundRef.current) wakeSound.current?.()
    silentWas.current = !settings.sound
  }, [settings.sound])
  useEffect(() => () => { delete document.documentElement.dataset.lifeSound }, [])
  // a device whose GPU could not build the full street drops to the light one for this visit (on a new canvas: never the card)
  const [gpuDown, setGpuDown] = useState(false)
  const builtOnce = useRef(false), [rebuilding, setRebuilding] = useState(false)
  const wantQuality: Quality = pickQuality({gpuDown, saved: settings.quality, asked: quality, coarse, district: !!district})
  // a new picture quality rebuilds the whole street (its own canvas and every shader), so it is taken once, when he leaves
  // the settings, behind the loading card, and never on each tap in them (owner's report, 19.12.2026: "it freezes on every
  // switch between qualities")
  const [qualityEff, setQualityEff] = useState<Quality>(wantQuality)
  // while a life is being played the new picture is built on a fresh page, never beside the one it replaces: the phone kept the
  // first street's memory and was closed at the second one, every time he chose High (owner's three reports, 26–27.12.2026)
  const freshPage = useRef<() => boolean>(() => false)
  useEffect(() => { if (wantQuality !== qualityEff && (shell.screen !== 'settings' || gpuDown) && (gpuDown || !freshPage.current())) setQualityEff(wantQuality) }, [wantQuality, qualityEff, shell.screen, gpuDown])
  // reduced motion rebuilds the picture too (its stage is built without the moving extras): applied the same way, once,
  // on leaving Settings, behind the loading card; everything else that reads it (the UI's motion) follows at once
  const [reducedStage, setReducedStage] = useState(reducedEff)
  useEffect(() => { if (reducedEff !== reducedStage && shell.screen !== 'settings' && !freshPage.current()) setReducedStage(reducedEff) }, [reducedEff, reducedStage, shell.screen])
  // the street's small lives: one state per street and picture quality (the picture draws the same spots)
  const amb = useMemo(() => hoodAmbient(level, lightStreet(qualityEff)), [level, qualityEff])
  ambRef.current = amb; talkRef.current = talk
  // (the brain's memory is stamped on the ambient clock: a new clock, a new memory)
  useEffect(() => { brainRef.current = newBrain() }, [amb])
  const {accent, on: onAccent} = useMemo(() => accentFor(club.skin, club.id), [club.skin, club.id])
  const {hot, on: onHot} = useMemo(() => hotFor(club.skin, club.id), [club.skin, club.id])
  // the HUD wears the club: the accent (already through the colour policy), the second colour for the scarf stripe, the deny colour
  const livery = useMemo(() => ({...wearLivery({primary: accent, on: onAccent}), '--lg-accent-2': accentFor({...club.skin, p: club.skin.s, s: club.skin.p}, club.id).accent, '--lg-deny': denyFor(club.skin) === 'red' ? 'var(--life-scene-awning-red)' : 'var(--lg-cream)'}), [accent, onAccent, club.skin, club.id])
  const brand = useMemo(() => brandAccent(club.skin, club.id), [club.skin, club.id])
  const accentRef = useRef(accent); accentRef.current = accent

  /** the names the words print: the cast's first name, or the role's own word */
  const busGoal = () => {
    if (!discoverCity) return undefined
    const r = runRef.current
    return r ? aimAt(r, waypointRef.current, facingRef.current()?.giver ?? null) ?? undefined : undefined
  }
  // the same street year the stage builds by (stage.ts streetYear), so the name, the face and the body agree on who lives next door
  const streetYear = typeof level.hood?.year === 'number' ? level.hood.year + play.state.age - 11 : yearOf(club.born, play.state.age)
  /** the street's year for the corner map, read by the frame loop */
  const hallBeat = useRef<string | null>(null)
  const hallAfter = beats[0]
  hallBeat.current = hallAfter?.k === 'aftermath' ? 'story.m.' + hallAfter.mission + '.aftermath' : null
  const yearRef = useRef(streetYear); yearRef.current = streetYear
  // the story's age when the stage is built: the body and look the boot card waits for are his own (a new life is 6)
  const ageNow = useRef(play.state.age); ageNow.current = play.state.age
  // the drama layer's local words (story/drama/local.ts): the club's end, district, walk, money, rival … in his year
  const local = useMemo(() => ({...FARES, ...localShown(localVars(club.id, {country: club.country, year: streetYear}), hoodWord, clubShown)}), [club.id, club.country, streetYear, langGen]) // eslint-disable-line react-hooks/exhaustive-deps
  const localRef = useRef(local); localRef.current = local
  const terraceCue = useRef({time: -100, section: 1, level: 0})
  const kidsWay = play.state.flags['love:kids']
  /** a person's own name in the language on the glass now (the street was built before the words came: the name it holds may be the English one) */
  const givenOf = (p: {id: PersonId; name?: string | null}) => p.name && p.id !== 'dad' ? castName(club.id, CAST_OF_PERSON[p.id], packNamesOf(club), hoodWord) ?? p.name : p.name
  const names = useMemo(() => {
    const out: Record<string, string> = {}
    for (const p of level.hood!.people) out[p.id] = givenOf(p) ?? hoodWord(`hood.who.${p.id}` as HoodKey)
    // the neighbour slot is Ilan until 1999 and Batya from 2000 (the owner's directors' book; cast.ts → castWhoAt)
    if (castWhoAt('neighbour', streetYear) === 'ilan') out.neighbour = castName(club.id, 'ilan', packNamesOf(club), hoodWord) ?? out.neighbour!
    // the little one of the grown chapters is his own child, his godchild, or his mate's (story/drama/love.ts → love:kids)
    if ('child' in out) { const k = kidsWay; if (k === 'godchild') out.child = hoodWord('hood.who.godchild' as HoodKey); else if (k === 'none') out.child = hoodWord('hood.who.mates-little-one' as HoodKey) }
    return out
  }, [level, streetYear, club, kidsWay, langGen]) // (his words arrive after the street: a name asked for before them stayed English all day)
  const namesRef = useRef(names); namesRef.current = names
  const facingRef = useRef<(pl?: StoryPlay) => Mission | null>(() => null)
  /** THE WORKER's people (rule life-cast-is-the-workers): the boy's name THE WORKER gives him on its club, and the father's name as the street says it */
  const heroDefault = useMemo(() => castName(club.id, 'hero', null, hoodWord) ?? hoodWord('hood.name.default'), [club.id, langGen]) // eslint-disable-line react-hooks/exhaustive-deps
  const dadName = useMemo(() => castName(club.id, 'dad', packNamesOf(club), hoodWord), [club, langGen]) // eslint-disable-line react-hooks/exhaustive-deps
  const vars = useMemo(() => ({mate: names.mate!, kiosk: names.kiosk === hoodWord('hood.who.kiosk') ? hoodWord('hood.who.kiosk').toLowerCase() : hoodWord('hood.who.kiosk.of', {name: names.kiosk!}), name: shell.name || heroDefault}), [names, shell.name, heroDefault])
  // the story's words name people by their first names (or the role's own word, lower case, mid-sentence)
  const storyVars = useMemo(() => {
    const own = (id: string) => { const p = level.hood!.people.find(p => p.id === id); return (p && givenOf(p)) ?? hoodWord(`hood.who.${id}` as HoodKey).toLowerCase() }
    // the older one who keeps the hall's keys goes by the club's own name for him (never THE WORKER's Efi off its club)
    return {mate: own('mate'), kiosk: own('kiosk'), neighbour: names.neighbour ?? own('neighbour'), efi: castName(club.id, 'efi', packNamesOf(club), hoodWord) ?? hoodWord('hood.who.elder').toLowerCase(), ultras: gateNumber(club.id, 'friends-side') ?? '', name: shell.name || heroDefault}
  }, [level, shell.name, heroDefault, names, club])
  // a line made for this talk alone (the street's own words about the club's record): printed as prepared
  const lastStreet = useRef<{who:PersonId; until:number}|null>(null)
  const saidRef = useRef<Record<string, string>>({}), talksRef = useRef<Record<string, number>>({})
  // the match on the kitchen radio (`lib/clubs/life/radio-match.ts`): the sides, the day and who scored as the archive has them, or no name and no day
  const radioNight = nights['open-radio'] ?? null, radio = useMemo(() => radioOf(radioNight), [radioNight])
  const radioVars = useMemo(() => radio ? {rThem: clubShown(radioNight?.match?.us === 'away' ? radio.sides[0] : radio.sides[1]), rSides: radio.sides.map(clubShown).join(' – '), rDay: slateDate(radio.on), rName: clubShown(radio.names[0] ?? ''), rName2: clubShown(radio.names[1] ?? '')} : {rThem: storyWord('story.radio.them' as never, {}), rSides: storyWord('story.radio.sides' as never, {}), rDay: storyWord('story.radio.day' as never, {}), rName: '', rName2: ''}, [radio, radioNight, langGen]) // eslint-disable-line react-hooks/exhaustive-deps
  const castNow = () => { const m = missionById(playRef.current.plan?.split('/')[0] ?? ''); return m ? speakerRef.current(byOf(m)) : '' }
  const w = useCallback((k: string, extra: Record<string, string> = {}) => k === 'hood.name.default' ? heroDefault : k.startsWith('say:') ? saidRef.current[k] ?? '' : k.startsWith('story.') || k.startsWith('feel.') || k.startsWith('era.') ? storyWord(gatedKey(k, nightGround(nights[k.split('.')[2]!]) === 'moved' ? null : storyVars.ultras), {...(k === CAST_SAYS ? {who: castNow()} : {}), ...storyVars, ...radioVars, ...feelVars(feelRef.current, playRef.current), ...extra}) : k.startsWith('watch.') ? watchWord(k as WatchKey, extra) : hoodWord(k, {...vars, ...(k.startsWith('sp.') ? {neighbour: storyVars.neighbour, efi: storyVars.efi} : {}), ...(k.startsWith('sp.radio.') || k.startsWith('sp.day.') ? radioVars : {}), ...(k.startsWith('dr.') || k.startsWith('ci.') ? local : {}), ...extra}), [vars, storyVars, radioVars, heroDefault, local, langGen])
  /** a place's first-visit line (words: hood.reveal.<id>), or nothing for a place without one */
  const revealLine = (id: string): string | undefined => { const k = 'hood.reveal.' + id, v = hoodWord(k); return v && v !== k ? v : undefined }

  /* the flow */
  const go = useCallback((e: ShellEvent) => {
    const next = reduce(shellRef.current, e)
    if (next === shellRef.current) return
    // every screen has its sound: a panel opens and closes, a card turns like a page, the street comes back
    const to = next.screen, was = shellRef.current.screen
    if (soundOn.current && to !== was) soundRef.current?.play(to === 'pause' || to === 'map' || to === 'bag' || to === 'settings' || to === 'help' ? 'open' : to === 'story' ? 'page' : to === 'dialogue' ? 'click' : to === 'playing' && (was === 'pause' || was === 'map' || was === 'bag') ? 'close' : to === 'jobdone' ? 'reveal' : '')
    shellRef.current = next
    if (next.screen !== 'playing') { stick.current = {id: -1, ox: 0, oy: 0, x: 0, y: 0}; lookPtr.current = {id: -1, x: 0, y: 0}; act.current = false; pgHold.current = false; keys.current = {}; pendingMove.current.clear(); stickPaint.current = false; sprintRef.current = false; setSprintOn(false); setStickAt(null) }
    setShell(next)
  }, [])
  /** the cloud copy, pushed behind the browser's (never waited for); a refused push keeps the life that has lived further */
  /** the moment of the life he is in (spot.ts) */
  const spotSign = useCallback(() => sign({state: playRef.current.state, plan: playRef.current.plan, choice: playRef.current.choice, step: runRef.current?.sim.step ?? 0}), [])
  const pushCloud = useCallback((delay = 8000) => {
    if (rehearsal || cloudRef.current !== 'in' || cloudHold.current) return
    window.clearTimeout(cloudT.current)
    cloudT.current = window.setTimeout(() => {
      const s = readSave(storeRef.current, club.id)
      if (!s) return
      void syncLife(club.id, cloudRev.current, s, parseSave, 'life').then(r => {
        if (!r) return
        if (r.changed) { cloudHold.current = true; setCloudFork({save: r.save, rev: r.rev}); return }
        cloudRev.current = r.rev
        const cur = readSave(storeRef.current, club.id)
        if (cur && (cur.at ?? 0) === (s.at ?? 0)) writeSave(storeRef.current, club.id, {...cur, rev: r.rev})
        // LIFE × THE ALBUM: a man who signed for him in this life is now in the fan's real album, signed (the database reads the save just pushed)
        const signed = Object.keys(s.story?.state.flags ?? {}).filter(k => k.startsWith('signed:') && !claimedRef.current.has(k))
        if (signed.length) { for (const k of signed) claimedRef.current.add(k); void claimSigned(club.id).then(n => { if (n.length) signedNewRef.current = n }) }
      })
    }, delay)
  }, [club.id])
  const persist = useCallback((now = false) => {
    const run = runRef.current!
    const p = playRef.current
    const Lp = liveM.current, lstate = Lp ? {...p.state, flags: {...p.state.flags, [liveFlag(Lp.key)]: liveKeep(Lp)}} : p.state
    const ok = writeSave(storeRef.current, club.id, {...snapshot(run, shellRef.current.name, waypointRef.current, wearRef.current, {state: lstate, plan: p.plan, choice: p.choice}, /* (past the middle of a night going by: the hour it lands on) */ ((!turnRef.current || isLater(filmRef.current?.id ?? '')) && filmRef.current?.world?.hours?.to) || clockRef.current, cardsRef.current, {shirts: shirtsRef.current, kits: idsOfYears(club.things, shirtsRef.current), slip: slipRef.current, miss: missRef.current}), rev: cloudRev.current})
    pushCloud(now ? 0 : 8000)
    setUnsaved(!ok)
    if (ok) failSeen.current = false
    else if (!failSeen.current && !offline.current) { failSeen.current = true; setSaveFail(true) }
    return ok
  }, [club.id, pushCloud])
  // who is signed in, and the cloud's copy: a life that has lived further there becomes this browser's before Continue
  useEffect(() => {
    if(rehearsal)return
    let live = true
    void (async () => {
      try {
        const [{portalConfigured}, {currentAccount}] = await Promise.all([import('@/lib/portal/env'), import('@/lib/portal/sync')])
        if (!live) return
        if (!portalConfigured()) { cloudRef.current = 'off'; setCloud('off'); return }
        const a = await currentAccount()
        if (!live) return
        cloudRef.current = a ? 'in' : 'out'; setCloud(cloudRef.current)
        if (!a) return
        const local = readSave(storeRef.current, club.id); cloudRev.current = local?.rev ?? 0
        const r = await pullLife(club.id, parseSave)
        if (!live || !r) return
        const pick = chooseLife(local, r.body)
        const before = shellRef.current.screen === 'boot' || shellRef.current.screen === 'title'
        if (pick.use === 'remote' && r.body) {
          if (before) { writeSave(storeRef.current, club.id, {...r.body, rev: r.rev}); cloudRev.current = r.rev; setSavedName(r.body.name); shellRef.current = {...shellRef.current, hasSave: true}; setShell(shellRef.current) }
          else { cloudHold.current = true; setCloudFork({save: r.body, rev: r.rev}) }
        } else { cloudRev.current = r.rev; if (local && pick.why !== 'same') pushCloud(1500) }
      } catch { /* the browser's save is the life */ }
    })()
    return () => { live = false; window.clearTimeout(cloudT.current) }
  }, [club.id, pushCloud])
  const freshRun = useCallback((p: StoryPlay = newPlay()) => {
    homeFrom.current=null;putBack(comesRef.current);comesRef.current=null;grassRef.current=offGrass(grassRef.current);cameRef.current=new Set();errandRef.current=null;idleRef.current=0;noWayRef.current=null;leaveCompany(companyRef.current);companyRef.current=null;leaveBeside(besideRef.current);besideRef.current=null;qaBeside.current=null
    runRef.current = startHood(level)
    gateCutAt.current = -1e9; gateNights.current.clear(); rode.current.clear(); turnAt.current = -1e9
    routeRef.current = null; setRouteNow(null); standMode.current = 'family'; awayAt.current = null
    race.current = null; rideMode.current = 'walk'; rideNow.current = {no: null, on: false, hold: 0}; stageRef.current?.leaveBike?.(); lastStreet.current=null
    clockRef.current = clock0; daySeenRef.current = null; turnIdle.current = 0; roamRef.current = newRoam('', {x: 0, z: 0}); roamWas.current = {clock: null, door: null, n: 0}; yesTurn.current = null; leadSaid.current = new Set(); roadDone.current = ''; loadedAt.current = false
    cardsRef.current = []; setCards([]); setFound(null); shirtsRef.current = []; setShirts([]); slipRef.current = null; missRef.current = null; wentLate.current = null; setMissFail(null); missLand.current = null; filmRef.current = null; setGlass(null); afterFilm.current = null; filmEnd.current = -1e9; stageWas.current = null; stageDue.current = null; bridgeQ.current = []; bridgeSeen.current.clear(); turnRef.current = null; dayWas.current = {week: p.state.week, day: p.state.day}; kicked.current = -1e9; gestureRef.current = null; lateRef.current = null; lateEvs.current = []; pgStood.current = null; pgRef.current = null
    feelRef.current = newFeel({born: club.born, country: club.country, name: shellRef.current.name})
    if (probe) (window as unknown as {__hood?: unknown}).__hood = runRef.current
    muteInd.current = true; setPlay(p); muteInd.current = false; stageRef.current?.setAge(p.state.age); syncOffers(runRef.current, sl, p)
    setJobState(runRef.current.job); setObjIx(-1); setWaypoint(null); waypointRef.current = null; setWear(true); wearRef.current = true; pendingDone.current = false; whistled.current = null; between.current = false; wholeOn.current = null; holdRef.current = null; matchEnd.current = null; liveM.current = null; sliceRef.current = null; upRef.current = null; setMatchMin(null); setSliceNow(null); setPlace(null); setTalk(null); setBeats([])
    // what his hands held in the life before never comes into this one (audit 21.12.2026: Quit → Continue reopened the old
    // act and wrote its keys; Try again on the bus kept riding over the restored place). The album claims stay: they are the account's.
    window.clearTimeout(timers.current.act); window.clearTimeout(timers.current.bridge); filmWait.current = []
    setAct(null); callRef.current = null; freeAt.current = 0; askAt.current = 0; putRef.current = ''; turnOpen.current = false; turnAgain.current = 0; setPacketCard(null); guideDue.current = []; tonightRef.current = false; dramaActRef.current = null; dramaRef.current = null; sayRef.current = null
    busRef.current = null; stageRef.current?.setBusRide?.(null); setBusView(null); setBusPick(null); if (carRef.current) carRef.current = {car: {...carRef.current.car, v: 0}, driving: false}
    twoRef.current = false; chantRef.current = null; setChanting(false); breadRef.current = null
    gateRef.current.clear(); sightSeen.current.clear(); talksRef.current = {}
  }, [level, probe, sl, setPlay, club.born, club.country, clock0])
  const loadSave = useCallback((s: HoodSave) => {
    freshRun()
    const run = runRef.current!
    leaveCompany(companyRef.current);companyRef.current=null
    restore(run, s); runFrom.current = {run: null, t: 0}
    if (clockAt === undefined && typeof s.clock === 'number') clockRef.current = wrapDay(s.clock)
    cardsRef.current = s.cards ?? []; setCards(cardsRef.current); shirtsRef.current = yearsOfSave(club.things, s); setShirts(shirtsRef.current); slipRef.current = s.slip ?? null
    // a decision saved before it was played comes back with the life (a reload mid-decision: the same promise, the same keep)
    missRef.current = s.miss ?? null
    // the story: a save from before it starts the story at its beginning; an open mission comes back where it stood
    const st = s.story, plan = st?.plan && sl.plans[st.plan] && st.state.open && planKey(st.state.open.id, st.state.open.approach) === planWay(st.plan) ? sl.plans[st.plan]! : null
    // (what he said yes to and never finished is put to him again: call.ts → askAgain)
    const again = st ? askAgain(st.state.flags) : null
    const p: StoryPlay = st ? {state: {...st.state, flags: again!.flags, ...(plan ? {} : {open: null})}, plan: plan ? st!.plan : null, choice: plan && !again!.turn ? st!.choice : null, asked: false} : newPlay()
    muteInd.current = true; setPlay(p); muteInd.current = false; stageRef.current?.setAge(p.state.age)
    // the film of his year was asked for and the page went before it played: it still opens, and the act's title after it
    { const y = filmWaiting(p.state.flags, p.state.age); if (y?.ages) { bridgeQ.current = [y]; stageWas.current = stageOfAge(y.ages.from) }
      // and so do the walk home from the night, and the first shirt out in the street
      const nb = bridgeKept(p.state.flags, dayIndex(p.state.week, p.state.day)); if (nb && filmLive(nb.id)) bridgeQ.current.push(nb); dayWas.current = {week: p.state.week, day: p.state.day} }
    loadedAt.current = !!plan && typeof s.clock === 'number' // (the hour he left at is the hour he comes back to)
    // the things named while playing are called what they were called then
    addStoryWords({...greatKeepWords(greatRowsOf(club.things?.great), p.state.keeps), ...signedKeepWords(club.things?.cards ?? [], p.state)})
    if (plan) {
      const h = run.level.hood!
      h.jobs.splice(0, h.jobs.length, plan.job)
      run.job = 'active'; run.board[plan.job.id] = 'active'
      // a save from an older step layout lands on the same step of the way as it is now (story/pace.ts → mapStep)
      const way = missionById(st!.state.open!.id)?.approaches.find(x => x.id === st!.state.open!.approach), from = savedLayout(s)
      run.sim.step = loadStep(s.step, plan.job.from, plan.job.steps, k => way ? mapStep(way, from, k) : k)
      keepOff(run, sl, p)
      // (the hours of his road were behind him when he left: they do not go by again)
      if (run.sim.step === run.level.steps.length - 1) roadDone.current = st!.plan!
      // the page was closed while a game was being asked or played: the same question waits for him (call.ts → owedCall)
      const cl = closingOwed(p.plan, p.state), o = cl ? {act: cl.act, mission: cl.mission} : owedCall(p.state, p.plan); if (o) callRef.current = {act: o.act, mission: o.mission, asked: false, at: run.sim.t + 2.5}
    } else { run.job = 'idle'; syncOffers(run, sl, p) }
    const closed = homesShut({age: p.state.age, flags: p.state.flags, mission: p.state.open?.id ?? null}); outOfShut(run, closed)
    setJobState(run.job); setObjIx(openStep(run)); { const to = s.waypoint && closed.has(s.waypoint) ? null : s.waypoint; setWaypoint(to); waypointRef.current = to } setWear(s.wear); wearRef.current = s.wear
  }, [freshRun, sl, setPlay, clockAt])

  /** FIRST TIME HERE (firstUse.ts): one line the first time he meets each kind of moment, over any card */
  const [firstLine, setFirstLine] = useState<{id: number; key: string} | null>(null)
  /** him, as he stands now: his picture for the bag (stage.ts → heroPhoto), taken as it opens and again when he puts something on */
  const [mePhoto, setMePhoto] = useState<string | null>(null)
  const firstTell = useCallback((k: FirstUse) => {
    const key = firstUse(storeRef.current, k, hudPrefsRef.current.tips === 'on'); if (!key) return
    window.clearTimeout(timers.current.first); setFirstLine({id: performance.now(), key})
    timers.current.first = window.setTimeout(() => setFirstLine(null), FIRST_USE_MS)
  }, [])
  const showBanner = useCallback((kind: Banner['kind'], title: string, sub?: string, ms?: number, thing?: Banner['thing']) => {
    window.clearTimeout(timers.current.banner)
    bannerBusy.current = performance.now() + (ms ?? (kind === 'major' ? 2600 : 1700))
    setBanner({id: ++bannerId.current, kind, title, sub, thing})
    timers.current.banner = window.setTimeout(() => setBanner(null), ms ?? (kind === 'major' ? 2600 : 1700))
  }, [])

  /** the thing a line over the street or a film names, unless it was held out a moment ago (lately.ts) */
  const shownOnce = useCallback((...keys: (string | null | undefined)[]) => { const t = thingOnCard(yearRef.current, ...keys); return t && notJustShown(t.id, keys.join(' ')) ? t : undefined }, [])
  /** what the feel layer noticed: his voice as a line over the street, a banner, a sound (when sound is on) */
  const showNotes = useCallback((notes: readonly FeelNote[]) => {
    for (const n of notes) {
      const v = Object.fromEntries(Object.entries(n.vars ?? {}).map(([k, x]) => [k, /^(hood|story|feel|era)\./.test(x) ? w(x) : namesRef.current[x] ?? x]))
      if (n.what === 'cold-open' || n.what === 'home-next-day' || n.what.startsWith('chapter:')) continue
      const text = w(n.what, v)
      if (n.show === 'caption') { window.clearTimeout(timers.current.voice); setVoice({id: ++bannerId.current, text, thing: shownOnce(n.what)}); timers.current.voice = window.setTimeout(() => setVoice(null), OPEN.voiceMs) }
      else if (n.show === 'major' || n.show === 'minor') showBanner(n.show, text, undefined, undefined, shownOnce(n.what))
      if (n.sound && soundOn.current) soundRef.current?.play(n.sound)
    }
  }, [w, showBanner, shownOnce])
  /** today's slip at the kiosk: [] once it is filled in, or when the club's bank cannot fill one for his years */
  const slipToday = useCallback(() => {
    const st = playRef.current.state, key = slipKey(st.week, st.day)
    return slipRef.current === key ? [] : slipOf(club.things?.quiz, yearOf(club.born, st.age), `${club.id}:${key}`)
  }, [club.things, club.born, club.id])
  /** a drama (story/drama): THE WORKER's conversations restored, one person, line by line, the choice and what stays */
  const dramaRef = useRef<{id: string; out: DramaOutcome | null} | null>(null), dramaActRef = useRef<{id: string; choice: string} | null>(null)
  /** the way into a scene: one HOOK line before its first line (story/drama/hooks.ts), never on THE WORKER's own talks */
  const hooked = useCallback(<D extends NonNullable<ReturnType<typeof dramaById>>>(d: D): D => {
    if (d.id.startsWith('wk-')) return d
    const h = entryHook(d, {callback: CHECK_INS.some(c => c.after === d.id)})
    const r = withHook(d, h, lineKey)
    if (h) addHoodWords(Object.fromEntries(Object.keys(r.words).map(k => [k, sayHook(h, hoodWord, speakerRef.current(d.who))])))
    return r.drama
  }, [])
  const openDrama = useCallback((id: string) => {
    const d0 = dramaById(id); if (!d0) return
    const d = hooked(d0); registerBuilt(d)
    const script = dramaScript(d, playRef.current.state)
    dramaRef.current = {id, out: null}; sayRef.current = null
    setTalk({script, id: script.start}); go({t: 'talk'}); cinemaRef.current?.settle()
  }, [go, hooked])
  /** THE WORKER's own conversation (its club only, story/drama/worker.ts): its branch's effects land as it opens */
  const [workerOn, setWorkerOn] = useState(false)
  // THE WORKER's conversations: its own club in full; every other club the ones that are not its club's alone, with its own people
  // (a Greek screen has no lines of theirs yet: they are not told there, and the street's own stories are. A passer-by spoke English at Athens, 28.12.2026)
  useEffect(() => { let live = true; setWorkerOn(false)
    if (!workerSpeaks(screenLang())) return
    const nameOf = (k: string): string => k === 'hero' ? heroDefault : isMother(k) ? hoodWord('hood.who.mum') : k in namesRef.current ? namesRef.current[k]! : (() => { const c = castEntry(k); return c ? castBookName(club.id, c, hoodWord) ?? '' : '' })()
    loadWorker(addHoodWords, club.id, nameOf).then(async () => {
      // (another club plays them in Hebrew too, with its own people: the street answered a Hebrew screen in English)
      if (club.id !== WORKER_CLUB) await addPortLines(t => fillPorted(t, nameOf, club.id), () => live).catch(() => {})
      if (live) setWorkerOn(true) }).catch(() => {}); return () => { live = false } }, [club, heroDefault, langGen])
  const openBuilt = useCallback((d: NonNullable<ReturnType<typeof workerDrama>>) => {
    const st = playRef.current.state
    const after = applyEffects(st, d.openFx).state
    setPlay({...playRef.current, state: after})
    const dh = hooked(d); registerBuilt(dh)
    const script = dramaScript(dh, after)
    dramaRef.current = {id: d.id, out: d.choices.length ? null : {fx: [], act: d.openAct ?? null, bridge: null, noteKey: '', night: null, drama: d.id, choice: '', ...(d.openNext ? {next: d.openNext} : {})}}; sayRef.current = null
    setTalk({script, id: script.start}); go({t: 'talk'}); window.setTimeout(persist, 0)
  }, [go, persist, setPlay, hooked])
  const lookRef = useRef<((film: TurnFilmId) => void) | null>(null)
  const openWorker = useCallback((w: {conv: string; branch: number}) => { const r = runRef.current, hp = r?.level.hood?.home, d = workerDrama(w.conv, w.branch, playRef.current.state, (hp ? roomAt(hp, r!.sim.x, r!.sim.z) : null) ?? atPlaceRef.current ?? null); if (!d) return
    // (a thing he can hold is in his hands while it is told: look-rows.ts)
    const film = lookFilm(w.conv); if (film) lookRef.current?.(film); openBuilt(d) }, [openBuilt])
  /** a chance meeting with one of the club's own players, here, today (story/drama/players.ts) */
  const meetHere = useCallback((place: string): boolean => {
    if (!['ground', 'corner', 'kiosk', 'pitch', 'hall'].includes(place) || !club.things?.cards.length) return false
    const m = playerMeet({club: club.id, cards: club.things.cards, born: club.born ?? null, place: place as MeetPlace, state: playRef.current.state, have: cardsRef.current, shirts: shirtsRef.current})
    if (!m) return false
    addHoodWords(m.words); addStoryWords(m.keepWords); openBuilt(m.drama); return true
  }, [club, openBuilt])
  /** THE GREAT NIGHTS (story/drama/great.ts): the build-up and the night of one of the club's great archive nights, the
   *  morning after, and years later "where were you that night?"; one a day, only the archive's own rows (things.great) */
  /** the hour he came home from a match: that evening is that match's, and no other great night is begun in it (seen 28.12.2026: the
   *  card of the last minutes closed, and in the same breath it was another year's night and the street was emptying for it) */
  const homeFrom = useRef<number | null>(null)
  /** the street as it was laid last, and the second of its clock it began at (a life opened again goes on from its own) */
  const runFrom = useRef<{run: HoodRun | null; t: number}>({run: null, t: 0})
  const greatHere = useCallback((place: string): boolean => {
    if (homeFrom.current !== null) { if (clockRef.current % 1440 >= homeFrom.current) return false; homeFrom.current = null }
    const st = playRef.current.state, g = greatAt({rows: greatRowsOf(club.things?.great), born: club.born ?? null, place, state: st, ...nightDays(club.nights ?? {}, st, waitingNow(st, offersOf(st).map(x => x.mission)))})
    if (!g) return false
    addHoodWords(g.words); addStoryWords(g.storyWords); openBuilt(g.drama); return true
  }, [club, openBuilt])
  /** a person of his life reaches him between scenes, remembering what he really chose (story/drama/checkins.ts): one a day */
  const checkInHere = useCallback((): boolean => {
    const pl = playRef.current, st = pl.state
    const due = checkInDue({...st, born: club.born ?? null}, (who, age) => { const c = castEntry(who); return !c || (age >= c.from && age <= c.to) })
    if (!due) return false
    const c = castEntry(due.ci.who), name = c ? castBookName(club.id, c, hoodWord) ?? hoodWord(`hood.cb.${due.ci.who}.role`) : hoodWord(`dr.who.${due.ci.who}`)
    setPlay({...pl, state: applyEffects(st, due.fx).state}); window.setTimeout(persist, 0)
    showBanner('major', `${name} · ${hoodWord(`ci.how.${due.how}`)}`, `“${hoodWord(`ci.${due.ci.id}`, localRef.current)}”`, 5200)
    return true
  }, [club.id, club.born, persist, setPlay, showBanner])
  /** what a person (or a place, `at:<place>`) has for him now: THE WORKER's own conversation first on its club, then the hood's dramas */
  const storyFor = useCallback((who: string, /** the ground and the hall keep their talk on a matchday too (THE WORKER's gate, its stand) */ duringPlan = false): {worker: {conv: string; branch: number}} | {drama: string} | null => {
    if (playRef.current.plan && !duringPlan) return null
    // the first evening is one story: nothing else is told until the first thing they do together is done (a great night cut in
    // front of Dad's first offer, 25.12.2026; rule life-the-first-mission)
    if (!playRef.current.state.done.length) return null
    if (nextOfFirstDay(playRef.current.state) !== null) return null // (nor between two pieces of that day: a great night's four roads opened on him an hour before the radio, 30.12.2026)
    const st = playRef.current.state, wk = workerOn ? workerFor({who, club: club.id, state: st}) : null
    const dr = dramaFor({who, club: club.id, state: st})
    // a life decision (love, money: story/drama/love.ts) comes first; otherwise THE WORKER's talk and the authored drama
    // take the days in turn, so neither starves the other on a club that has both
    if (dr && LIFE_DECISIONS.has(dr.id)) return {drama: dr.id}
    if (wk && dr) return st.day % 2 ? {worker: wk} : {drama: dr.id}
    return wk ? {worker: wk} : dr ? {drama: dr.id} : null
  }, [workerOn, club.id])
  const playStory = useCallback((f: NonNullable<ReturnType<typeof storyFor>>) => { if ('worker' in f) openWorker(f.worker); else openDrama(f.drama) }, [openWorker, openDrama])
  const capAt = useCallback((id: number, el: HTMLElement | null) => { if (el) capEls.current[id] = el; else delete capEls.current[id] }, [])
  /** the first offer of a life is on the glass: nothing waits to make it again, and the ball is due */
  const firstMade = useCallback(() => { wokeRef.current = false; feelRef.current.pending = null; if (!playRef.current.state.flags[THRESHOLD.flag]) threshRef.current = 'due' }, [])
  /** who has a body in this street today, and who brings him the thing in front of him (rule life-they-come-themselves) */
  /** the thing whose own person found no way to him from where he stands: the street's body asks it for them after all */
  const noWayRef = useRef<{id: string; who: string} | null>(null)
  const hereNow = useCallback((who: string) => { if (noWayRef.current?.who === who && noWayRef.current.id === focusOf(playRef.current)?.id) return false; const e = castEntry(who); return canCome(level, who) && (!e || castHere(e, playRef.current.state.age)) }, [level])
  const bringer = useCallback((pl = playRef.current): string | null => bringerOf(pl, hereNow), [hereNow])
  /** where that person stands now: one of the street's own, or a cast book person */
  const standsAt = useCallback((who: string | null): {x: number; z: number} | null => who ? level.hood?.people.find(q => q.id === who) ?? level.hood?.cast?.find(c => c.id === who) ?? null : null, [level])
  /** what is in front of him, with the person who really brings it in the giver's place: what the picture points at and what the words name */
  const facing = useCallback((pl = playRef.current): Mission | null => { const m = focusOf(pl), by = m ? bringer(pl) : null; return m && by && by !== m.giver ? {...m, giver: by as PersonId} : m }, [bringer])
  facingRef.current = facing
  const whoIs = (id: string): string => namesRef.current[id] ?? speakerRef.current(id)
  /** what is being said now is said across his father's table (story/first-day.ts → THE_PROMISE): he goes to the chair for it, and stays on it */
  const atTable = useRef(false), offTable = useRef(0)
  /** nothing stands between him and that chair (asked again only when he has moved: it walks the whole way in its head) */
  const chairWay = useRef<{k: string; ok: boolean; of: unknown} | null>(null), hears = useCallback((seat: {x: number; z: number; face: number}): boolean => { const s = runRef.current?.sim; if (!s) return false
    const k = `${Math.round(s.x * 4)}:${Math.round(s.z * 4)}`; if (chairWay.current?.k !== k || chairWay.current.of !== level) chairWay.current = {k, of: level, ok: calledOver(s, acrossFrom(seat), (x, z) => openGround(level, x, z))}
    return chairWay.current.ok }, [level])
  /** may he be called to the chair from here: his father sits at the board, the other chair is kept, and nothing is between them */
  const canSit = useCallback((): boolean => { const run = runRef.current, seat = level.hood?.people.find(q => q.id === 'dad')?.seat, ps = playRef.current
    return !!run && !!seat && !ps.plan && chairKept(ps.state, ps.plan) && comesRef.current?.who !== 'dad' && hears(seat) }, [level, hears])
  /** is it the ticket that his father has for him next (before a great night the paper comes first, and he brings that over himself) */
  const tellsOf = useRef<{of: unknown; yes: boolean} | null>(null), atChair = useCallback((pl: StoryPlay): boolean => { if (tellsOf.current?.of !== pl.state) { const p = tableToday(pl.state); tellsOf.current = {of: pl.state, yes: !!p && !!toTheChair(storyTalk(pl, 'dad', undefined, p.id))} }; return tellsOf.current.yes }, [])
  /** the talk as it is had there, or as it was */
  const seated = useCallback((t: TalkScript): TalkScript => { const s = t.who === 'dad' && canSit() ? toTheChair(t) : null; if (s) { atTable.current = true; offTable.current = 0 } return s ?? t }, [canSit])
  /** who has already been spoken with in this chapter: nobody calls him over to say what they have just settled */
  const spokeWith = useRef(new Set<string>())
  const openTalk = useCallback((who: PersonId, key: string) => {
    { const m = playRef.current.plan?.split('/')[0]; if (m) spokeWith.current.add(`${m}:${who}`) }
    // the last line of a chapter is said over what the two of them have just done: its game first (story/closing.ts)
    { const pl = playRef.current, c = closingBefore(key, pl.plan, pl.state); if (c) { setPlay({...pl, state: {...pl.state, flags: {...pl.state.flags, [closeFlag(c.mission)]: 'owed'}}}); callForRef.current(c.act, c.mission); return } }
    // (between that and the game nobody is told again what he has already brought)
    { const pl = playRef.current, c = closingOwed(pl.plan, pl.state); if (c && key !== c.line) { if (!callRef.current && !actOpen.current) callForRef.current(c.act, c.mission); return } }
    // a person of the street with a drama of his own this week plays it before anything else he says (story/drama)
    // (but the match he lived comes first with everybody: the drama is there the next time, rule life-football-is-the-spine 5, 14)
    const ofMatch = !key.startsWith('story.s.') && !playRef.current.plan && !holdRef.current ? matchEcho(playRef.current.state.flags, {who, age: playRef.current.state.age, day: dayIndex(playRef.current.state.week, playRef.current.state.day)}) : null
    if (!key.startsWith('story.s.') && !ofMatch) { const f = storyFor(who); if (f) { playStory(f); return } }
    // he spoke to the first giver himself, before the offer opened: this is that offer, and it is not made twice (life-one-yes)
    // (what he has to say belongs to another hour: the day goes by first, and then he comes with it)
    { const fm = playRef.current.plan || wokeRef.current || key.startsWith('story.s.') ? null : focusOf(playRef.current), t = fm && (bringer() ?? fm.giver) === who ? turnWantRef.current() : null
      if (t && fm) { cameRef.current.delete(fm.id); playTurnRef.current(t); return } }
    if (wokeRef.current && feelRef.current.pending && who === (focusOf(playRef.current)?.giver ?? 'dad')) firstMade()
    // whoever has something for him has now said it: a "later" said here is respected too, and one still on their way over has arrived
    { const fm = playRef.current.plan || key.startsWith('story.s.') ? null : focusOf(playRef.current), cs = comesRef.current
      if (fm && bringer() !== who && storyTalk(playRef.current, who as PersonId, hereNow).nodes.a?.line === 'story.talk.sent') { cameRef.current.delete(fm.id); sentRef.current = true } // (it is somebody else's to say: they set off again, now)
      if (fm && bringer() === who) { cameRef.current.add('first').add(fm.id); if (cs?.who === who && cs.leg === 'to') { comesRef.current = {...cs, leg: 'with', t: 0}; errandRef.current = null } } }
    // a step's line that opens a real act (story/script): the act opens when this talk ends
    sayRef.current = key.startsWith('story.s.') ? key : null
    // a step's own line is played as written; anything else a person says comes from the story (offers, ways, idle words)
    const pm = playRef.current.plan ? missionById(playRef.current.plan.split('/')[0]!) : null, voiced = key.startsWith('story.s.') && pm ? voiceOf(pm, playRef.current.plan!.split('/')[1] ?? '', who) : null
    let script = key.startsWith('story.s.') ? endSaid(talkScript(who, key, {job: 'active', giver: who, offerKey: ''}), key, playRef.current.choice) : storyTalk(playRef.current, who, hereNow)
    // THE MATCH STAYS WITH HIM (story/match-stays.ts, rule life-football-is-the-spine): the days after a night he lived, whoever he meets speaks of it first
    if (voiced) script = {...script, cast: voiced, nodes: Object.fromEntries(Object.entries(script.nodes).map(([k, n]) => [k, {...n, speaker: voiced}]))}
    const echo = ofMatch, sat = echo || key.startsWith('story.s.') ? script : seated(script)
    if (sat !== script) { setTalk({script: sat, id: sat.start}); go({t: 'talk'}); return }
    // The street knows (streetTalk.ts): before anybody offers him anything he talks about the club, from its own record
    // for the year this life is in. A mission is reached through a conversation, not picked off a list.
    if (!key.startsWith('story.s.') && !playRef.current.plan && (who === 'dad' || who === 'mate' || who === 'kiosk' || who === 'neighbour')) {
      const st = playRef.current.state, turn = (talksRef.current[who] = (talksRef.current[who] ?? 0) + 1) - 1
      const lived = st.done.flatMap(id => { const n = nights[id], v8 = n ? view(n, 'result') : null; return v8?.result ? [{date: v8.date, result: v8.result}] : [] })
      const line = nextOfFirstDay(st) !== null ? null : streetLine({who: who as StreetWho, age: st.age, things: club.things, year: yearOf(club.born, st.age), have: cardsRef.current, lived, turn, dad: dadName})
      // the kiosk is also a counter: the slip (three sourced questions for pocket money) and the rail (the cupboard)
      const packs = who === 'kiosk' && packsAt({...stickerLife(), money: st.money}).length > 0, counter = who === 'kiosk' && (hasThing(st, 'shirt') || packs)
      // the morning after: Dad does not talk about Saturday's player, he talks about last night, as the archive records it
      const ma = who === 'dad' && !echo ? morningAfter({age: st.age, done: st.done, nights, flags: st.flags}) : null
      const after = ma ? hoodWord('hood.home.after', {night: view(ma.night, 'result').kicker}) : null
      if ((!discoverCity && line) || counter || after) {
        saidRef.current = {'say:street': after ?? (line ? hoodWord(line.key, line.vars) : hoodWord('hood.kiosk.hello'))}
        const choices: TalkChoice[] | undefined = counter ? [...(packs ? [{key: 'hood.kiosk.packet', to: null, effect: 'hood:packet' as const}] : []), ...(hasThing(st, 'shirt') ? [...(slipToday().length ? [{key: 'hood.kiosk.slip', to: null, effect: 'hood:slip' as const}] : []), {key: 'hood.kiosk.rail', to: null, effect: 'hood:rail' as const}] : []), {key: 'hood.kiosk.on', to: script.start}] : undefined
        script = {...script, start: 'street', nodes: {...script.nodes, street: {id: 'street', who, line: 'say:street', ...(choices ? {choices} : {next: script.start})}}}
      }
    }
    // on the way with him, the friend who gave it asks him into one of the big nights (story/ultras.ts), or for the flare
    { const [mid = '', way = ''] = (playRef.current.plan ?? '').split('/'), m = !key.startsWith('story.s.') && !holdRef.current && level.hood?.city ? missionById(mid) : null, st = playRef.current.state
      // a grown man's matchday: his mate has a flare, and somebody has to get it in (acts3d/frisk.ts)
      const flare = !!m && m.giver === who && asksFlare({id: mid, way, giver: m.giver, age: st.age, allowed: flaresAllowed(club.id, yearOf(club.born, st.age)), done: !!st.flags[FLARE_DONE]})
      if (flare) stageRef.current?.actSoon?.('frisk')
      // the big nights of the end (story/ultras.ts): the walk up, the alleys, the bikes, the hotel
      const ultra = m && m.giver === who && !flare ? ultraAsk({id: mid, way, giver: m.giver, state: st, flares: flaresAllowed(club.id, yearOf(club.born, st.age))}) : null
      if (ultra) stageRef.current?.actSoon?.(def3d(ULTRAS[ultra].act).kind)
      if (flare) script = {...script, start: 'crew', nodes: {...script.nodes, crew: {id: 'crew', who, line: 'hood.flare.ask', choices: [{key: 'hood.flare.yes', to: null, effect: 'hood:flare'}, {key: 'hood.flare.no', to: script.start}]}}}
      else if (ultra) script = withUltra(script, ultra) }
    if (echo) { script = withEcho(script, echo); const p0 = playRef.current; setPlay({...p0, state: {...p0.state, flags: echoSaid(p0.state.flags, echo)}}); window.setTimeout(persist, 0) }
    // a night held at the barrier is not left by a word (play.ts → withoutDrop)
    if (holdRef.current) script = withoutDrop(script)
    if (echo) { seeEchoRef.current(script, echo, s => { setTalk({script: s, id: s.start}); go({t: 'talk'}) }); return }
    setTalk({script, id: script.start}); go({t: 'talk'})
  }, [go, nights, club.things, club.born, slipToday, dadName, storyFor, playStory, discoverCity, level, firstMade, seated])
  const openTalkRef = useRef(openTalk); openTalkRef.current = openTalk
  /** the act a step's line opened (ActCard), and the line said last */
  const [askedAct, setAct] = useState<ActId | null>(null)
  /** the end's night he said yes to (story/ultras.ts): whose it is, and how it is played */
  const ultraRef = useRef<{job: UltraJob; v?: string} | null>(null), ultraAsked = ultraRef
  // the flare is a grown man's game: whoever asks for it (the talk, the playtest door), it does not open before he is eighteen
  /**
   * HIS DISPLAY (story/display.ts): on the ways where the cloth is his he draws it first, then paints it with them (an act of
   * its own, the one he was asked for waits behind it: `then`) or they do; `made`: it is new, so it is his picture to send.
   */
  const [disp, setDisp] = useState<{act: ActId; then?: ActId; made: boolean} | null>(null), [shareUp, setShareUp] = useState(false)
  const drawnRef = useRef(disp); drawnRef.current = disp
  const drawing = !!askedAct && disp?.act !== askedAct && drawsFirst({act: askedAct, plan: play.plan, ultra: ultraAsked.current?.job ?? null, drama: !!dramaActRef.current})
  const playAct = drawing || askedAct && play.state.age < (askedAct === GATE_FLARE ? FLARE_AGE : ACT_FROM[askedAct] ?? 0) ? null : askedAct
  /** an act open in the street (acts3d) or on its card keeps the screen 'playing': the street's own openings ask this too, never only the screen
   *  (playtest 20.12.2026: at the pitch, the place's conversation took the screen from a mini-game half a second after it opened) */
  const streetSaw = useRef(-1)
  const actOpen = useRef(false); actOpen.current = !!askedAct || shareUp
  useHoldLane(!!playAct) // (a game and its films have the glass to themselves: the small cards wait, as they do for every film)
  /**
   * THE CALL (story/call.ts, rule life-the-story-calls): the moment of a game has come in the script, and somebody in it
   * asks him. `asked`: the question is on the glass; `at`: when it may be put (the street's clock; the line before it is said
   * out first, and a question he walked away from comes back). `night`: the end asks its leader whether he is on tonight.
   */
  /** who is walking over to him, whose errand has already been brought to him, and how long he has been left to himself (comes.ts) */
  const /** when somebody last set off to him with a word of the way he is on */ wordAt = useRef(-9), /** and how many times, for that word */ wordTry = useRef({k: '', n: 0}), grassRef = useRef<OnGrass | null>(null), comesRef = useRef<Comes | null>(null), cameRef = useRef(new Set<string>()), idleRef = useRef(0), sentRef = useRef(false), /** what the one who is walking over is about to say, and what he had open when they set off: a yes said to somebody else on the way, and they keep it for another time */ errandRef = useRef<{t: TalkScript; plan: string | null} | null>(null)
  const callRef = useRef<{act: ActId; mission: string | null; asked: boolean; at: number; /** he left it once: it is put to him again */ again?: true; night?: string} | null>(null), tonightRef = useRef(false)
  /** the QA stand only: the scene an act is opened in */
  const qaV = useRef<string | undefined>(undefined)
  const callForRef = useRef<(asked: ActId, mission: string) => void>(() => {})
  const callFor = useCallback((asked: ActId, mission: string) => { const pl = playRef.current, [mid, ap] = (pl.plan ?? '').split('/')
    // never the game he has just played, wherever his own order has led him (story/fresh-act.ts)
    const act = freshAct(asked, missionById(mission), mid === mission ? ap : undefined, recentOf(pl.state.flags)); setPlay({...pl, state: {...pl.state, flags: {...pl.state.flags, [RECENT]: withRecent(pl.state.flags, act), [OWED]: owed(mission, act)}}}); window.setTimeout(() => persist(), 0)
    callRef.current = {act, mission, asked: false, at: (runRef.current?.sim.t ?? 0) + (saidYes({mission, plan: pl.plan}) ? 0.15 : 0.6)}; const d = def3d(act); if (d) stageRef.current?.actSoon?.(d.kind) }, [persist, setPlay])
  callForRef.current = callFor
  /** the mission an act was opened under: it is written there even when the mission ends in the frame the act does (audit 21.12.2026) */
  const actMission = useRef<string | null>(null)
  // the cards on the table are the album's own: who he is missing this year, and what he holds (swapDeck.ts)
  useEffect(() => { if (askedAct !== SWAP_WALL) return
    const year = yearOf(club.born, playRef.current.state.age), have = [...cardsRef.current], theirs: CardThing[] = []
    for (let i = 0; i < 6; i++) { const c = cardFound(club.things, year, have); if (!c) break; theirs.push(c); have.push(c.id) }
    const held = cardsHeld(club.things, cardsRef.current), mine = [...held, ...(held.length < 6 ? theirs.slice(3) : [])].sort((a, b) => Number(!!b.src) - Number(!!a.src)); setSwapDeck({theirs, mine, wing: club.things?.wing}) }, [askedAct]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!playAct && drawnRef.current?.then) return; actMission.current = askedAct ? playRef.current.plan?.split('/')[0] ?? actMission.current : null }, [askedAct])
  /** a place reached while an act was open: what the place has for him (the wall, a conversation, a meeting) waits until the act is over */
  const heldPlace = useRef<string | null>(null)
  // THE GREAT NIGHTS: once the night's drama and its act are over, the presence made honest by the act and the archive
  // night's own link (story/drama/great.ts → greatWatch); an act still to come (dramaActRef) waits for it
  useEffect(() => { if (askedAct || shareUp || talk || shell.screen !== 'playing' || dramaActRef.current) return
    const g = greatWatch(greatRowsOf(club.things?.great), playRef.current.state.flags); if (!g) return
    setPlay({...playRef.current, state: applyEffects(playRef.current.state, g.fx).state}); addStoryWords(g.storyWords); window.setTimeout(persist, 0)
    if (g.night) { setBeats([{k: 'watch', mission: g.mission, night: g.night}]); go({t: 'story'}) } }, [askedAct, shareUp, talk, shell.screen]) // eslint-disable-line react-hooks/exhaustive-deps
  /** the beat being said (Talk.tsx → onSaid): whose lips and hands the picture moves (rule life-speech) */
  const saidNow = useRef<Said | null>(null)
  const [standZone, setStandZone] = useState<'walkway' | 'tunnel' | null>(null), [concLooked, setConcLooked] = useState(false), [cityOpen, setCityOpen] = useState(false)
  /** where a tap sends him (touch.ts): he walks, and it begins as if the button were pressed */
  const goRef = useRef<{t: Touchable; /** what the press does there: the very thing he touched, though something else may be nearer */ on: (() => void) | null; /** the corners on the way, for a thing (a person is walked to as they move) */ way: {x: number; z: number}[]; since: number} | null>(null), [petAsks, setPetAsks] = useState(false)
  /** the way he has just chosen: he sets off along it himself (setOff.ts) */
  const offRef = useRef<SetOff | null>(null)
  const walkInRef = useRef<{x: number; z: number; /** to the glass or the till (ShopFloor.tsx) */ floor?: boolean} | null>(null)
  /** a physical act is played in the street (acts3d): where, and the frame the stage draws it from (null: the street's own camera) */
  const arenaRef = useRef<ArenaFrame | null>(null)
  const world = useMemo(() => {
    if (!playAct || !isInWorld(playAct) || !runRef.current) return null
    const sim = runRef.current.sim, anchor = (twoRef.current && level.hood?.court ? courtAnchor(level.hood.court) : null) ?? setOf(def3d(playAct).kind) ?? (level.hood?.city ? anchorInCity(def3d(playAct).kind, {x: sim.x, z: sim.z}, (x, z) => openGround(level, x, z), streetYawAt(level, sim.x, sim.z), level.paths) : anchorFor(def3d(playAct).kind, {x: sim.x, z: sim.z}, {half: HOOD.half, walk: HOOD.walk, gateZ: -HOOD.length, top: 18, crossings: level.crossings, sideW: HOOD.sideW, blocks: level.blocks})), from = toLocal(anchor, {x: sim.x, z: sim.z})
    // a mark far from where he stands (a room, the stand) is cut to, not walked to
    return {anchor, from: Math.hypot(from.u, from.v) > 14 ? {u: 0, y: 0, v: 0} : {u: from.u, y: 0, v: from.v}}
  }, [playAct]) // eslint-disable-line react-hooks/exhaustive-deps
  /** the wall (spray.ts) is painted in the street too: on the house front nearest him, the camera over his shoulder */
  const sprayWorld = useMemo(() => {
    if (shell.screen !== 'spray' || !runRef.current) return null
    const sim = runRef.current.sim, anchor = level.hood?.city ? anchorInCity('spray', {x: sim.x, z: sim.z}, (x, z) => openGround(level, x, z), streetYawAt(level, sim.x, sim.z), level.paths) : anchorFor('spray', {x: sim.x, z: sim.z}, {half: HOOD.half, walk: HOOD.walk, gateZ: -HOOD.length, top: 18, crossings: level.crossings, sideW: HOOD.sideW, blocks: level.blocks}), from = toLocal(anchor, {x: sim.x, z: sim.z})
    return {anchor, from: Math.hypot(from.u, from.v) > 14 ? {u: 0, y: 0, v: 0} : {u: from.u, y: 0, v: from.v}}
  }, [shell.screen === 'spray']) // eslint-disable-line react-hooks/exhaustive-deps
  /** an act on the glass itself (ActCard) is open: the street's lens goes into the thing under it */
  const flatAct = useRef(false); flatAct.current = !!playAct && shell.screen === 'playing' && !world
  /** any act is open: one he chose at a turn opens out of the turn's own last picture (stage.ts → onto) */
  const actLive = useRef(false); actLive.current = !!playAct && shell.screen === 'playing'
  useEffect(() => { if (shell.screen === 'playing') backRef.current = false }, [shell.screen])
  // whoever opened the talk, the act's title gives it the glass
  useEffect(() => { if (shell.screen === 'dialogue') cinemaRef.current?.untitle() }, [shell.screen])
  useEffect(() => { if (talk?.script) cinemaRef.current?.spoken() }, [talk?.script])
  // (what the narrator may call yesterday: the last chapter lived, and the day it was lived on)
  useEffect(() => { const d = play.state.done; if (d.length) lastDone.current = {id: d[d.length - 1]!, day: dayIndex(play.state.week, play.state.day)} }, [play.state.done.length]) // eslint-disable-line react-hooks/exhaustive-deps
  // U09 lives over the shop: anything that takes the screen away closes it (no stale preview waiting under a film)
  useEffect(() => { if (shell.screen !== 'store' && archiveRef.current) setArchiveP(null) }, [shell.screen])
  // every rebuild of the picture gets its own canvas: dispose() force-loses the old context, and a canvas keeps a lost
  // context for ever (on an iPhone, switching to high quality on the same canvas left only the error card)
  const canvasGen = useRef(0)
  /** the black box (blackbox.ts): this opening's steps, and what to do when the picture fails */
  const boxRef = useRef<ReturnType<typeof openBox> | null>(null), failRef = useRef<((e: unknown) => void) | null>(null)
  const redrawRef = useRef<(() => void) | null>(null), coming = useRef(false), backs = useRef(0)
  const canvasKey = useMemo(() => ++canvasGen.current, [level, spec, club.skin, qualityEff, reducedStage, people, probe]) // eslint-disable-line react-hooks/exhaustive-deps
  // the picture's context lost (GOLD 22): pause and save at once; three.js rebuilds on restore, the life is the canonical state
  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    /** what he was in the middle of: a game, a job, a film, and what he was holding down */
    const doing = () => ({screen: shellRef.current.screen, act: arenaRef.current?.act ?? null, film: filmRef.current?.id ?? null, held: Object.keys(keys.current).filter(k => keys.current[k]).slice(0, 6), touch: stick.current.id >= 0, loading: coming.current})
    const lost = (e: Event) => { e.preventDefault(); { const s = stageRef.current?.stats(); boxRef.current?.step('context lost', {hidden: document.hidden, focus: document.hasFocus(), ...doing(), phase: s?.phase, programs: s?.programs, mb: s?.card?.mb, textures: s?.textures, geometries: s?.geometries, scale: s?.scale}) } /* a phone takes the picture from every page it puts aside: only one that falls under his eyes says it was too much */ if (!document.hidden && performance.now() - shownAt.current > 3000) { noteGpuHurt(); fell(storeRef.current, tabRef.current) } persist(true); if (shellRef.current.screen === 'playing') go({t: 'open', to: 'pause'}); showBanner('minor', w('hood.gl.lost')); wait() }
    // a picture that does not come back in a few seconds of his looking at it: the page opens anew (comeBack.ts), never a still one for ever
    let late = 0
    const wait = () => { window.clearTimeout(late); if (!document.hidden) late = window.setTimeout(() => { if (document.hidden) return; boxRef.current?.step('not given back'); if (owner && !rehearsal) sendBox(boxReport(club.id, 'the picture was taken and not given back', readBox(storeRef.current), {ua: navigator.userAgent, dpr: devicePixelRatio, viewport: [innerWidth, innerHeight]})); setSorry('lost') }, LOST_MS) }
    const seen = () => { if (stageLost(c)) wait() }
    /* given back in the middle of play: the loading card, until the street is laid again (it was a bare, still street for as long as that took) */
    const back = () => { window.clearTimeout(late); if (sorryRef.current === 'lost') setSorry(null)
      const home = ready ? stageRef.current?.returned() : null; if (!home) { showBanner('minor', w('hood.gl.back')); return }
      const my = ++backs.current; coming.current = true; setRebuilding(true)
      void home.then(() => { if (my !== backs.current) return; coming.current = false; setRebuilding(false); boxRef.current?.step('street up'); redrawRef.current?.(); showBanner('minor', w('hood.gl.back')) }) }
    c.addEventListener('webglcontextlost', lost); c.addEventListener('webglcontextrestored', back); document.addEventListener('visibilitychange', seen)
    return () => { window.clearTimeout(late); document.removeEventListener('visibilitychange', seen); c.removeEventListener('webglcontextlost', lost); c.removeEventListener('webglcontextrestored', back) }
  }, [ready, persist, go, showBanner, w, canvasKey, setSorry, club.id, owner, rehearsal])
  // the browser's back (keymap.ts → backStep): the top panel closes, then the game pauses, then (from the pause) he leaves
  const holdHistory = useCallback(() => { try { if (!(history.state as {lifeHood?: boolean} | null)?.lifeHood) history.pushState({...(history.state ?? {}), lifeHood: true}, '') } catch { /* a frame that refuses history: the buttons still work */ } }, [])
  useEffect(() => { if (holdsBack(shell.screen)) holdHistory() }, [shell.screen, holdHistory])
  useEffect(() => {
    const pop = () => {
      if (popGuard.skip > 0) { popGuard.skip--; return }
      if (archiveRef.current) return // the archive preview closes itself
      const step = backStep(shellRef.current.screen, !!leaveRef.current || sheetRef.current)
      // a panel of the shop floor: one step back in the shop. The screen may stay, so the history entry is taken again
      const inFloor = floorMoves(shellRef.current.screen, floorBusy.current)
      if (inFloor) holdHistory()
      if (inFloor && !leaveRef.current && !sheetRef.current) { floorApi.current?.back(); return }
      if (step === 'close') { if (leaveRef.current) setLeave(null); else if (sheetRef.current) { setPeopleOpen(false); setHub(false); setDesk(null); setPackAt(null); closeInk() } else if (shellRef.current.screen === 'store') closeShopRef.current(); else go({t: 'back'}) }
      else if (step === 'pause') { persist(true); go({t: 'open', to: 'pause'}) }
    }
    window.addEventListener('popstate', pop)
    const pad = () => { padRef.current.on = true }
    window.addEventListener('gamepadconnected', pad)
    return () => { window.removeEventListener('popstate', pop); window.removeEventListener('gamepadconnected', pad) }
  }, [go, persist, holdHistory])
  // back from the full archive: the life was reloaded at its checkpoint; the same picture opens again, once (26 P0)
  useEffect(() => {
    if (shell.screen !== 'playing') return
    let t: unknown = null
    if(rehearsal)return
    try { const raw = localStorage.getItem(TICKET_KEY(club.id)); if (!raw) return; t = JSON.parse(raw) } catch { return }
    const p = reopen(t, club.id, archiveList(), storyYear(), Date.now())
    if (!p) return
    openShop('club', {m: 'heritage', i: 0}); setArchiveP(p)
  }, [shell.screen === 'playing']) // eslint-disable-line react-hooks/exhaustive-deps
  const sayRef = useRef<string | null>(null)
  /** whoever came over with theirs before the next chapter has been heard once their ways are on the glass: when the talk is closed the chapter is in front of him again (director.ts → visitNow). Never for a line he was not shown. */
  const heardOf = useCallback((node: TalkNode | null | undefined) => { const st = playRef.current.state, v = node?.choices?.length ? visitNow(st) : null
    if (v && node!.choices!.some(c => c.effect?.startsWith(`story:accept:${v.id}:`))) setPlay({...playRef.current, state: visitHeard(st, v.id)}) }, [setPlay])
  const openScript = useCallback((script: TalkScript) => {
    setTalk({script, id: script.start}); go({t: 'talk'})
    heardOf(script.nodes[script.start])
    // the first time somebody of the street speaks to him in this life: a freeze frame, his name, one line
    if (!script.narration || script.cast) { const who = script.cast ?? script.who, ps = playRef.current.state, met = new Set(Object.keys(ps.flags).filter(k => k.startsWith('cinema:met:')).map(k => k.slice(11)))
      const c = meetCut(who, met, castEntry(who) ? {name: speakerRef.current(who), role: hoodWord(`hood.cb.${who}.role`)} : null); if (c) { cinemaRef.current?.push(c); setPlay({...playRef.current, state: {...ps, flags: {...ps.flags, [`cinema:met:${who}`]: true}}}) } }
  }, [go, setPlay, heardOf])
  /** a mission taken: a spine chapter gets its card (and no banner), the first step on a road gets the road's title */
  const cinemaAccept = useCallback((mission: string): boolean => {
    // (the card he has just read said this title already: rule life-one-yes, nothing twice)
    if (shownCard.current === mission) return true
    const c = chapterCut(mission)
    if (c) { cinemaRef.current?.push(c); return true }
    const ps = playRef.current.state, road = PATHS.find(p => p.stages.includes(mission) && !ps.flags[`cinema:road:${p.code}`])
    if (road) { cinemaRef.current?.push(roadCut(w(`story.path.${road.code}`), thingOnCard(yearRef.current, `story.path.${road.code}`))); setPlay({...playRef.current, state: {...ps, flags: {...ps.flags, [`cinema:road:${road.code}`]: true}}}); return false }
    // every other mission sets off on its own card: the title, and the night's two sides when the Fitter dated it (spoiler.ts: never the score)
    const n = nights[mission]; cinemaRef.current?.push(takeCut(mission, n ? view(n, 'sides').kicker : null)); return true
  }, [w, setPlay, nights])

  /** the night under a mission, when the Fitter dated it (an archive row, printed as recorded) */
  const nightOf = useCallback((id: string | null | undefined): ArchiveRef | null => (id ? nights[id] ?? null : null), [nights])
  /** the night's line before it is lived: the day and the two sides, never the score or the title (spoiler.ts) */
  const nightLine = useCallback((n: ArchiveRef) => view(n, 'sides').kicker, [])

  /**
   * After a talk closes, a card closes, or the street moves: the open mission's end (its cards), else its complication.
   * Nothing here moves him; it only opens what his own last step asked for.
   */
  /** a film moment opens in the street where he stands (film.ts); `then` runs when it is over or skipped. Never with reduced motion: the cards say it. */
  /** a sticker goes into the album: the card on the glass says which page, a page made whole is said out loud, and the album opens on it next time */
  const paste = (card: CardThing, /** the screen he is on shows him already (an envelope, a swap) */ shown = false, /** his first packet is being filmed: the album comes in when it has been seen */ filmed = false) => {
    const st = playRef.current.state, whole = madeWhole(club.things, club.born, st.age, cardsRef.current, card.id), first = !st.flags[revealFlag('album')]
    // the first sticker off the pavement is the album coming into his hands (reveal.ts): its stamp, after the sticker's own card
    if (first && !filmed) window.setTimeout(() => comesInRef.current('album'), 5400)
    cardsRef.current = [...cardsRef.current, card.id]; setCards(cardsRef.current); handDue.current = [...handDue.current, card.id]
    // the flag is written after whoever called has written the life's own (a swap, a find): a sticker is never lost to an older copy
    window.setTimeout(() => { const due = handDue.current; handDue.current = []; if (!due.length) return; const p = playRef.current; setPlay({...p, state: {...p.state, flags: due.reduce((f, id) => intoHand(f, id), p.state.flags)}}); persist() }, 0)
    if (!shown) { setFound({card, double: null}); cue('envelope-tear'); window.setTimeout(() => cue('sticker'), 420) }
    window.clearTimeout(foundT.current); foundT.current = window.setTimeout(() => setFound(null), 5200)
    if (whole.length) window.setTimeout(() => { cue('objective'); showBanner('major', hoodWord('hood.album.last', {season: whole[0]!.season || hoodWord('hood.album.all')}), hoodWord('hood.album.last.sub')) }, OPEN.stagger)
  }
  const pasteRef = useRef(paste); pasteRef.current = paste
  /** what the song did (chant.ts): a block comes in, the beat is lost, it is carried or it dies; his best is kept */
  const chantEvents = (evs: readonly ChantEvent[]) => { for (const e of evs) {
    if (e.k === 'block') { cue('roar'); showBanner(e.n === CHANT.blocks ? 'major' : 'minor', hoodWord(`hood.chant.block.${e.n}`)) }
    else if (e.k === 'break') { if (e.left > 0) showBanner('minor', hoodWord('hood.chant.break'), hoodWord('hood.chant.break.sub', {n: String(e.left)})) }
    else { chantRef.current = null; setChanting(false); const cur = playRef.current.state, best = Math.max(Number(cur.flags[CHANT_BEST]) || 0, e.blocks), first = e.carried && Number(cur.flags[CHANT_BEST]) !== CHANT.blocks
      window.setTimeout(() => showBanner('major', hoodWord(e.carried ? 'hood.chant.carried' : 'hood.chant.died'), hoodWord(e.carried ? 'hood.chant.carried.sub' : e.blocks ? 'hood.chant.died.sub' : 'hood.chant.died.none', {n: String(e.blocks)})), OPEN.stagger)
      setPlay({...playRef.current, state: {...cur, flags: {...cur.flags, [CHANT_BEST]: best}, ...(first ? {rep: cur.rep + 2} : {})}}); window.setTimeout(persist, 0) } } }
  /** what the display did (display.ts): the row counts aloud; his card goes up with the end, before it or after it */
  const displayEvents = (evs: readonly DisplayEvent[]) => { for (const e of evs) {
    if (e.k === 'count') { cue('click'); showBanner('minor', hoodWord(`hood.display.count.${e.n}`)) }
    else { dispRef.current = null; setLifting(false); raiseRef.current = {until: performance.now() / 1000 + RAISE_FOR, lifted: true}; const cur = playRef.current.state, key = `w${cur.week}d${cur.day}`, first = e.how === 'clean' && !cur.flags[CLEAN_LIFTS]
      cue('roar'); showBanner('major', hoodWord(`hood.display.${e.how}`), hoodWord(`hood.display.${e.how}.sub`))
      setPlay({...playRef.current, state: {...cur, flags: {...cur.flags, [displayFlag(key)]: e.how, ...(e.how === 'clean' ? {[CLEAN_LIFTS]: (Number(cur.flags[CLEAN_LIFTS]) || 0) + 1} : {})}, ...(first ? {rep: cur.rep + 1} : {})}}); window.setTimeout(persist, 0) } } }
  /** the roll is closed (shutter.ts): with frames on it he chooses which one to print; with none he simply watched */
  const rollOver = (sh: Shutter) => { shutRef.current = null; setShooting(false)
    if (!sh.frames.length) { showBanner('minor', hoodWord('hood.frame.none'), hoodWord('hood.frame.none.sub')); return }
    window.setTimeout(() => { if (shellRef.current.screen !== 'playing') return; setBeats([{k: 'gesture', id: 'print', mission: `${sh.frames.join(',')}|${angleRef.current}`}]); go({t: 'story'}) }, OPEN.printMs) }
  /** Mum's loaf reaches one of its three ends (bread.ts): somebody remembers, and nothing is lost */
  const breadEnd = (end: BreadEnd, slate: boolean) => { const st = playRef.current.state, af = breadAfter(end, slate), bonds = {...st.bonds}
    for (const [who, by] of af.bonds) bonds[who] = (bonds[who] ?? 0) + by
    breadRef.current = null; if (waypointRef.current === 'kiosk' || waypointRef.current === 'home') { setWaypoint(null); waypointRef.current = null }
    setPlay({...playRef.current, state: {...st, bonds, flags: {...st.flags, [breadFlag(st.week)]: end}}}); cue('objective'); showBanner('major', hoodWord(af.titleKey), hoodWord(af.subKey)); window.setTimeout(persist, 0) }
  const boardBus = (i: number, j: number) => { if (!busLine || busRef.current || i === j) return
    const r = rideTo(busLine, i, j), way = busWay(busLine, i, j); race.current = null; setBusPick(null); busRef.current = {from: i, to: j, t0: performance.now() / 1000, at: performance.now() / 1000, dur: r.dur, way, lanes: busLanes(level.hood!.city!.district, way.line, way.cum)}; setBusView({from: i, to: j, k: 0}) }
  const actOn = (u: HomeUse | SchoolUse | 'court' | 'scene' | 'ball' | 'chant' | 'bread' | 'camera' | 'display' | 'shop' | 'venue' | 'cast' | 'car' | 'bus' | 'dog' | 'cat') => {
    let st = playRef.current.state
    // a shop's thing (places/shop.ts): its own modal over the shop he is standing in (U20–U25)
    // the family car (drive/): look at it, get in, or get out once it has stopped
    if (u === 'car') { const cr = carRef.current, run = runRef.current; if (!cr || !run) return
      const wh = wheelAt({driving: cr.driving, car: cr.car, x: run.sim.x, z: run.sim.z, flags: st.flags})
      if (wh === 'look') { cue('click'); showBanner('minor', hoodWord('hood.car.look'), hoodWord(st.age < 17 ? 'hood.car.look.young' : 'hood.car.look.sub')); return }
      if (wh === 'drive') { cr.driving = true; cr.car = {...cr.car, v: 0}; cue('objective'); showBanner('minor', hoodWord('hood.car.in'), hoodWord('hood.car.in.sub')); return }
      if (wh === 'out') { cr.driving = false; cr.car = {...cr.car, v: 0}; const at = stepOut(cr.car); run.sim.x = at.x; run.sim.z = at.z; cue('click'); showBanner('minor', hoodWord('hood.car.parked'), hoodWord('hood.car.parked.sub')); return }
      return }
    // the bus: on at this stop, off at the next (toward the ground; from the last, back toward home)
    if (u === 'bus') { const run = runRef.current, i = run ? busStopAt(run.sim.x, run.sim.z) : null; if (!busLine || i === null || busRef.current) return
      cue('click'); if (busLine.stops.length > 2) { setBusPick(i); return }
      boardBus(i, rideFrom(busLine, i, busGoal(), busCum).to); return }
    if (u === 'shop' && floorHit.current) { floorApi.current?.use(); return }
    if (u === 'shop') { const s = shopSpotRef.current; if (s) operateShopThing(s.shop, s.spot); return }
    if (u === 'venue') { const s = venueSpotRef.current; if (s) operateVenueThing(s); return }
    // DUBEL and TUL (hood/pets.ts): a stroke, and a line that grows up with him
    // (each line once in a life; after that he only answers with his tail). When the ball is at his feet, it is the ball
    if (u === 'dog' || u === 'cat') { const pet = stageRef.current?.pet?.(), run = runRef.current; if (!pet || !run) return
      const at = u === 'dog' ? pet : pet.cat, kick = u === 'dog' && pet.asks, id = u === 'dog' ? 'dubel' : 'tul', line = petLine(st.flags, kick ? 'ball' : id, st.age)
      run.sim.heading = kick ? stageRef.current?.viewYaw() ?? run.sim.heading : Math.atan2(at.x - run.sim.x, at.z - run.sim.z)
      stageRef.current?.petPlay?.(kick ? 'kick' : u === 'dog' ? 'stroke-dog' : 'stroke-cat'); cue(kick ? 'kick' : 'dog-brush')
      if (line) { setPlay({...playRef.current, state: {...st, flags: {...st.flags, [petLineFlag(line)]: true}}}); window.setTimeout(persist, 0); showBanner('minor', hoodWord(`hood.pet.${id}.name`), hoodWord(line)) }
      return }
    // one of the cast book's people: the meeting once; after it, a gesture that remembers what he did (GOLD 02 "repeated visits use gestures")
    if (u === 'cast') { const cs = castSpotRef.current, c = cs ? castEntry(cs.id) : null; if (!c) return
      // a drama of his first (story/drama): his scenes from THE WORKER's script, then the book's own meeting, then a gesture that remembers
      const f = storyFor(c.id)
      if (f) { cue('click'); playStory(f); return }
      const m = castMeet(c, st.flags)
      if (m.kind === 'scene') { sceneRef.current = m.scene; setBeats([{k: 'gesture', id: 'scene', mission: m.scene}]); go({t: 'story'}) }
      else { const k = dramaStay(c.id, st.flags) ?? m.key; cue('click'); showBanner('minor', castNameOf(c.id), hoodWord(k, localRef.current), undefined, shownOnce(k)) }
      return }
    // the school (places/school.ts): his desk, the wall where the stickers change hands, the bell by the door
    if (u === 'desk') { if (deskIsHis(st.age)) go({t: 'open', to: club.things?.cards.length ? 'album' : 'bag'}); else showBanner('major', hoodWord('hood.school.desk.old'), hoodWord('hood.school.desk.old.sub')); return }
    if (u === 'bell') { cue('schoolbell'); showBanner('minor', hoodWord('hood.school.bell'), hoodWord('hood.school.bell.sub')); return }
    if (u === 'swap') {
      const sw = swapState({age: st.age, week: st.week, flags: st.flags})
      // F07, the three-way swap (scenes.ts): once, with a double in his pocket, two who do not talk; the gesture is his
      if (sw !== 'grown' && doublesOf(st.flags) > 0) { const tw = sceneAt({age: st.age, at: ['wall'], flags: st.flags, busy: false}); if (tw) { sceneRef.current = tw.id; setBeats([{k: 'gesture', id: 'scene', mission: tw.id}]); go({t: 'story'}); return } }
      // (the one whose page he let finish first has found his man: a swap he is owed)
      if (st.flags[OWED_FLAG]) { const owed = cardFound(club.things, yearOf(club.born, st.age), cardsRef.current), fl = {...st.flags}; delete fl[OWED_FLAG]
        setPlay({...playRef.current, state: {...st, flags: fl}}); if (owed) { paste(owed); showBanner('minor', hoodWord('hood.album.owed'), hoodWord('hood.album.owed.sub')) } window.setTimeout(persist, 0); return }
      // his doubles buy a man he names (packets.ts); with none in his pocket there is the week's one game for a sticker
      if (sw !== 'grown' && doublesOf(st.flags) > 0) { cue('click'); setPackAt('swaps'); return }
      const card = sw === 'open' ? cardFound(club.things, yearOf(club.born, st.age), cardsRef.current) : null
      // somebody stands there with a pack: it is played for, eye to eye and then at the wall (acts3d/swap.ts)
      if (card) { openScript(ultraTalk('swap')); return }
      showBanner(sw === 'grown' ? 'major' : 'minor', hoodWord('hood.school.swap'), hoodWord(sw === 'grown' ? 'hood.school.swap.grown' : sw === 'done' ? 'hood.school.swap.done' : 'hood.school.swap.all')); return
    }
    if (u === 'cupboard') { go({t: 'open', to: 'cupboard'}); return }
    // the song (chant.ts): the first press starts it (and it is this matchday's); every press after is the beat
    if (u === 'chant') { const now = performance.now() / 1000, c = chantRef.current, st0 = playRef.current.state, key = `w${st0.week}d${st0.day}`
      if (!c || c.over) { chantRef.current = chantStart(now); setChanting(true); cue('objective'); showBanner('minor', hoodWord('hood.chant.start'), hoodWord('hood.chant.start.sub')); setPlay({...playRef.current, state: {...st0, flags: {...st0.flags, [chantFlag(key)]: true}}}) }
      else { const r = chantPress(c, now); chantRef.current = r.c; cue('click'); chantEvents(r.ev) }
      return }
    // the ball at the threshold (threshold.ts): the press is handled where the ball is stepped
    if (u === 'ball') { threshPress.current = true; return }
    // a scene of the screenplay (scenes.ts): he looks, and it opens
    if (u === 'scene') { const id = sceneRef.current; if (id) { cue('click'); setBeats([id === 'the-list' ? {k: 'gesture', id: 'trip', mission: 'way'} : {k: 'gesture', id: id === 'the-eye' ? 'eye' : 'scene', mission: id}]); go({t: 'story'}) } return }
    // to two, on the court (courtGame.ts): stepping into the circle offers it; the press opens the game itself (acts3d/moves.ts)
    if (u === 'display') { const now = performance.now() / 1000, d = dispRef.current
      if (!d) { dispRef.current = displayStart(now); setLifting(true); cue('pickup'); const hw = isMatchScene(playRef.current.plan?.split('/')[0]) ? holdWord('card') : null; showBanner('minor', hoodWord('hood.display.start'), hw ? storyWord(hw) : hoodWord('hood.display.start.sub')); return }
      const r = displayPress(d, now); dispRef.current = r.d; displayEvents(r.ev); return }
    if (u === 'camera') { const now = performance.now() / 1000, sh = shutRef.current
      if (!sh || sh.over) { shutRef.current = shutterStart(now); setShooting(true); cue('objective'); showBanner('minor', hoodWord('hood.frame.start'), hoodWord('hood.frame.start.sub')); return }
      const n = shutterPress(sh, now); shutRef.current = n; cue('pickup'); showBanner('minor', hoodWord(`hood.frame.took.${n.frames[n.frames.length - 1]}`)); if (n.over) rollOver(n); return }
    if (u === 'bread') { const br = breadRef.current; if (!br) return
      const r = breadAsk(br, performance.now() / 1000, playRef.current.state.money); cue('click')
      if (r.ev === 'late') { breadEnd('late', false); return }
      breadRef.current = r.b; if (waypointRef.current === 'kiosk') { setWaypoint('home'); waypointRef.current = 'home' }
      cue('pickup'); showBanner('minor', hoodWord(`hood.bread.${r.ev}`), hoodWord(`hood.bread.${r.ev}.sub`)); return }
    if (u === 'court') {
      // (with Mum's loaf in his hand, the mate takes the bag: bread.ts)
      if (breadRef.current && breadRef.current.phase === 'bag' && !breadRef.current.held) { breadRef.current = breadHold(breadRef.current); showBanner('minor', hoodWord('hood.bread.hold'), hoodWord('hood.bread.hold.sub')) }
      twoRef.current = true; cue('objective'); setAct(COURT_ACT)
      return }
    // the scarf's end caught in the door of his room (the opening): pulled free, it is Dad's, and Dad will know who brought it
    if (u === 'scarf') { cue('pickup'); showBanner('minor', hoodWord('hood.home.scarf'), hoodWord('hood.home.scarf.sub'))
      setPlay({...playRef.current, state: {...st, flags: {...st.flags, [DOOR_SCARF]: true}, bonds: {...st.bonds, dad: (st.bonds.dad ?? 0) + 1}}}); window.setTimeout(persist, 0); return }
    if (u === 'radio') {
      // on a matchday evening the radio carries the night (matchday.ts): a goal heard at home is a way of knowing too
      const m = focusOf(playRef.current), rd = radioTonight({open: m && m.day === 'matchday' ? m.id : null, day: st.day, clock: clockRef.current, nights, flags: st.flags})
      cue('click')
      if (rd.kind === 'off') { showBanner('minor', hoodWord('hood.home.radio'), hoodWord('hood.home.radio.sub')); return }
      // the dial (tune.ts): static first; the press that catches the station brings the voice in, and it stays in for the evening
      const justTuned = !st.flags[tunedFlag(st.day)]
      if (!st.flags[tunedFlag(st.day)]) { const now = performance.now() / 1000, tu = tuneRef.current
        if (!tu) { tuneRef.current = tuneStart(now); setTuning(true); cue('static'); showBanner('minor', hoodWord('hood.home.tune'), hoodWord('hood.home.tune.sub')); return }
        const pr = tunePress(tu, now)
        if (!pr.in) { tuneRef.current = pr.tune; cue('static'); showBanner('minor', hoodWord('hood.home.tune.miss'), hoodWord(tuneZone(pr.tune) > tuneZone(tu) ? 'hood.home.tune.help' : 'hood.home.tune.sub')); return }
        tuneRef.current = null; setTuning(false); cue('radio'); cue('objective')
        const mum = !st.flags[MUM_LINE]
        st = {...st, flags: {...st.flags, [tunedFlag(st.day)]: true, ...(mum ? {[MUM_LINE]: true} : {})}}; setPlay({...playRef.current, state: st}); window.setTimeout(persist, 0)
        // (Mum, from the hall: can the neighbours hear ours as well? What he does with the radio decides who hears first: scenes.ts, 'who-hears')
        if (mum) window.setTimeout(() => { if (shellRef.current.screen !== 'playing' || playRef.current.state.flags[sceneFlag('who-hears')]) return; setBeats([{k: 'gesture', id: 'scene', mission: 'who-hears'}]); go({t: 'story'}) }, rd.kind === 'goal' ? 6200 : 3600) }
      const fx = fixtureOf(rd.night) ?? (rd.night.on ? slateDate(rd.night.on) : String(rd.night.year))
      if (rd.kind === 'on' && st.flags[MUM_LINE] && !st.flags[sceneFlag('who-hears')] && !tuneRef.current && st.flags[tunedFlag(st.day)] && !justTuned) { setBeats([{k: 'gesture', id: 'scene', mission: 'who-hears'}]); go({t: 'story'}); return }
      // the radio says a goal only once the live clock has reached it (liveMatch.ts); until then it says only that the match is on
      { const L = liveFor(rd), evs = liveDue(L.tl, L.sent, liveSec(L, 0 + (runRef.current?.sim.t ?? 0)))
        if (!evs.length) { showBanner('minor', hoodWord('hood.home.radio.on'), fx); return }
        L.sent += evs.length; setPlay({...playRef.current, state: st}); sayLive(L, evs, 'radio', OPEN.stagger) }
      return
    }
    const m = morningAfter({age: st.age, done: st.done, nights, flags: st.flags})
    // (a night already cut out wants its line: the caption, caption.ts)
    if (!m) { const cp = captionFor({age: st.age, done: st.done, nights, flags: st.flags}); if (cp) { cue('click'); setBeats([{k: 'gesture', id: 'caption', mission: cp.of}]); go({t: 'story'}); return } }
    if (!m) { showBanner('minor', hoodWord('hood.home.use.table.none'), hoodWord('hood.home.paper')); return }
    setPlay({...playRef.current, state: {...st, money: st.money + CLIP_PAY, flags: {...st.flags, [clipFlag(m.of)]: true}}})
    cue('stamp-new'); showBanner('major', hoodWord('hood.home.clipped'), hoodWord('hood.home.clipped.sub', {night: view(m.night, 'result').kicker, n: String(CLIP_PAY)}))
    window.setTimeout(persist, 0)
  }
  /** the matchday chapter in focus and its recorded night, on a matchday (matchday.ts): the night a stand film shows */
  const tonight = useCallback(() => { const pl = playRef.current, m = focusOf(pl); return tonightOf({open: m && m.day === 'matchday' ? m.id : null, day: pl.state.day, nights}) }, [nights])
  /** the live match of tonight's night (liveMatch.ts): one timeline an evening, and every way of knowing reads it */
  const liveFor = useCallback((tn: {of: string; night: ArchiveRef}) => { const ps = playRef.current.state, key = `w${ps.week}d${ps.day}:${tn.of}`
    // a reload mid-match picks up where it was (audit 14.12: never replay the goals already lived, never jump): what was
    // said and when he reached the barrier come back from the save
    if (liveM.current?.key !== key) { const kept = liveKept(ps.flags[liveFlag(key)])
      liveM.current = {key, of: tn.of, night: tn.night, tl: timeline(tn.night, {seconds: heistOf(tn.of) ? BIG_MATCH_SECONDS : MATCH_SECONDS}), t0: kept.t0, sent: kept.sent, filmed: kept.filmed} }
    return liveM.current }, [])
  /** where the live clock stands: from kick-off at the barrier when he has been, else the evening's own clock */
  const liveSec = (L: NonNullable<typeof liveM.current>, simT: number) => (L.t0 !== null ? simT - L.t0 : eveningSeconds(clockRef.current))
  /** the running score of an event as the film's stub prints it (home side first), only when it is certain */
  const scoreOf = (L: NonNullable<typeof liveM.current>, e: LiveEv) => { const m = L.night.match; return m && e.sure ? (m.us === 'home' ? `${e.us}–${e.them}` : `${e.them}–${e.us}`) : null }
  /** the line of one event in a way's voice (liveMatch.ts), for the film's title and the banner after it */
  const lineOf = useCallback((L: NonNullable<typeof liveM.current>, e: LiveEv, how: LiveWay) => { const m = L.night.match!
    return liveLine(e.scorer ? {...e, scorer: manShown(e.scorer)} : e, {way: how, club: clubShown(club.skin.name), rival: clubShown(m.us === 'home' ? m.away : m.home), word: (k: string) => hoodWord(k), has: (k: string) => k in HOOD_WORDS, result: m.result, decided: decidedOf(L.night), enough: L.of === TITLE_NIGHT}) }, [club.skin.name])
  /** say events through a way of knowing: a banner each, in order, and the life keeps how he knew the first */
  const sayLive = useCallback((L: NonNullable<typeof liveM.current>, evs: LiveEv[], how: LiveWay, startAt = 0) => {
    const m = L.night.match; if (!m || !evs.length) return
    const cur = playRef.current.state
    if (!cur.flags[goalFlag(L.of)]) { setPlay({...playRef.current, state: {...cur, flags: {...cur.flags, [goalFlag(L.of)]: how}}}); window.setTimeout(persist, 0) }
    const o = {way: how, club: clubShown(club.skin.name), rival: clubShown(m.us === 'home' ? m.away : m.home), word: (k: string) => hoodWord(k), has: (k: string) => k in HOOD_WORDS, result: m.result, decided: decidedOf(L.night), enough: L.of === TITLE_NIGHT}
    const title = how === 'radio' ? 'hood.home.radio.goal' : how === 'tv' ? 'hood.tv.title' : how === 'work' ? 'hood.work.title' : how === 'late' ? 'hood.late.title' : null
    evs.slice(-3).forEach((e, i) => window.setTimeout(() => { cue(liveCue(e)); if (e.kind === 'goal' && how === 'seen') window.setTimeout(() => cue(club.id === 'hapoel-tel-aviv' ? 'sing' : 'after'), 2600); const line = liveLine(e.scorer ? {...e, scorer: manShown(e.scorer)} : e, o); if (title) showBanner('major', hoodWord(title), line); else showBanner('major', line) }, startAt + i * 1700))
    // a night decided in two places (knowing.ts): after our whistle, the other ground reaches him through his own source
    if (evs.some(e => e.kind === 'end') && KNOWING[L.of]) { const k = knowledgeOf(cur.flags, L.of), src = k?.source ?? 'the-stand'
      const heard = otherHeard(L.of, WHISTLE + 30, src, k?.passed === 'checked').map(x => w(x.key, x.vars))
      if (heard.length) window.setTimeout(() => showBanner('major', w(`story.know.from.${src}`), heard.join(' ')), startAt + Math.min(3, evs.length) * 1700 + 900) }
  }, [club.id, club.skin.name, cue, persist, setPlay, showBanner, w])
  /**
   * A film asked for while the screen cannot take one (a card, a panel, a missed decision: shell.ts refuses `film` there)
   * waits for the street and plays then; nothing is left on the glass meanwhile (audit 21.12.2026: a film ref set under a
   * refused screen held gates, bridges, sights and the quick cut shut for the rest of the visit).
   */
  const filmWait = useRef<(() => void)[]>([]), playFilmRef = useRef<((id: FilmId, then: (() => void) | null, of?: string | null) => void) | null>(null)
  const filmCan = () => reduce(shellRef.current, {t: 'film'}) !== shellRef.current
  /** the screen turns to the film; if it would not, the film is let go at once and whatever followed it goes on */
  const startFilm = useCallback(() => {
    go({t: 'film'})
    if (shellRef.current.screen === 'film') return
    filmRef.current = null; setGlass(null); setFilmStill(false); setFilmTitle(null); setNarr(null); voiceStop.current(); turnRef.current?.(); turnRef.current = null
    const then = afterFilm.current; afterFilm.current = null; then?.()
  }, [go])
  // the street is back: what waited for it plays, one at a time (a film that starts turns the screen, and the rest wait for its end)
  // (back on the title, nothing of the life left behind waits to open: a drama's act or bridge, a film for the street)
  useEffect(() => { if (shell.screen === 'title') { window.clearTimeout(timers.current.act); window.clearTimeout(timers.current.bridge); filmWait.current = []; return }
    if (shell.screen !== 'playing') return
    while (filmWait.current.length && shellRef.current.screen === 'playing') filmWait.current.shift()!() }, [shell.screen])
  /** which of our goals this one is, tonight (film.ts → GOAL_AGAIN), and when the gate opened on the grass (the whistle waits a moment for it) */
  const againRef = useRef(0), gateAt = useRef<number | null>(null)
  const playFilm = useCallback((id: FilmId, thenIn: (() => void) | null, /** the chapter whose night this is, when the caller knows it (a chapter that has just ended inside) */ of: string | null = null) => {
    if (!filmLive(id)) { thenIn?.(); return }
    if (!filmCan()) { filmWait.current.push(() => playFilmRef.current?.(id, thenIn, of)); return }
    // the last shot casts nobody of the street: the second hand is the film's own (film.ts → FILM_KID); it is taken where he stands
    const run = runRef.current!, who = level.hood!.people.find(q => q.id === filmWith(id)) ?? (id === 'last-shot' || id === 'opening' ? {x: run.sim.x + 0.62, z: run.sim.z} : undefined)
    const then = thenIn
    if (reducedRef.current || !who) { then?.(); return }
    setFilmTitle(null)
    // the night its insert shows: the film's own chapter, else tonight's
    { const nid = filmNightOf(id) ?? of ?? tonight()?.of ?? '', n = nights[nid] ?? null, ps = playRef.current.state
      // (the stub is read through the gate: before the night is lived it names the two sides and, at a goal, the running score, never the result: spoiler.ts)
      const know = knows({mission: nid, day: ps.day, done: ps.done, open: focusOf(playRef.current)?.id ?? null}), v = n ? view(n, know) : null
      const line = !v ? null : id === 'kick-off' ? v.sides ?? '' : id === 'the-goal' ? [v.sides, goalScore.current].filter(Boolean).join(' ') : know === 'result' ? (v.title && v.result && !v.title.includes(v.result) ? `${v.title} · ${v.result}` : v.result ?? v.title ?? '') : v.sides ?? ''
      goalScore.current = null; setFilmGoal(id === 'the-goal' ? goalLine.current : null); goalLine.current = null
      setFilmNight(v && (line || id === 'kick-off') ? {date: v.date, line: line ?? ''} : null) }
    // the opening is a film of its own over the street (OpeningFilm.tsx): he stands where he woke, and nothing of the street is drawn until it ends
    if (id === 'opening') {
      const at = {x: run.sim.x, z: run.sim.z}; openingAt.current = 'wait'; openingSeen.current = openingBack.current = false; underLight.current = 0
      const facts = birthFacts(club.id, club.things?.crest ?? null, club.born ?? null), asked = stageRef.current?.opening
      if (facts && asked) void asked.ready(facts).then(ok => { if (openingAt.current === 'wait') openingAt.current = ok ? 'ready' : 'failed' }); else openingAt.current = 'failed'
      filmRef.current = {id, t: 0, world: {hero: at, who: at, toward: {x: level.goal.x, z: level.goal.z}, face: run.sim.heading, fly: openSpot(club.id, () => true)?.fly, small: true, stay: true, tall: window.innerWidth < window.innerHeight * 0.8}, shot: -1, cues: filmCues(id), frame: null}
      setGlass({fx: null, shot: 0, caption: null, insert: null, prompt: null}); afterFilm.current = then; startFilm(); return
    }
    // inside the ground the picture looks at the pitch, and whoever is in it stands beside him at the barrier
    const st = level.hood!.stand
    if (MATCH_FILMS.has(id) && st) {
      // who is at the barrier with him: Dad until the steps are too much for him (the-empty-seat: he listens at home), his own child from their first day
      const ps = playRef.current.state, lived = (m: string) => ps.done.includes(m) || of === m
      const m0 = of ? missionById(of) : null, by = m0 && sliceRef.current && (m0.giver === 'mate' || m0.giver === 'neighbour') ? m0.giver : m0 && of !== TITLE_NIGHT ? besideOnNight({mission: m0.id, way: playRef.current.plan?.split('/')[1], choice: playRef.current.choice, by: companyOn(m0, playRef.current.plan?.split('/')[1]), age: ps.age, dadHome: lived('the-empty-seat')}) : undefined
      filmRef.current = {id, t: 0, world: {by, mind: of ? mindOf(ps.flags, of) : null, nth: id === 'closing-minutes' ? Number(ps.flags[MATCH_CLOSINGS] ?? 0) : id === 'goal-again' ? againRef.current : id === 'match-rest' ? Number(ps.flags[MATCH_RESTS] ?? 0) : 0, ...(id === 'match-rest' && restHours.current ? {hours: restHours.current} : {}), hero: {x: run.sim.x, z: run.sim.z}, who: {x: run.sim.x + 0.62, z: run.sim.z}, toward: pitchCentre(st), floor: st.floor, tall: window.innerWidth < window.innerHeight * 0.8, small: ps.age < 12, kid: lived('their-first'), listening: lived('the-empty-seat')}, shot: -1, cues: filmCues(id), frame: null}
      // (one of the four goals of a life that are two faces and one lens: kept-shots.ts)
      { const pair = id === 'the-goal' ? twoFacesDue({age: ps.age, by, kid: lived('their-first'), listening: lived('the-empty-seat'), flags: ps.flags}) : null; if (pair) { filmRef.current.world.pair = pair; const c = playRef.current; setPlay({...c, state: {...c.state, flags: {...c.state.flags, [twoFacesFlag(pair)]: true}}}) } }
      afterFilm.current = then; startFilm(); return
    }
    const here = {x: run.sim.x, z: run.sim.z}
    const hero = here
    filmRef.current = {id, t: 0, world: {hero, who: {x: who.x, z: who.z}, toward: {x: level.goal.x, z: level.goal.z}, tall: window.innerWidth < window.innerHeight * 0.8}, shot: -1, cues: filmCues(id), frame: null}
    afterFilm.current = then
    startFilm()
  }, [startFilm, level, nights, tonight, club])
  playFilmRef.current = playFilm
  /** it worked, and he is seen having it: what he brought, who comes round, the one line of whoever asked (triumph.ts); then what comes next */
  const playWon = useCallback((won: Won, giver: string, then: () => void) => {
    const run = runRef.current!, p = level.hood!.people.find(q => q.id === giver), ok = (x: number, z: number) => openGround(level, x, z)
    // (in the flat it is seen from where there is room for it: indoors.ts)
    if (p && giver === 'dad' && level.hood!.home && roomAt(level.hood!.home, p.x, p.z) && !wonRoom(run.sim, p, 0, ok)) intoHouseRef.current(missionById(playRef.current.state.done.at(-1) ?? '') ?? null, true)
    const here = {x: run.sim.x, z: run.sim.z}, room = p && filmCan() ? wonRoom(here, p, won.pals, ok) : null
    // (what he won today is remembered for the whole of the day, seen or told: mood.ts → won)
    { const c = playRef.current; setPlay({...c, state: {...c.state, flags: {...c.state.flags, [WON_DAY]: dayIndex(c.state.week, c.state.day)}}}) }
    if (!p || !room) { then(); return }
    const id = wonFilm(won), ps = playRef.current.state
    // (the first shirt is what he wears when the film puts it on him, whatever was over it)
    setPlay({...playRef.current, state: {...ps, flags: {...(won.got === 'shirt' ? intoShirt(ps.flags) : ps.flags), [WON_COUNT]: Number(ps.flags[WON_COUNT] ?? 0) + 1}}})
    setFilmTitle(null)
    filmRef.current = {id, t: 0, world: {won: {...won, pals: room.pals.length, room: room.pals}, by: giver, hero: here, who: {x: p.x, z: p.z}, toward: room.toward, tall: window.innerWidth < window.innerHeight * 0.8, small: ps.age < 12, still: reducedRef.current}, shot: -1, cues: reducedRef.current ? [] : filmCues(id), frame: null}
    // (the last thing said is heard to its end)
    leadRead.current = filmLength(id) - filmShots(id).at(-1)!.dur + runMs(beatsOf(giver, saidOnly(w(won.line))), b => b.text ?? '') / 1000 + 0.5
    afterFilm.current = then; startFilm()
  }, [level, startFilm, setPlay, w])
  const saysRef = useRef<{key: string; says: readonly Say[]} | null>(null)
  const endWords = useRef<(id: string) => readonly Breath[]>(() => [])
  /** a scene of the house goes on in the house, however it was called from the pavement: the two of them are by the radio (indoors.ts) */
  const intoHouse = useCallback((m: Mission | null, /** he is in already, and what comes next has no room where he stands */ again = false, /** the picture before it has brought him there (the first day's evening) */ cut = false) => {
    const run = runRef.current, home = level.hood?.home; if (!run || !m || !home || !(cut || (again ? roomAt(home, run.sim.x, run.sim.z) : goesIn(m, home, run.sim) || calledBack(m, home, run.sim, level.hood?.people.find(q => q.id === m.giver))))) return
    const spot = byTheRadio(home, (x, z) => openGround(level, x, z)); if (!spot) return
    const c = bringTo(run, m.giver, spot.at, comesRef.current); if (!c) { comesRef.current = null; return }
    comesRef.current = c; errandRef.current = null; offRef.current = null
    run.sim.x = spot.hero.x; run.sim.z = spot.hero.z; run.sim.heading = spot.hero.heading; run.sim.vx = 0; run.sim.vz = 0
  }, [level]), intoHouseRef = useRef(intoHouse); intoHouseRef.current = intoHouse
  /** what changes under his feet happens before he is asked about it (turns.ts); with no ground for it here it is told, as it was */
  const seeTurn = useCallback((m: Mission, then: (seen: boolean) => void, /** not the turn of `m` itself: what is said of its match in the days after */ film: TurnFilmId | null = null) => {
    if (!film || isEnd(film)) intoHouse(m)
    const run = runRef.current!, id = film ?? TURN_FILMS[m.id], here = {x: run.sim.x, z: run.sim.z}
    // what the match asks him is seen on the step he stands on, with whoever this night has beside him (stand-turns.ts)
    if (id && inTheStand(id)) {
      const st = level.hood!.stand, ps = playRef.current.state, way = playRef.current.plan?.split('/')[1], at = st && filmCan() && inStand(st, here.x, here.z) && here.z >= st.walkway.z0 ? askSpot(id, st, here.x, here.z) : null
      // (a small moment of a match is lived with the one it is about: the friend who sent him to look, never somebody else in the picture)
      const by = sliceRef.current && (m.giver === 'mate' || m.giver === 'neighbour') ? m.giver : besideOnNight({mission: m.id, way, choice: null, by: companyOn(m, way), age: ps.age, dadHome: ps.done.includes('the-empty-seat')})
      if (!at || (STAND_WITH[id] && by !== STAND_WITH[id])) { then(false); return }
      const last = TURN_SHOTS[id].shots.at(-1)!
      setFilmTitle(null); run.sim.vx = 0; run.sim.vz = 0; run.sim.x = at.x; run.sim.z = at.z
      filmRef.current = {id, t: 0, world: {by, won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', tall: heroBody(ps.age).height, v: 0}, hero: at, who: {x: at.x, z: at.z - 3}, toward: {x: at.x + 10, z: at.z}, floor: st!.floor, tall: window.innerWidth < window.innerHeight * 0.8, small: ps.age < 12, still: reducedRef.current}, shot: -1, cues: reducedRef.current ? [] : filmCues(id), frame: null}
      leadRead.current = filmLength(id) - last.dur + runMs(beatsOf('n', w(last.caption!)), b => b.text ?? '') / 1000 + 0.5
      afterFilm.current = () => then(true); startFilm(); return
    }
    // across his father's table, on the two chairs of it (table-turns.ts), from the side of it that is open
    if (atTheTable(id)) {
      const seat = level.hood?.people.find(q => q.id === 'dad')?.seat; if (!seat || !filmCan()) { then(false); return }
      const chair = acrossFrom(seat), age = playRef.current.state.age, upright = window.innerWidth < window.innerHeight * 0.8, w1 = (s: number): FilmWorld => ({hero: chair, who: seat, toward: {x: chair.x + 10 * s * Math.cos(chair.face), z: chair.z - 10 * s * Math.sin(chair.face)}, won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', tall: heroBody(age).height, v: 0}, tall: upright, small: age < 12, still: reducedRef.current, cutTo: true})
      const open = (x: number, z: number) => openGround(level, x, z) || Math.hypot(x - (seat.x + chair.x) / 2, z - (seat.z + chair.z) / 2) < 1.3, world = [1, -1].map(w1).find(v => filmSees(id, v, () => true, open))
      if (!world) { then(false); return }
      setFilmTitle(null); run.sim.vx = 0; run.sim.vz = 0; run.sim.x = chair.x; run.sim.z = chair.z; run.sim.heading = chair.face
      filmRef.current = {id, t: 0, world, shot: -1, cues: reducedRef.current ? [] : filmCues(id), frame: null}
      leadRead.current = filmLength(id) - TURN_SHOTS[id].shots.at(-1)!.dur + runMs(beatsOf('n', w(TURN_SHOTS[id].shots.at(-1)!.caption!)), b => b.text ?? '') / 1000 + 0.5
      afterFilm.current = () => then(true); startFilm(); return
    }
    // the end of a match spills over the fence: it is seen on the grass itself, and he is back at his place after it (young-turns.ts)
    const st0 = level.hood?.stand
    if (id === 'turn-lost' && st0 && !inStand(st0, here.x, here.z)) { then(false); return } // (put to him again on his way home, it is told)
    if (id === 'turn-lost' && st0 && filmCan()) {
      const ps = playRef.current.state, last = TURN_SHOTS[id].shots.at(-1)!, hero = {x: 0, z: st0.pitch.z1 - 6}, m0 = liveM.current?.night.match
      // (it is the one who stood at the rail with him that is lost, whoever he came to the ground with)
      const way = playRef.current.plan?.split('/')[1], by = besideOnNight({mission: m.id, way, choice: null, by: companyOn(m, way), age: ps.age, dadHome: ps.done.includes('the-empty-seat')})
      setFilmTitle(null); run.sim.vx = 0; run.sim.vz = 0
      filmRef.current = {id, t: 0, world: {by: by ?? undefined, won: {thing: null, up: m0?.result === 'won', mood: 'warm', pals: 0, first: null, line: '', tall: heroBody(ps.age).height, v: 0}, hero, who: {x: hero.x, z: hero.z - 3}, toward: {x: hero.x + 10, z: hero.z}, floor: st0.pitch.y, tall: window.innerWidth < window.innerHeight * 0.8, small: ps.age < 12, still: reducedRef.current}, shot: -1, cues: reducedRef.current ? [] : filmCues(id), frame: null}
      leadRead.current = filmLength(id) - last.dur + runMs(beatsOf('n', w(last.caption!)), b => b.text ?? '') / 1000 + 0.5
      afterFilm.current = () => then(true); startFilm(); return
    }
    // (Dad is not at the ground, nor in the street, once his seat is empty: he listens at home; and a stranger does not stand in the flat)
    const fam = isFamily(id)
    // (his own flat is no part of the street, though a body may stand in both: a boy of the street stood inside the wall, 28.12.2026)
    const home = level.hood?.home, inside = (x: number, z: number) => !!home && roomAt(home, x, z) !== null, at = inside(here.x, here.z)
    if (fam && (at ? !atHome(id!, m.place) : filmWith(id!) === 'dad' && playRef.current.state.done.includes('the-empty-seat'))) { then(false); return }
    // (and everybody of it on one floor: under the gate the ground is the street's, on the terrace it is the terrace's; the lens went up to the rail while they stood below it, 29.12.2026)
    const rise = (x: number, z: number) => (st0 ? standHeight(st0, x, z) : null) ?? 0, own = rise(here.x, here.z)
    const ground = (x: number, z: number) => openGround(level, x, z) && Math.abs(rise(x, z) - own) < 0.05 && (at ? inside(x, z) : !inside(x, z) && !inside(x - 0.4, z))
    // (and nobody of the street, and no table of it, stands between the lens and them. Where he stands may be a doorway: then
    // it is a few steps from it, on ground he could have walked to; and where nothing is clear, the ground will do)
    const by = level.hood!.people.filter(q => (!id || q.id !== filmWith(id)) && !((id === 'turn-jam' || id === 'turn-away') && q.id === 'neighbour')), seats = level.hood?.city?.seats, tables = at || !seats ? [] : [...seats.cafes, ...seats.beach], idle = at ? [] : level.standers.filter(q => !q.hidden && Math.hypot(q.x - here.x, q.z - here.z) < 9)
    const clear = (x: number, z: number) => ground(x, z) && (!at || roomToStand(home!, x, z)) && !by.some(q => Math.hypot(q.x - x, q.z - z) < 0.8) && !idle.some(q => Math.hypot(q.x - x, q.z - z) < 0.6) && !tables.some(q => Math.hypot(q.x - x, q.z - z) < 1)
    const near = [here, ...[1.2, 2.2, 3.2].flatMap(r => [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({x: here.x + r * Math.cos(k * Math.PI / 4), z: here.z + r * Math.sin(k * Math.PI / 4)})))].filter((q, k) => !k || [0.33, 0.66, 1].every(n => openGround(level, here.x + (q.x - here.x) * n, here.z + (q.z - here.z) * n) && (at || n < 1 || ground(q.x, q.z))))
    // the wire belongs to the set: they stand by it, and Dad is the one over it
    const set = id === 'turn-wire' && at && home ? radioIn(home) : null, off = (q: {x: number; z: number}) => Math.abs(Math.hypot(set!.x - q.x, set!.z - q.z) - 2)
    if (set) near.sort((p, q) => off(p) - off(q))
    const age = playRef.current.state.age, upright = window.innerWidth < window.innerHeight * 0.8, standing: Won = {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', tall: heroBody(age).height, v: 0}
    let spot = here, room: ReturnType<typeof turnRoom> = null
    const air = at ? inside : (x: number, z: number) => openGround(level, x, z), worldAt = (q: {x: number; z: number}, r: NonNullable<typeof room>): FilmWorld => ({hero: q, who: r.at, toward: r.toward, won: standing, tall: upright, small: age < 12, ...(rise(q.x, q.z) ? {floor: rise(q.x, q.z)} : {})})
    const lies = at && home && id ? liesIn(id, home.things, here, home.y) : undefined; if (lies === null) { then(false); return }
    // (whoever walks with him that day stood between the lens and Dad, 29.12.2026: first where nobody of the street is in the way of any picture of it)
    const free = (x: number, z: number) => air(x, z) && !by.some(q => Math.hypot(q.x - x, q.z - z) < 0.6) && !idle.some(q => Math.hypot(q.x - x, q.z - z) < 0.5)
    if (id && filmCan() && (fam || TURN_HOME.includes(id) === at)) for (const [stands, seen, sight] of [[clear, true, free], [clear, true, air], [clear, false, air], [ground, false, air]] as const) { for (const q of near) { room = turnRoom(id, q, set ? Math.atan2(set.x - q.x, set.z - q.z) : run.sim.heading, stands, seen, r => { const f: FilmWorld = {...worldAt(q, r), ...(lies ? {lies, who: lies} : {})}; return filmSees(id, fam ? {...f, absent: at ? nobodyElse(id) : filmAbsent(id, f, ground)} : f, sight === free ? (x, z) => free(x, z) && (at ? ground(x, z) : openGround(level, x, z)) : fam && at ? ground : (x, z) => openGround(level, x, z), sight) }); if (room) { spot = q; break } } if (room) break }
    if (!id || !room) { then(false); return }
    const ps = playRef.current.state, last = TURN_SHOTS[id].shots.at(-1)!, won: Won = {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', tall: heroBody(ps.age).height, v: 0}
    setFilmTitle(null); run.sim.vx = 0; run.sim.vz = 0; run.sim.x = spot.x; run.sim.z = spot.z
    filmRef.current = {id, t: 0, world: {...(fam ? {absent: at ? nobodyElse(id) : filmAbsent(id, worldAt(spot, room), ground), ...(rise(spot.x, spot.z) ? {floor: rise(spot.x, spot.z)} : {})} : {by: companyOn(m, playRef.current.plan?.split('/')[1]) ?? undefined}), at: set ?? undefined, won, hero: spot, who: lies ?? room.at, toward: room.toward, ...(lies ? {lies} : {}), tall: window.innerWidth < window.innerHeight * 0.8, small: ps.age < 12, still: reducedRef.current}, shot: -1, cues: reducedRef.current ? [] : filmCues(id), frame: null}
    if (isLook(id)) { const f = filmRef.current; filmRef.current = null; turnStays.current = {world: f.world, frame: turnHeld(id, f.world), look: {id, t: 0}}; then(true); return }
    leadRead.current = saidWhole(id) ? runMs(isEnd(id) ? endWords.current(id) : isEcho(id) ? beatsOf('x', w(last.caption!)) : saysOf(w(last.caption!), 'n'), b => b.text ?? '') / 1000 + 0.5 : filmLength(id) - last.dur + (last.caption ? runMs(beatsOf('n', w(last.caption)), b => b.text ?? '') / 1000 : 0) + 0.5
    afterFilm.current = () => then(true); startFilm()
  }, [level, startFilm, w, intoHouse])
  /** how it ended (end-rows.ts): the last words of the one who asked, and what came of it, over one picture where he stands; then the card, which does not say it again */
  const endSeen = useRef<string | null>(null)
  const seeEnd = useCallback((m: Mission, then: () => void, /** there is no ground for it here */ or: () => void) => {
    const film = endFilmOf(m.id); if (!film) { or(); return }
    seeTurn(m, seen => { if (!seen) { or(); return } endSeen.current = m.id; then() }, film)
  }, [seeTurn])
  /** what somebody says of the match he lived (echo-rows.ts): seen first, and he answers it there; else it is a talk like any other */
  lookRef.current = film => seeTurn({id: film, place: 'home'} as Mission, () => {}, film)
  const seeEcho = useCallback((script: TalkScript, r: {id: string}, open: (s: TalkScript) => void) => {
    const id = lastMatch(playRef.current.state.flags)?.mission, m = id ? missionById(id) : null, film = echoFilm(r.id)
    if (!m || !film) { open(script); return }
    seeTurn(m, seen => { if (seen) turnOpen.current = true; open(seen ? {...script, nodes: {...script.nodes, [script.start]: {...script.nodes[script.start]!, told: true}}} : script) }, film)
  }, [seeTurn]), seeEchoRef = useRef(seeEcho); seeEchoRef.current = seeEcho
  /** a turn: seen first, then only the answers are left; else told and asked */
  const putTurn = useCallback((m: Mission): boolean => {
    const c = complicationTalk(m, playRef.current.state, playRef.current.plan); if (!c) return false
    seeTurn(m, seen => { const first = c.nodes[c.start]!; turnOpen.current = true; openScript(seen ? {...c, nodes: {...c.nodes, [c.start]: {...first, told: true}}} : c) })
    return true
  }, [seeTurn, openScript]), putTurnRef = useRef(putTurn); putTurnRef.current = putTurn
  /** his first packet (firsts.ts): it lies ahead of him, he takes it, tears it, and sees who is in it; then the sticker is his */
  const [packetCard, setPacketCard] = useState<CardThing | null>(null), packetRef = useRef(packetCard); packetRef.current = packetCard
  const playPacket = useCallback((card: CardThing, then: (seen: boolean) => void) => {
    const run = runRef.current!, here = {x: run.sim.x, z: run.sim.z}, room = filmCan() ? packetRoom(here, run.sim.heading, (x, z) => openGround(level, x, z)) : null
    if (!room) { then(false); return }
    setPacketCard(card); setFilmTitle(null); run.sim.vx = 0; run.sim.vz = 0
    const won: Won = {thing: null, up: false, mood: 'warm', pals: 0, first: '', line: '', tall: heroBody(playRef.current.state.age).height, v: 0}
    filmRef.current = {id: 'got-packet', t: 0, world: {/* (from behind him to low over it is a cut: on its way round the lens went through the kiosk's counter, 31.12.2026) */ cutTo: true, won, hero: here, who: room.at, toward: room.toward, tall: window.innerWidth < window.innerHeight * 0.8, small: playRef.current.state.age < 12, still: reducedRef.current}, shot: -1, cues: reducedRef.current ? [] : filmCues('got-packet'), frame: null}
    leadRead.current = 0; afterFilm.current = () => then(true); startFilm()
  }, [level, startFilm])
  /** what came to him for the first time is shown once in its own place, when the street is quiet (guide-first.ts) */
  const guideDue = useRef<GuideId[]>([]), [guide, setGuide] = useState<GuideId | null>(null)
  useEffect(() => { let calm = 0; const h = window.setInterval(() => {
    if (!guideDue.current.length) return
    const p = playRef.current, id = guideNext(guideDue.current, p.state.flags, {screen: shellRef.current.screen, busy: !!p.plan || nextOfFirstDay(p.state) !== null /* (the first day is told in one breath: how the album works waits for its evening) */ || !!filmRef.current || !!liveM.current || bridgeQ.current.length > 0})
    calm = id ? calm + 1 : 0; if (!id || calm < 5) return
    calm = 0; guideDue.current = guideDue.current.filter(x => x !== id); setPlay({...p, state: {...p.state, flags: {...p.state.flags, [guideFlag(id)]: true}}}); window.setTimeout(persist, 0); setGuide(id)
  }, 400); return () => window.clearInterval(h) }, [persist, setPlay])
  /** a success shown on asking (QA only: `__hoodWon('arc-a-raid', 'slip')`) */
  useEffect(() => { if (probe) (window as unknown as {__hoodWon?: unknown}).__hoodWon = (id: string, way = '', choice: string | null = null) => { const m = missionById(id); if (!m) return null
    const won = wonAfter({id, kind: m.kind, way: way || m.approaches[0]!.id, choice, said: w(`story.m.${id}.done`), tall: heroBody(playRef.current.state.age).height, night: false, nth: Number(playRef.current.state.flags[WON_COUNT] ?? 0)})
    if (won) playWon(won, m.giver, () => {}); return {won, film: filmRef.current?.id ?? null} }
    if (probe) (window as unknown as {__hoodEnd?: unknown}).__hoodEnd = (id: string) => { const m = missionById(id); if (!m) return null; let on = true; seeEnd(m, () => {}, () => { on = false }); return on ? filmRef.current?.id ?? 'wait' : null }
    if (probe) (window as unknown as {__hoodFirst?: unknown}).__hoodFirst = (what: 'packet' | GuideId) => { if (what !== 'packet') { guideDue.current = [what]; return true } const c = cardFound(club.things, yearOf(club.born, playRef.current.state.age), []); if (c) playPacket(c, () => pasteRef.current(c)); return {card: c?.name ?? null, film: filmRef.current?.id ?? null} } }, [probe, playWon, seeEnd, playPacket, club, w])
  const playBridgeRef = useRef<(b: BridgeAsk) => void>(() => {})
  const turnStays = useRef<{world: FilmWorld; frame: FilmFrame; /** a thing he looks at while it is told (look-rows.ts): the picture goes on, slowly, under the words */ look?: {id: TurnFilmId; t: number}} | null>(null)
  /** beside his own chair at his father's table, looking at him: where the noon of the first day finds him (behind the man, "it died! today of all days!" was said by a back, 30.12.2026) */
  const byHisChair = (): {x: number; z: number; face: number} | null => { const run = runRef.current, seat = run?.level.hood?.people.find(q => q.id === 'dad')?.seat; if (!run || !seat) return null
    const chair = acrossFrom(seat), at = [1, -1].map(s => besideSeat(chair, {x: chair.x + s * Math.cos(chair.face), z: chair.z - s * Math.sin(chair.face)})).find(q => openGround(run.level, q.x, q.z))
    return at ? {...at, face: Math.atan2(seat.x - at.x, seat.z - at.z)} : null }
  const endFilm = useCallback(() => {
    // (the still card of reduced motion has no film behind it: it is left by the screen it is on)
    if (!filmRef.current && shellRef.current.screen !== 'film') return
    const was = filmRef.current?.id
    if (was && filmWaiting(playRef.current.state.flags, playRef.current.state.age)?.id === was) { const cur = playRef.current.state; setPlay({...playRef.current, state: {...cur, flags: {...cur.flags, ...yearSeen(cur.flags, was)}}}); window.setTimeout(persist, 0) }
    // a film that hands him back somewhere else (film.ts → ends): his body is where the film left it, facing the same way
    // (the grass was the film's: he is at his place at the rail again when its last picture goes)
    if (was?.startsWith('turn-lost/') && runRef.current) { const run = runRef.current, sp = barrierSpot(run.level); if (sp) { run.sim.x = sp.x; run.sim.z = sp.z; run.sim.vx = 0; run.sim.vz = 0 } }
    { const fm = filmRef.current, run = runRef.current, at = fm && run && !was?.startsWith('turn-lost/') && !atTheTable(was?.split('/')[0] as TurnFilmId | undefined) /* (he is on his chair, sitsDown) */ ? was === 'later-pocket' ? byHisChair() ?? filmEnds(fm.id, fm.world) : filmEnds(fm.id, fm.world) : null
      if (at && run) { const q = handBack(run.level, at.x, at.z); run.sim.x = q.x; run.sim.z = q.z; run.sim.heading = at.face; run.sim.vx = 0; run.sim.vz = 0 } }
    // (a day going by that is skipped lands on its hour, wherever in the night it was left)
    const hours = filmRef.current?.world?.hours
    // (what he has just seen stays before him while he is asked: the one who took the ball is not gone when the answers come)
    const turned = (TURN_FILM_IDS as readonly string[]).includes(was ?? '') && !isEnd(was) && !reducedRef.current ? filmRef.current : null
    turnStays.current = turned ? {world: turned.world, frame: turnHeld(turned.id as TurnFilmId, turned.world)} : null
    filmRef.current = null; setGlass(null); setFilmStill(false); setFilmTitle(null); setNarr(null); voiceStop.current(); filmEnd.current = runRef.current?.sim.t ?? 0
    // (a bridge skipped before its cut: the body and the bills still turn to the age he is)
    turnRef.current?.(); turnRef.current = null; if (hours && clockAt === undefined) clockRef.current = hours.to
    go({t: 'filmDone'})
    const then = afterFilm.current; afterFilm.current = null
    then?.()
    // the walk home and the film of his next year are ONE sequence: the year opens on the walk's last frame, with no street between them
    if (was?.startsWith('walk-home') && shellRef.current.screen === 'playing' && !filmRef.current) { const i = bridgeQ.current.findIndex(q => q.ages); if (i >= 0) { const [year] = bridgeQ.current.splice(i, 1); playBridgeRef.current?.(year!) } }
    // (he has answered, and the one he owes it to stands three steps off: he goes there. He was left half a metre short of him, with nothing on the screen to say so, 30.12.2026)
    { const run = runRef.current, st = was?.includes('/') && !filmRef.current && run?.job === 'active' ? stepTarget(run.level, run.sim) : null
      if (run && st && Math.hypot(st.x - run.sim.x, st.z - run.sim.z) < SET_OFF.hand) offRef.current = setsOff(run.sim.t, run.sim) }
    if (was && filmRef.current) filmFrom.current = performance.now()
  }, [go, setPlay, persist, clockAt])
  const endFilmRef = useRef(endFilm); endFilmRef.current = endFilm
  // A RENDERED CLIP (clips.ts, rule life-rendered-clips): fetched on the day it can be due, played once in a life before the film of the gate. Not here in time: the game goes on without it
  const [clip, setClip] = useState<{id: ClipId; src: string} | null>(null), clipRef = useRef<{id: ClipId; then: () => void} | null>(null), clipHere = useRef<{id: ClipId; src: string} | null>(null), clipOver = useRef(() => {})
  const clipDue = shell.screen === 'boot' || shell.screen === 'title' ? null : gateClip({club: club.id, age: play.state.age, matchday: play.state.day === 6, still: reducedEff, flags: play.state.flags})
  useEffect(() => {
    if (!clipDue) return
    const stop = new AbortController(), c = CLIPS[clipDue]
    fetch(window.innerWidth < window.innerHeight ? c.tall : c.wide, {signal: stop.signal}).then(r => r.ok ? r.blob() : null).then(b => { if (b && !stop.signal.aborted) clipHere.current = {id: clipDue, src: URL.createObjectURL(b)} }).catch(() => { /* no clip today */ })
    return () => { stop.abort(); const h = clipHere.current; if (h && !clipRef.current) { URL.revokeObjectURL(h.src); clipHere.current = null } }
  }, [clipDue])
  const clipFirst = (then: () => void) => {
    const h = clipHere.current; if (!h || clipRef.current || shellRef.current.screen !== 'playing') { then(); return }
    go({t: 'film'}); if ((shellRef.current.screen as string) !== 'film') { then(); return }
    clipRef.current = {id: h.id, then}; filmFrom.current = performance.now(); setClip(h); setCap(null); cinemaRef.current?.hush(); soundRef.current?.duck(true)
    const p = playRef.current; setPlay({...p, state: {...p.state, flags: {...p.state.flags, [clipSeenFlag(h.id)]: true}}}); window.setTimeout(persist, 0)
  }
  const clipFirstRef = useRef(clipFirst); clipFirstRef.current = clipFirst
  clipOver.current = () => {
    const c = clipRef.current; if (!c) return
    clipRef.current = null; filmFrom.current = performance.now(); soundRef.current?.duck(false); go({t: 'filmDone'}); c.then()
    // (its last picture stays until the street under it is drawn: no bare frame between the two)
    window.setTimeout(() => { setClip(null); const h = clipHere.current; if (h) { URL.revokeObjectURL(h.src); clipHere.current = null } }, 140)
  }
  /** his skip: one tap ends one film. A film opened by the end of another does not take the tap (or the held key) that ended the first */
  const filmFrom = useRef(-1e9), skipFilm = useCallback(() => { if (performance.now() - filmFrom.current < 500) return
    if (clipRef.current) { clipOver.current(); return }
    // (the opening is skipped into its own last picture: the light, and the street under it)
    const fm = filmRef.current; if (fm?.id === 'opening' && fm.t < birthSetEnd()) { fm.t = birthSetEnd(); return }
    endFilmRef.current() }, [])
  useEffect(() => { boxRef.current?.step('screen ' + shell.screen) }, [shell.screen])
  // a club with an opening of its own goes from his name straight into it: the two lines at his father's door would be a second film before the first (owner, 29.12.2026: "not on the door")
  const ownOpening = !chapterAt && !reducedEff && openingFilm(club.id) !== null
  // the opening is laid on the card while he writes his name, so his "go" opens it; back on the title the street takes the card again
  useEffect(() => {
    const film = stageRef.current?.opening, facts = birthFacts(club.id, club.things?.crest ?? null, club.born ?? null); if (!ownOpening || !film || !facts) return
    if (shell.screen === 'name') void film.ready(facts); else if (shell.screen === 'title') void film.off()
  }, [shell.screen, ownOpening, club])
  // (the street rests under the map: the drawn city and the street in 3D were more than the phone holds together, 25.12.2026)
  const onMap = shell.screen === 'map'
  useEffect(() => {
    let back: Promise<void> | null = null
    try { back = stageRef.current?.rest(onMap, onMap) ?? null } catch (e) { failRef.current?.(e) }
    if (onMap || !back) { if (!onMap) redrawRef.current?.(); return }
    // the loading card for the moment the street's pictures take to come back; then the still behind a panel is drawn again
    let live = true
    coming.current = true; setRebuilding(true); boxRef.current?.step('street back')
    void back.catch(e => failRef.current?.(e)).then(() => { boxRef.current?.step('street up'); if (live) coming.current = false; redrawRef.current?.(); if (live) setRebuilding(false) })
    return () => { live = coming.current = false; setRebuilding(false) }
  }, [onMap])
  /** a bridge that belongs to something he has just lived (the walk home, the shirt out in the street): asked for, and written with the life until it opens */
  // a morning's film is asked for by the day and, now and then, by a talk: it is one film
  const askMorning = useCallback((id: BridgeId, today: number) => { const key = `am:${id}:${today}`; if (!filmLive(id) || bridgeSeen.current.has(key)) return; bridgeSeen.current.add(key); bridgeQ.current.push({id, until: today}) }, [])
  const askBridge = useRef((_b: BridgeAsk & {until: number}) => {}); askBridge.current = b => { if (!filmLive(b.id)) return; bridgeQ.current.push(b); const p0 = playRef.current; setPlay({...p0, state: {...p0.state, flags: {...p0.state.flags, [BRIDGE_NEXT]: bridgeNote(b)}}}); window.setTimeout(persist, 0) }
  /**
   * A BRIDGE opens where he stands (film.ts → BRIDGES): the same camera, the same frame on the glass, skippable anywhere.
   * With reduced motion it is the same shots as held frames (cuts, no move, no sound cue). It never reads a night: nothing
   * of a match is on its glass, only a year, an age, the town.
   */
  /** the pavement outside the door he lives behind, and a point up his street from it */
  const doorstep = (): {x: number; z: number; to: {x: number; z: number}} | null => {
    // (a morning that is said at his father's table begins in his father's street, wherever he lives by then: out of his own flat the table was across the town and his father came all the way to him, 31.12.2026)
    const hv = !playRef.current.plan && tableTalk(sceneAhead().fm?.id) ? null : homeVenue(playRef.current.state.flags), vp = hv ? level.hood?.venues?.[hv] : null, hm = level.hood?.home
    const byDad = !vp && hm ? stepSpot({door: hm.door, giver: level.hood?.people.find(q => q.id === 'dad') ?? {x: hm.door.x, z: hm.door.z - 6}, ok: (x, z) => openGround(level, x, z), inside: (x, z) => roomAt(hm, x, z) !== null}) : null
    const at = vp ? (level.hood?.city ? doorReturn(level, {door: vp.door, face: {x: 0, z: -vp.dir}}) : {x: vp.door.x, z: vp.door.z - vp.dir * 1.4})
      : byDad
    if (!at || !openGround(level, at.x, at.z)) return null
    // (at his parents' door his father is at his table: he comes out and sees him; else he looks up his street, never at a wall)
    if (byDad) return {x: at.x, z: at.z, to: {x: at.x + Math.sin(byDad.heading) * 60, z: at.z + Math.cos(byDad.heading) * 60}}
    const yaw0 = level.hood?.city ? streetYawAt(level, at.x, at.z) : null, sg0 = yaw0 === null ? 1 : Math.sign(Math.sin(yaw0) * (level.goal.x - at.x) + Math.cos(yaw0) * (level.goal.z - at.z)) || 1
    const yaw = yaw0 === null ? null : openLook(at, sg0 > 0 ? yaw0 : yaw0 + Math.PI, (x, z) => openGround(level, x, z)), sg = 1
    return {x: at.x, z: at.z, to: yaw === null ? {x: at.x, z: at.z + (Math.sign(level.goal.z - at.z) || -1) * 60} : {x: at.x + Math.sin(yaw) * sg * 60, z: at.z + Math.cos(yaw) * sg * 60}}
  }
  const nightTo = useRef<{st: StoryPlay['state']; seen: number; to: number} | null>(null)
  /** the scene the day goes by for: when it is a matchday's, the one that is in front of him once it IS matchday (a chapter that waited for it comes first) */
  const sceneAhead = (): {fm: ReturnType<typeof focusOf>; onMatchday: boolean} => { const pl = playRef.current, f0 = pl.plan ? null : focusOf(pl), onMatchday = f0?.day === 'matchday'
    return {fm: onMatchday && pl.state.day < 6 ? focusOf({...pl, state: toMatchday(pl.state)}) ?? f0 : f0, onMatchday} }
  /** the life as the light leaves it: its Saturday, or the next day of his week when a night falls and no day of the story had gone by (director.ts → landsOn). The hour, the line and the save all read this one */
  const landed = (night: boolean): typeof playRef.current.state => { const st = playRef.current.state; if (playRef.current.plan) return st
    const on = landsOn(st, false), today = dayIndex(on.week, on.day); return night && today === (daySeenRef.current ?? daySeen(on.flags, today)) ? landsOn(st, true) : on }
  /** what has to go by before the scene in front of him (dayTurn.ts); null while nothing has to, or while something is open */
  const turnWant = (): Turn | null => { const pl = playRef.current, st = pl.state, today = dayIndex(st.week, st.day); if (clockAt !== undefined || pl.plan) return null
    daySeenRef.current ??= daySeen(st.flags, today); const {fm, onMatchday} = sceneAhead()
    // (what happens on a matchday happens on the matchday: the days before it go by)
    const t = turnTo({clock: clockRef.current, hour: fm ? nextOfMorning(st) === fm.id ? clockRef.current /* (the match he plays in goes on: its next minute is now) */ : missionStart(fm) : null, seen: daySeenRef.current, today: today + (onMatchday ? 6 - st.day : 0), onDay: st.day === 6 && fm?.day === 'matchday'})
    // (a night can put something else in front of him: it lands on the hour of that)
    if (t?.k !== 'night') return t
    // (asked at every step of the street: one answer for one life and one last morning)
    const c = nightTo.current, seen = daySeenRef.current; if (c && c.st === st && c.seen === seen) return {...t, to: c.to}
    const f = focusOf({...pl, state: landed(true)}), to = f?.id === fm?.id ? t.to : turnTo({clock: clockRef.current, hour: f ? missionStart(f) : null, seen: 0, today: 1})!.to
    nightTo.current = {st, seen, to}; return {...t, to} }
  /** the hour it is now, and the morning he has seen, written with the life */
  const goneBy = useRef<{days: number; /** his age before it */ age: number; at: number} | null>(null)
  const landDay = (to: number | null, night = false): void => { const was = playRef.current.state, cur = landed(night), today = dayIndex(cur.week, cur.day)
    if (to !== null && clockAt === undefined) clockRef.current = to
    // (what went by is said once when the street is his again: the slate, below)
    if (to !== null) goneBy.current = {days: Math.max(0, today - (daySeenRef.current ?? today)), age: was.age, at: performance.now()}
    daySeenRef.current = today; if (cur !== was || cur.flags[DAY_SEEN] !== today) { setPlay({...playRef.current, state: {...cur, flags: {...cur.flags, [DAY_SEEN]: today}}}); window.setTimeout(persist, 0) } }
  /** what is in the air before the next scene: its own line, once; else what the grown man remembers of such a morning */
  const leadIn = (night = false): {key: string; text: string} | null => { const pl = playRef.current, st = landed(night), fm = pl.plan ? null : focusOf({...pl, state: st}), k = fm ? leadKey(fm.id) : null
    if (fm && k && !leadSaid.current.has(fm.id)) { leadSaid.current.add(fm.id); return {key: k, text: w(k)} }
    const today = dayIndex(st.week, st.day), ld = lastDone.current, yest = st.day !== 6 && ld && ld.day === today - 1 ? storyWord(`story.m.${ld.id}.title` as never, {}) : null
    const n = narrate({moment: st.day === 6 ? 'matchday-morning' : 'new-day', age: st.age, day: st.day, week: st.week, yesterday: yest, last: narrLast.current}); narrLast.current = n.key
    return {key: n.key, text: storyWord(n.key as never, n.vars)} }
  /** the mood cut these hours may be told over, when there is ground for it here; none over a night that hurts */
  const moodNow = (hours: {from: number; to: number}, ask?: MoodFilmId): {id: MoodFilmId; room: {at: {x: number; z: number}; toward: {x: number; z: number}}} | null => { const run = runRef.current, st = playRef.current.state; if (!run || !filmCan()) return null
    const id = ask ?? moodDue({flags: st.flags, hours, day: dayIndex(st.week, st.day), quiet: [focusOf(playRef.current)?.id, lastDone.current?.id].some(m => !!m && WON_QUIET.has(m)), won: st.flags[WON_DAY] === dayIndex(st.week, st.day)}); if (!id) return null
    const here = run.sim, home = level.hood?.home, idle = level.standers.filter(q => !q.hidden && Math.hypot(q.x - here.x, q.z - here.z) < 6), folk = level.hood!.people
    if (home && roomAt(home, here.x, here.z)) return null
    const room = moodRoom({x: here.x, z: here.z}, here.heading, (x, z) => openGround(level, x, z) && !(home && roomAt(home, x, z)) && !folk.some(q => Math.hypot(q.x - x, q.z - z) < 0.7) && !idle.some(q => Math.hypot(q.x - x, q.z - z) < 0.6))
    return room && {id, room} }
  /** the first day pulls from scene to scene (day-cuts.ts): its own cut, when there is ground for it here */
  const dayCutNow = (ask?: DayCutId): {id: DayCutId; room: {hero: {x: number; z: number}; at: {x: number; z: number}; toward: {x: number; z: number}}} | null => { const run = runRef.current, st = playRef.current.state, home = level.hood?.home, seat = level.hood?.people.find(q => q.id === 'dad')?.seat; if (!run || !filmCan() || home && roomAt(home, run.sim.x, run.sim.z)) return null
    const id = ask ?? cutInto(nextOfFirstDay(st)), room = id && dayCutPlace(id, {x: run.sim.x, z: run.sim.z}, run.sim.heading, seat ? dadTableAt(seat) : null, (x, z) => openGround(level, x, z) && !(home && roomAt(home, x, z)))
    return id && room ? {id, room} : null }
  /** the light runs to the next scene: over the street, or in his room when that is where the night finds him */
  const playTurn = (t: Turn, inRoom = false): void => { const hours = {from: clockRef.current, to: t.to}; turnIdle.current = 0
    if (filmRef.current || shellRef.current.screen !== 'playing') return
    // (the next thing waits out in the street: the day goes by over the street, and he is at his own door in the light of it. "The light on the concrete went orange" was said over the wall of his room, 30.12.2026)
    const out = inRoom && !playRef.current.plan && outInto(focusOf({...playRef.current, state: landed(t.k === 'night')}), t.to) ? doorstep() : null, rn = runRef.current
    if (out && rn) { rn.sim.x = out.x; rn.sim.z = out.z; rn.sim.heading = Math.atan2(out.to.x - out.x, out.to.z - out.z); rn.sim.vx = 0; rn.sim.vz = 0; inRoom = false }
    const id = turnFilm({later: t.k === 'later', inRoom, matchday: playRef.current.state.day === 6})
    // (now and then over the small thing a man beside him does meanwhile, each once in a life: mood.ts)
    const cut = t.k === 'later' && !inRoom ? dayCutNow() : null, mood = t.k === 'later' && !inRoom && !cut && !nextOfFirstDay(playRef.current.state) ? moodNow(hours) : null
    if (cut) { idleRef.current = 0; setBanner(null) /* (nothing of the street's hangs over the first picture) */; if (rn) { rn.sim.x = cut.room.hero.x; rn.sim.z = cut.room.hero.z; rn.sim.vx = 0; rn.sim.vz = 0 /* (the day's own story finds him by his father, wherever he had run to) */ } playBridgeRef.current({id: cut.id, hours, room: cut.room}); return }
    idleRef.current = 0; playBridgeRef.current({id: mood?.id ?? id, hours, night: t.k === 'night', ...(out ? {within: true} : {}), ...(mood ? {room: mood.room} : {})})
    if (mood && filmRef.current) { const c = playRef.current; setPlay({...c, state: {...c.state, flags: {...c.state.flags, [moodCutSeen(mood.id)]: true, [MOOD_DAY]: dayIndex(c.state.week, c.state.day)}}}); window.setTimeout(persist, 0) } }
  playTurnRef.current = playTurn; turnWantRef.current = turnWant
  // (a mood cut on asking, wherever he stands: QA only)
  // (one still picture of a place from a lens of its own, nobody of the story in it: the backs of the hand games are taken so, scripts/life/pose/backs.mjs)
  if (probe && typeof window !== 'undefined') (window as unknown as {__hoodStill?: unknown}).__hoodStill = (cam: FilmCam, clock: number, dur = 600) => {
    const l = Math.hypot(cam.lx - cam.x, cam.lz - cam.z) || 1, off = {x: cam.x - (cam.lx - cam.x) / l * 1.6, z: cam.z - (cam.lz - cam.z) / l * 1.6, face: Math.atan2(cam.lx - cam.x, cam.lz - cam.z), pose: {}}
    ;(FILMS as Record<string, FilmPlan>)['last-shot'] = {with: null, after: null, shots: [{dur, clock, open: true, at: () => ({cam, hero: off, other: off})}]}
    filmRef.current = {id: 'last-shot', t: 0, world: {hero: {x: off.x, z: off.z}, who: {x: off.x, z: off.z}, toward: {x: cam.lx, z: cam.lz}}, shot: -1, cues: [], frame: null}; return true }
  if (probe && typeof window !== 'undefined') (window as unknown as {__hoodMood?: unknown}).__hoodMood = (id: MoodFilmId, from = 15 * 60, to = 20 * 60) => { const hours = {from, to}, m = moodNow(hours, id); if (!m) return null; clockRef.current = from; playBridgeRef.current({id, hours, room: m.room}); return {film: filmRef.current?.id ?? null, room: m.room} }
  // (the QA stand sets the hour and asks what comes next: the day then goes by as it does for a player)
  // (ten minutes of roaming without waiting ten minutes: QA only)
  if (probe && typeof window !== 'undefined') (window as unknown as {__hoodPos?: unknown}).__hoodPos = () => { const m = runRef.current?.sim; return m ? [Math.round(m.x), Math.round(m.z)] : null }
  if (probe && typeof window !== 'undefined') (window as unknown as {__hoodStand?: unknown}).__hoodStand = (x: number, z: number, heading: number) => { if (runRef.current) Object.assign(runRef.current.sim, {x, z, heading, vx: 0, vz: 0, speed: 0}) }
  if (probe && typeof window !== 'undefined') (window as unknown as {__hoodRoam?: unknown}).__hoodRoam = (free: number) => { roamRef.current = {...roamRef.current, off: true, free}; comesRef.current = null; cameRef.current.add('first'); const f = focusOf(playRef.current); if (f) cameRef.current.add(f.id) }
  if (probe && typeof window !== 'undefined') (window as unknown as {__hoodDay?: unknown}).__hoodDay = (at?: number) => { if (at !== undefined) { clockRef.current = at; cameRef.current.clear() } const fm = focusOf(playRef.current); return {next: fm?.id ?? null, hour: fm ? missionStart(fm) : null, turn: turnWant(), clock: clockRef.current, seen: daySeenRef.current, waits: bridgeQ.current.map(q => q.id), roam: {...roamRef.current, seen: roamRef.current.seen.size}, done: pendingDone.current, comes: comesRef.current?.leg ?? null, idle: turnIdle.current} }
  const playBridge = useCallback((b: BridgeAsk) => {
    const run = runRef.current, hood = level.hood; if (!run || !hood || filmRef.current || !bridgeLive(b)) return /* one film at a time */
    // a bridge opens only over the street: asked over a card or a panel, it waits in the queue for the street (audit 21.12.2026)
    if (shellRef.current.screen !== 'playing' || actOpen.current) { bridgeQ.current.unshift(b); return }
    const ps = playRef.current.state, st = hood.stand, hero = {x: run.sim.x, z: run.sim.z}, home = b.id.startsWith('walk-home')
    const yr = (a: number) => yearOf(club.born, a), ages = b.ages ?? null, y = plateTime(ps.age, club.born, null, unsure).year, tk = saysHour(bridgeTitle(b.id), b.hours?.to)
    const pid = paperOfFilm(b.id), vars = {age: String(ps.age), year: y === null ? '' : String(y), town: club.town ? clubShown(club.town) : ''}
    let dawnSay: (() => void) | null = null
    const title = !tk ? null : hoodWord(tk === 'hood.bridge.age' && !(y !== null && club.town) ? (y !== null ? 'hood.bridge.age.year' : 'hood.bridge.age.bare') : tk, vars)
    const y1 = ages ? yr(ages.to) : null
    setFilmTitle({title, paper: pid && {id: pid, ...(ages ? bridgeYears(ages.from, ages.to, a => plateTime(a, club.born, null, unsure).year) : {from: '', to: String(y ?? ps.age)}), year: y1 ?? y}}); setFilmNight(null); setFilmGoal(null); setFilmStill(false)
    // (an act opener speaks shot by shot: film.ts → fx.say)
    // (a paper film says its own few words, typed)
    if (isDayTurn(b.id) || (b.hours && (b.id === 'new-day' || b.id === 'matchday-morning'))) {
      // (what is in the air is the new day's: over a night it waits for the first light)
      leadRead.current = 0
      const say = () => { const l = playRef.current.plan && (isLater(b.id) || (b.hours?.to ?? 0) >= 12 * 60) ? null /* (he is on his way already, and it is no morning) */ : leadIn(b.night); if (l) { leadRead.current = (b.id === 'day-turn' || isMood(b.id) || isDayCut(b.id) ? filmRef.current?.t ?? 0 : 0) + l.text.length / 17 + 0.4; if (!isMood(b.id) && !isDayCut(b.id)) leadRead.current = Math.min(BRIDGE_MAX, leadRead.current); setNarr({key: l.key, text: l.text}); cinemaRef.current?.hush(); voiceSay.current('narrator', l.key, l.text) } }
      // (a mood cut is looked at: the line waits for its last look, the street again)
      lineLate.current = null; if (b.id === 'day-turn') dawnSay = say; else if (isMood(b.id) || isDayCut(b.id)) lineLate.current = say; else say() }
    else if (b.id !== 'act-child' && !pid && speaksOver(b.id)) { const today = dayIndex(ps.week, ps.day), ld = lastDone.current, yest = b.id === 'new-day' && ld && ld.day === today - 1 ? storyWord(`story.m.${ld.id}.title` as never, {}) : null
      const n = narrate({moment: b.id, age: ps.age, day: ps.day, week: ps.week, yesterday: yest, last: narrLast.current}); narrLast.current = n.key
      const text = storyWord(n.key as never, n.vars); setNarr({key: n.key, text, thing: shownOnce(n.key)}); cinemaRef.current?.hush(); voiceSay.current('narrator', n.key, text) }
    // an age jump is a match cut: the film opens on the body and the bills he had, and they turn under the marked cut
    if (ages && ages.to > ages.from) { const stage = stageRef.current, set = (a: number) => { stage?.setAge(a); stage?.setBoards(boardsFor(club.things, yr(a), cardsRef.current), club.things?.crest ?? null) }
      set(ages.from); turnRef.current = () => { set(ages.to); const t = turnWant(); landDay(t?.to ?? null, t?.k === 'night') } }
    // the walk home from the night that ended a chapter: he walks it at the age he lived it, and the film of the year comes straight after
    const year = home ? bridgeQ.current.find(q => q.ages)?.ages : null; if (year) stageRef.current?.setAge(year.from)
    if (String(ps.flags[BRIDGE_NEXT] ?? '').startsWith(`${b.id}|`)) { const p0 = playRef.current; setPlay({...p0, state: {...p0.state, flags: {...p0.state.flags, [BRIDGE_NEXT]: ''}}}); window.setTimeout(persist, 0) }
    const lived = (m: string) => ps.done.includes(m), dad = hood.people.find(q => q.id === 'dad')
    // Act One leaves the flat by its own door onto the pavement, and looks up the street (not across the facade)
    const hm = hood.home, inside = hm ? {x: (hm.rooms.room.x0 + hm.rooms.room.x1) / 2, z: (hm.rooms.room.z0 + hm.rooms.room.z1) / 2} : null
    const act = (b.id === 'act-child' || pid === 'bread') && hm && inside, side = act ? Math.sign(hm.door.x - inside.x) || 1 : 0
    const actToward = act ? {x: hm.door.x + side * 2.6, z: hm.door.z + (Math.sign(level.goal.z - hm.door.z) || -1) * 40} : null
    const heroAt = act ? hm.spots.bed : hero
    // Act One: Dad stands in his room's way out, a few steps from the bed toward the flat's door (inside the room)
    const rr = hm?.rooms.room, dd = act ? Math.hypot(hm.door.x - heroAt.x, hm.door.z - heroAt.z) : 0
    const who = act && rr && dd > 0.5 ? {x: Math.min(rr.x1 - 0.3, Math.max(rr.x0 + 0.3, heroAt.x + (hm.door.x - heroAt.x) * 2.6 / dd)), z: Math.min(rr.z1 - 0.3, Math.max(rr.z0 + 0.3, heroAt.z + (hm.door.z - heroAt.z) * 2.6 / dd))} : hero
    // out in the city the film looks up his own street, the way that goes toward the ground, not at the ground through the houses
    const yaw = level.hood?.city ? streetYawAt(level, heroAt.x, heroAt.z) : null, sense = yaw === null ? 1 : Math.sign(Math.sin(yaw) * (level.goal.x - heroAt.x) + Math.cos(yaw) * (level.goal.z - heroAt.z)) || 1
    const upStreet = yaw === null ? null : {x: heroAt.x + Math.sin(yaw) * sense * 60, z: heroAt.z + Math.cos(yaw) * sense * 60}
    // the day turns: he lies down where he is and gets up at his own door (his flat, or his parents'), looking up his street
    const home0 = b.id === 'day-turn' ? doorstep() : null
    filmRef.current = {id: b.id, t: 0, world: {hours: b.hours, ...(b.within ? {within: true} : {}), ...(b.room ? {won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', tall: heroBody(ps.age).height, v: 0} satisfies Won} : {}), place: home0 ?? undefined, placeTo: home0?.to, at: act ? radioIn(hm) : undefined, atOut: act ? {x: 1, z: 0} : undefined, hero: heroAt, who: b.room?.at ?? who, toward: b.room?.toward ?? actToward ?? (b.id === 'street-to-stand' && st ? pitchCentre(st) : home ? level.start : upStreet ?? {x: level.goal.x, z: level.goal.z}), seenFrom: act ? inside : level.start, floor: b.id === 'street-to-stand' && st ? st.floor : undefined, tall: window.innerWidth < window.innerHeight * 0.8, small: (year?.from ?? ps.age) < 12, kid: lived('their-first'), listening: !dad || lived('the-empty-seat'), still: reducedRef.current, face: run.sim.heading, scarf: hasThing(ps, 'scarf') && wearRef.current && !underCoat(playRef.current.plan), door: hood.home?.door}, shot: -1, cues: reducedRef.current ? [] : filmCues(b.id).filter(c => c.cue !== 'hush'), frame: null}
    // (twice in a life the lens goes on up over the ground: kept-shots.ts)
    { const sky = b.id === 'street-to-stand' ? openSkyDue({age: ps.age, flags: ps.flags}) : null; if (sky) { filmRef.current.world.sky = sky; const c = playRef.current; setPlay({...c, state: {...c.state, flags: {...c.state.flags, [openSkyFlag(sky)]: true}}}); window.setTimeout(persist, 0) } }
    if (b.hours) { const h = b.hours; turnRef.current = () => { if (filmRef.current) dawnSay?.(); landDay(h.to, b.night); comesRef.current = letGo(comesRef.current); const rn = runRef.current; if (home0 && rn) { rn.sim.x = home0.x; rn.sim.z = home0.z; rn.sim.heading = Math.atan2(home0.to.x - home0.x, home0.to.z - home0.z); rn.sim.vx = 0; rn.sim.vz = 0 } } }
    // (a film that walks him: along the pavement he is on, never onto the road or into a house)
    filmRef.current.world = filmWay(b.id, filmRef.current.world, (x, z) => { const q = handBack(level, x, z); return Math.hypot(q.x - x, q.z - z) < 0.5 })
    afterFilm.current = null
    startFilm()
  }, [startFilm, level, club, setPlay, persist])
  playBridgeRef.current = playBridge
  // the pictures kept for one moment, asked for by the test page (kept-shots.ts): which of them it is, the life decides
  useEffect(() => { if (probe) (window as unknown as {__hoodKept?: unknown}).__hoodKept = (what: 'goal' | 'stand') => { const st = level.hood?.stand, sim = runRef.current?.sim; if (!st || !sim) return null
    sim.x = (st.tunnel.x0 + st.tunnel.x1) / 2; sim.z = what === 'goal' ? st.walkway.z0 + 0.5 : st.tunnel.z0 + 0.5; sim.heading = Math.PI; sim.vx = 0; sim.vz = 0
    if (what === 'goal') playFilm('the-goal', null); else playBridge({id: 'street-to-stand'}); return filmRef.current?.world.pair ?? filmRef.current?.world.sky ?? null } }, [probe, level, playFilm, playBridge])
  /** A THING COMES INTO HIS LIFE (reveal.ts): a sound and the stamp, once per thing in a life. The game does not stop for it (owner, 27.12.2026) */
  const comesIn = useCallback((id: RevealId) => {
    const cur = playRef.current.state
    if (cur.flags[revealFlag(id)]) return
    // the season's shirt goes on him the day it is his, and the first person who sees him in the scarf or the shirt says so, once
    const worn = id === 'shirt' ? 'wear:shirt' : id === 'scarf' ? 'wear:scarf' : null, seen = !!worn && !cur.flags[worn]
    setPlay({...playRef.current, state: {...cur, flags: {...(id === 'shirt' ? intoShirt(cur.flags) : cur.flags), [revealFlag(id)]: true, ...(worn ? {[worn]: true} : {})}}}); window.setTimeout(persist, 0)
    cue('stamp-new'); showBanner('major', hoodWord(revealStamp(id)), hoodWord(revealStampSub(id)))
    if (id === 'shirt') guideDue.current = [...guideDue.current, 'cupboard']; else if (id === 'album') guideDue.current = [...guideDue.current, 'album']
    if (seen) window.setTimeout(() => { if (shellRef.current.screen === 'playing') showBanner('minor', hoodWord(id === 'shirt' ? 'hood.greet.shirt.mate' : 'hood.greet.scarf.neighbour')) }, 9000)
  }, [cue, persist, setPlay, showBanner])
  const comesInRef = useRef(comesIn); comesInRef.current = comesIn

  const afterwardRef = useRef<() => void>(() => {})
  /** the street's time since which nothing is asked of him or played: a held turn comes a breath after the game */
  const freeAt = useRef(0)
  /** when the one who gave him the way may put his own question (story/ultras.ts → ultraFirst), and the one already put: a question he walked away from waits until he talks to him */
  const askAt = useRef(0), putRef = useRef('')
  /** the turn is open on the glass; and, when he left it unanswered, when it is put to him again */
  const turnOpen = useRef(false), turnAgain = useRef(0)
  /** who is at his shoulder while he lives this night in the stand (story/match-stays.ts); null: no night, or it is over */
  const dadHome = () => playRef.current.state.done.includes('the-empty-seat') || holdRef.current === 'the-empty-seat'
  const companyNow = (): PersonId | null => { const hd = holdRef.current, m = hd ? missionById(hd) : null
    // (between two moments of one match: whoever has the next one is at his side)
    if (!hd && upRef.current) return upRef.current.who
    // (a small moment of a match: whoever it is about stands there with him, unless that is somebody who has a counter to keep)
    if (m && !matchEnd.current && sliceRef.current?.t0 != null && (m.giver === 'mate' || m.giver === 'neighbour')) return m.giver
    { const L = sliceRef.current; if (m && !matchEnd.current && L?.t0 != null && L.line && !playRef.current.asked && !playRef.current.choice) return L.line.who }
    return m && !matchEnd.current ? besideOnNight({mission: m.id, way: playRef.current.plan?.split('/')[1], choice: playRef.current.choice, by: companyOn(m, playRef.current.plan?.split('/')[1]), age: playRef.current.state.age, dadHome: dadHome()}) : null }
  /** a chapter's own night: he has just come up into it, and stands there a moment before the whistle (seconds of play) */
  const gateFresh = () => gateAt.current !== null && (runRef.current?.sim.t ?? 0) - gateAt.current < 9
  /** the open mission's own game is being asked or played (story/play.ts → missionWaits) */
  const askedOrPlaying = () => (!!callRef.current?.mission && callRef.current.mission === playRef.current.plan?.split('/')[0]) || actOpen.current
  const afterward = useCallback(() => {
    if (shellRef.current.screen !== 'playing') return
    const run = runRef.current!
    // the way is played before it is talked about, and before it is over (challenge/run.ts → playOwed)
    if (pgStood.current && !pgRef.current) return
    // (the chapter's last line is still to be said, after its game)
    if (closingOwed(playRef.current.plan, playRef.current.state)) return
    if (playRef.current.plan && !callRef.current && !actOpen.current) {
      const ch = feelRef.current.ch, o = playOwed(ch, run.level, run.sim, !!pgRef.current)
      if (o === 'open' && ch?.c.kind === 'play') { ch.asked = true; pgOpen.current(ch.c) }
      if (o) return
    }
    // what he is being asked, and what he said yes to, are part of the mission: its end waits for them
    if (pendingDone.current && playRef.current.plan && !callRef.current && !actOpen.current) {
      // a turn about the game he has just played comes before the end, even when the last step was done first (story/play.ts → owesTurn)
      // (a night lived before the way home: how it ended for him comes back with him, story/lived.ts)
      { const id = playRef.current.plan.split('/')[0]!, was = livedAs(playRef.current.state.flags, id); if (was && !matchEnd.current) matchEnd.current = was.end }
      const due = owesTurn(playRef.current), when = turnNow(due, {place: due?.turnAtWhistle ? nightAtEnd(run.level, due, playRef.current.plan.split('/')[1], versionOf(playRef.current.state, due.id)) : null, end: whistled.current === due?.id && due ? 'full-time' : matchEnd.current})
      if (due && when === 'match') { if (!between.current) unwritten.current(due.id); return }
      const owed = when ? due : null
      if (owed?.complication) { setPlay({...playRef.current, asked: true}); putTurn(owed); return }
      { const lw = lastWord.current; lastWord.current = null; if (lw) { openTalk(lw.by, lw.key); return } }
      pendingDone.current = false
      // a glass still up when the mission ends (a walk that arrives with its last step): it ends as it stands, never unanswered
      if (pgRef.current) { const g = pgRef.current; pgApply.current({g, ev: [{k: 'end', result: glassLeave(g)}]}) }
      pgWalk.current(run)
      const ff0 = feelFinish(feelRef.current, {run, sl, play: playRef.current})
      const m0 = playRef.current.plan ? missionById(playRef.current.plan.split('/')[0]!) : null
      const flareOut = !!m0 && playRef.current.state.flags[FLARE_OUT] === m0.id
      const fail = flareOut ? FLARE_FAIL : m0 ? missCardFor(m0, {slip: ff0.slip, snapFor: missRef.current?.mission ?? null}) : null
      // the way slipped on a mission that can be missed: the card first; the ending waits for his answer (Carry on), or never comes (Try again)
      // (he was told as it slipped, and went on: it is a late one, and nobody cheers it)
      const land = (now: boolean) => { const witness = now || (!fail && !!ff0.play.plan && (wentLate.current === ff0.play.plan || /* (told of it before the page was opened again) */ (!!m0 && ff0.play.state.flags[witnessFlag(m0.id)] !== undefined))); wentLate.current = null
      const ff = witness && m0 ? {...ff0, play: {...ff0.play, state: {...ff0.play.state, flags: {...ff0.play.state.flags, ...Object.fromEntries(carryOn(flareOut ? {id: m0.id, fail: FLARE_FAIL} : m0, ff0.play.plan?.split('/')[1] ?? null).flatMap(e => 'flag' in e ? [[e.flag, e.v ?? true]] : []))}}}} : ff0
      missRef.current = null
      showNotes(ff.notes)
      const fin = finishStory(run, sl, ff.play)
      // (his first day goes on: no stamp, no film of a success and no card stand between its morning and its evening, first-day.ts)
      const goes = dayGoesOn(fin.mission.id, fin.play.state.done)
      { const st = stampFor(fin.mission.id, {missed: witness ? fail?.kind === 'missed-moment' ? 'missed-moment' : 'soft' : null, skipped: fin.approach === 'skip'}); if (fin.mission.kind !== 'standing' && !goes) { setStamp(st); window.setTimeout(() => setStamp(x => (x?.id === st.id ? null : x)), STAMP_MS) } }
      // (a new week's stickers are out on the pavements: finishStory puts them back)
      setPlay(fin.play); setJobState(run.job); setObjIx(-1)
      const night = fin.mission.kind === 'main' || trackOfMission(fin.mission.id) || localOf(fin.mission.id) ? nightOf(fin.mission.id) : null
      // the night joins the worn shirt's record only when he has lived it (the spoiler gate); the lucky one is spoken of
      { const wr = wardRef.current, ps = {...fin.play.state}, oc = decidedOf(night) ?? outcomeOf(night?.match)
        // the street carries the mood of a night he has lived, for two days (streetBrain.ts → moodFlag asks the spoiler gate itself)
        if (night && oc) { const fl = moodFlag(ps.flags, {mission: fin.mission.id, day: ps.day, week: ps.week, done: ps.done, open: null, outcome: oc}); if (fl !== ps.flags) { ps.flags = fl; setPlay({...fin.play, state: ps}); window.setTimeout(persist, 0) } }
        // it is what people will talk about in the days that follow (story/match-stays.ts): how he had it, and who was beside him
        if (night && oc && knows({mission: fin.mission.id, day: ps.day, done: ps.done, open: null}) === 'result') { const inThere = matchEnd.current === 'full-time' || (fin.mission.kind === 'main' && NIGHT_TOLD.has(fin.mission.id))
          ps.flags = noteMatch(ps.flags, {mission: fin.mission.id, oc, how: inThere ? 'there' : matchEnd.current === 'left' ? 'left' : 'away', by: inThere ? besideOnNight({mission: fin.mission.id, way: fin.approach, choice: ff.play.choice, by: companyOn(fin.mission, fin.approach), age: ps.age, dadHome: ps.done.includes('the-empty-seat')}) : '', day: dayIndex(ps.week, ps.day)})
          setPlay({...fin.play, state: ps}); window.setTimeout(persist, 0) }
        if (wr && night && oc) { const lived = knows({mission: fin.mission.id, day: ps.day, done: ps.done, open: null}) === 'result'
          const flags = recordNight(ps.flags, {year: wr.view.worn, mission: fin.mission.id, outcome: oc, lived})
          if (flags !== ps.flags) { const next = {...fin.play, state: {...ps, flags}}; setPlay(next); window.setTimeout(persist, 0)
            const key = luckyLine(wr.view, {when: 'after', outcome: oc}); if (key) window.setTimeout(() => showBanner('minor', hoodWord(key)), 2200) } } }
      const list = beatsAfter({mission: fin.mission, approach: fin.approach, events: fin.events, delta: fin.delta, state: fin.play.state, night, canWatch: !!(night && watchForNight(club.id, night))})
      // (the year turns in this very save: the film that turns it is written with it, whatever becomes of the page before the card)
      { const c = list.find(b => b.k === 'chapter'), st = playRef.current.state, yid = c?.k === 'chapter' && c.from !== null ? yearFilm(bridgeQ.current, bridgeForAge(c.from, c.to, bridgeHolds(st, c.to))) : null
        if (yid && c?.k === 'chapter' && c.from !== null && !filmSeen(st.flags, yid)) setPlay({...playRef.current, state: {...st, flags: {...st.flags, [AGE_FILM]: askYear(bridgeQ.current, {id: yid, ages: {from: c.from, to: c.to}, out: true}).flag}}}) }
      persist()
      if (fin.mission.kind === 'standing') showBanner('minor', w(`story.m.${fin.mission.id}.title`), w(remembered(fin.play.state, `story.m.${fin.mission.id}.aftermath`)))
      // the paper the morning after, the stage's recap, and the next offer made at the high (the giver calls him over)
      // the match goes on (story/next-up.ts): its next moment is his too, and he does not leave his place for it
      { const st = level.hood?.stand, here = !!st && (inStand(st, run.sim.x, run.sim.z) || atBarrier(st, run.sim.x, run.sim.z)), up = here && !flareOut ? nextUp(fin.play.state, fin.mission, fin.approach, focusOf(fin.play)) : null
        upRef.current = up && {...up, t: null, said: false} }
      const back = BACK_IN_TIME[fin.mission.id], fa = feelAfterCards(feelRef.current, {stays: !!upRef.current, run, sl, play: fin.play, cards: list, mission: fin.mission, delta: fin.delta, events: fin.events, night, back: back ? nightOf(back) : null})
      showNotes(fa.notes)
      // a quest starts by his own act (notebook.ts): the next giver is not put in front of him, he has heard about him
      feelRef.current.pending = null; lookingRef.current = null; setLooking(null)
      const cardsNow = () => {
        if (goes) { turnIdle.current = TURN.still - 1.2; return }
        if (fa.cards.length) { setBeats(fa.cards); go({t: 'story'}) }
        else { const nx = facingRef.current(); if (nx) showBanner('minor', hoodWord('hood.note.banner'), hoodWord('hood.note.banner.sub', {who: castEntry(nx.giver) ? speakerRef.current(nx.giver) : hoodWord(`hood.who.${nx.giver}`)})) }
      }
      const fid0 = fin.mission.id
      // what the chapter brought into his life is said as it comes in (reveal.ts): the stamp, and the cards; no film stands between
      const revs = revealsIn(fin.events, fin.play.state.flags)
      const cards0 = () => { revs.forEach((x, i) => { if (i) window.setTimeout(() => comesInRef.current(x.id), i * OPEN.stagger); else comesInRef.current(x.id) }); cardsNow() }
      // Pilot A (cinema/gate.ts): late, the stairs; shut, the wall; then whoever did not walk in holding Dad's hand finds him under the clock
      const seenAs = witnessOf(fin.play.state.flags, fid0), gates = gateAfter(fid0, {club: club.id, approach: fin.approach, choice: fin.choice, flags: fin.play.state.flags, witness: seenAs}).map(gateCut)
      const cards = () => (gates.length && cinemaRef.current ? cinemaRef.current.beat(gates, cards0) : cards0())
      // he was not in on time: no walk in, no match lived at the barrier; the night reaches him as it did (the roar through the wall, the man on the stairs)
      if (seenAs && gates.length) { const L = night ? liveFor({of: fid0, night}) : null, ev = L ? L.tl.events.slice(L.sent) : []
        if (L) { L.sent = L.tl.events.length; L.filmed = true }
        cards(); if (L && ev.length) sayLive(L, ev, seenAs === 'late' ? 'late' : 'heard', 1200); return }
      const rest = () => {
      // the chapter's film moment comes first (the shirt handed over, the walk to the ground with Dad), then its cards
      // (a chapter whose walk in played at the gate has had its film: its night is lived in the stand now, arrival.ts → WALK_IN_AT_GATE)
      const fid = fin.mission.kind === 'main' && !(WALK_IN_AT_GATE.has(fin.mission.id) && fin.play.state.flags[walkInFlag(fin.mission.id)]) ? filmAfter(fin.mission.id) : null
      // a matchday chapter that ended at the barrier: kick-off, and the goal on a night the archive records one, then the cards
      // a way that stays away from the ground (no-ticket's radio): the night is heard on the radio to the whistle, then the cards
      const atEnd = fid ? null : nightAtEnd(run.level, fin.mission, fin.approach, wasOf(fin.play.state.flags, fin.mission.id) ?? versionOf(fin.play.state, fin.mission.id))
      if (atEnd === 'radio') { const L = night ? liveFor({of: fin.mission.id, night}) : null; matchEnd.current = null
        if (L) { const heard = onTheRadio(L.tl, L.sent); L.sent = L.tl.events.length; cards(); if (heard.length) sayLive(L, heard, 'radio', 3500) } else cards()
        return }
      if (atEnd === 'barrier') {
        // what of the night he has not lived yet is lived now, in order: the first goal of ours is the film (with the score as it stood),
        // the rest (goals against, half-time, the whistle) are said one after another as the cards come up
        const id = fin.mission.id, L = night ? liveFor({of: id, night}) : null, lived = matchEnd.current, heard = whistled.current === id; matchEnd.current = null; whistled.current = null
        if (L && lived) {
          // the match was lived at the ground: full time said it all; walking out early leaves the rest unknown, only roars from the street (liveMatch.ts → afterLeaving)
          // (nothing of the rest is said as if it were happening now: the card says he left, and when)
          L.sent = L.tl.events.length
          cards()
          return
        }
        const rest = L ? L.tl.events.slice(L.sent) : []
        const first = L && !L.filmed ? rest.find(e => e.kind === 'goal') : undefined, tail = rest.filter(e => e !== first)
        if (L) { L.sent = L.tl.events.length; L.filmed = true }
        const afterGoal = () => { cards(); if (L && tail.length) sayLive(L, tail, 'seen', 900) }
        const goal = first && L ? () => { goalScore.current = scoreOf(L, first); goalLine.current = lineOf(L, first, 'seen'); setPlay({...playRef.current, state: {...playRef.current.state, flags: {...playRef.current.state.flags, ...(playRef.current.state.flags[goalFlag(id)] ? {} : {[goalFlag(id)]: 'seen'})}}}); playFilm('the-goal', () => { afterGoal(); sayLive(L, [first], 'seen') }, id) } : afterGoal
        // (the last word was said at home: he is out of the ground, and no whistle of it is heard after that; its films were his at the barrier, or never. The opening whistle stood after "not the match, the shoulders", seen from inside a wall, 31.12.2026)
        const st1 = level.hood?.stand; if (st1 && !inStand(st1, run.sim.x, run.sim.z) && !atBarrier(st1, run.sim.x, run.sim.z) && !inTunnel(st1, run.sim.x, run.sim.z)) { cards(); if (L && rest.length) sayLive(L, rest, 'seen', 900); return }
        // (kick-off is played once: if reaching the barrier has just played it, the goal is next)
        if (heard || run.sim.t - kicked.current < 40) goal(); else { kicked.current = run.sim.t; playFilm('kick-off', goal, id) }
        return
      }
      if (fid) { playFilm(fid, cards); return }
      cards()
      if (NIGHT_TOLD.has(fin.mission.id) && night && !matchEnd.current) { const L = liveFor({of: fin.mission.id, night}); if (L) { const told = L.tl.events.slice(L.sent); L.sent = L.tl.events.length; L.filmed = true; if (told.length) sayLive(L, told, 'seen', 1800) } }
      }
      if (goes) { rest(); return }
      // it worked: he is seen having it, here, before anything is told about it (triumph.ts). Not over a night the whistle has just told,
      // nor before a chapter's own film of the same moment
      const won = witness || fail || matchEnd.current || filmAfter(fid0) ? null : wonAfter({id: fid0, kind: fin.mission.kind, way: fin.approach, choice: fin.choice, said: w(`story.m.${fid0}.done`), tall: heroBody(fin.play.state.age).height, night: !!night, nth: Number(fin.play.state.flags[WON_COUNT] ?? 0), flags: fin.play.state.flags})
      // … and what came of it is seen after that, or in the same picture where it is the same man's (end-rows.ts)
      const ends = !night && !witness && !fail && !matchEnd.current && !filmAfter(fid0) && (won || !WON[fid0]) && !won?.got, told = () => (ends && !endSays(fid0) ? seeEnd(fin.mission, rest, rest) : rest()), plain = () => { if (won) playWon(won, fin.mission.giver, told); else told() }
      if (ends && endSays(fid0)) { if (won) { const c = playRef.current; setPlay({...c, state: {...c.state, flags: {...c.state.flags, [WON_DAY]: dayIndex(c.state.week, c.state.day)}}}) } seeEnd(fin.mission, rest, plain) } else plain()
      }
      if (fail) { missLand.current = land; setMissFail(fail); cue('click'); go({t: 'missed'}); return }
      land(false)
      return
    }
    // (what the place asked of his hands comes before what he is asked about it: the loop puts the turn to him a breath after the game, or after his no)
    const cm = askedOrPlaying() || run.sim.t < turnAgain.current ? null : wantsComplication(run, playRef.current)
    if (cm) { setPlay({...playRef.current, asked: true}); putTurn(cm)
      // the narrator, years later: what happened, in his own voice (under five it is Dad's side of it: no voice)
      cinemaRef.current?.push(voCut(w(turnKey(cm, playRef.current.plan)), shellRef.current.name || null, {under5: playRef.current.state.age < 5, quiet: true})) }
    // a shared chapter's last word, on its last step (story/play.ts → wantsClose)
    // (never over the picture of the place he has just left: what is said of home waits until home is on the glass)
    else if (!askedOrPlaying() && run.sim.t >= turnAgain.current && !stageRef.current?.laying()) { const zm = wantsClose(run, playRef.current); if (zm) { setPlay({...playRef.current, closing: true}); const z = closeTalk(zm); if (z) openScript(z) } }
  }, [sl, setPlay, nightOf, club.id, persist, showBanner, w, go, openScript, showNotes, playFilm, putTurn, cue])

  afterwardRef.current = afterward
  /** a big night with no row in the archive (story/play.ts → turnNow): the kick-off, once, and the last whistle; nothing of the match itself is said */
  unwritten.current = id => {
    const run = runRef.current!, ps = playRef.current.state, key = `w${ps.week}d${ps.day}`, on = () => runRef.current === run && pendingDone.current && playRef.current.plan?.split('/')[0] === id
    between.current = true; stageRef.current?.actSoon?.('level')
    // (whatever is up, a film, the map or the notebook, is let end first: both when the match is over and when he is asked)
    const free = () => !filmRef.current && shellRef.current.screen === 'playing', ask = () => { if (on() && !free()) { window.setTimeout(ask, 400); return } between.current = false; if (on()) { whistled.current = id; afterwardRef.current() } }
    // two hours have gone by between the two whistles: it is that hour now, in that light, and the slate says so (rule life-one-yes 7)
    const end = () => { if (on() && !free()) { window.setTimeout(end, 400); return } if (!on()) { between.current = false; return }
      if (clockAt === undefined) clockRef.current = lastWhistle(clockRef.current); slateRef.current(); window.setTimeout(() => { cue('whistle'); cue('roar') }, 700); window.setTimeout(ask, 2600) }
    if (ps.flags['stand:kick-off'] === key) { end(); return }
    setPlay({...playRef.current, state: {...ps, flags: {...ps.flags, 'stand:kick-off': key}}}); kicked.current = run.sim.t; cue('whistle'); cue('swell'); playFilm('kick-off', end, id)
  }

  /** the walk is over where the match begins: its glass ends as it stands, and the one who walked with him is given back to the street */
  const walkOver = (run: HoodRun) => { if (pgRef.current?.skill === 'pace') { const g = pgRef.current; pgApply.current({g, ev: [{k: 'end', result: glassLeave(g)}]}) } pgWalk.current(run) }
  /** the same for a night whose last word waits at home (story/lived.ts): its whole match at the rail, and no row to say anything of it. The kick-off,
   *  the ball on the grass for a while, the slate as the last minutes come, their faces, the whistle, and what the whistle asks. He may walk out of it */
  wholeMatch.current = id => {
    const run = runRef.current!, st0 = run.level.hood?.stand, m = missionById(id), c0 = clockRef.current % 1440, sim = run.sim
    if (!st0 || !m) return
    between.current = true; holdRef.current = id; feelInside(feelRef.current); setFeelHud(v => v && {...v, clock: null}); setWaypoint(null); waypointRef.current = null; outSince.current = null; setObjIx(-1); setSliceNow('now'); walkOver(run); stageRef.current?.actSoon?.('level')
    const tl = sliceMatch({from: 0, ask: 0, last: 0}), play = (base: number) => { wholeOn.current = {tl, base, t0: sim.t} }
    const mine = () => runRef.current === run && holdRef.current === id && playRef.current.plan?.split('/')[0] === id
    const over = (end: 'full-time' | 'left') => {
      const p0 = playRef.current, asks = end === 'full-time' && !!m.turnAtWhistle && !p0.choice && !p0.asked
      setPlay({...p0, ...(asks ? {asked: true} : {}), state: {...p0.state, flags: {...p0.state.flags, [livedFlag(id)]: livedMark({end, by: end === 'full-time' ? companyNow() : null, minute: end === 'full-time' ? 90 : 45}), ...(end === 'full-time' ? {'story:been-inside': true} : {})}}})
      holdRef.current = null; between.current = false; outSince.current = null; setSliceNow(null); setObjIx(openStep(run)); window.setTimeout(persist, 0); if (asks) putTurnRef.current(m) }
    // each piece waits for the one before it, for whatever is up, and for the seconds he has stood there (a pause stops them)
    const after = (sec: number, then: () => void) => { const t0 = sim.t, tick = () => { if (!mine()) { between.current = false; return }
      if (inStand(st0, sim.x, sim.z) || atBarrier(st0, sim.x, sim.z)) outSince.current = null; else if (outSince.current === null) outSince.current = sim.t
      if (outSince.current !== null && sim.t - outSince.current >= LEAVE_AFTER) { over('left'); return }
      if (filmRef.current || shellRef.current.screen !== 'playing' || sim.t - t0 < sec) { window.setTimeout(tick, 300); return } then() }; tick() }
    const late = () => { if (clockAt === undefined) clockRef.current += Math.max(0, c0 + 95 - clockRef.current % 1440); play(secondOf(84)); slateRef.current()
      after(3, () => { const c = playRef.current; playFilm('closing-minutes', () => { const c1 = playRef.current; setPlay({...c1, state: {...c1.state, flags: {...c1.state.flags, [MATCH_CLOSINGS]: Number(c.state.flags[MATCH_CLOSINGS] ?? 0) + 1}}})
        after(3, () => { if (clockAt === undefined) clockRef.current += 8; play(tl.seconds); cue('whistle'); cue('roar'); setSliceNow('after'); after(1.6, () => over('full-time')) }) }, id) }) }
    const ps = playRef.current.state, key = `w${ps.week}d${ps.day}`
    play(0); if (ps.flags['stand:kick-off'] === key) { after(12, late); return }
    setPlay({...playRef.current, state: {...ps, flags: {...ps.flags, 'stand:kick-off': key}}}); kicked.current = sim.t; cue('whistle'); cue('swell'); playFilm('kick-off', () => after(16, late), id)
  }

  /** what a place has for him as he arrives: the wall on the way up, then what only it holds (a conversation, a check-in, a great
   *  night, one of the club's players). With an act open it waits (`heldPlace`), and is asked again when the act is over. */
  const placeArrive = useCallback((id: string) => {
    if (actOpen.current) { heldPlace.current = id; return }
    // the wall on the way up: the piece is sprayed now, as the real act (spray.ts)
    { const pl = playRef.current, open = pl.plan?.split('/')[0] ?? null
      if (wallDue({place: id, open, flags: pl.state.flags}) && shellRef.current.screen === 'playing') go({t: 'spray'}) }
    // home, and somebody there has something to say that only home holds (the partner, the little one: story/drama)
    // (what is said at home is said inside it, in the room the thing is in: `homeTalk`, never on the pavement by the door)
    const live = id === 'ground' || id === 'hall', f = wokeRef.current || id === 'home' ? null /* the first minutes: nothing stands between him and Dad's offer */ : WORKER_PLACES.includes(id) ? storyFor(`at:${id}`, live) : null
    /** (an act opened in the meantime: the place keeps it for after) */
    const held = () => { if (!actOpen.current) return false; heldPlace.current = id; return true }
    if (f) window.setTimeout(() => { if (!held() && shellRef.current.screen === 'playing' && (live || !playRef.current.plan)) playStory(f) }, 500)
    else if (signedNewRef.current) { const n = signedNewRef.current; signedNewRef.current = null
      showBanner('major', hoodWord('dr.signed'), n.map(c => manShown(club.things?.cards.find(k => k.id === c)?.name ?? '')).filter(Boolean).join(' · '), 3200) }
    // (never while a mission waits for him: with the kick-off two minutes away a player of tonight's team stopped his car at the gate, 28.12.2026)
    else if (!playRef.current.plan && !wokeRef.current && playRef.current.state.done.length > 0) window.setTimeout(() => { if (!held() && shellRef.current.screen === 'playing' && !wokeRef.current && !playRef.current.plan && !checkInHere() && !greatHere(id)) meetHere(id) }, 700)
  }, [go, storyFor, playStory, checkInHere, greatHere, meetHere, showBanner, club.things])
  // the act is over and he is still where the place's arrival waited: it is asked now
  /** a room of the flat, once he has stood in it a moment: what home holds, then what is said about the things of this very room */
  const roomNow = useRef<{room: string | null; n: number}>({room: null, n: 0})
  const homeTalk = useCallback((room: string | null) => {
    const r = roomNow.current; if (r.room !== room) { roomNow.current = {room, n: 0}; return }
    if (!room || ++r.n !== 8 || actOpen.current || wokeRef.current || playRef.current.plan || filmRef.current || shellRef.current.screen !== 'playing') return
    const f = storyFor('home') ?? storyFor(`at:home:${room}`); if (f) playStory(f)
  }, [storyFor, playStory]), homeTalkRef = useRef(homeTalk); homeTalkRef.current = homeTalk
  useEffect(() => { const id = heldPlace.current; if (askedAct || shareUp || !id) return; heldPlace.current = null; if (atPlaceRef.current === id) placeArrive(id) }, [askedAct, shareUp]) // eslint-disable-line react-hooks/exhaustive-deps

  /** he is at the gate for a night of his own: the walk in, the first arrival, the ticket shown and torn; held back while the gate still asks him something */
  const gateWaits = useRef<string | null>(null)
  const atGate = useCallback(() => {
    // the first time he is at the ground for a night: the road, his father's shoulder, the child's look (arrival.ts)
    { const pl = playRef.current, om = pl.plan ? missionById(pl.plan.split('/')[0]!) : null, fe = feelRef.current, due = arrivalDue({place: 'ground' as PlaceId, flags: pl.state.flags, open: om, slipped: !!om && fe.chFor === om.id && !!fe.ch && wayOutcome(fe.ch).slip})
      // the threshold (Pilot A/C, cinema/gate.ts): the ticket shown and torn, his father's end or his friends' end
      // (the walk there first, then the ticket in his hand: never the one laid over the other)
      let ticket: ReturnType<typeof gateCut> | null = null; const inside = () => { if (ticket && cinemaRef.current) cinemaRef.current.beat([ticket], () => afterward()); else afterward() }
      if (om && !gateRef.current.has(om.id) && shellRef.current.screen === 'playing') { const gc = gateOnArrive(om.id, {club: club.id, approach: pl.plan!.split('/')[1] ?? null, choice: pl.choice, flags: pl.state.flags, witness: due === null && WALK_IN_AT_GATE.has(om.id) && !pl.state.flags[walkInFlag(om.id)] ? 'late' : null}); if (gc) { gateRef.current.add(om.id); if (due === 'walk' || due === 'film') ticket = gateCut(gc); else cinemaRef.current?.push(gateCut(gc)) } }
      if (due) { const walk = due === 'walk' && om ? filmAfter(om.id) : null
        setPlay({...pl, state: {...pl.state, flags: {...pl.state.flags, [ARRIVAL_FLAG]: true, ...(walk && om ? {[walkInFlag(om.id)]: true} : {})}}}); window.setTimeout(persist, 0)
        if (shellRef.current.screen === 'playing') { if (walk) playFilm(walk, inside); else if (due === 'film') playFilm('first-arrival', inside); else if (ticket) cinemaRef.current?.push(ticket) } } }
  }, [afterward, club.id, persist, playFilm, setPlay]), atGateRef = useRef(atGate)
  /** a home night at the Olympic Stadium (nightGround `moved`): the ride there is said once, before anything the gate says or asks */
  const rode = useRef(new Set<string>())
  atGateRef.current = () => { const id = playRef.current.plan?.split('/')[0], ci = cinemaRef.current
    if (!id || !ci || rode.current.has(id) || playRef.current.state.day !== MATCHDAY || shellRef.current.screen !== 'playing' || nightGround(nights[id]) !== 'moved') return atGate()
    rode.current.add(id); ci.beat([rideCut(w('hood.ride.oaka'))], atGate) }

  const handle = useCallback((evs: HoodEvent[]) => {
    const run = runRef.current!, j = run.level.hood!.jobs[0]
    for (const e of evs) {
      if (e.k === 'say') { if (shellRef.current.screen === 'playing') openTalk(e.who, e.key) }
      else if (e.k === 'job') {
        setJobState(run.job)
        if (e.state === 'done') {
          // a matchday chapter that ends at the barrier does not finish there: it is kick-off, and it finishes at full time or when he walks out (liveMatch.ts → chapterEnd)
          const pl = playRef.current, mid = pl.plan?.split('/')[0] ?? null, mm = mid ? missionById(mid) : null
          const sl0 = sliceRef.current
          // a small moment of a match (story/slice.ts): he is in his place, and what it is about happens now, in front of him
          if (mm && sl0 && sl0.of === pl.plan && sl0.t0 === null) { const sec = sliceSec(sl0, run.sim.t); sl0.t0 = run.sim.t; sl0.base = sec ?? 0; sl0.heard = sec ?? 0
            holdRef.current = mid; feelInside(feelRef.current); setFeelHud(v => v && {...v, clock: null}); setWaypoint(null); waypointRef.current = null; outSince.current = null; pgWalk.current(run) }
          else if (mm && nights[mid!]?.match && nightAtEnd(run.level, mm, pl.plan?.split('/')[1], versionOf(pl.state, mid!)) === 'barrier' && !livedAs(pl.state.flags, mid!)) { holdRef.current = mid; feelInside(feelRef.current); setFeelHud(v => v && {...v, clock: null}); setWaypoint(null); waypointRef.current = null; outSince.current = null
            // the walk is over where the match begins: its glass ends as it stands and the one who walked with him is given back to the street
            if (pgRef.current?.skill === 'pace') { const g = pgRef.current; pgApply.current({g, ev: [{k: 'end', result: glassLeave(g)}]}) } pgWalk.current(run) } else pendingDone.current = true
        }
        persist()
      } else if (e.k === 'step') {
        setObjIx(openStep(run))
        if (run.job === 'active' && j && e.next > j.from) { setPlay(stepDone(playRef.current)); showBanner('minor', w('hood.banner.step')); cue('objective')
          // a match scene's thing goes up as he arrives at the ground (or where a way that stays away lives the night): rule life-matchday-day A
          { const [mid, ap] = (playRef.current.plan ?? '').split('/'), mm = mid ? missionById(mid) : null
            if (mm && !(asksInside(mm) && !playRef.current.choice) && isMatchScene(mid) && arrivesAt({key: run.level.steps[e.next - 1]?.key, last: e.next === j.from + j.steps, stays: !!mm.approaches.find(x => x.id === ap)?.stays})) raiseRef.current = {until: performance.now() / 1000 + RAISE_FOR, lifted: false} }
          // the way's own game opens on the step it belongs to (way-acts.ts): the thing fetched is used, the place reached is played
          { const pl = playRef.current, [mid, ap] = (pl.plan ?? '').split('/'), mm = mid ? missionById(mid) : null, wa = /* (a moment of a match is played at the rail, not at its gate) */ sliceOf(mm, ap) ? null : wayActNow(mm, ap, e.next - 1 - j.from)
            if (wa && mm && mm.approaches.find(x => x.id === ap)?.steps[wa.at]?.do !== 'talk' && !pl.state.flags[`act:${mid}`]) callFor(wa.act, mm.id) }
          // the title night's lads meet him at the ground (title-night.ts → MEETS_AT_GROUND): beside him on the top step, the
          // view said there, and their game opens when it has been said (endTalk); the word at home was only the invitation
          { const pl = playRef.current, [mid, ap] = (pl.plan ?? '').split('/'), mm = mid ? missionById(mid) : null, line = arrivalLine(mm, ap)
            if (mm && line && run.level.steps[e.next - 1]?.key === 'story.o.reach.ground' && !pl.state.flags[titleMet(mm.id)]) {
              setPlay({...pl, state: {...pl.state, flags: {...pl.state.flags, [titleMet(mm.id)]: 'met'}}})
              const by = besideNow(mm, ap, {met: true, held: false, over: false}); besideRef.current = stayBeside(besideRef.current, run, by, 0)
              if (by) openTalkRef.current(by, line) } } }
        persist()
      } else if (e.k === 'pickup') {
        // the week's loose sticker (packets.ts): a man of the season he is living, one he may already have
        const st0 = playRef.current.state, hit = e.kind === 'sticker' ? looseCard(stickerLife()) : null
        if (hit?.double) {
          setPlay({...playRef.current, state: {...st0, flags: afterLoose(afterFind(st0.flags, true), st0.week)}}); cue('pickup')
          setFound({card: hit.card, double: doublesOf(st0.flags) + 1}); window.clearTimeout(foundT.current); foundT.current = window.setTimeout(() => setFound(null), 5200); window.setTimeout(persist, 0)
        } else if (hit) {
          setPlay({...playRef.current, state: {...st0, flags: afterLoose(afterFind(st0.flags, false), st0.week)}})
          // the first of his life is seen: down on the pavement, torn open in his hands (firsts.ts)
          const first = hit.card
          if (!cardsRef.current.length && !st0.flags[revealFlag('album')] && !packetRef.current) { paste(first, true, true); window.setTimeout(persist, 0)
            playPacket(first, seen => { if (!seen) { setFound({card: first, double: null}); cue('envelope-tear') } window.setTimeout(() => comesInRef.current('album'), 5400) }) } // (his from this moment, whatever happens to the page while he looks)
          else { paste(first); window.setTimeout(persist, 0) }
        } else { showBanner('minor', w(`story.item.${e.kind}`), undefined, undefined, ITEM_ART[e.kind] && {id: e.kind, art: ITEM_ART[e.kind]!, year: yearRef.current}); cue(e.kind === 'coin' ? 'coin' : 'pickup') }
      }
      else if (e.k === 'hit') showBanner('minor', w('hood.ev.hit'))
      else if (e.k === 'place') {
        window.clearTimeout(timers.current.place)
        atPlaceRef.current = e.id ?? null
        if (e.id) {
          // (the first picture after the opening stays clean: the corner he starts on does not introduce itself over it)
          if (!(openingSeen.current && wokeRef.current)) setPlace(e.id); timers.current.place = window.setTimeout(() => setPlace(null), 2600)
          // an indoor place answers with its door every time he comes in (only home's front door did); the first visit's own door is below
          if (INDOOR.has(e.id) && playRef.current.state.flags[BEEN + e.id] && !busRef.current && !carRef.current?.driving) cue('door')
          if (!discoverCity) {
            const st=playRef.current.state
            // the first time through the door, in every club: the door, the place's name and what it is to a supporter
            // (the morning he wakes to: Dad's call is the only voice, and the door says its line the next time he comes through it)
            if(!st.flags[BEEN+e.id] && !((firstRef.current || !st.done.length) && e.id === 'home')) { setPlay({...playRef.current,state:{...st,flags:{...st.flags,[BEEN+e.id]:true}}}); window.setTimeout(persist,0)
              if (!busRef.current && !carRef.current?.driving && e.id !== 'street') { cue('door'); showBanner('minor', w('hood.place.'+e.id), revealLine(e.id), 3200) } }
          } else if (!busRef.current && !carRef.current?.driving) {
            const st = playRef.current.state, first = !st.flags[BEEN + e.id], win = first && race.current?.id === e.id
            if (!(first && (e.id === 'home' || (openingSeen.current && wokeRef.current)) && !st.done.length) && (first || st.flags['cabX:'+e.id] === undefined)) {
              setPlay({...playRef.current,state:{...st,flags:{...st.flags,
                [BEEN+e.id]:true,['cabX:'+e.id]:run.sim.x,['cabZ:'+e.id]:run.sim.z}}})
              window.setTimeout(persist,0)
              if (first) { cue('pickup'); showBanner('minor',w('hood.place.'+e.id),win ? w('hood.reveal.inTime') : (revealLine(e.id) ?? w('hood.reveal.found')), 3200, win ? undefined : shownOnce('hood.reveal.' + e.id)) }
            }
          }
          if (race.current?.id === e.id) race.current = null
          // (what the gate itself asks, the queue closing round him, is answered first: then the walk in, his ticket in his hand)
          if (e.id === 'ground') { const pl = playRef.current, om = pl.plan ? missionById(pl.plan.split('/')[0]!) : null
            if (om?.complication && asksInside(om) && !pl.choice) gateWaits.current = om.id; else atGateRef.current() }
          if (waypointRef.current === e.id) { setWaypoint(null); waypointRef.current = null; if (!discoverCity) showBanner('minor', w('hood.hud.arrived', {place: w(`hood.place.${e.id}`)})) }
          placeArrive(e.id)
        } else setPlace(null)
      }
    }
    if (evs.length) afterward()
  }, [openTalk, placeArrive, persist, showBanner, w, setPlay, afterward, cue, club.things, club.born, playFilm, go])

  const endTalk = useCallback(() => {
    setTalk(null); go({t: 'talkEnd'})
    // he walked away from the question: it is put to him again in a while
    if (callRef.current?.asked) callRef.current = {...callRef.current, asked: false, again: true, at: (runRef.current?.sim.t ?? 0) + 14}
    // the same for the mission's turn: it is never answered for him because he looked away
    if (turnOpen.current) { turnOpen.current = false; const pl = playRef.current; if (pl.plan && !pl.choice) { setPlay({...pl, asked: false}); turnAgain.current = (runRef.current?.sim.t ?? 0) + (holdRef.current || livedAs(pl.state.flags, pl.plan.split('/')[0]!) ? 4 : 14) } }
    // a drama has ended: the line that says what stayed, then the game of his hands, the film, or the night's own link
    { const dr = dramaRef.current; dramaRef.current = null
      const o = dr?.out
      if (o) {
        // what stayed, and the cliffhanger: the next scene of the same person that needs this one ("Next time: …")
        if (o.noteKey) { const d = dramaById(o.drama), nx = d ? exitHook(d, DRAMAS) : null; showBanner('minor', w('dr.after'), nx ? `${w(o.noteKey)} ${sayHook(nx, hoodWord)}` : w(o.noteKey), nx ? 3400 : undefined, shownOnce(o.noteKey)) }
        const nx = o.next ? workerNext(o.next, playRef.current.state, club.id) : null
        if (nx) window.setTimeout(() => { if (shellRef.current.screen === 'playing') openWorker(nx) }, 650)
        else if (o.act) { dramaActRef.current = {id: o.drama, choice: o.choice}; window.clearTimeout(timers.current.act); timers.current.act = window.setTimeout(() => setAct(o.act), 700) }
        else if (o.bridge && filmLive(o.bridge) && isMorningBridge(o.bridge)) { const s0 = playRef.current.state; askMorning(o.bridge, dayIndex(s0.week, s0.day)) } // (a morning's film is seen in a morning, or not at all)
        else if (o.bridge && filmLive(o.bridge) && ((o.bridge !== 'dial-to-floodlight' && o.bridge !== 'street-to-stand') || groundFull({matchday: true, clock: clockRef.current})) && !(o.bridge === 'street-to-stand' && playRef.current.state.flags['bridge:gate'] === `w${playRef.current.state.week}d${playRef.current.state.day}`)) { const br = o.bridge
          if (br === 'street-to-stand') { const p0 = playRef.current; setPlay({...p0, state: {...p0.state, flags: {...p0.state.flags, 'bridge:gate': `w${p0.state.week}d${p0.state.day}`}}}) }
          window.clearTimeout(timers.current.bridge); timers.current.bridge = window.setTimeout(() => playBridge({id: br}), 700) }
        else if (o.night && nights[o.night]) window.setTimeout(() => { if (shellRef.current.screen === 'playing') { setBeats([{k: 'watch', mission: o.night!, night: nights[o.night!]!}]); go({t: 'story'}) } }, 900)
      } }
    { const say = sayRef.current, pl = playRef.current; sayRef.current = null
      // the title night (title-night.ts): the kept line and the lads' view are over once their word is (a reload while
      // either is open finds it still owed, and it is said again)
      { const [mid, ap] = (pl.plan ?? '').split('/'), mm = mid ? missionById(mid) : null, kb = keptBack(mm, ap)
        let fl = pl.state.flags
        if (mm && kb && say === kb.line && keptPhase(fl, mm.id) === 'saying') fl = {...fl, [keptFlag(mm.id)]: 'said'}
        if (mm && say && say === arrivalLine(mm, ap) && fl[titleMet(mm.id)] === 'met') fl = {...fl, [titleMet(mm.id)]: 'viewed'}
        if (fl !== pl.state.flags) setPlay({...pl, state: {...pl.state, flags: fl}}) }
      // a step's line that opens an act, or a way that is a word with somebody: its game plays when the word is said (way-acts.ts → wordAct)
      // (a way met at the ground plays its game after the line said there, never after the invitation at home: way-acts.ts → gameAfterTalk)
      if (pl.plan && !pl.state.flags[`act:${pl.plan.split('/')[0]}`]) { const [mid, ap] = pl.plan.split('/'), mm = missionById(mid!) ?? null, a = say && sliceRef.current?.line?.say === say && mm ? wayAct(mm, ap!)?.act ?? null : gameAfterTalk(mm, ap, say); if (a) callFor(a, mid!) } }
    window.setTimeout(persist, 0)
    afterward()
  }, [go, persist, afterward, showBanner, w, playBridge, nights, openWorker, club.id, setPlay])
  const promised = useRef(new Set<string>())
  const onGo = useCallback(() => { if (!talk) return; const s = advance(talk.script, talk.id)
    // the small thing he does himself at the last line: the picture of it is there before he is asked (moment-rows.ts)
    const n = s.node, mo = n?.choices?.length ? momentReply(n.choices[0]!.effect) : null, mm = mo ? missionById(n!.choices![0]!.effect!.split(':')[2]!) : null
    if (n && mm && filmCan()) { const script = talk.script; setTalk(null)
      seeTurn(mm, seen => { if (seen) turnOpen.current = true; setTalk({script: seen ? {...script, nodes: {...script.nodes, [n.id]: {...n, told: true}}} : script, id: n.id}); go({t: 'talk'}) }, momentFilm(mm.id)); return }
    // (called to the chair: what comes out of his father's pocket is looked at before a word is said of it)
    // (once: he said "not now", was called again nine seconds later, and the same picture played before the same question, 31.12.2026)
    const told = n && atTable.current ? tableLine(n.line) : null, kept = told && !promised.current.has(told.id) && filmCan() ? missionById(told.id) : null
    if (n && told && kept) { const script = talk.script; setTalk(null); seeTurn(kept, seen => { if (seen) promised.current.add(told.id); turnStays.current = null; atTable.current = true; offTable.current = 0; setTalk({script, id: n.id}); go({t: 'talk'}) }, told.film); return }
    if (n) setTalk({...talk, id: n.id}); else endTalk() }, [talk, endTalk, seeTurn, go])
  const handledTalk=useRef<typeof talk>(null)
  const onChoose = useCallback((i: number) => {
    if (!talk) return
    if(discoverCity){
      if(shellRef.current.screen!=='dialogue'||talkRef.current!==talk||handledTalk.current===talk||!nodeOf(talk.script,talk.id)?.choices?.[i])return
      handledTalk.current=talk
    }
    const s = choose(talk.script, talk.id, i)
    cue('choice')
    // a drama's choice (story/drama): its own effects on the life, kept for the end of the talk
    { const pe = s.effect ? parseDramaEffect(s.effect) : null
      if (pe) { const d = dramaById(pe.id), st = playRef.current.state, o = d ? dramaChoose(d, pe.choice, pe.short, st) : null
        if (o) { setPlay({...playRef.current, state: applyEffects(st, o.fx).state}); dramaRef.current = {id: pe.id, out: o} }
        if (s.node) setTalk({...talk, id: s.node.id}); else endTalk()
        window.setTimeout(persist, 0); return } }
    // THE CALL's two answers: yes and it begins; no and it goes on without him, and the life keeps which he was
    if (s.effect === CALL_YES || s.effect === CALL_NO) { const c = callRef.current, yes = s.effect === CALL_YES, st = playRef.current.state; callRef.current = null
      if (c) setPlay({...playRef.current, state: applyEffects(st, c.mission ? callEffects({mission: c.mission, act: c.act, who: talk.script.who, yes, state: st}) : tonightEffects(st, yes)).state})
      if (yes && c) { tonightRef.current = !c.mission; setTalk(null); go({t: 'talkEnd'}); setAct(c.act) } else if (s.node) setTalk({...talk, id: s.node.id}); else endTalk()
      window.setTimeout(persist, 0); return }
    // what he says about the match (story/match-stays.ts): from the stomach at half-time, or a promise in the days after
    if (s.effect?.startsWith('hood:match:')) { const st = playRef.current.state, mind = mindAnswer(s.effect), e = echoAnswer(s.effect)
      if (mind && holdRef.current) setPlay({...playRef.current, state: {...st, flags: {...st.flags, [MATCH_MIND]: `${holdRef.current}|${mind}`}}})
      else if (e) { const nx = applyEffects(st, [{bond: e.who, n: 1}]).state; setPlay({...playRef.current, state: e.vow ? {...nx, flags: {...nx.flags, [MATCH_VOW]: e.vow}} : nx}) }
      // (he says it, and what is said back to him is said in the same picture; then whatever else that person had for him)
      { const af = e && s.node && turnStays.current && filmCan() ? echoReply(s.effect) : null, stood = turnStays.current, on = s.node?.next ?? null
        if (af && stood) { turnOpen.current = false; setTalk(null); setFilmTitle(null)
          filmRef.current = {id: af, t: 0, world: stood.world, shot: -1, cues: filmCues(af), frame: null}; leadRead.current = runMs(beatsOf('x', w(s.node!.line)), b => b.text ?? '') / 1000 + 0.5
          afterFilm.current = () => { const n = on ? talk.script.nodes[on] : null; if (n) { setTalk({script: talk.script, id: n.id}); go({t: 'talk'}); heardOf(n) } else endTalk() }; startFilm(); window.setTimeout(persist, 0); return } }
      if (s.node) setTalk({...talk, id: s.node.id}); else endTalk()
      window.setTimeout(persist, 0); return }
    if (s.effect === 'hood:flare') { setTalk(null); go({t: 'talkEnd'}); if (playRef.current.state.age >= FLARE_AGE) setAct(GATE_FLARE); return }
    { const u = ultraOf(s.effect)
      if (u) { const st = playRef.current.state, mission = playRef.current.plan?.split('/')[0] ?? ''
        setPlay({...playRef.current, state: applyEffects(st, ultraEffects({job: u.job, mission, yes: u.yes, state: st})).state})
        if (u.yes) { ultraRef.current = {job: u.job, v: ultraV(u.job, st.age, flaresAllowed(club.id, yearOf(club.born, st.age)))}; setTalk(null); go({t: 'talkEnd'}); setPlay({...playRef.current, state: {...playRef.current.state, flags: {...playRef.current.state.flags, [RECENT]: withRecent(playRef.current.state.flags, ULTRAS[u.job].act), [OWED_ULTRA]: `${mission}|${u.job}`}}}); setAct(ULTRAS[u.job].act) } else if (s.node) setTalk({...talk, id: s.node.id}); else endTalk()
        window.setTimeout(persist, 0); return } }
    if (s.effect === 'hood:packet') { setTalk(null); go({t: 'talkEnd'}); setPackAt('packs'); return }
    if (s.effect === 'hood:slip') { setTalk(null); go({t: 'open', to: 'slip'}); return }
    if (s.effect === 'hood:table') { setTalk(null); go({t: 'talkEnd'}); setTableOn(true); return }
    if (s.effect === 'hood:rail') { setTalk(null); go({t: 'talkEnd'}); setAtKiosk(true); go({t: 'open', to: 'cupboard'}); return }
    const run = runRef.current!
    if (s.effect?.startsWith('story:feel:')) { const fe = feelEffect(feelRef.current, {run, sl, play: playRef.current}, s.effect); if (fe.play !== playRef.current) setPlay(fe.play); showNotes(fe.notes) }
    // before a decision that can be missed, the whole life as it stands (story/miss.ts): Try again puts exactly this back
    const pre = s.effect?.startsWith('story:accept:') ? snapshot(run, shellRef.current.name, waypointRef.current, wearRef.current, {state: playRef.current.state, plan: playRef.current.plan, choice: playRef.current.choice}, clockRef.current, cardsRef.current, {shirts: shirtsRef.current, kits: idsOfYears(club.things, shirtsRef.current), slip: slipRef.current}) : null
    const before = playRef.current, out = applyEffect(run, sl, playRef.current, s.effect)
    if (out.play !== playRef.current) setPlay(out.play)
    const a = out.act
    let dirty = false
    if (a?.k === 'accepted') {
      if (pre) missRef.current = {mission: a.mission.id, at: pre}
      cue('stamp-new')
      // one banner, the title only (the night's line would tell the result before he has lived it); a spine chapter has its card instead
      // (asked once: it puts the card in the queue, so asking again for the wait put the same title up twice)
      const carded = cinemaAccept(a.mission.id)
      if (!carded) showBanner('major', w('story.banner.accepted'), w(`story.m.${a.mission.id}.title`), OPEN.bannerMs)
      // the giver's word for the way he chose, said now and once: he is not sent back to the person who just asked him
      if (a.said) { const said = a.said; window.setTimeout(() => showBanner('minor', w(said)), carded ? 400 : OPEN.bannerMs)
        // (the word said as he says yes is the way's first step: its game opens when this talk ends, as if he had walked up and said it)
        sayRef.current = said }
      // (he says yes where it happens: the gate and the stairs are behind him, and his moment begins)
      { const up = upRef.current; upYes.current = null; if (up?.id === a.mission.id) { upYes.current = up.id; const j = run.level.hood!.jobs[0]!, n = stepsBehind(a.mission, a.approach), sp = barrierSpot(run.level), was = sliceRef.current, s = sliceOf(a.mission, a.approach), pid = `${a.mission.id}/${a.approach}`
        // (by the stairs down as well, the counter and the crush under the stand: it is the same break, 29.12.2026)
        if (s) sliceRef.current = {of: pid, s, tl: sliceMatch(s), t0: null, rail: null, line: sliceLine(a.mission, a.approach), word: 'owed', ...handedOn(was, up.id, run.sim.t)}
        if (n && sp && s) { run.sim.step = j.from + n
          if (up.at === 'rail' && Math.hypot(run.sim.x - sp.x, run.sim.z - sp.z) > sp.r) { run.sim.x = sp.x; run.sim.z = sp.z; run.sim.vx = 0; run.sim.vz = 0 } }
        upRef.current = up.at === 'out' ? {...up, home: true} : null } else upRef.current = null }
      setJobState(run.job); setObjIx(openStep(run)); dirty = true
      offRef.current = setsOff(run.sim.t, run.sim)
      // (what he said yes to is in the house: the next word of it is said there, indoors.ts)
      if (yesInside(a.mission, a.approach)) intoHouseRef.current(a.mission)
      // the loading mark runs until the chapter's first step is live (the sim loop), or the cap
      openAt.current = performance.now(); performance.mark('life:accept'); setOpening(true)
    } else if (a?.k === 'day') { showBanner(a.events.some(e => e.k === 'week') ? 'major' : 'minor', w(`story.day.${out.play.state.day}`), a.events.some(e => e.k === 'week') ? w('story.banner.week') : undefined); setJobState(run.job); dirty = true; turnIdle.current = TURN.still }
    else if (a?.k === 'skipped') { pendingDone.current = true; setJobState(run.job); dirty = true }
    else if (a?.k === 'dropped') { missRef.current = null; wentLate.current = null; if (callRef.current?.mission) callRef.current = null; setJobState(run.job); setObjIx(-1); dirty = true
      // a dropped mission takes its held night with it: no full time lands later on no plan (play.ts → holdAfter)
      if (holdRef.current && !holdAfter(a, holdRef.current)) { holdRef.current = null; matchEnd.current = null; pendingDone.current = false; outSince.current = null; setMatchMin(null) } }
    // the table sat at for the first time: it opens at once
    if (s.effect && /^story:heist:.+:table$/.test(s.effect) && out.play !== before) window.setTimeout(() => setTableOn(true), 0)
    // an answer that is itself the going: he said he would look for them, and he is looking (call.ts → turnAct)
    { const ta = !s.node && out.play !== before ? turnAct(before.plan?.split('/')[0], s.effect) : null
      if (ta) { turnOpen.current = false; const p = playRef.current; setPlay({...p, state: {...p.state, flags: {...p.state.flags, [RECENT]: withRecent(p.state.flags, ta), [OWED_TURN]: true}}}); setTalk(null); go({t: 'talkEnd'}); setAct(ta); window.setTimeout(persist, 0); return } }
    // what he answered is what he does, there where he was asked (answers.ts): then the street
    { const af = !s.node && out.play !== before && turnStays.current && filmCan() ? answerFilm(before.plan?.split('/')[0], s.effect) : null, stood = turnStays.current
      if (af && stood) { turnOpen.current = false; setTalk(null); setFilmTitle(null)
        filmRef.current = {id: af, t: 0, world: stood.world, shot: -1, cues: filmCues(af), frame: null}; leadRead.current = 0; afterFilm.current = () => endTalk(); startFilm(); window.setTimeout(persist, 0); return } }
    { const af = s.node && turnStays.current && filmCan() ? momentReply(s.effect) : null, stood = turnStays.current
      if (af && stood) { turnOpen.current = false; setTalk(null); setFilmTitle(null)
        filmRef.current = {id: af, t: 0, world: stood.world, shot: -1, cues: filmCues(af), frame: null}; leadRead.current = runMs(beatsOf('x', w(s.node!.line)), b => b.text ?? '') / 1000 + 0.5; afterFilm.current = () => endTalk(); startFilm(); window.setTimeout(persist, 0); return } }
    // one save per accept: endTalk saves when the talk ends here; a talk that goes on saves once, deferred
    if (s.node) { setTalk({...talk, id: s.node.id}); heardOf(s.node); if (dirty) window.setTimeout(persist, 0) } else endTalk()
  }, [discoverCity,talk, heardOf, endTalk, sl, setPlay, showBanner, w, persist, showNotes, cue, cinemaAccept])

  /** the card on the story screen is answered by a pick, not skipped (set as it renders) */
  const escHold = useRef(false)
  /** the cards after a mission, one after another; the last one gives the street back */
  const nextBeat = useCallback(() => {
    setBeats(b => {
      const rest = b.slice(1)
      if (!rest.length) window.setTimeout(() => {
        go({t: 'storyDone'}); persist(); afterward()
        const t = feelRef.current.pending
        if (t && shellRef.current.screen === 'playing' && !wokeRef.current) { feelRef.current.pending = null
          // whoever has the next word for him comes to him with it; somebody already at his side says it now
          const r = runRef.current, who = t.who, p = r?.level.hood?.people.find(q => q.id === who), far = !!r && !!p && Math.hypot(p.x - r.sim.x, p.z - r.sim.z) > 2.6
          const c = r && far && !comesRef.current && !CALLED_OUT.has(nextOfFirstDay(playRef.current.state) ?? '') && !(who === 'dad' && toTheChair(t) && canSit()) ? setOff(r, who) : null
          if (c) { comesRef.current = c; errandRef.current = {t, plan: playRef.current.plan}; const m = focusOf(playRef.current); if (m && bringer() === who) cameRef.current.add(m.id) /* (another person's word does not use up the visitor's own walk over: he never came) */ } else openScript(seated(t)) }
      }, 0)
      return rest
    })
  }, [go, persist, afterward, openScript, bringer, seated, canSit])

  /** the chair his father kept for him (story/first-day.ts): called over, he walks round to it and sits; the morning is said across the table; then he gets down on the open side of it */
  const chairOf = useRef<{leg: 'to' | 'on' | 'up'; x: number; z: number; face: number; idle: number; /** where that step left him */ at: {x: number; z: number}} | null>(null)
  const letGoRef = useRef(false) // (he was let go, and stays so until his father speaks to him again)
  const sitsDown = useCallback((dt: number, scr: string) => {
    const run = runRef.current, seat = level.hood?.people.find(q => q.id === 'dad')?.seat, pl = playRef.current; if (!run || !seat || filmRef.current) return
    const chair = acrossFrom(seat), said = scr === 'dialogue' && talkRef.current?.script.who === 'dad', on = pl.plan?.startsWith(`${AT_THE_TABLE}/`) || (!pl.plan && (atTable.current || (said && focusOf(pl)?.id === AT_THE_TABLE))), c = chairOf.current, sim = run.sim
    // (between the film and the words of it there is a frame with neither: he does not get up for that)
    offTable.current = said ? 0 : offTable.current + dt; if (offTable.current > 0.5) atTable.current = false
    if (said || !on) letGoRef.current = false; else if (letGoRef.current) return
    if (!on && !c) return
    // (only along a way that is open: spoken to with a house between them he was walked to the chair straight through it, playtest, 31.12.2026)
    if (on && c?.leg !== 'up' && (!c || Math.hypot(sim.x - c.at.x, sim.z - c.at.z) > 1) && !hears(seat)) { chairOf.current = null; return }
    if (on && c?.leg !== 'up') { const idle = said || !c || scr !== 'playing' ? 0 : c.idle + dt
      // (nothing is being said, and the stick is his: he is not held to it)
      if (idle > 5) { chairOf.current = null; letGoRef.current = true; return }
      const n = stepToChair(sim, chair, c?.leg === 'on' ? 9 : 1.45 * dt), dx = n.x - sim.x, dz = n.z - sim.z
      chairOf.current = {leg: n.there ? 'on' : 'to', x: chair.x, z: chair.z, face: n.there ? chair.face : Math.hypot(dx, dz) > 1e-4 ? Math.atan2(dx, dz) : c?.face ?? sim.heading, idle, at: {x: n.x, z: n.z}}
      sim.x = n.x; sim.z = n.z; sim.heading = chairOf.current.face; sim.vx = 0; sim.vz = 0; return }
    // up, and out beside it on the side he can stand on
    const free = (q: {x: number; z: number}) => openGround(level, q.x, q.z), sides = [1, -1].map(s => besideSeat(chair, {x: chair.x + s * Math.cos(chair.face), z: chair.z - s * Math.sin(chair.face)})), to = c!.leg === 'up' ? c! : sides.find(free) ?? sides[0]!
    const dx = to.x - sim.x, dz = to.z - sim.z, d = Math.hypot(dx, dz), n = Math.min(d, 1.3 * dt)
    if (d < 0.05) { chairOf.current = null; return }
    sim.x += dx / d * n; sim.z += dz / d * n; sim.heading = Math.atan2(dx, dz); sim.vx = 0; sim.vz = 0; chairOf.current = {leg: 'up', x: to.x, z: to.z, face: sim.heading, idle: 0, at: {x: sim.x, z: sim.z}}
  }, [level, hears])
  const finishIntro = useCallback(() => {
    // the QA stand may start at a later chapter (the director walked on without the street); a life always starts on its title card
    const p = newPlay(lifeAt(club.id, chapterAt))
    freshRun(p); go({t: 'introDone'})
    // a new life gets the stick in the open, a few steps from home (opening.ts → OPEN_SPOTS), his father on his way to him; elsewhere in front of him (stepSpot; owner,
    // 18.12.2026: "not standing oddly at an odd angle in a room"); the QA stand's later chapter starts in the street as before
    { const hp = level.hood?.home, r = runRef.current; wokeRef.current = !!hp && !!r && !chapterAt
      const gid = nextMissions(p.state)[0]?.mission.giver ?? 'dad', gv = level.hood?.people.find(q => q.id === gid) ?? level.hood?.people.find(q => q.id === 'dad')
      if (hp && r && wokeRef.current && gv) { const st = openSpot(club.id, (x, z) => openGround(level, x, z)) ?? stepSpot({door: hp.door, giver: gv, ok: (x, z) => openGround(level, x, z), inside: (x, z) => roomAt(hp, x, z) !== null}); r.sim.x = st.x; r.sim.z = st.z; r.sim.heading = st.heading; r.sim.vx = 0; r.sim.vz = 0 } }
    // a later chapter after he has moved out opens on the pavement outside his own flat, not his parents' door (rooms bible)
    { const hv = chapterAt && !tableTalk(chapterAt) ? homeVenue(p.state.flags) : null, vp = hv ? level.hood?.venues?.[hv] : null, r = runRef.current
      if (vp && r) { const out = level.hood?.city ? doorReturn(level, {door: vp.door, face: {x: 0, z: -vp.dir}}) : {x: vp.door.x, z: vp.door.z - vp.dir * 1.4}; if (openGround(level, out.x, out.z)) { r.sim.x = out.x; r.sim.z = out.z; r.sim.heading = Math.atan2(0, -vp.dir); r.sim.vx = 0; r.sim.vz = 0 } } }
    // ACT ONE (owner, 17.12.2026: "wire it, I will give notes while I play"): a new life opens as the film of his first
    // morning, in his own flat and his own street, and hands him the stick on the pavement outside his door (film.ts)
    // (one film at a time, owner 18.12.2026 "no double film": Act One waits for the shoulders and WHO YOU ARE; entryGo plays it)
    // (owner, 18.12.2026: the first minutes are played, not watched: Act One's film no longer stands between WHO YOU ARE
    // and the stick; the hook is the shoulders, cut short)
    actOneRef.current = false
    // saved only once he stands where he wakes (audit 14.12: a reload after the opening put him back in the street)
    persist()
    // the cold open: Dad's offer is in his ear the moment the chapter card closes
    feelRef.current = feelStart({club, born: club.born ?? null, name: shellRef.current.name, run: runRef.current!, sl, play: p}).feel
    // the QA stand's later chapter keeps its chapter card; a new life gets WHO YOU ARE (entry.ts): his name, the place, the people, the club
    const open = () => {
      heardRef.current = nextMissions(p.state).map(o => o.mission.id)
      if (chapterAt) { setBeats([openingBeat(p.state)]); go({t: 'story'}); return }
      const nm = shellRef.current.name || heroDefault, card = whoCard({name: nm, age: p.state.age, town: club.town ? clubShown(club.town) : null, year: plateTime(p.state.age, club.born, null, unsure).year})
      setEntry({kind: 'who', kicker: card.kicker, name: card.name, lines: card.lines, go: card.go}); go({t: 'story'})
    }
    // a new life opens on its club's film (birthFilm.ts), cut to the owner's music: no control, no clock, no result; and its last picture is the first one he plays in: no card between them
    // (reduced motion, a club with no film yet or a line too slow for it: the life opens at once, once)
    const film = chapterAt ? null : openingFilm(club.id)
    if (film && runRef.current) { playFilmRef.current?.(film, () => { if (!openingSeen.current) { open(); return } heardRef.current = nextMissions(p.state).map(o => o.mission.id); controlRef.current(false) }); return }
    open()
  }, [freshRun, go, persist, chapterAt, club, sl, level, heroDefault, dadName, w])
  const startNew = useCallback((raw: string) => { go({t: 'name', name: cleanName(raw)}) }, [go])
  useEffect(() => { if (shell.screen === 'intro' && ownOpening) finishIntro() }, [shell.screen, ownOpening, finishIntro])
  // he gets the stick, then Dad calls him by name (the first-control clock starts only when he really has it)
  const giveControl = useCallback((/** the act's title over the street: not after the opening, which has just told it */ titled: boolean) => { const r = runRef.current; if (!r) return
      const sim = r.sim; firstRef.current = {t0: performance.now(), x: sim.x, z: sim.z, moved: 0, talked: false}; hintRef.current = 'walk'; setHint({step: 'walk', text: w(touchRef.current ? 'story.entry.hint.walk.touch' : 'story.entry.hint.walk.keys')}); setCoach(false)
      // the act's title over the live street, never over another card (it was stacked on WHO YOU ARE)
      if (titled) cinemaRef.current?.push(stageCut('child', w))
      window.setTimeout(() => { cue('click'); showBanner('major', w('story.entry.call', {name: shellRef.current.name || heroDefault}), w('story.entry.call.sub')) }, (titled ? FIRST.call : FIRST.clear) * 1000)
  }, [cue, showBanner, w, heroDefault])
  controlRef.current = giveControl
  /** the entry card is answered: a new life wakes to Dad calling him by name and the first goal, taught by doing; a continued life carries on */
  const entryGo = useCallback(() => {
    const was = entry; setEntry(null); go({t: 'storyDone'})
    if (was?.kind !== 'who' || !runRef.current) return
    const control = () => controlRef.current(true)
    // ACT ONE, his first morning, follows WHO YOU ARE and never runs beside another film
    if (actOneRef.current && !filmRef.current) { actOneRef.current = false; // (his father's empty hand first, on paper: it goes down into the act's own first picture)
      const act = () => { playBridgeRef.current({id: 'act-child'}); if (filmRef.current) afterFilm.current = control; else control() }
      if (shellRef.current.screen === 'playing') playBridgeRef.current({id: 'paper-bread'}); if (filmRef.current) { afterFilm.current = act; return } act(); return }
    actOneRef.current = false; control()
  }, [entry, go, showBanner, w, heroDefault, cue])
  const entryGoRef = useRef({on: false, go: entryGo}); entryGoRef.current = {on: !!entry, go: entryGo}
  /** the one line he leaves with and comes back to (resume.ts → thoughtOf), in words */
  const thoughtText = useCallback((p: StoryPlay): string | null => { const st = p.state, did = dreamOf(st.flags), dv = did ? dreamView(did, st as DreamLife) : null
    const t = thoughtOf({flags: st.flags, doubles: doublesOf(st.flags), dream: dv ? {id: dv.id, n: dv.n, next: dv.next} : null, paper: !!morningAfter({age: st.age, done: st.done, nights, flags: st.flags}), keeps: st.keeps, giver: facingRef.current(p)?.giver ?? null})
    if (!t) return null
    const v = {...t.vars}; if (v.thing) { const th = w(v.thing); v.thing = th.charAt(0).toLowerCase() + th.slice(1) } if (v.who) v.who = whoIs(v.who); if (v.dream) v.dream = w(v.dream)
    return w(t.key, v) }, [w, nights])
  /** the wall's piece is done: kept on the wall with the life, the street reacts, and a can that ran dry before the outline is the way's soft slip */
  /** the workshop's bench: his club's own pots, its crest, and the piece he sprayed on the wall last (`Studio.tsx`) */
  const [dye, setDye] = useState(club.skin.p)
  useEffect(() => { let on = true; void clubDye(club.skin.p, club.things?.crest ?? null).then(d => { if (on) setDye(d) }); return () => { on = false } }, [club])
  // the cans are the club's real cloth, like the pots of the display (the page's own red came out orange under the street's lamps, 26.12.2026)
  const sprayPal = useMemo(() => sprayPalette([dye, club.skin.s, club.skin.t], {banYellow: yellowBanned(club.id), yellow: isYellowHex, dark: 'black', light: 'white'}), [dye, club.skin, club.id])
  const displayBench = useMemo<DisplayBench>(() => ({pots: potsOf([dye, club.skin.s, club.skin.t], {ban: h => yellowBanned(club.id) && isYellowHex(h), white: POT_WHITE, black: POT_BLACK}), club: CLUB_SPELLINGS[club.id]?.[0] ?? club.skin.name, ink: {p: dye, on: lightOf(dye) > 0.6 ? POT_BLACK : POT_WHITE}, crest: club.things?.crest ?? null,
    wall: Object.entries(play.state.flags).filter(([k, v]) => k.startsWith('spray:decal:') && typeof v === 'string' && v).map(([, v]) => String(v)).pop() ?? null}), [club, dye, play.state.flags])
  // an act that shows his cloth is handed it as it opens (displayArt.ts → rush-render/acts/matchday.ts, arena.ts)
  useEffect(() => { if (playAct && SHOWS_IT.includes(playAct)) void hangDisplay(displayBench, playRef.current.state.flags, w) }, [playAct]) // eslint-disable-line react-hooks/exhaustive-deps
  const sprayDone = useCallback((r: SprayResult, decal: string) => {
    const pl = playRef.current, id = pl.plan?.split('/')[0] ?? null
    // he left before any paint went up: nothing was done, so nothing is written, and the wall is still there for him
    if (bareWall(r, decal)) { go({t: 'sprayDone'}); cue('page'); return }
    if (id) setPlay({...pl, state: {...pl.state, flags: {...pl.state.flags, [sprayedFlag(id)]: r.grade, [decalFlag(id)]: decal, ...(id === TEEN_WALL ? {'crew:wall': true} : {})}}})
    if (r.grade === 'out' && feelRef.current.ch) feelRef.current.ch.late = true
    go({t: 'sprayDone'}); cue(r.grade === 'clean' ? 'crowd-claps' : 'objective'); window.setTimeout(persist, 0)
    showBanner('minor', hoodWord(reactionKey(r)))
  }, [go, cue, persist, showBanner, setPlay])
  /** U15: who he came with, and whether they are by him (the walk's companion first, then the one who gave the night) */
  /** the real gates read against the playable door (district/standGates.ts `doorGates`): Bloomfield's door is Gate 5, so
   *  Gate 7 on the east is the other way in from the street. Both feed the night's route lock (`enterRoute`), once a night. */
  const gates = useMemo(() => { const d = sl.level.hood?.city?.district, sp = sl.level.hood?.stand
    const g = d && hasStreet(d.club) ? doorGates(groundGates(d), d.rooms.find(r => r.id === 'ground')?.door ?? null) : {door: null, other: null}
    const o = g.other && !(sp && inStand(sp, g.other.gate.x, g.other.gate.z)) ? {stand: g.other.stand, x: g.other.gate.x, z: g.other.gate.z} : null
    return {door: g.door, extra: o} }, [sl])
  const extraGate = gates.extra
  /** the ground is shut this year (groundEra.ts: Bloomfield 2016–2018): no gate lets him in, the door's nor Gate 7 */
  const groundShut = () => !!groundEra(club.id, yearRef.current ?? level.hood?.year ?? null)?.closed
  // the end's own name, in his language, only where it carries no number (a number comes from CLUB_GATES alone)
  const endName = (k => { const t = k ? w(k) : null; return t && !/\d/.test(t) ? t : null })(endNameKey(club.id, streetYear))
  const endNameRef = useRef(endName); endNameRef.current = endName
  const companionNow = (): {who: string; near: boolean} | null => {
    const run = runRef.current, ppl = level.hood?.people ?? [], pg = pgRef.current
    const who = pg && pg.skill === 'pace' && pg.p.who !== 'child' ? 'dad' : (() => { const g = focusOf(playRef.current)?.giver; return g === 'dad' || g === 'mate' || g === 'neighbour' || g === 'kiosk' ? g : null })()
    if (!who || !run) return null
    const p = ppl.find(q => q.id === who)
    return {who, near: (!!pg && pg.skill === 'pace') || (!!p && Math.hypot(p.x - run.sim.x, p.z - run.sim.z) < 8)}
  }
  useEffect(() => { setConcLooked(false) }, [standZone])
  const standZoneRef = useRef(standZone); standZoneRef.current = standZone
  // a conversation that belongs to the stand (speech/staged.ts → STAND_TALKS) is played there on a matchday, as he stands at the
  // barrier: his mate comes up beside him for it, and goes back to his own corner when he walks out
  useEffect(() => {
    if (standZone !== 'walkway') return
    let c: Carrier | null = null
    const come = (who: string, run: HoodRun) => { if (!c && who in namesRef.current) { c = carry(who, run.level.hood?.people ?? [], run.level.standers); if (c) carryTo(c, run.sim.x + (run.sim.x > 8 ? -1.15 : 1.15), run.sim.z + 0.15) } }
    const id = window.setInterval(() => {
      const run = runRef.current, st = playRef.current.state
      if (!run || st.day !== 6 || shellRef.current.screen !== 'playing' || filmRef.current || actOpen.current || pgCarry.current) return
      // the end itself comes first (story/call.ts): the megaphone, held out to one who has earned it, or tonight's question to the one who leads
      if (!callRef.current && !pendingDone.current) { const night = liveM.current?.of ?? `w${st.week}d${st.day}`, k = endCall(st, night)
        if (k) { come('mate', run); stageRef.current?.actSoon?.('chant'); setPlay({...playRef.current, state: {...st, flags: {...st.flags, [ASKED]: night, [HERE]: true}}})
          if (k === 'tonight') callRef.current = {act: CAPO_LEAD, mission: null, asked: false, at: run.sim.t + 0.4, night}; else openDrama(k === 'megaphone' ? 'gx-end-01' : 'gx-end-02')
          return } }
      const f = workerOn ? workerTalkNow(STAND_TALKS, st, club.id) : null; if (!f) { return }
      window.clearInterval(id)
      come(f.who, run)
      openWorker(f)
    }, 1600)
    return () => { window.clearInterval(id); if (c) carryHome(c) }
  }, [standZone, workerOn, club.id, openWorker, openDrama, setPlay])
  /** the night's stand as the story and the company have it, before any gate (the waypoint and the street dressing follow it) */
  const storyStand = (): Stand => { const pl = playRef.current, comp = companionNow()
    return routeFor({age: pl.state.age, withDad: comp?.who === 'dad', withMates: comp ? comp.who === 'mate' : undefined, mission: pl.plan?.split('/')[0] ?? null, approach: pl.plan?.split('/')[1] ?? null}) }
  /** through a gate on a crowd day: the route is fixed, its beat plays, and a match cut puts him a step from the walkway
   *  (owner, 20.12.2026: activity almost constant, short walks). Never the result: only where he stands to see it. */
  const enterRoute = (gate: Stand, night: string) => {
    const pl = playRef.current, run = runRef.current, sp = level.hood?.stand
    if (!run || !sp) return
    const mission = pl.plan?.split('/')[0] ?? null
    // the story's own nights keep their stand whichever door he used; otherwise the gate he walked through decides
    const stand = standAtGate(gate, {age: pl.state.age, mission, approach: pl.plan?.split('/')[1] ?? null})
    // a night away (the archive has us as the away side): no gate of ours to name or to play (rule life-gate-numbers)
    const ground = nightGround(mission ? nights[mission] : null), away = ground !== 'home'
    const r = standRoute(club.id, stand, {endName: endNameRef.current, away: ground === 'home' ? null : ground})
    routeRef.current = {night, locked: true, called: true}; standMode.current = stand; awayAt.current = awayTonight(mission); setRouteNow(r)
    setPlay({...pl, state: {...pl.state, flags: {...pl.state.flags, ...routeFlags(stand, night, mission)}}}); window.setTimeout(persist, 0)
    // the gate beat. A scripted mission (cinema/gate.ts GATE_MISSIONS) keeps its own: played already if he came in by the
    // door, or played by the 'ground' arrival as the cut lands him inside the ground's place (the stub torn, the
    // half ticket), so the route neither plays a beat over it nor marks it played. Every other night gets its stand's gate.
    if (mission && GATE_MISSIONS.includes(mission)) cue(r.cue)
    // … and a ticket the steward tore this week is not asked for again
    else if (away || pl.state.flags[tornFlag(pl.state.week)]) cue(r.cue)
    else { const gc = gateOnRoute(club.id, stand, night, r.cue, halfTicket({choice: pl.choice, flags: pl.state.flags}))
      cinemaRef.current?.push(gateCut(gc)) }
    // the match cut: from the gate to just inside it. The turnstile, the stairs and the mouth are his own to walk (owner, 25.12.2026)
    const at = gateLanding(sp); run.sim.x = at.x; run.sim.z = at.z; run.sim.heading = at.heading; run.sim.vx = 0; run.sim.vz = 0
  }
  /** an act played in the street has its own entry and exit film (acts3d/film.ts): the family's cut would be a second one (rule life-direction-craft) */
  /** how deep in the way he was a step ago: the turnstile's bar is heard as he crosses it */ const wayAt = useRef(-9), rose = useRef(-99)
  const inWorldRef = useRef(false); inWorldRef.current = !!world
  /** an act is over: what it left lands on the life (its flags, the grade, a keep when it makes one); the street goes on */
  const actDone = useCallback((r: ActResult) => {
    turnStays.current = null // (the turn it opened out of is over)
    const act = cinemaAct.current
    if (cinemaAct.current) { if (!inWorldRef.current) cinemaRef.current?.push(actCut(cinemaAct.current, 'out')); cinemaAct.current = null }
    // (played or left, it is behind him: a page closed from here on asks nothing again)
    // (the cloth he has painted still has to go up: that question is not behind him yet)
    const half = !!drawnRef.current?.then && act === CLOTH_ROLL, pl = {...playRef.current, state: {...playRef.current.state, flags: Object.fromEntries(Object.entries(playRef.current.state.flags).filter(([k]) => half || (k !== OWED_TURN && k !== OWED_ULTRA)))}}, id = pl.plan?.split('/')[0] ?? actMission.current
    // the cloth is painted: it is carried to where it goes up (story/display.ts), and only that one is the mission's
    { const dp = drawnRef.current
      if (dp?.then && act === CLOTH_ROLL) { setPlay({...pl, state: {...pl.state, flags: {...pl.state.flags, ...r.flags}}}); setDisp({act: dp.then, made: dp.made}); setAct(dp.then); window.setTimeout(persist, 0); return }
      if (dp) { setDisp(null); if (dp.made && (r.tier ?? r.grade) !== 'missed') setShareUp(true) } }
    setAct(null)
    // the flare: in, and his mate remembers it; found, and the match goes on without him (MISSED IT, story/miss.ts)
    if (FLARE_DONE in r.flags) {
      const out = r.flags[FLARE_DONE] === 'caught' && !!id && missRef.current?.mission === id
      setPlay({...pl, state: applyEffects({...pl.state, flags: {...pl.state.flags, ...r.flags, ...(out ? {[FLARE_OUT]: id!} : {})}}, out ? [] : [{bond: 'mate', n: 1}, ...standingFor({act: 'gate-flare', place: 'ground', tier: 'clean', flags: pl.state.flags})]).state})
      cue(out ? 'close' : 'keep'); window.setTimeout(persist, 0)
      if (out) { holdRef.current = null; setMatchMin(null); pendingDone.current = true; window.setTimeout(() => afterwardRef.current(), 0) } else showBanner('minor', w('hood.flare.after'))
      return
    }
    // the game to two (courtGame.ts): the score is said, and the children who saw his first win remember it
    if (twoRef.current) { twoRef.current = false
      const o = courtEnd(r.flags, pl.state)
      setPlay({...pl, state: o.state}); cue(o.won ? 'keep' : 'close'); showBanner(o.key === 'left' ? 'minor' : 'major', hoodWord(`hood.court.${o.key}`, {us: String(o.us), them: String(o.them)}), o.sub ? hoodWord(`hood.court.${o.sub}`) : undefined); window.setTimeout(persist, 0)
      if (pendingDone.current) window.setTimeout(() => afterwardRef.current(), 0)
      return }
    // hands and people (wave 4): the men he won are in the album, his doubles are fewer, and an old dog has a home
    const settled = (flags: typeof pl.state.flags, age: number, week: number): typeof pl.state.flags => {
      if (act === SWAP_WALL) { const o = swapSettle({won: Number(r.flags['act:swap:won'] ?? 0), gave: Number(r.flags['act:swap:gave'] ?? 0), have: cardsRef.current, theirs: swapDeck.theirs, doubles: doublesOf(flags)}); for (const c of swapDeck.theirs) if (o.got.includes(c.id)) paste(c); return {...flags, [SWAP_FLAG]: swapKey(week), [DOUBLES_FLAG]: o.doubles, ...(o.got.length ? {'crew:day:trade': true} : {})} }
      return act === SHELTER_SHIFT && r.flags['shelter:max'] ? bringMax(flags, age, week) : flags }
    // the end's big nights (story/ultras.ts): what he brought is on the stand from now on, and the one who asked remembers
    { const u = ultraRef.current; ultraRef.current = null
      if (u) { const o = ultraDone({job: u.job, tier: r.tier ?? (r.grade === 'clean' ? 'clean' : 'scrappy'), state: pl.state, pay: Number(r.flags['act:stall:pay'] ?? 0), half: !('script:two-minutes:end' in r.flags)}), st = applyEffects(pl.state, o.fx).state
        setPlay({...pl, state: {...st, flags: settled({...st.flags, ...r.flags}, st.age, st.week)}}); showBanner('minor', w(o.key), undefined, undefined, shownOnce(o.key)); cue(r.grade === 'clean' ? 'keep' : 'close'); window.setTimeout(persist, 0)
        if (pendingDone.current) window.setTimeout(() => afterwardRef.current(), 0)
        return } }
    // the end's own night (story/call.ts): the one who leads it, asked at the barrier; the night keeps how he led (terrace.ts)
    const stNow = pl.state, led = (act === 'terrace-echo' || act === CAPO_LEAD) && (tonightRef.current || !!dramaActRef.current?.id.startsWith('gx-end')), tierNow = r.tier ?? (r.grade === 'clean' ? 'clean' : 'scrappy')
    const ledFlags = led && tierNow !== 'missed' ? terraceFlags({done: tierNow === 'clean' ? 'full' : 'partial'}, liveM.current?.of ?? `w${stNow.week}d${stNow.day}`) : {}
    if (tonightRef.current) { tonightRef.current = false
      const st = applyEffects(stNow, tierNow === 'clean' ? [{bond: 'mate', n: 1}, {rep: 1}] : []).state
      setPlay({...pl, state: {...st, flags: {...st.flags, ...ledFlags}}}); showBanner('minor', w(`story.call.lead.${tierNow}`), undefined, undefined, shownOnce(`story.call.lead.${tierNow}`)); cue(tierNow === 'clean' ? 'keep' : 'close'); window.setTimeout(persist, 0)
      if (pendingDone.current) window.setTimeout(() => afterwardRef.current(), 0)
      return }
    // an act inside a drama: its tier stays with the person who gave it, and the line that says how it went (story/drama)
    { const da = dramaActRef.current, d = da ? dramaById(da.id) : null
      if (da) { dramaActRef.current = null
        if (d) { const tier = r.tier ?? (r.grade === 'clean' ? 'clean' : 'scrappy'), o = dramaActDone(d, da.choice, tier, pl.state)
          const st = applyEffects(pl.state, o.fx).state, crew = Object.fromEntries(Object.entries(r.flags).filter(([k]) => k.startsWith('crew:')))
          setPlay({...pl, state: {...st, flags: {...st.flags, ...crew, ...ledFlags}}}); if (o.key) showBanner('minor', w(o.key), undefined, undefined, shownOnce(o.key)) }
        cue(r.grade === 'clean' ? 'keep' : 'close'); window.setTimeout(persist, 0); return } }
    // a replayed act writes under the mission that opened it; the scene that owns the act keeps its keys (act-owner.ts)
    const m = id ? missionById(id) : null, tier = r.tier ?? (r.grade === 'clean' ? 'clean' : 'scrappy')
    // how it went matters to the one who asked: a clean one is a step closer to them, and they say what they make of it
    if (id) setPlay({...pl, state: applyEffects(pl.state, [...missionActEffects(id, r), ...standingFor({act: act!, place: m?.place ?? null, tier, flags: pl.state.flags}),
      // A shared task earns trust once per skill in this life. Never change the authored fork or the act tier.
      ...(m && Object.keys(r.flags).some(key => key.startsWith('crew:') && !pl.state.flags[key]) ? [{bond: m.giver, n: 1}] : []), ...(m && tier === 'clean' ? [{bond: m.giver, n: 1}] : [])]).state})
    cue(r.grade === 'clean' ? 'keep' : 'close'); window.setTimeout(persist, 0)
    if (m) { let h = 0; for (const c of m.id) h = (h * 31 + c.charCodeAt(0)) >>> 0
      showBanner('minor', w(`story.act.react.${tier}.${h % 3}`, {who: HIS_MATCH.includes(m.id) ? speakerRef.current(byOf(m)) : namesRef.current[m.giver] ?? hoodWord(`hood.who.${m.giver}`)})) }
    // the game at the end of an errand: whoever it was with says the chapter's last line now
    { const c = closingOwed(playRef.current.plan, playRef.current.state), p1 = playRef.current
      if (c && act === c.act) { setPlay({...p1, state: {...p1.state, flags: {...p1.state.flags, [closeFlag(c.mission)]: 'said'}}}); window.setTimeout(persist, 0)
        // (a paused street or a locked phone: the line waits for him, it is never lost)
        const say = (): void => { if (playRef.current.plan !== p1.plan) return; if (shellRef.current.screen === 'playing') openTalkRef.current(m?.giver ?? 'dad', c.line); else window.setTimeout(say, 600) }
        window.setTimeout(say, 700); return } }
    if (pendingDone.current) window.setTimeout(() => afterwardRef.current(), 0)
    // a turn that waited for this game is put to him now (story/play.ts → wantsComplication)
    else if (m?.turnAfterGame) { intoHouseRef.current(m); window.setTimeout(() => afterwardRef.current(), 900) }
  }, [setPlay, cue, persist, showBanner, w])
  /** MISSED IT → Try again: the life exactly as it stood before the decision (no film again, no second ticket or keep), and the offer again */
  const missRetry = useCallback(() => {
    const snap = missRef.current, m = snap ? missionById(snap.mission) : null, hint = missFail?.hint ?? null
    setMissFail(null); missLand.current = null; if (snap) gateRef.current.delete(snap.mission)
    if (snap) loadSave(snap.at)
    go({t: 'missedDone'}); window.setTimeout(persist, 0)
    if (hint) showBanner('minor', w(hint))
    if (m) window.setTimeout(() => { if (shellRef.current.screen === 'playing') { const pl = playRef.current, by = bringerOf(pl, hereNow, m), r = runRef.current, c = by && by !== m.giver && r ? setOff(r, by) : null
      // (his own person walks over with it again: nobody else is filmed saying it)
      if (c && by) { comesRef.current = c; errandRef.current = {t: bringTalk(pl, m, by), plan: pl.plan}; cameRef.current.add(m.id) } else openScript(by && by !== m.giver ? bringTalk(pl, m, by) : storyTalk(pl, m.giver)) } }, 350)
  }, [missFail, loadSave, go, persist, showBanner, w, openScript, hereNow])
  /** MISSED IT → Carry on with what happened: where he was is kept as the way he lived it, and the ending goes on in order */
  const missCarry = useCallback(() => {
    const land = missLand.current
    setMissFail(null); missLand.current = null
    go({t: 'missedDone'})
    showBanner('minor', w('hood.miss.carried'))
    land?.(true)
  }, [go, showBanner, w])
  // a chapter that opens without a card of its own is entered for a reason he hears: a voice, a note, the phone, the paper (entry.ts)
  useEffect(() => {
    if (play.plan || !heardRef.current || shellRef.current.screen !== 'playing') return
    const now = nextMissions(play.state).map(o => o.mission.id), fresh = newlyOpen(heardRef.current, now).filter(id => id !== shownCard.current)
    heardRef.current = now
    // (with a night between them, the morning itself leads into it: `playTurn`)
    const k = fresh.length && !(clockAt === undefined && turnWant()) ? bridgeKey(fresh[0]!) : null
    if (k) leadSaid.current.add(fresh[0]!)
    if (k) window.setTimeout(() => showBanner('minor', w(`story.entry.how.${BRIDGE_HOW[fresh[0]!]}`), w(k), 6500, shownOnce(k, `story.entry.how.${BRIDGE_HOW[fresh[0]!]}`)), 1200)
  }, [play.state, play.plan, showBanner, w])
  // his room, as it is at this age: his name, the photograph, the club's things, the stubs he kept (room.ts)
  useEffect(() => {
    if (!ready) return
    const st = play.state, nights = stubNights(st.done, missionById)
    stageRef.current?.setRoom?.(roomDress(st, {name: shell.name || heroDefault, wearing: hasThing(st, 'scarf') && wearRef.current, nights}))
  }, [ready, play.state, shell.name, heroDefault])
  /** he goes back in with no card between: the page was opened anew under him, or he was here a short while ago */
  const straight = useRef(false)
  const doContinue = useCallback((quick?: unknown) => {
    const s = readSave(storeRef.current, club.id)
    if (!s) return
    loadSave(s); go({t: 'continue', name: s.name})
    heardRef.current = nextMissions(playRef.current.state).map(o => o.mission.id)
    // he comes back to the last chapters he lived and the thing or person waiting (resume.ts), before any list: PREVIOUSLY (entry.ts)
    const text = thoughtText(playRef.current), back = quick === true || straight.current || Date.now() - (s.at ?? 0) < AWAY_MS, spot = takeSpot(storeRef.current, club.id, spotSign()), prev = back || spot ? null : previously(playRef.current.state, missionById) // (after a crash, or soon after he left, he goes straight back, no card between)
    straight.current = false
    // what was open over the street when he stopped is open again: the cards he had not read, or the talk he was in (spot.ts)
    if (spot && 'beats' in spot) { setBeats(spot.beats); go({t: 'story'}) }
    else if (spot) { sayRef.current = spot.say; setTalk(spot.talk); go({t: 'talk'}) }
    else if (prev) { setEntry({kind: 'previously', kicker: prev.kicker, name: s.name || null, lines: [...prev.lines, {key: 'story.entry.prev.now', vars: {age: String(prev.age)}}], thought: text, go: 'story.entry.prev.go'}); go({t: 'story'}) }
    else if (text) {
      window.clearTimeout(timers.current.voice); setVoice({id: ++bannerId.current, text}); timers.current.voice = window.setTimeout(() => setVoice(null), OPEN.voiceMs)
    }
  }, [club.id, loadSave, go, w, spotSign])
  /** the page is opened anew with an empty memory and goes straight back to this very moment (a new picture quality, a newer version) */
  const leaving = useRef(false)
  freshPage.current = () => {
    if (leaving.current) return true
    if (rehearsal || start === 'play' || !builtOnce.current || !runRef.current || !onHide(shellRef.current.screen).save) return false
    try { if (!persist(true)) return false } catch { return false }
    leaving.current = true; setRebuilding(true); noteBack(sessionOf(), club.id, 'same'); window.location.reload(); return true
  }
  /** the way back after a crash: into the street that is ready behind the page, or the page opened anew with an empty memory */
  const comeBack = useCallback(() => {
    goingRef.current = true; setGoingBack(true)
    if (sorryRef.current === 'died') { if (shellRef.current.screen !== 'title') return; setSorry(null); goingRef.current = false; setGoingBack(false); doContinue(true); return }
    try { persist(true) } catch { /* the last save stands */ }
    noteBack(sessionOf(), club.id); window.location.reload()
  }, [club.id, doContinue, persist, setSorry])
  const changeSettings = useCallback((next: HoodSettings) => { const s = chose(storeRef.current, settings, next); if (next.quality !== settings.quality && next.quality === 'high') forgetGpuHurt(); setSettings(s); writeSettings(storeRef.current, s) }, [settings])
  const changeHud = useCallback((p: HudPrefs) => { setHudPrefs(p); hudPrefsRef.current = p; writeHud(storeRef.current, p); hud.acts.current?.style.setProperty('--lg-scrim', scrimPct(scrimNow(clockRef.current, p.glass, underRef.current))) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* start: storage, preferences, the first screen */
  useEffect(() => {
    const memory=new Map<string,string>()
    storeRef.current = rehearsal ? {getItem:k=>memory.get(k)??null,setItem:(k,v)=>{memory.set(k,v)},removeItem:k=>{memory.delete(k)}} : browserStore()
    // the real preferences, and the picture's quality and motion from them, in one batch: the picture effect below builds
    // only once `prefsOn` is set, so it is built once, with these (bootPrefs.ts)
    { const p = bootPrefs({store: storeRef.current, media: q => window.matchMedia(q).matches})
      // a page the phone killed under this picture opens one rung lighter (spare.ts), before anything is built
      const on = openOn(storeRef.current, p.settings, p.coarse, tabRef.current = tabName(sessionOf())); p.settings = on.settings
      // (the page before this one was killed: what it was doing goes to the owner's desk, then this opening's box begins)
      const dev = {ua: navigator.userAgent, dpr: devicePixelRatio, viewport: [innerWidth, innerHeight] as [number, number]}
      if (on.died && owner && !rehearsal) sendBox(boxReport(club.id, `page killed on ${on.died}`, readBox(storeRef.current), dev))
      boxRef.current = openBox(storeRef.current)
      boxRef.current.step('open', {build, rung: on.spare ? 'spare' : p.settings.quality}) // which version fell, not only where
      failRef.current = e => { const why = failWhy(e); boxRef.current?.step('fail', {why}); if (owner && !rehearsal) sendBox(boxReport(club.id, 'the picture failed', readBox(storeRef.current), dev)) }
      if (on.spare) noteGpuHurt()
      // the page was killed while he played, or he pressed the way back on the page before this one
      if (!rehearsal && start !== 'play' && launchChoice?.go !== 'new' && readSave(storeRef.current, club.id)) { const why = backWhy(sessionOf()), back = takeBack(sessionOf(), club.id), pressed = back && why !== 'same'; if (back && !pressed) straight.current = true; if (pressed || (on.died && (!launchChoice || launchChoice.crashed))) { goingRef.current = pressed; setGoingBack(pressed); setSorry('died') } }
      if (on.raised && !on.lowered) writeSettings(storeRef.current, on.settings)
      if (on.lowered) { writeSettings(storeRef.current, on.settings); loweredRef.current = true }
      setSettings(p.settings); setTouch(p.coarse); setCoarse(p.coarse); setOsReduced(p.osReduced)
      setQualityEff(pickQuality({gpuDown: false, saved: p.settings.quality, asked: quality, coarse: p.coarse, district: !!district}))
      setReducedStage(reduced || p.settings.reduced || p.osReduced); setPrefsOn(true) }
    { const hp = readHud(storeRef.current); setHudPrefs(hp); hudPrefsRef.current = hp }
    let live = true
    loadFlow().then(m => { if (live) setFlow(m) }).catch(() => undefined)
    let mq: MediaQueryList | null = null
    const f = () => setOsReduced(!!mq?.matches)
    try { mq = window.matchMedia('(prefers-reduced-motion: reduce)'); f(); mq.addEventListener('change', f) } catch { /* nothing */ }
    return () => { live = false; try { mq?.removeEventListener('change', f) } catch { /* nothing */ } }
  }, [])
  useEffect(() => { camRef.current = cam }, [cam])
  // through his eyes on a computer the mouse is the look (no button held): the pointer is the game's while he walks, and Escape gives it back
  const screenNow = shell.screen
  useEffect(() => {
    const c = canvasRef.current; if (cam !== 'eyes' || screenNow !== 'playing' || !c || typeof c.requestPointerLock !== 'function' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const take = () => { try { void Promise.resolve(c.requestPointerLock()).catch(() => undefined) } catch { /* the page may not have it: a drag still looks */ } }
    const held = () => document.pointerLockElement === c
    const move = (e: MouseEvent) => { if (held() && eyesLive.current) stageRef.current?.look(-e.movementX * 0.0023, -e.movementY * 0.0023) }
    const press = (e: MouseEvent) => { if (held()) { if (e.button === 0) act.current = true } else if ((e.target as HTMLElement | null)?.closest('[data-life="hood-look"]')) take() }
    take(); document.addEventListener('mousemove', move); document.addEventListener('mousedown', press)
    return () => { document.removeEventListener('mousemove', move); document.removeEventListener('mousedown', press); if (held()) document.exitPointerLock() }
  }, [cam, screenNow])
  useEffect(() => { sprintRef.current = sprintOn }, [sprintOn])
  useEffect(() => { waypointRef.current = waypoint; wayLabelRef.current = waypoint ? w(`hood.place.${waypoint}`) : '' }, [waypoint, w])
  useEffect(() => { wearRef.current = wear }, [wear])
  useEffect(() => {
    if (!ready || shellRef.current.screen !== 'boot') return
    const s = readSave(storeRef.current, club.id)
    setSavedName(s?.name ?? '')
    if (sorryRef.current === 'died' && s) { go({t: 'booted', hasSave: true, play: false, name: s.name ?? ''}); setSavedName(s.name ?? ''); return }
    go({t: 'booted', hasSave: !!s, play: start === 'play', name: s?.name ?? ''})
    // the LIFE entry (/life, components/life/entry): a club, a name and Continue or New chosen there are carried out here, once
    if (start !== 'play' && launchChoice) window.setTimeout(() => {
      if (launchChoice.go === 'continue') {
        if (s) doContinue()
        else window.location.replace('/life')
      } else { go({t: 'new'}); startNew(launchChoice.name ?? '') }
    }, 0)
    // the QA stand goes straight to the street: a fresh life there, on its first card
    if (start === 'play') { const p = newPlay(lifeAt(club.id, chapterAt)); freshRun(p)
      if(rehearsal){
        const r=runRef.current!,m=offersOf(p.state).find(o=>o.mission.id===rehearsal)?.mission
        const at=r.level.hood?.places.find(a=>a.id===m?.place)
        if(at){r.sim.x=at.x;r.sim.z=at.z}
      } else { // the first picture is the game's own: on the pavement, his father before him (opening.ts)
        const r = runRef.current!, home = r.level.hood?.home, dad = r.level.hood?.people.find(q => q.id === 'dad')
        if (home && dad && !chapterAt) { const st = stepSpot({door: home.door, giver: dad, ok: (x, z) => openGround(r.level, x, z), inside: (x, z) => roomAt(home, x, z) !== null}); r.sim.x = st.x; r.sim.z = st.z; r.sim.heading = st.heading } }
      feelRef.current = feelStart({club, born: club.born ?? null, name: shellRef.current.name, run: runRef.current!, sl, play: p}).feel; if(!rehearsal){setBeats([openingBeat(p.state)]); go({t: 'story'})} }
  }, [ready, club, go, start, chapterAt, freshRun, sl, doContinue, startNew, launchChoice])
  // he pressed the way back before the street was there: it goes the moment it is
  useEffect(() => { if (shell.screen === 'title' && sorry === 'died' && goingRef.current) comeBack() }, [shell.screen, sorry, comeBack])
  // the moments explained the first time (firstUse.ts): a choice that stays, a shop, a missed moment, the map, the cupboard, the notebook
  // (a line belongs to the screen it explains: it goes with it, before the next one speaks)
  useEffect(() => { setFirstLine(null) }, [shell.screen])
  useEffect(() => { if (shell.screen !== 'bag') return; const take = () => setMePhoto(stageRef.current?.heroPhoto() ?? null); take(); const t = window.setTimeout(take, 420); return () => window.clearTimeout(t) }, [shell.screen, wear])
  useEffect(() => { if (sceneNow) firstTell('scene') }, [sceneNow, firstTell])
  useEffect(() => { if (shopNow) firstTell('shop') }, [shopNow?.shop, firstTell]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const sc = shell.screen; if (sc === 'missed' || sc === 'map' || sc === 'cupboard' || sc === 'notebook') firstTell(sc === 'missed' ? 'miss' : sc) }, [shell.screen, firstTell])
  // a computer whose browser draws without its card is told where the switch is, once a life open: nothing here can make up for it
  const softSaid = useRef(false)
  useEffect(() => { if (shell.screen !== 'playing' || softSaid.current || handheld() || deskCard() !== 'soft') return; softSaid.current = true; showBanner('minor', w('hood.gl.soft'), undefined, 9000) }, [shell.screen, showBanner, w])
  // the opening is lighter than he asked for (spare.ts): said once, when there is a screen to say it on
  useEffect(() => { if (loweredRef.current && (shell.screen === 'playing' || shell.screen === 'title')) { loweredRef.current = false; showBanner('minor', w('hood.gl.lighter')) } }, [shell.screen, showBanner, w])
  useEffect(() => { if (shell.screen !== 'boot') { const t = window.setTimeout(() => setBootGone(true), 900); return () => window.clearTimeout(t) } }, [shell.screen])
  useEffect(() => () => { window.clearTimeout(timers.current.banner); window.clearTimeout(timers.current.place) }, [])
  useEffect(() => { if (probe) { const win = window as unknown as {__hood?: unknown; __hoodShell?: unknown}; win.__hood = runRef.current; (win as unknown as {__hoodFilmT?: (t?: number) => string | null}).__hoodFilmT = (t?: number) => { const fm = filmRef.current; if (!fm) return null; if (t === undefined) return `${fm.id} ${fm.t.toFixed(2)}`; fm.t = t; return fm.id }; (win as unknown as {__hoodFrame?: (t: number) => Promise<string | null>}).__hoodFrame = (t: number) => new Promise(res => { const fm = filmRef.current; if (!fm) { res(null); return } fm.t = t; (globalThis as {__lifePin?: boolean}).__lifePin = true
          // the street's own loop draws this frame first (it asked for it earlier), then the picture is read in that same frame
          requestAnimationFrame(() => { const cs = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]; try { res(cs ? cs.toDataURL('image/jpeg', 0.92) : null) } catch { res(null) } }) }); (win as unknown as {__hoodSay?: unknown}).__hoodSay = (q: {conv?: string; branch?: number; who?: PersonId; key?: string; comp?: string; offer?: boolean}) => {
          // the stand's own way to a conversation (scripts/qa/life-frames.mjs): the game's openers, nothing drawn differently
          if (q.conv) openWorker({conv: q.conv, branch: q.branch ?? 0}); else if (q.comp) { const m = missionById(q.comp); if (m) putTurn(m) } else if (q.who && q.offer) openScript(storyTalk(playRef.current, q.who)); else if (q.who) openTalk(q.who, q.key ?? '') }; win.__hoodShell = {go, /** a pane goes near him (QA) */ smash: () => stageRef.current?.smash?.() ?? null, /** where a body may stand (the playtest) */ open: (x: number, z: number) => openGround(level, x, z), /** use a thing in a room by its id (the playtest) */ venue: (id: string) => { operateVenueThing({id, object: ''} as VenueSpot); return true }, /** the stand he is filmed from on tonight's matchday */ stand: (s: Stand) => { const st = playRef.current.state; standMode.current = s; routeRef.current = {night: `w${st.week}d${st.day}`, locked: true, called: true} }, amb: () => ambRef.current, street: () => ({ctx: streetNow(), log: brainLog.current, mem: brainRef.current}), beat: (b: Beat) => { setBeats([b]); go({t: 'story'}) }, after: (mission: string) => { setBeats([{k: 'aftermath', mission, night: nights[mission] ?? null, delta: {bonds: [], money: 0, rep: 0, kept: []}, approach: ''}]); go({t: 'story'}) }, nights: () => nights, state: () => playRef.current.state, film: (id: FilmId, from?: number) => { if (!isBridge(id)) return playFilm(id, null); const a = playRef.current.state.age; playBridge({id, ages: paperOfFilm(id) ? {from: from ?? Math.max(6, a - 1), to: a} : undefined}) }, bridges: () => bridgeQ.current, patch: (st: Partial<StoryPlay['state']>) => setPlay({...playRef.current, state: {...playRef.current.state, ...st}}), get screen() { return shellRef.current.screen }, /** who brings what is in front of him, who is on the way, and how long he has had to himself (rule life-they-come-themselves) */ get coming() { const c = comesRef.current; return {by: bringer(), focus: focusOf(playRef.current)?.id ?? null, plan: playRef.current.plan, idle: idleRef.current, came: [...cameRef.current], noWay: noWayRef.current, on: c && {who: c.who, leg: c.leg, t: c.t, stuck: c.stuck, x: c.x, z: c.z}} }, /** the stand waits for nobody: whoever has something for him sets off now */ callOver: () => { comesRef.current = null; errandRef.current = null; cameRef.current.clear(); sentRef.current = true }, openTalk, /** the stand forces the open way to slip and lands it (MISSED IT is proved on the real path) */ slip: () => { if (feelRef.current.ch) feelRef.current.ch.late = true; pendingDone.current = true; afterward() }, miss: () => missRef.current, get story() { return playRef.current }, get giver() { return focusOf(playRef.current)?.giver ?? null }, nextBeat, get opened() { return lastOpen.current }, get warm() { return warmRep.current }, /** the QA stand plays the cinema layer's cuts (rule life-cinema-layer) */ cinema: () => cinemaRef.current, /** the stand opens an act (ActCard) on the real card */ act: (id: ActId, v?: string) => { qaV.current = v; setAct(id) }, /** one of the end's big nights, as its question opens it (story/ultras.ts) */ ultra: (j: UltraJob, v?: string) => { qaV.current = undefined; ultraRef.current = {job: j, v: v ?? ULTRAS[j].v}; setAct(ULTRAS[j].act) }, /** the call put to him now (story/call.ts): under a mission, or by the end to its leader */ call: (act: ActId, mission: string | null) => { callRef.current = {act, mission, asked: false, at: 0} }, /** the stand opens a shop, and U09 over its heritage case */ shop: (id: ShopId, m: ShopMode) => openShop(id, m), photo: (i: number) => openPhoto(i), get archive() { return archiveRef.current }, /** the stand stages a thing coming in (reveal.ts) */ reveal: (id: RevealId) => comesInRef.current(id), /** the stand sets the stickers he holds */ cards: (ids: string[]) => { cardsRef.current = ids; setCards(ids) }, /** the playtest bot reads where the picture looks and the arrow's next corner (it never moves him) */ nav: () => ({yaw: stageRef.current?.viewYaw() ?? null, way: wayRef.current, arena: !!arenaRef.current, glass: pgRef.current?.skill ?? null, film: filmRef.current?.id ?? null}), guide: () => guideRef.current, /** the playtest drives the real sim for `sec` seconds of game time (headless frames are too slow to wait on) */ step: (sec: number, inp?: Partial<Input>) => { const r = runRef.current; if (!r) return []; const ev: unknown[] = []; for (let k = 0; k < Math.round(sec / STEP); k++) ev.push(...stepHood(r, {...IDLE, ...inp})); return ev.length }} } }, [probe, go, openTalk, openWorker, openScript, nextBeat, playFilm, playBridge, afterward])

  /* the picture */
  useEffect(() => {
    let alive = true
    const canvas = canvasRef.current
    if (!canvas || !prefsOn) return
    // the people are real skinned humans: the boy and his father are fetched before the picture is built (the rest arrive
    // behind them); a kit that cannot be had leaves the code-built figures, and nothing waits on a file for ever
    setBootK(0.05)
    // a rebuild of a street already drawn (a quality change): the loading card comes back over it until the new one is warm
    if (builtOnce.current) setRebuilding(true)
    builtOnce.current = true
    // the mark that says "this picture is up and seen" (spare.ts): taken away when the page is hidden or left, so one still
    // there at the next opening means the phone killed the page under it
    const rung: Rung = qualityEff === 'high' ? 'high' : gpuHurt() ? 'spare' : 'lite'
    const tab = tabRef.current, seen = () => markUp(storeRef.current, document.hidden ? null : rung, tab), left = () => markUp(storeRef.current, null, tab)
    const shown = () => { if (!document.hidden) shownAt.current = performance.now(); seen() }
    const box = (s: string, n?: Record<string, unknown>) => boxRef.current?.step(s, n)
    box('picture', {rung, ...(handheld() ? {} : {gpu: cardName()}), city: !!level.hood?.city, build: build || undefined})
    const held = () => { const s = stageRef.current?.stats(); return {screen: shellRef.current.screen, film: filmRef.current?.id ?? null, phase: s?.phase, stood: s?.stood, programs: s?.programs, textures: s?.textures, mb: s?.card?.mb, less: s?.card?.less, geometries: s?.geometries, calls: s?.calls, tris: s?.triangles, canvas: [...document.querySelectorAll('canvas')].map(c => `${c.width}x${c.height}`).slice(0, 6), video: document.querySelectorAll('video').length, img: document.images.length} }
    let ran = 0
    const howItRan = () => {
      if (!owner || rehearsal || !build || shellRef.current.screen !== 'playing' || (++ran !== RAN_BEATS && ran !== RAN_BEATS * 5)) return
      // (once after a minute and once after a longer play: what stands still shows only by then)
      const mark = ran > RAN_BEATS ? ranKey + '.long' : ranKey
      try { if (storeRef.current?.getItem(mark) === build) return; storeRef.current?.setItem(mark, build) } catch { return }
      if (owner && !rehearsal) sendBox(ranReport(club.id, build, {...stageRef.current?.stats(), ...(handheld() ? {} : {gpu: cardName()})}, {ua: navigator.userAgent, dpr: devicePixelRatio, viewport: [innerWidth, innerHeight]}))
    }
    // a street that is still not open after a minute says so by itself: a computer that never opened left no trace, because a page
    // the player closes is not a page that was killed (29.12.2026)
    setStuck(false); const wayOut = window.setTimeout(() => { if (alive && !document.hidden) setStuck(true) }, STUCK_MS)
    const slow = window.setTimeout(() => { if (alive && !document.hidden && !warmRep.current) { box('still opening', held()); if (owner && !rehearsal) sendBox(boxReport(club.id, 'still opening after a minute', readBox(storeRef.current), {ua: navigator.userAgent, dpr: devicePixelRatio, viewport: [innerWidth, innerHeight]})) } }, 60_000)
    seen(); const beat = window.setInterval(() => { if (!document.hidden) { seen(); howItRan(); try { boxRef.current?.beat('beat', held()) } catch { /* the next one */ } } }, BEAT_MS)
    document.addEventListener('visibilitychange', shown); window.addEventListener('pagehide', left); window.addEventListener('pageshow', shown)
    // the age he will open at: a save about to be continued is read now, before any body is asked for (it is restored after ready)
    const sv = readSave(storeRef.current, club.id), openAge = bootAge({saved: sv?.story?.state.age, fresh: !sv || launchChoice?.go === 'new', now: ageNow.current })
    setLeftAge(sv && launchChoice?.go !== 'new' ? sv.story?.state.age ?? null : null)
    const again = {told: (n: number, e: unknown) => box('asked again', {n, why: failWhy(e).slice(0, 160)}), still: () => alive}
    const humans = people === 'classic' ? Promise.resolve(false) : fetched(() => import('@/lib/life/rush-render/human/kit'), again).then(k => k.preloadHumans(lightStreet(qualityEff), heroBody(openAge).cast)).catch(() => false).then(ok => { if (alive) setBootK(k => Math.max(k, 0.35)); return ok })
    // (his own dressed body is read before the street is built, not after everything that stands in it: human/heroLook.ts)
    const himself = people === 'classic' || !level.hood ? Promise.resolve() : Promise.race([humans.then(async ok => { if (!ok) return; const [k, l] = await Promise.all([import('@/lib/life/rush-render/human/kit'), import('@/lib/life/rush-render/human/heroLook')]), row = l.heroRow(await k.lookIndex(), {club: spec.skin, year: level.hood?.year ?? null, age: openAge}); if (row) await k.loadLook(row, true) }).catch(() => undefined), new Promise<void>(r => window.setTimeout(r, HIMSELF_MS))])
    Promise.all([fetched(() => import('@/lib/life/rush-render/stage'), again).then(m => { if (alive) setBootK(k => Math.max(k, 0.2)); return m }), humans, facesReady(), himself]).then(async ([{createStage}, ok]) => {
      if (!alive) return
      box('people', {ok}); setBootK(0.4)
      // Let the browser paint the loading status before synchronous scene assembly.
      if (level.hood?.city && !document.hidden) {
        await new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)))
        if (!alive) return
      }
      try { const mk = (q: Quality) => createStage({heroAge: openAge, onSlow: () => { box('slow card'); freshPage.current() }, standView:()=>awayAt.current&&RIVALS[awayAt.current].club!==club.id?'ultras':standMode.current, awayAt:()=>awayAt.current, broughtTo: () => broughtTo(playRef.current.state.flags), terraceCalendar: () => yearRef.current ?? level.hood?.year ?? 1990, terraceCue: () => terraceCue.current, canvas, level, spec, skin: club.skin, quality: q, reduced: reducedStage, gateLabel: club.skin.strings.gate ?? club.skin.strings.ground ?? '', people: ok ? 'human' : 'classic'}); let st: Stage; try { st = mk(qualityEff) } catch (e) { failRef.current?.(e); if (qualityEff === 'lite') throw e; if (probe) console.error('life:stage high', e); try { canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext() } catch { /* already gone */ } noteGpuHurt(); if (alive) setGpuDown(true); return /* the light street is built on a fresh canvas (the key below), never on this one's spent context */ } stageRef.current = st; st.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight); setBootK(0.55)
        // every texture uploaded and every program built behind the boot card, so nothing compiles while he walks
        const t0 = performance.now(); box('built')
        // (the QA stand's `nowarm=1` keeps the old way, to measure against)
        if (probe && new URLSearchParams(window.location.search).get('nowarm') === '1') { warmRep.current = {textures: 0, programs: 0, ms: 0, boot: Math.round(performance.now() - bootT0.current), at: 0}; setBootK(1); setReady(true); setRebuilding(false); return }
        // what is still on its way (the ground's and the facades' pictures, his look, the full city) is waited for a little
        // first, so it is warmed with the rest and never arrives in front of him; never forever, never the error card
        setBootK(0.58)
        let settle: SettleReport | null = null
        // where he will stand when the card goes (his save, or the first pavement): the phone is given that view first (rush-render/look/layIn.ts)
        const firstStand = () => { const r = runRef.current; if (!r) return undefined
          const s = start === 'play' ? null : launchChoice?.go === 'new' ? null : readSave(storeRef.current, club.id), home = r.level.hood?.home, dad = r.level.hood?.people.find(q => q.id === 'dad')
          const at = s ? {x: s.x, z: s.z, heading: s.heading ?? r.sim.heading} : home && dad && !chapterAt ? (start === 'play' ? null : openSpot(club.id, (x, z) => openGround(r.level, x, z))) ?? stepSpot({door: home.door, giver: dad, ok: (x, z) => openGround(r.level, x, z), inside: (x, z) => roomAt(home, x, z) !== null}) : {}
          return {sim: {...r.sim, ...at}, view: {cam: 'chase' as const, ending: false, endT: 0, outcome: null, intro: 0, brief: false, bare: true}} }
        // the bar keeps moving while the card waits for his look (up to HERO_CAP_MS): never still for seconds
        const creep = window.setInterval(() => { if (alive) setBootK(k => Math.min(0.618, k + 0.003)) }, 200)
        const settled = (st.settle ? st.settle().then(r => { settle = r }, () => undefined) : Promise.resolve()).finally(() => window.clearInterval(creep))
        settled.then(() => { box('settled'); return alive ? st.warm(k => { if (alive) setBootK(0.62 + 0.38 * k) }, firstStand()) : Promise.reject(new Error('gone')) }).then(r => { if (!alive) return; box('warm', {textures: r.textures, programs: r.programs, ms: r.ms, steps: r.steps, late: settle?.late}); warmRep.current = {...r, settle, boot: Math.round(performance.now() - bootT0.current), at: Math.round(performance.now() - t0)}; setBootK(1); setReady(true); setRebuilding(false) }, () => { if (alive) { setReady(true); setRebuilding(false) } }) } catch (e) { /* (said aloud on the QA stand: a street that cannot be drawn is a bug to read, not a card to shrug at) */ if (probe) console.error('life:stage', e); failRef.current?.(e); (sorryRef.current = 'err', setError(true)); setRebuilding(false) }
    }).catch(e => { if (alive) { failRef.current?.(e); (sorryRef.current = 'err', setError(true)); setRebuilding(false) } })
    const onResize = () => stageRef.current?.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight)
    window.addEventListener('resize', onResize)
    return () => { alive = false; window.clearTimeout(slow); window.clearTimeout(wayOut); window.clearInterval(beat); document.removeEventListener('visibilitychange', shown); window.removeEventListener('pagehide', left); window.removeEventListener('pageshow', shown); left(); window.removeEventListener('resize', onResize); stageRef.current?.dispose(); stageRef.current = null }
  }, [level, spec, club.skin, qualityEff, reducedStage, people, probe, prefsOn])
  // the player's body follows the story's age: a boy, a teenager, a man (time passing is seen, not only told)
  const age = play.state.age
  useEffect(() => { if (ready) stageRef.current?.setAge(age) }, [ready, age])
  // the cast book's people are solid only in their own years (castBook.ts): out of them, nobody to walk round
  const castStanders = useMemo(() => level.standers.filter(s => s.cast), [level])
  useEffect(() => {
    for (const s of castStanders) { const i = level.standers.indexOf(s), here = age >= s.cast!.from && age <= s.cast!.to
      if (here && i < 0) level.standers.push(s); else if (!here && i >= 0) level.standers.splice(i, 1) }
  }, [age, castStanders, level])
  // Dad is not in the street after the empty seat (the first match after him): his figure is not drawn
  // BRIDGES asked for by the story: the chapter card of an age that has its film (the 27 on paper; an age without one turns on its card), and the day that turns into
  // a matchday or out of one with the paper waiting. They wait in `bridgeQ` until he is back in the street.
  useEffect(() => { const b = beats[0]?.k === 'aftermath' && beats[1]?.k === 'chapter' ? beats[1] : beats[0]; if (b?.k !== 'chapter' || b.from === null) return
    const st = playRef.current.state
    const id = yearFilm(bridgeQ.current, bridgeForAge(b.from, b.to, bridgeHolds(st, b.to))), key = `age:${b.from}>${b.to}`
    if (!id || bridgeSeen.current.has(key) || filmSeen(st.flags, id)) return
    bridgeSeen.current.add(key); const y = askYear(bridgeQ.current, {id, ages: {from: b.from, to: b.to}, out: true}); bridgeQ.current = y.q
    setPlay({...playRef.current, state: {...st, flags: {...st.flags, [AGE_FILM]: y.flag}}}); window.setTimeout(persist, 0) }, [beats, setPlay, persist])
  const dayNow = play.state.day, weekNow = play.state.week
  useEffect(() => { const was = dayWas.current; dayWas.current = {week: weekNow, day: dayNow}
    if (!ready || !was || (was.day === dayNow && was.week === weekNow)) return
    // (a bridge past its day is dropped unplayed; the story's own turn of the day at full time does not drop the walk home: film.ts → bridgesAlive)
    bridgeQ.current = bridgesAlive(bridgeQ.current, dayIndex(weekNow, dayNow))
    const st = playRef.current.state, id = bridgeForDay(was.day, dayNow, !!morningAfter({age: st.age, done: st.done, nights, flags: st.flags}))
    // payday (grownup.ts → weekLedger): a new week shows what came in and went out, when anything did
    if (was.week !== weekNow) { const f = st.flags, wg = Number(f['ledger:wage']) || 0, rn = Number(f['ledger:rent']) || 0, cr = Number(f['ledger:car']) || 0
      if (wg || rn || cr) showBanner(f['flat:behind'] ? 'major' : 'minor', hoodWord('hood.payday.title'), [wg ? hoodWord('hood.payday.wage', {n: String(wg)}) : '', rn ? hoodWord('hood.payday.rent', {n: String(rn)}) : '', cr ? hoodWord('hood.payday.car', {n: String(cr)}) : '', f['flat:behind'] ? hoodWord('hood.payday.behind') : hoodWord('hood.payday.left', {n: String(st.money)})].filter(Boolean).join(' · ')) }
    // (a morning's bridge plays in his room in the morning light, today, or not at all: film.ts → bridgeDue)
    // (every other day turns by itself, wherever he is: `playTurn`)
    if (id === 'morning-after' && level.hood?.home) askMorning(id, dayIndex(weekNow, dayNow)) }, [ready, dayNow, weekNow, nights, level])
  // what is pasted up in his street: the club's own, of his own years, and the stickers he has found (hood/boards.ts)
  useEffect(() => { if (!ready) return; const now = yearOf(club.born, age), kits = (club.things?.kits ?? []).filter(k => now !== null && k.year <= now)
    stageRef.current?.setShops({club: [...kits].sort((a, b) => b.year - a.year).map(k => k.src), fanlife: [...kits].sort((a, b) => a.year - b.year).map(k => k.src)}) }, [ready, age, club.things, club.born])
  useEffect(() => { if (ready) stageRef.current?.setBoards(boardsFor(club.things, yearOf(club.born, age), cards), club.things?.crest ?? null) }, [ready, age, cards, club.things, club.born])
  // the week's loose sticker wears THE ALBUM's face, the one he will find (packets.ts → looseCard)
  const pickFlags = play.state.flags
  useEffect(() => { if (!ready) return; const hit = looseCard(stickerLife()); stageRef.current?.setStickers(hit ? [hit.card] : [], club.things?.wing) }, [ready, age, cards, club.things, club.born, pickFlags]) // eslint-disable-line react-hooks/exhaustive-deps
  // whose life it is: drawn once, so its envelopes are its own and a reload never deals them again
  useEffect(() => { const p = playRef.current; if (!ready || p.state.flags[SEED_FLAG]) return; setPlay({...p, state: {...p.state, flags: {...p.state.flags, [SEED_FLAG]: Math.random().toString(36).slice(2, 10)}}}); if (runRef.current) syncOffers(runRef.current, sl, playRef.current) }, [ready, pickFlags, setPlay, sl])
  // the story sets the hour: taking a mission moves the clock to the time of day it happens at (school in the morning,
  // the walk to the ground in the gold hour before kick-off); after that the street only keeps it running
  const hourOf = play.plan ? play.state.open?.id ?? null : null
  useEffect(() => { midDay.current = midMatchday(play.state) ? DAY_HOLD : inMorning(play.state) ? NOON_HOLD : null }, [play.state])
  useEffect(() => {
    // (yes to the next moment of the match he stands in: its hour is the hour it is, never an earlier one and never tomorrow's)
    if (!hourOf || clockAt !== undefined || upYes.current === hourOf) { loadedAt.current = false; return }
    // (it is SEEN to go by: dayTurn.ts. Only the very first yes of a life, and a stand opened on a chapter, begin at the hour itself)
    const m = missionById(hourOf), at = m ? nextOfMorning(playRef.current.state) === m.id ? null : AFTER_YES[m.id] ?? missionStart(m) : null, t = at === null ? null : turnYes({clock: clockRef.current, hour: at, onDay: m!.day === 'matchday', today: dayIndex(playRef.current.state.week, playRef.current.state.day), seen: daySeenRef.current ?? daySeen(playRef.current.state.flags, dayIndex(playRef.current.state.week, playRef.current.state.day))})
    // (a life opened in the middle of a mission is at the hour he left it at, however long ago that mission began)
    if (t && (!loadedAt.current || t.k === 'night')) { if (chapterAt) clockRef.current = t.to; else yesTurn.current = t }
    loadedAt.current = false
  }, [hourOf, clockAt])
  // The slate. A documentary says where and when before it shows anything: the town, the part of the day and the year the
  // life has reached, each time the street is given back to him at a new hour (a new life, a mission taken, a new chapter).
  const [slate, setSlate] = useState<{id: number; place: string; when: string; /** two hours have just gone by: it has the glass to itself */ alone: boolean; /** a day or some hours went by: it says how long, and nothing else */ gone?: boolean} | null>(null), slateKey = useRef(''), slateT = useRef(0)
  /** nobody has gone home yet: from the last whistle until what is asked there is answered, whatever the hour */
  const stays = () => between.current || !!pgStood.current || (pendingDone.current && whistled.current !== null && whistled.current === playRef.current.plan?.split('/')[0])
  const slateNow = (force = true) => {
    const part = dayPart(clockRef.current), yr = plateTime(play.state.age, club.born, null, unsure).year
    // after a day (or a few) went by he is told how long it was and what day it is, before anybody speaks (owner, 28.12.2026:
    // "unclear jumps between scenes"): the lens came down at his own door, and nothing said it was another day
    const gone = goneBy.current, age = play.state.age; goneBy.current = null
    if (gone && performance.now() - gone.at < 20_000) {
      slateKey.current = slateKeyOf(part, age); window.clearTimeout(slateT.current)
      setSlate({id: Date.now(), alone: true, gone: true, place: w(goneWord(gone.days), {n: String(gone.days)}), when: [playRef.current.state.day === MATCHDAY ? w('hood.bridge.matchday') : '', w(`hood.slate.day.${part}`), clockLabel(clockRef.current), age !== gone.age ? w('hood.bridge.age.bare', {age: String(age)}) : ''].filter(Boolean).join(' · ')})
      slateT.current = window.setTimeout(() => setSlate(null), OPEN.goneMs); return
    }
    // only a new part of the day or a new age fires it; taking a mission does not (accept.ts)
    // (the light goes down over a match he is in the middle of: nobody tells him which town it is)
    if (!force && (sliceRef.current || upRef.current)) { slateKey.current = slateKeyOf(part, play.state.age); return }
    if (!force && !slateMayFire(slateKey.current, part, play.state.age)) return
    slateKey.current = slateKeyOf(part, play.state.age)
    window.clearTimeout(slateT.current)
    setSlate({id: Date.now(), alone: force, place: clubShown(club.town ?? club.skin.name), when: [w(`hood.slate.day.${part}`), clockLabel(clockRef.current), yr ? String(yr) : ''].filter(Boolean).join(' · ')})
    slateT.current = window.setTimeout(() => setSlate(null), OPEN.slateMs + (banner ? OPEN.bannerMs : 0))
  }
  slateRef.current = slateNow
  /** some of the match went by over his card: how far it has gone, and nothing of how it stands */
  const upSlateRef = useRef<(up: NextUp) => void>(() => {})
  upSlateRef.current = up => { const u = upSlate(up); window.clearTimeout(slateT.current); slateKey.current = slateKeyOf(dayPart(clockRef.current), playRef.current.state.age); goneBy.current = null
    setSlate({id: Date.now(), alone: true, gone: true, place: w(u.key), when: [u.minute === null ? '' : `${u.minute}′`, clockLabel(clockRef.current)].filter(Boolean).join(' · ')}); slateT.current = window.setTimeout(() => setSlate(null), OPEN.slateMs) }
  useEffect(() => { if (shell.screen === 'playing') slateRef.current(false) }, [shell.screen, play.state.age, club.born, club.town, club.skin.name, unsure, w])
  // the loading mark can never stick: it ends at the cap whatever happens
  useEffect(() => { if (!opening) return; const t = window.setTimeout(() => { openAt.current = null; setOpening(false) }, OPEN.capMs); return () => window.clearTimeout(t) }, [opening])
  // the QA stand reads what a frame costs
  // the QA stand only (round 4 UI): the hero's box on the glass, his feet and his head projected (the HUD must never sit on him)
  // (QA stand only: the sticker counter, with money and doubles in his pocket)
  useEffect(() => { if (probe && ready) (window as unknown as {__hoodPack?: unknown}).__hoodPack = (at: 'packs' | 'swaps') => { const p = playRef.current; setPlay({...p, state: {...p.state, money: Math.max(p.state.money, 9), flags: {...p.state.flags, [DOUBLES_FLAG]: Math.max(doublesOf(p.state.flags), 4)}}}); setPackAt(at) } }, [probe, ready, setPlay])
  useEffect(() => { if (probe && ready) (window as unknown as {__hoodHero?: unknown}).__hoodHero = () => { const s = runRef.current?.sim, st = stageRef.current; return st && s ? [[-0.35, 0, -0.35], [0.35, 0, 0.35], [-0.35, 1.8, 0.35], [0.35, 1.8, -0.35]].map(([dx, dy, dz]) => st.project(s.x + dx!, dy!, s.z + dz!)) : null } }, [probe, ready])
  // the test stand: he stands in a room of one of the street's places, metres from its left wall and from its street side, looking the way asked, and has a home of his own, so that its door is his (the gate's flats)
  useEffect(() => { if (probe && ready) (window as unknown as {__hoodVenue?: unknown}).__hoodVenue = (id: keyof NonNullable<NonNullable<NonNullable<typeof runRef.current>['level']['hood']>['venues']>, u: number, v: number, heading: number) => { const r = runRef.current, p = r?.level.hood?.venues?.[id], q = p?.rooms[0]; if (!r || !p || !q) return false; const now = playRef.current; setPlay({...now, state: {...now.state, flags: {...now.state.flags, 'home:own': true}}}); Object.assign(r.sim, {x: q.x0 + u, z: p.dir > 0 ? q.z0 + v : q.z1 - v, vx: 0, vz: 0, heading: p.dir > 0 ? heading : Math.PI - heading}); return true } }, [probe, ready, setPlay])
  // the test stand: arrive on a match scene where he stands (the scene's thing up, the end's song owed until the stand is in view)
  useEffect(() => { if (probe && ready) (window as unknown as {__hoodSurge?: unknown}).__hoodSurge = (id: string, at?: {x: number; z: number; heading: number}) => { if (at && runRef.current) Object.assign(runRef.current.sim, at); qaScene.current = id; raiseRef.current = {until: performance.now() / 1000 + RAISE_FOR, lifted: false}; return isMatchScene(id) } }, [probe, ready])
  // the QA stand's title night (rule life-title-night-2000): him at the barrier, the one his way went with beside him, and
  // the beat (the end spilling onto the grass, then the line) or the lads' view on the top step, for the frames on the runner
  useEffect(() => { if (probe && ready) (window as unknown as {__hoodTitle?: unknown}).__hoodTitle = (way: string, what: 'kept' | 'view' = 'kept') => {
    const m = missionById(TITLE_NIGHT), r = runRef.current, sp = barrierSpot(level), kb = keptBack(m, way), line = what === 'view' ? arrivalLine(m, way) : kb?.line
    if (!m || !r || !sp || !kb || !line) return false
    Object.assign(r.sim, {x: sp.x, z: sp.z, vx: 0, vz: 0, heading: Math.PI})
    qaBeside.current = kb.by; besideRef.current = stayBeside(besideRef.current, r, kb.by, 0)
    if (what === 'kept') { cue('roar'); raiseRef.current = {until: performance.now() / 1000 + RAISE_FOR, lifted: false}; showBanner('major', w(KEPT_SEE_LINE)) }
    openTalkRef.current(kb.by, line); return true } }, [probe, ready]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (probe && ready) (window as unknown as {__hoodGl?: unknown}).__hoodGl = () => ({...stageRef.current?.stats(), peopled: stageRef.current?.peopled(), clock: clockLabel(clockRef.current)}); if (probe && ready) (window as unknown as {__hoodProfile?: unknown}).__hoodProfile = (byCalls?: boolean) => stageRef.current?.profile(byCalls); if (probe && ready) (window as unknown as {__hoodHands?: unknown}).__hoodHands = () => stageRef.current?.handsAt(); if (probe && ready) (window as unknown as {__hoodPeople?: unknown}).__hoodPeople = (r?: number) => stageRef.current?.people(r); if (probe && ready) (window as unknown as {__hoodRay?: unknown}).__hoodRay = (x: number, y: number) => stageRef.current?.ray(x, y); if (probe && ready) (window as unknown as {__hoodPet?: unknown}).__hoodPet = () => stageRef.current?.pet?.(); if (probe && ready) (window as unknown as {__hoodPick?: unknown}).__hoodPick = (x: number, y: number) => stageRef.current?.pick(x, y); if (probe && ready) { const wv = window as unknown as {__hoodPrograms?: unknown; __hoodTextures?: unknown}; wv.__hoodPrograms = () => stageRef.current?.programs(); wv.__hoodTextures = () => stageRef.current?.textures() } if (probe && ready) { (window as unknown as {__hoodBills?: unknown}).__hoodBills = () => stageRef.current?.bills(); (window as unknown as {__hoodStickers?: unknown}).__hoodStickers = () => stageRef.current?.stickerFaces(); (window as unknown as {__hoodShirt?: unknown}).__hoodShirt = () => stageRef.current?.shirt(); (window as unknown as {__hoodPortrait?: unknown}).__hoodPortrait = (p: Parameters<NonNullable<typeof stageRef.current>['portrait']>[0]) => stageRef.current?.portrait(p) ?? null } }, [probe, ready])

  /* the loop: fixed steps for the simulation, one picture per frame */
  useEffect(() => {
    let raf = 0, last = performance.now(), acc = 0, tick = 0, ph = '', kickNow = false, capSig = '', drawn = '', fno = 0, stepGap = 0, stepIn = 0, surface = 'street', cityCallIn = 25, crowdWas = 0
    const redraw = () => { drawn = '' }
    redrawRef.current = redraw
    window.addEventListener('resize', redraw)
    const pad = (): Input => {
      const k = keys.current
      // a pad (keymap.ts): the left stick past its deadzone walks, A uses, B runs, Start pauses
      let gx = 0, gy = 0, gRun = false
      const gp = padRef.current.on && typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].find(g => !!g) : null
      if (gp) { const st = stickOf(gp.axes[0] ?? 0, gp.axes[1] ?? 0); gx = st.x; gy = st.y; gRun = !!gp.buttons[1]?.pressed
        const a = !!gp.buttons[0]?.pressed, start = !!gp.buttons[9]?.pressed
        if (a && !padRef.current.a) act.current = true
        if (start && !padRef.current.start && shellRef.current.screen === 'playing') go({t: 'open', to: 'pause'})
        padRef.current.a = a; padRef.current.start = start
        // (its right stick is the look, over his shoulder and through his eyes)
        const lk = stickOf(gp.axes[2] ?? 0, gp.axes[3] ?? 0); if (lk.x || lk.y) stageRef.current?.look(-lk.x * EYES.keys * 1.3 * STEP, -lk.y * EYES.keys * 0.8 * STEP) }
      const eyes = eyesLive.current, turnL = eyes && (k.ArrowLeft || pendingMove.current.has('ArrowLeft')), turnR = eyes && (k.ArrowRight || pendingMove.current.has('ArrowRight'))
      if (turnL !== turnR) stageRef.current?.look((turnL ? 1 : -1) * EYES.keys * STEP, 0)
      // up on the stick is away from the lens (steer.ts): the frame is taken when he pushes and held while he holds
      const edge = pendingMove.current
      if (lookPtr.current.id !== -1) stageRef.current?.look(0, 0) // (a finger resting on the view holds it: nothing turns it back under him)
      const raw = {x: (k.KeyD || edge.has('KeyD') || (!eyes && (k.ArrowRight || edge.has('ArrowRight'))) ? 1 : 0) - (k.KeyA || edge.has('KeyA') || (!eyes && (k.ArrowLeft || edge.has('ArrowLeft'))) ? 1 : 0) + stick.current.x + gx, y: (k.KeyS || edge.has('KeyS') || k.ArrowDown || edge.has('ArrowDown') ? 1 : 0) - (k.KeyW || edge.has('KeyW') || k.ArrowUp || edge.has('ArrowUp') ? 1 : 0) + stick.current.y + gy}
      edge.clear()
      rawRef.current = raw
      steerRef.current = steerFrame(lookPtr.current.id !== -1 ? null : steerRef.current, raw, stageRef.current?.steerYaw(runRef.current?.sim.heading ?? Math.PI) ?? Math.PI)
      // (through his eyes the stick is read against the look at every step, and a step to the side is a step to the side)
      if (eyes) steerRef.current = null
      const {x, z} = eyes && !rideNow.current.on ? eyesStep(raw, stageRef.current?.steerYaw(runRef.current?.sim.heading ?? Math.PI) ?? Math.PI) : toWorld(raw, steerRef.current?.ref ?? stageRef.current?.steerYaw(runRef.current?.sim.heading ?? Math.PI) ?? Math.PI)
      return {x, z, sprint: !!(k.ShiftLeft || k.ShiftRight) || sprintRef.current || gRun, act: act.current}
    }
    let flatFor=0,slowTalk=0,lastShot='',stillUntil=0,probeAgain=0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (goRef.current && (filmRef.current || arenaRef.current || actOpen.current)) goRef.current = null // a film or a game took him from there: the walk a tap began is over
      const real = Math.max(0, Math.min((now - last) / 1000, 0.25)); last = now // (a frame's own time can lie a hair before the clock it is held against: time never runs back, or the lens is nowhere and the picture white)
      const stage = stageRef.current, run = runRef.current!
      if (!stage) return
      const {sim} = run, scr = shellRef.current.screen
      // The boot cover is opaque. A render here would synchronously upload the
      // very textures that warm() is deliberately spreading over multiple frames.
      if (scr === 'boot' && level.hood?.city) return
      if (coming.current) { act.current = false; return } // (a press made under the card is nobody's; its pictures are on their way back under the loading card: nothing in the street moves, and no count begins, before he can see it)
      // under the artist's lamp the street stands still, as behind any screen: nobody walks up to him there
      const playing = scr === 'playing' && !inkOpen.current
      // The physics stick is live on every pointer event. Paint its latest
      // position only once per frame, even on high-rate touchscreens.
      if (stickPaint.current) {
        stickPaint.current = false
        const {id, x, y} = stick.current
        if (id !== -1) { const o = stick.current, R = STICK.radius; setStickAt({x: o.ox, y: o.oy, dx: Math.max(-R, Math.min(R, x * R)), dy: Math.max(-R, Math.min(R, y * R))}) }
      }
      // the day turns only while he is in the street: a menu, a card or a conversation never costs him the light
      const ticks = (): number => { const was = clockRef.current, to = clockAfter(was, real), Ls = sliceRef.current, rn = runRef.current; return Ls && rn && !upRef.current ? matchHour(Ls.s, sliceSec(Ls, rn.sim.t), was, to) : to }
      // the morning he plays himself: everybody of it is at the pitch (district/grass.ts)
      if (runRef.current && runFrom.current.run !== runRef.current) runFrom.current = {run: runRef.current, t: runRef.current.sim.t}
      if (runRef.current && !filmRef.current) grassRef.current = gatherGrass(grassRef.current, runRef.current, inMorning(playRef.current.state), scr === 'story' || runRef.current.sim.t - runFrom.current.t < 0.5 /* (the street has just been laid, or opened again in the middle of it) */, comesRef.current?.who ?? null)
      if (playing && clockAt === undefined) clockRef.current = heldClock(clockRef.current, (Lk => (Lk && Lk.t0 !== null && !matchEnd.current && runRef.current && runRef.current.sim.t - Lk.t0 < Lk.tl.seconds ? wrapDay(matchClock(clockRef.current, real, Lk.tl.seconds, Lk.tl.long)) : ticks()))(liveM.current), midDay.current !== null, midDay.current ?? DAY_HOLD)
      // (a bridge's shot of another hour: last night, in `morning-after`)
      { const f = filmRef.current?.frame; if (f?.clock !== undefined && filmRef.current?.world.hours && clockAt === undefined) clockRef.current = f.clock }
      stage.setClock(filmRef.current?.frame?.clock ?? clockRef.current)
      // (a talk, a film, a drive and a menu are seen from outside him, and his eyes open again after)
      eyesLive.current = camRef.current === 'eyes' && playing && !filmRef.current && !carRef.current?.driving && !busRef.current && !arenaRef.current
      if (playing || isCrane(scr)) {
        acc += real
        let n = 0
        while (acc >= STEP && n < 12) {
          { const sm = runRef.current!.sim; prevSim.current = {x: sm.x, z: sm.z, heading: sm.heading, t: sm.t} }
          const raw = shellRef.current.screen === 'playing' && !arenaRef.current ? pad() : IDLE
          // carrying something: no running with it (the challenge says so on the HUD)
          // a play glass is up: the press is the glass's (on a walk, only when the hand can be taken), and anything but a
          // walk is played standing where he is
          const pg0 = shellRef.current.screen === 'playing' ? pgRef.current : null, took = !!pg0 && raw.act
          // (a walk swallows every press: the hand is its only button, and Dad at his shoulder is not somebody to open a talk with)
          if (pg0 && took) { act.current = false; if (pg0.skill !== 'pace' || canHand(pg0.p)) pgApply.current(glassPress(pg0)) }
          const base = took ? {...raw, act: false} : raw
          // Enter stand: he walks himself up the tunnel; a touch on the stick takes the walk back
          const wk = walkInRef.current, moving = Math.abs(raw.x) + Math.abs(raw.z) > 0.1
          // a tap on somebody or something: he goes there himself, and the moment he can, it begins. The stick takes him back
          let gone: Input | null = null
          { const g = goRef.current, rn = runRef.current!
            if (g && (moving || raw.act || pg0 || pgStood.current || actOpen.current || shellRef.current.screen !== 'playing' || carRef.current?.driving || busRef.current || performance.now() / 1000 - g.since > TAP.giveUp)) goRef.current = null
            else if (g) { if (g.t.k === 'dog' || g.t.k === 'cat') { const d = stageRef.current?.pet?.(), q = g.t.k === 'dog' ? d : d?.cat; if (q) g.t = {...g.t, x: q.x, z: q.z} }
              const there = g.t.k === 'person' ? personNear(rn)?.id === g.t.id : Math.hypot(g.t.x - rn.sim.x, g.t.z - rn.sim.z) < g.t.r * 0.9
              if (there && g.on) { goRef.current = null; act.current = false; g.on(); acc = 0; break }
              if (there) { goRef.current = null; act.current = true }
              else gone = g.t.k === 'person' ? walkToTalk(rn, g.t.id as PersonId) : walkTo(rn, g.way[0] ?? g.t, 0.15)
              if (g.way[0] && Math.hypot(g.way[0].x - rn.sim.x, g.way[0].z - rn.sim.z) < 0.3) g.way.shift() } }
          // the way he has just chosen: he goes, along the arrow under his feet, until a touch of the player's takes him back
          { const o = offRef.current, rn = runRef.current!
            if (o && (moving || raw.act || gone || wk || pg0 || pgStood.current || actOpen.current || rn.job !== 'active' || carRef.current?.driving || busRef.current || waypointRef.current)) offRef.current = null
            else if (o && shellRef.current.screen === 'playing') { const st = stepTarget(level, rn.sim), q = setOffStep(o, rn.sim.t, rn.sim, st ? {x: st.x, z: st.z, r: level.steps[rn.sim.step]?.r} : null)
              if (q === 'done') offRef.current = null
              else if (q === 'go' && st) gone = setOffInput(o, rn, wayRef.current ?? st) } }
          if (wk && moving) { walkInRef.current = null; if (wk.floor) floorApi.current?.walkCancelled() }
          let input = gone ?? (wk && !moving && !pg0 ? walkTo(runRef.current!, wk) : pg0 && pg0.skill !== 'pace' ? IDLE : feelRef.current.ch?.c.kind === 'carry' ? {...base, sprint: false} : base)
          // the things of the flat he can use (places/home.ts): the cupboard, the paper on the table, the radio
          if (input.act && shellRef.current.screen === 'playing' && useRef_.current && !(discoverCity && run.job==='active' && level.steps[run.sim.step]?.kind==='talk' && Math.hypot(level.steps[run.sim.step]!.x-run.sim.x,level.steps[run.sim.step]!.z-run.sim.z)<level.steps[run.sim.step]!.r)) { act.current = false; actOn(useRef_.current); acc = 0; break }
          // at the wheel (drive/): the stick is the pedals and the wheel; the street goes on round him, and he is where the car is
          const cr = carRef.current, driving = !!cr?.driving && shellRef.current.screen === 'playing'
          if (cr && driving) cr.car = stepCar(cr.car, pedalsOf(rawRef.current, cr.car.v), STEP, level, roadsNow())
          if(discoverCity && shellRef.current.screen==='playing' && !pg0 && !busRef.current && !driving){
            companyRef.current=walkTogether(companyRef.current,run,playRef.current.plan,STEP)
          }
          // the title night (rule life-title-night-2000): the one his way went with stands beside him from where they meet
          // (the ground, or the barrier) to the whistle, so the beat is said a step away, never across town
          { const pl = playRef.current, [mid, ap] = (pl.plan ?? '').split('/'), hd = holdRef.current
            const mm = mid === TITLE_NIGHT || hd === TITLE_NIGHT ? missionById(TITLE_NIGHT) : null
            // (and every other night he lives in the stand: story/match-stays.ts → besideOnNight; on the shoulder where the match's films have them)
            const by = qaBeside.current ?? (!mm && (hd || upRef.current) ? companyNow() : mm ? besideNow(mm, ap, {met: !!pl.state.flags[titleMet(TITLE_NIGHT)], held: hd === TITLE_NIGHT, over: !!matchEnd.current}) : null)
            if (by || besideRef.current) besideRef.current = stayBeside(besideRef.current, run, by, shellRef.current.screen === 'playing' ? STEP : 0, !mm && (hd || upRef.current) && !dadHome() ? -1 : 1) }
          // the match goes on (story/next-up.ts): his card is gone, some of the match has gone by, and the next moment of it is said at his side
          { const up = upRef.current, sp = level.hood?.stand, pl = playRef.current
            if (up && sp && shellRef.current.screen === 'playing' && !filmRef.current && !actOpen.current && !callRef.current) {
              const nm = missionById(up.id)!, inG = inStand(sp, run.sim.x, run.sim.z) || atBarrier(sp, run.sim.x, run.sim.z) || inTunnel(sp, run.sim.x, run.sim.z)
              if (up.home) { upRef.current = null // (the stairs, the crowd and the road are behind them: the street, and the way he said)
                if (pl.plan?.startsWith(`${up.id}/`)) { const st = level.start; run.sim.x = st.x; run.sim.z = st.z; run.sim.vx = 0; run.sim.vz = 0; run.sim.heading = Math.PI; sliceRef.current = null; setSliceNow(null); landDay(clockRef.current + 30); slateRef.current(true) } }
              else if (pl.plan || !inG || pl.state.day !== MATCHDAY || focusOf(pl)?.id !== up.id) upRef.current = null
              else if (up.t === null) { up.t = run.sim.t; const s = SLICES[up.id], at = missionStart(nm)
                if (up.at === 'under') { run.sim.x = (sp.tunnel.x0 + sp.tunnel.x1) / 2; run.sim.z = sp.tunnel.z0 + 3; run.sim.vx = 0; run.sim.vz = 0; run.sim.heading = Math.PI }
                if (clockAt === undefined && at !== null && at > clockRef.current % 1440) clockRef.current += at - clockRef.current % 1440
                const at0 = hearsFrom(up), was = sliceRef.current, least = was ? Math.max(was.heard, sliceSec(was, run.sim.t) ?? 0) : 0; if (s) sliceRef.current = {of: `${up.id}/`, least, s, tl: sliceMatch(s), came: run.sim.t, t0: at0 === null ? null : run.sim.t, rail: null, base: at0 ?? 0, heard: at0 ?? 0, line: null, word: 'over'}
                if (up.at === 'under') cue('whistle')
                upSlateRef.current(up) }
              else if (!up.said && run.sim.t - up.t >= upBreath(up)) { up.said = true; openScript(bringTalk(pl, nm, nm.giver)); acc = 0; break } } }
          // they come to him (comes.ts): whoever has something for him walks over, and the talk opens when they are in front of him
          { const pl = playRef.current, playing_ = shellRef.current.screen === 'playing', fm = pl.plan ? null : focusOf(pl)
            // (a game in the street, a song in the stand, a sheet on the screen: nobody walks in on what he is in the middle of)
            const at_ = twoRef.current || (!!chantRef.current && !chantRef.current.over) || (!!shutRef.current && !shutRef.current.over) || sheetRef.current
            const free = playing_ && !at_ && !pg0 && !busRef.current && !driving && !besideRef.current && !callRef.current && !askedOrPlaying() && !bridgeQ.current.some(q => q.ages || q.id.startsWith('walk-home')) /* his walk home from the night, and the film of his new year, are seen before anybody comes with news */ && (cinemaRef.current?.titled() ?? 0) < TITLE_TAIL && (!level.hood?.home || !roomAt(level.hood.home, run.sim.x, run.sim.z) || !pl.plan && ownDoor(fm))
            // FREE ROAM (roam.ts; rule life-free-roam): once he has walked off by his own will the street is his. No hours are cut over him,
            // nobody is sent after him; the clock runs, and what will not wait goes by
            if (playing_ && !filmRef.current && !at_) { const W = roamWas.current, by = fm ? bringer(pl) ?? fm.giver : null, st0 = pl.plan && run.job === 'active' ? level.steps[run.sim.step] : null, given = standsAt(by)
              if (W.n++ % 30 === 0) W.door = doorstep()
              const inside = !!level.hood?.home && roomAt(level.hood.home, run.sim.x, run.sim.z) !== null
              const now = roamRef.current = roamStep(roamRef.current, {dt: STEP, key: `${pl.plan ?? ''}|${pl.state.done.length}|${run.job === 'active' ? run.sim.step : '-'}`, thing: fm?.id ?? null, at: run.sim, hand: Math.hypot(rawRef.current.x, rawRef.current.y) > 0.15 || !!goRef.current || driving || !!busRef.current,
                marks: [...(given ? [given] : []), ...(W.door ? [W.door] : []), ...(st0 ? [st0] : []), ...(inside ? [run.sim] : [])]})
              const was = W.clock ?? clockRef.current, clk = clockRef.current; W.clock = clk
              const say = free && !pl.plan && fm ? wordDue(now, hudPrefsRef.current.tips === 'on') : null; if (say) { roamRef.current = {...now, said: say}; roamSay.current(say) }
              if (free && fm && !pl.plan && passes(now, {small: mayPassBy(fm), hour: missionStart(fm), was, now: clk, late: TURN.near})) {
                const who = whoIs(by ?? fm.giver); setPlay({...playRef.current, state: {...pl.state, flags: {...pl.state.flags, [passedFlag(fm.id)]: true}}}); window.setTimeout(persist, 0); showBanner('minor', w('roam.passed', {who}), w('roam.passed.sub')); acc = 0; break }
              // (a night he spent out in the street is a night: the new day begins where he stands)
              if (roaming(now) && free && !pl.plan && crossed(was, clk, ROAM.dawn) && turnWant()?.k === 'night') landDay(clk, true) }
            else roamWas.current.clock = null // (hours a film ran are not hours he roamed)
            const out = roaming(roamRef.current)
            if (!free || pl.plan) idleRef.current = 0; else if (sentRef.current) { sentRef.current = false; idleRef.current = COMES.rest } else idleRef.current += STEP
            // the evening of his first day opens by the radio: the picture before it was a window with that voice in it (day-cuts.ts), and the two of them had started for it
            if (playing_ && !out && (run.sim.t - filmEnd.current < 3 || (roamWas.current.door && Math.hypot(roamWas.current.door.x - run.sim.x, roamWas.current.door.z - run.sim.z) < 6)) /* (at his own door, or straight out of that picture; to a boy further off his father walks over) */ && fm && !pl.plan && !wokeRef.current && fm.id === FIRST_DAY.at(-1) && nextOfFirstDay(pl.state) === fm.id && pl.state.done.includes(FIRST_DAY.at(-2)!) && !cameRef.current.has(fm.id) && !filmRef.current && !pendingDone.current && !askedOrPlaying() && !turnWant()) {
              cameRef.current.add(fm.id); intoHouseRef.current(fm, false, true); openScript(storyTalk(pl, fm.giver, hereNow)); acc = 0; break }
            // THE DAY GOES ON BEFORE ANYBODY COMES (dayTurn.ts): what belongs to another hour waits until that hour is here, and he sees it come
            let later = false // (what comes next belongs to another hour: nobody sets off with it yet)
            { const inR = !!level.hood?.home && roomAt(level.hood.home, run.sim.x, run.sim.z) !== null, ok = playing_ && !at_ && !pg0 && !busRef.current && !driving && !rideNow.current.on && !besideRef.current && !callRef.current && !filmRef.current && !askedOrPlaying() && !bridgeQ.current.some(q => !isMorningBridge(q.id) || (inR && ['dawn', 'morning'].includes(dayPart(clockRef.current)))) /* (a morning's film is seen in his room or not at all: out in the street it never holds the day) */ && !pendingDone.current && (cinemaRef.current?.titled() ?? 0) < TITLE_TAIL && !wokeRef.current && (free || inR)
              // (his road takes the day: the last step of an away day is hours up the road)
              if (pl.plan && run.job === 'active' && roadDone.current !== pl.plan && level.steps.length > 1 && run.sim.step === level.steps.length - 1) { roadDone.current = pl.plan; const h = ROAD[pl.plan.split('/')[0]!]; if (h !== undefined && clockAt === undefined) yesTurn.current = turnFor(clockRef.current, h) }
              if (yesTurn.current && playing_ && !filmRef.current) { const t = yesTurn.current
                if (askedOrPlaying()) { yesTurn.current = null; landDay(t.to) } // (a game is already on the glass: under it the hour is simply the right one)
                else if (!pg0 && !driving && !busRef.current) { yesTurn.current = null; playTurnRef.current(t, inR); acc = 0; break } }
              const want = pl.plan ? null : turnWant(); later = !!want
              const t = ok && !pl.plan && !out && homeward(comesRef.current) ? want : null
              if (!t) turnIdle.current = 0
              else { const moving = Math.hypot(run.sim.vx, run.sim.vz) > 0.4 || Math.hypot(rawRef.current.x, rawRef.current.y) > 0.15 || !!goRef.current; if (!moving) turnIdle.current += STEP; else turnIdle.current = 0 // (whoever walks is never cut)
                idleRef.current = 0; if (turnIdle.current >= (fm && nextOfFirstDay(pl.state) === fm.id ? TURN.soon / 2 : TURN.still) /* (one day, one breath between its pieces) */) { playTurnRef.current(t, inR); acc = 0; break } } }
            // his father calls him from where he sits (story/first-day.ts): the chair, and then the dead radio. Nobody gets up and walks over for it
            const kept = !!fm && !!tableTalk(fm.id) && !pl.plan && !wokeRef.current && atChair(pl) && canSit(), calls = kept || (!!fm && CALLED_OUT.has(fm.id) && nextOfFirstDay(pl.state) === fm.id)
            const seat0 = calls ? level.hood?.people.find(q => q.id === 'dad')?.seat : null
            if (calls && free && !later && maybeCome(roamRef.current) /* (a boy who is off down the street is left to it: roam.ts) */ && (!seat0 || hears(seat0)) && idleRef.current > (cameRef.current.has(fm.id) ? COMES.rest : 0.5) /* (told “not now”: he calls again) */ && !pendingDone.current) {
              idleRef.current = 0; cameRef.current.add('first'); cameRef.current.add(fm.id); const pt = wokeRef.current ? feelRef.current.pending : null; if (wokeRef.current) firstMade()
              openScript(pt ?? seated(storyTalk(pl, fm.giver, hereNow, fm.id))); acc = 0; break }
            if (!comesRef.current) { const first = wokeRef.current && !!feelRef.current.pending && free && !out && !cameRef.current.has('first')
              const who = calls ? null : first ? fm?.giver ?? 'dad' : wokeRef.current || later || !maybeCome(roamRef.current) ? null : whoComes({free, plan: pl.plan, giver: fm && ON_THE_LINE.has(fm.id) ? null : bringer(pl), mission: fm?.id, came: cameRef.current, idle: idleRef.current + (nextOfMorning(pl.state) || nextOfFirstDay(pl.state) === fm?.id ? COMES.rest - 1.2 : 0) /* (they are on the grass with him, and the match goes on) */})
              if (who && (first ? idleRef.current > 0.9 : true)) { cameRef.current.add(first ? 'first' : fm!.id); if (first && fm) cameRef.current.add(fm.id); comesRef.current = setOff(run, who); /* the pane goes first, then she comes out about it */ if (comesRef.current && fm?.id === 'the-window' && stageRef.current?.smash?.()) cue('glass', true); if (!comesRef.current && fm && who !== fm.giver) { noWayRef.current = {id: fm.id, who}; cameRef.current.delete(fm.id) } } }
            // the next thing is a word from whoever gave it to him, and they are not here: they walk over with it (whose-line.ts)
            const at0 = pl.plan && run.job === 'active' ? level.steps[run.sim.step] : null, cast0 = at0?.key === CAST_SAYS, m0 = at0 && pl.plan ? missionById(pl.plan.split('/')[0]!) : null
            const word = !m0 || !at0 ? null : cast0 ? byOf(m0) : metThere(planWay(pl.plan!), at0.key, run.sim.step <= (level.hood?.jobs[0]?.from ?? 0), m0.lived?.end === 'home')
            if (word && free && !comesRef.current && !companyRef.current && Math.hypot(at0!.x - run.sim.x, at0!.z - run.sim.z) > (cast0 ? 2.6 : THERE) && run.sim.t - wordAt.current > 2) { /* (from behind him; whoever has set off and not got here comes from another side) */ const k = `${pl.plan}|${run.sim.step}`; if (wordTry.current.k !== k) wordTry.current = {k, n: 0}; wordAt.current = run.sim.t; comesRef.current = setOff(run, word, wordTry.current.n++) }
            // (he walked off while they were on their way: they let him go, and have it for him when he is back)
            if (out && comesRef.current?.leg === 'to' && !maybeCome(roamRef.current) && !errandRef.current && !word && fm) { comesRef.current = {...comesRef.current, leg: 'home', t: 0}; cameRef.current.delete(fm.id); cameRef.current.delete('first') }
            if (comesRef.current && playing_) { const cs = comesStep(comesRef.current, run, STEP, askedOrPlaying() || staysWith(pl, comesRef.current.who, run.job === 'active' ? level.steps[run.sim.step] : null, word ?? focusOf(pl)?.giver)), was = comesRef.current.leg; comesRef.current = cs.c
              // he was too far or too quick for them: nothing was said, so they come again a little later, and the chapter behind them is not kept waiting for good
              if (was === 'to' && cs.c?.leg === 'home' && !cs.here && !errandRef.current && fm && cs.c.who === bringer(pl)) { cameRef.current.delete(fm.id); idleRef.current = 0 }
              const er = errandRef.current; if (er && (cs.here || !cs.c || cs.c.leg === 'home')) { errandRef.current = null; if (free && er.plan === pl.plan) { openScript(er.t); acc = 0; break } /* he was busy when they came: they come again */ if (fm) cameRef.current.delete(fm.id) }
              else if (cs.here && fm && !wokeRef.current && turnWant()) { comesRef.current = cs.c && {...cs.c, leg: 'home', t: 0}; cameRef.current.delete(fm.id) } // (what he has to say now belongs to another hour)
              else if (cs.here && free && fm && !wokeRef.current && (cs.c?.who === bringer(pl) || cs.c?.who === fm.giver)) { const by = bringer(pl); openScript(by && (by !== fm.giver || nextOfMorning(pl.state)) && by === cs.c?.who ? bringTalk(pl, fm, by) : storyTalk(pl, fm.giver, hereNow, fm.id)); acc = 0; break } } }
          const mode = rideMode.current
          // where one may ride is one rule (riding.ts): said on the button, once in words as he gets off, and never left to guess
          const rn = rideNow.current, no = discoverCity && mode !== 'walk' && level.hood ? noRide(level.hood, {x: run.sim.x, z: run.sim.z, holding: !!run.sim.holding, company: !!(level.escort || companyRef.current || besideRef.current), off: !!rn.no}) : null
          if (no !== rn.no) { if (no && rn.on) showBanner('minor', hoodWord('hood.ride.waits'), hoodWord(`hood.ride.no.${no}`)); rn.no = no; refreshRide(n => n + 1) }
          const mounted = discoverCity && mode !== 'walk' && !no && !insideRef.current && !wk && !pg0 &&
            !busRef.current && busPickRef.current === null && !driving &&
            shellRef.current.screen === 'playing' && !feelRef.current.ch &&
            (mode === 'bike' || (yearOf(club.born, playRef.current.state.age) ?? 0) >= 2020)
          // he stands for a moment while his leg goes over (stage.ts draws the movement)
          if (mounted !== rn.on) { rn.on = mounted; rn.hold = mode === 'scooter' || reducedRef.current ? 0 : mounted ? MOUNT.hold : MOUNT.hold * 0.8 }
          else if (rn.hold > 0) rn.hold -= STEP
          const still = rn.hold > 0 && !wk && !pg0 && !input.act
          const trial = race.current
          if (trial && shellRef.current.screen === 'playing') {
            trial.left -= STEP
            if (driving || busRef.current || trial.id !== waypointRef.current) race.current = null
            else if (trial.left <= 0) { race.current = null; showBanner('minor',hoodWord('hood.race.up'),hoodWord('hood.race.explore')) }
            else {
              const band = approachBand(Math.hypot(run.sim.x - trial.x, run.sim.z - trial.z))
              const signal = band > trial.band ? approachCue(trial.id, band) : null
              trial.band = Math.max(trial.band, band)
              if (signal) {
                cue(signal.sound)
                showBanner('minor', signal.title, signal.hint + ' · ' + hoodWord('hood.race.secs', {n: String(Math.ceil(trial.left))}))
                if (trial.left < trial.half || band === 2) trial.close = true
              } else if (!trial.close && trial.left < trial.half) { trial.close = true; cue('objective'); showBanner('minor', hoodWord('hood.race.left', {n: String(Math.ceil(trial.left))}),hoodWord(`hood.place.${trial.id}`)) }
            }
          }
          // A person expecting him starts the exchange. Unrelated passers-by never seize control.
          const asking = askedOrPlaying(), waits = missionWaits(run, playRef.current, asking); if (asking) freeAt.current = run.sim.t
          // he speaks to the one the way goes on with, and a question is still open: it is put to him now, not a word about the weather
          { const s0 = waits && input.act && !actOpen.current && shellRef.current.screen === 'playing' ? level.steps[run.sim.step] : null
            if (s0?.kind === 'talk' && Math.hypot(s0.x - run.sim.x, s0.z - run.sim.z) < s0.r) { input = {...input, act: false}; if (callRef.current) { if (!callRef.current.asked) callRef.current = {...callRef.current, at: 0} } else { turnAgain.current = 0; freeAt.current = -9 } } }
          const waiting = !waits && discoverCity && run.job === 'active' && !pg0 && !wk && !waypointRef.current && !feelRef.current.ch && !actOpen.current &&
            shellRef.current.screen === 'playing' ? level.steps[run.sim.step] : null
          const greet = waiting?.kind === 'talk' && Math.hypot(waiting.x-run.sim.x,waiting.z-run.sim.z)<waiting.r*.7
          run.sim.lungs = lungsOf(playRef.current.state)
          const ev = stepHood(run, driving || (discoverCity && busRef.current) || busPickRef.current !== null ? IDLE : greet ? {...IDLE,act:true} : still ? (mounted ? {...IDLE, ride: mode} : IDLE) : mounted && !input.act /* a press is a person's: he puts a foot down for it */ ? {...input,ride:mode} : input === base ? strutStep(strutRef.current, Object.assign(strutIn.current, input), STEP, strollOf(strollMemo.current, playRef.current.state.age, run.level), run.sim.stamina > 0.05) : input, STEP, waits)
          // through his eyes he stands under his look; walked by a tap, the look turns the way he goes
          if (eyesLive.current && !driving && !rideNow.current.on && stageRef.current) { const yw = stageRef.current.steerYaw(run.sim.heading)
            if ((gone || wk) && run.sim.speed > 0.4) stageRef.current.look(Math.atan2(Math.sin(run.sim.heading - yw), Math.cos(run.sim.heading - yw)) * STEP * 5, 0); else run.sim.heading = yw }
          // somebody else's front door, for now: it holds him on the step, and says so once each time he comes to it
          // through the turnstile (places/wayIn.ts): its rails lead him to the one open lane as he walks, and the bar clacks as it gives
          { const sp = run.level.hood?.stand; if (sp && run.sim.z < sp.wallZ + 1 && !driving) { const x = wayX(sp, run.sim.x, run.sim.z); if (x !== run.sim.x) { run.sim.x = x; run.sim.vx = 0 }
            const d = sp.wallZ - run.sim.z; if (inTunnel(sp, run.sim.x, run.sim.z) && passedBar(wayAt.current, d) && shellRef.current.screen === 'playing') cue('turnstile')
            // out of the mouth on a full day: the ground rises to him (the first time, the film of it has its own sound)
            if (wayAt.current < 11 && d >= 11 && d < 12 && run.sim.t - rose.current > 40 && !filmRef.current && groundFull({matchday: playRef.current.state.day === 6, clock: clockRef.current})) { rose.current = run.sim.t; cue('swell') }
            wayAt.current = d } }
          { const shut = run.level.hood?.shut; let at: string | null = null
            for (const vp of Object.values(run.level.hood?.venues ?? {})) { const q = vp ? frontHeld(vp, run.sim.x, run.sim.z) : null; if (!q) continue; if (q.x !== run.sim.x) run.sim.vx = 0; if (q.z !== run.sim.z) run.sim.vz = 0; run.sim.x = q.x; run.sim.z = q.z }
            if (shut?.size) for (const id of SHUTTABLE) { const vp = shut.has(id) ? run.level.hood?.venues?.[id] : null, z = vp ? heldAt(vp, run.sim.x, run.sim.z) : null; if (z === null) continue; run.sim.z = z; run.sim.vz = 0; if (vp && atDoor(vp, run.sim.x)) at = id }
            if (at && shutSaid.current !== at) { cue('click'); showBanner('minor', w(at === INK_ROOM ? 'hood.ink.shut' : 'hood.home.shut'), w(at === INK_ROOM ? 'hood.ink.shut.sub' : 'hood.home.shut.sub', {n: String(INK_FROM)})) }
            shutSaid.current = at }
          if (cr && driving) { run.sim.x = cr.car.x; run.sim.z = cr.car.z; run.sim.heading = cr.car.heading; run.sim.vx = Math.sin(cr.car.heading) * cr.car.v; run.sim.vz = Math.cos(cr.car.heading) * cr.car.v }
          // one ball in the street (ambient.ts → oneBall)
          if (ambRef.current) { const am = ambRef.current, th = threshRef.current, loose = th && th !== 'due' ? thresholdBall(th, performance.now() / 1000) : null, pal = run.level.hood?.people.find(q => q.id === 'mate') ?? null
            const own = oneBall({kids: am.ball ? {x: am.ball.homeX, z: am.ball.z0} : null, loose, friend: pal ?? {x: 1e6, z: 1e6}}); am.lost = !own.kids; am.friendRests = !own.friend }
          if (shellRef.current.screen === 'playing' && ambRef.current && !firstRef.current /* the first steps are his father's: the street lets him get there */) for (const ae of stepAmbient(ambRef.current, run.sim, input.act, STEP)) {
            // three at the wall (ambient.ts): each shot is heard, and the three are counted on the glass; his best is kept
            if (ae.k === 'notice') { const am = ambRef.current, sp = am.spots.find(x => x.id === ae.spot), ctx = streetNow()
              // somebody he knows has seen him: the street's brain says what he does; a line (rare) goes on the minor banner, alone
              if (sp) { const bonds = playRef.current.state.bonds, r = askStreet(brainRef.current, ctx, {id: `amb:${sp.id}`, kind: sp.kind, bond: sp.kind === 'kiosk' ? bonds.kiosk ?? 0 : sp.kind === 'balcony' ? bonds.neighbour ?? 0 : 0}, am.t, {words: am.captions.length === 0 && !pgRef.current && performance.now() > bannerBusy.current})
                if (r.body !== 'none') { brainLog.current.push({t: Math.round(am.t), who: sp.id, ...r}); if (brainLog.current.length > 12) brainLog.current.shift() }
                if (r.line) { am.said[sp.id] = am.t; showBanner('minor', hoodWord(r.line)) } } }
            else if (ae.k === 'shot') cue(ae.in ? 'objective' : 'click')
            else if (ae.k === 'three') { const cur = playRef.current.state, best = Math.max(Number(cur.flags[THREE_FLAG]) || 0, ae.goals)
              showBanner(ae.goals === 3 ? 'major' : 'minor', hoodWord('hood.three.title', {n: String(ae.goals)}), hoodWord(ae.goals === 3 ? 'hood.three.best' : 'hood.three.sub'))
              // his best is kept; the first three of three is remembered by the street (his mate's bond and his name, once)
              const first3 = best === 3 && Number(cur.flags[THREE_FLAG]) !== 3
              if (best !== cur.flags[THREE_FLAG]) { setPlay({...playRef.current, state: {...cur, flags: {...cur.flags, [THREE_FLAG]: best}, ...(first3 ? {rep: cur.rep + 1, bonds: {...cur.bonds, mate: (cur.bonds.mate ?? 0) + 1}} : {})}}); window.setTimeout(persist, 0) } }
          }
          // somebody of this chapter sees him coming and calls him over, once in a life (meet.ts)
          if (shellRef.current.screen === 'playing' && ambRef.current && !busRef.current && !driving && !pg0) { const pl = playRef.current, am = ambRef.current
            const cl = callsNow({mission: pl.plan?.split('/')[0] ?? focusOf(pl)?.id, taken: !!pl.plan, me: run.sim, people: (run.level.hood?.people ?? []).filter(q => !spokeWith.current.has(`${pl.plan?.split('/')[0]}:${q.id}`)), flags: pl.state.flags, busy: am.captions.length > 0 || askedOrPlaying() || /* (a word called across the pavement is not heard in the kitchen) */ !!(run.level.hood?.home && roomAt(run.level.hood.home, run.sim.x, run.sim.z))})
            if (cl) { sayInStreet(am, cl.who, cl.key, []); setPlay({...pl, state: {...pl.state, flags: {...pl.state.flags, [cl.flag]: true}}}) } }
          if (input.act) act.current = false
          if (shellRef.current.screen === 'playing') handle(ev)
          if (shellRef.current.screen === 'playing') {
            if (openAt.current !== null) { // the first live tick after an accept: control is his (probe: window.__hoodShell.opened, ms)
              performance.mark('life:control'); try { performance.measure('life:open', 'life:accept', 'life:control') } catch { /* marks cleared */ }
              lastOpen.current = openMeasure({accept: openAt.current, control: performance.now()}); openAt.current = null; setOpening(false) }
            const fe = feelStep(feelRef.current, {run, sl, play: playRef.current, ev, held: !!actOpen.current})
            if (fe.play !== playRef.current) setPlay(fe.play)
            if (fe.notes.length) showNotes(fe.notes)
            // it slipped, now: he is told now, and tries again or goes on late (miss.ts → missNow)
            { const ms = fe.notes.length && playRef.current.plan ? missionById(playRef.current.plan.split('/')[0]!) : null, fl = ms && missNow(ms, {said: fe.notes.map(q => q.what), snapFor: missRef.current?.mission ?? null})
              if (ms && fl) { const way = playRef.current.plan!.split('/')[1] ?? null
                missLand.current = () => { missRef.current = null; const c = playRef.current; wentLate.current = c.plan; setPlay({...c, state: {...c.state, flags: {...c.state.flags, ...Object.fromEntries(carryOn(ms, way).flatMap(e => 'flag' in e ? [[e.flag, e.v ?? true]] : []))}}}); window.setTimeout(persist, 0) }
                setMissFail(fl); cue('click'); go({t: 'missed'}); acc = 0; break } }
            // a way that is played opens its glass (playGlass.ts); from here the glass answers for it, never the host
            if (fe.ask) pgOpen.current(fe.ask)
            if (pgRef.current) { if (!feelRef.current.ch) { pgRef.current = null; pgHold.current = false; if (pgStood.current) { pgStood.current.key = ''; pgBack.current() } }
              else pgApply.current(glassStep(glassHold(pgRef.current, pgHold.current || !!keys.current.Space || !!keys.current.KeyE), STEP, {x: run.sim.x, z: run.sim.z, sprinting: run.sim.sprinting, places: run.level.hood!.places, crossings: run.level.crossings})) }
            pgWalk.current(run)
            if (fe.talk) { openScript(fe.talk); acc = 0; break }
          }
          acc -= STEP; n++
          if (shellRef.current.screen !== scr) break
        }
        if (acc > STEP * 12) acc = 0
      } else acc = 0
      if (playing && tick % 15 === 0) setFeelHud(feelHud(feelRef.current, run))
      // the sound of where he is: the street's air by the hour, the ground's crowd growing as he nears it, his own steps
      // kick-off: the first time he reaches the barrier on a matchday (once a matchday; the flag is the day)
      { const sp = level.hood?.stand, ps = playRef.current.state, key = `w${ps.week}d${ps.day}`
        // BRIDGES: through the gate on a matchday (once a matchday, before the barrier), and whatever the story has asked for, once the street is free
        if (fno % 10 === 5 && scr === 'playing' && !filmRef.current && !pendingDone.current) { const inG = !!sp && (inStand(sp, sim.x, sim.z) || atBarrier(sp, sim.x, sim.z))
          const pgNow = pgRef.current, busy = !!chantRef.current || askedOrPlaying() || run.job === 'active' || (!!pgNow && pgNow.skill !== 'pace'), part = dayPart(clockRef.current)
          // (once a matchday, kept in the life so a reload does not play it again; a chapter he lives in the stand is walked into the same way)
          const mg = run.job === 'active' ? missionById(playRef.current.plan?.split('/')[0] ?? '') : null, ownNight = !!mg && !!nights[mg.id]?.match && holdsAtBarrier(mg, playRef.current.plan?.split('/')[1]) && sim.t - filmEnd.current >= BRIDGE_GAP
          if (sp && groundFull({matchday: ps.day === 6, clock: clockRef.current}) && inG && (!busy || (ownNight && !chantRef.current && !askedOrPlaying() && (!pgNow || pgNow.skill === 'pace'))) && !atBarrier(sp, sim.x, sim.z) && sim.z < sp.tunnel.z0 + 0.7 /* at the mouth, the stairs behind him: that is where it opens */ && ps.flags['stand:kick-off'] !== key && ps.flags['bridge:gate'] !== key) { setPlay({...playRef.current, state: {...ps, flags: {...ps.flags, 'bridge:gate': key}}}); window.setTimeout(persist, 0); if (ownNight) gateAt.current = sim.t; clipFirstRef.current(() => playBridgeRef.current({id: 'street-to-stand'})) }
          else { const q = bridgeQ.current, i = bridgeDue(q, {x: sim.x, z: sim.z, inGround: inG, inRoom: !!level.hood?.home && roomAt(level.hood.home, sim.x, sim.z) !== null, morning: part === 'dawn' || part === 'morning', busy, since: sim.t - filmEnd.current})
            if (i >= 0) { const [b] = q.splice(i, 1); playBridgeRef.current(b!) } } }
        if (sp && fno % 10 === 0 && scr === 'playing' && !pgStood.current && ps.day === 6 && ps.flags['stand:kick-off'] !== key && !(sliceRef.current && (!sliceRef.current.s.kick || (feelRef.current.ch?.key === COUNTS_IT_IN && feelRef.current.ch.played === null) || sliceRef.current.word !== 'over' || askedOrPlaying())) && !gateFresh() && !actOpen.current && (groundFull({matchday: true, clock: clockRef.current}) || clockRef.current % 1440 >= GATES_FILL && !!tonight()) && atBarrier(sp, sim.x, sim.z)) { // (late is late, but it is never a morning, and an evening with no match in it is over when the ground empties)
          setPlay({...playRef.current, state: {...ps, flags: {...ps.flags, 'stand:kick-off': key}}}); kicked.current = sim.t; cue('whistle'); cue('swell'); { const vw = vowLine(ps.flags, {scarf: hasThing(ps, 'scarf') && wearRef.current}); if (vw) { const p1 = playRef.current; setPlay({...p1, state: {...p1.state, flags: {...p1.state.flags, [MATCH_VOW]: ''}}}); window.setTimeout(() => showBanner('minor', w(vw)), 600) }
            const lk = !vw && wardRef.current ? luckyLine(wardRef.current.view, {when: 'turn'}) : null; if (lk) window.setTimeout(() => showBanner('minor', hoodWord(lk)), 600) }
          // (straight from the film of the gate to the barrier: the whistle is enough, one film does not follow another)
          { const mk = missionById(playRef.current.plan?.split('/')[0] ?? ''); if (mk?.lived?.end === 'home' && mk.turnAtWhistle && !nights[mk.id]?.match) wholeOn.current = {tl: sliceMatch({from: 0, ask: 0, last: 0}), base: 0, t0: sim.t} } // (its game begins with the whistle too)
          if (sim.t - filmEnd.current >= BRIDGE_GAP || gateAt.current !== null) playFilm('kick-off', null, holdRef.current)
          gateAt.current = null
          // the live match starts here (liveMatch.ts): every goal the archive records, ours and theirs, falls on its clock
          // late (matchday.ts): deep into the evening some of it has already happened; the man beside him tells him, after the film
          const tn = tonight(), lt = tn ? isLate({open: tn.of, day: ps.day, clock: clockRef.current, nights, flags: ps.flags}) : null, L = tn ? liveFor(tn) : null
          if (L) { const es = eveningSeconds(clockRef.current); L.t0 = lt ? sim.t - es : sim.t
            if (lt) { lateEvs.current = liveDue(L.tl, L.sent, es); L.sent += lateEvs.current.length; lateRef.current = lt.of }
            // the long way home (gesture.ts): before the goal, his mate lowers his end of the banner
            // (it is his mate's: on a night he stands there with somebody else, nobody lowers a banner beside him)
            if (!lt && ourGoals(tn!.night) > 0 && (!holdRef.current || companyNow() === 'mate') && longWayNow({age: ps.age, bonds: ps.bonds, flags: ps.flags})) gestureRef.current = {id: 'long-way', mission: tn!.of} }
        }
        // his mother, the first time he is back in their flat after a night he lived (story/match-stays.ts): she saw how he came home
        if (fno % 20 === 7 && scr === 'playing' && !filmRef.current && !playRef.current.plan && !actOpen.current && !callRef.current && !wokeRef.current && !pendingDone.current && !bridgeQ.current.length && sim.t - filmEnd.current > 2 && !(comesRef.current && comesRef.current.leg !== 'to') && !!level.hood?.home && roomAt(level.hood.home, sim.x, sim.z) !== null) {
          const r = matchEcho(ps.flags, {who: 'mum', age: ps.age, day: dayIndex(ps.week, ps.day)})
          if (r) { setPlay({...playRef.current, state: {...ps, flags: echoSaid(ps.flags, r)}}); seeEchoRef.current(withEcho(null, r), r, openScript); window.setTimeout(persist, 0) } }
        sitsDown(real, scr)
        // the first offer of a life that woke in his room: made when he is out beside his father (opening.ts)
        if (wokeRef.current && fno % 6 === 0 && scr === 'playing') { const pt = feelRef.current.pending
          if (!pt) wokeRef.current = false
          else { const gv = focusOf(playRef.current)?.giver ?? 'dad', gp = level.hood!.people.find(q => q.id === gv)
            if (comesRef.current?.leg !== 'to' && (cinemaRef.current?.titled() ?? 0) === 0 && offerNow({home: level.hood!.home, hero: sim, giver: gp})) { firstMade(); openScript(pt) } } }
        // the ball at the threshold (threshold.ts): once the first talk is over it rolls to his feet; passing it back is his
        if (scr === 'playing' && threshRef.current) { const now = performance.now() / 1000
          if (threshRef.current === 'due') { threshRef.current = thresholdStart(now, sim); const cur = playRef.current.state; setPlay({...playRef.current, state: {...cur, flags: {...cur.flags, [THRESHOLD.flag]: 'rolled'}}}) }
          else { const r = thresholdStep(threshRef.current, now, sim, threshPress.current); threshPress.current = false; threshRef.current = r.b.phase === 'gone' ? null : r.b
            if (r.ev === 'stopped') { cue('click'); showBanner('minor', hoodWord('hood.threshold.shout'), hoodWord('hood.threshold.shout.sub')) }
            if (r.ev === 'passed') { const cur = playRef.current.state; cue('pickup'); showBanner('minor', hoodWord('hood.threshold.passed'), hoodWord('hood.threshold.passed.sub'))
              setPlay({...playRef.current, state: {...cur, flags: {...cur.flags, [THRESHOLD.flag]: 'passed'}, bonds: {...cur.bonds, mate: (cur.bonds.mate ?? 0) + 1}}}); window.setTimeout(persist, 0) } } }
        if (gestureRef.current && scr === 'playing' && shellRef.current.screen === 'playing') { const gq = gestureRef.current; gestureRef.current = null; setBeats([{k: 'gesture', id: gq.id, mission: gq.mission}]); go({t: 'story'}) }
        if (lateRef.current && scr === 'playing' && shellRef.current.screen === 'playing') { const lo = lateRef.current, Lt = liveM.current; lateRef.current = null; cue('click'); if (Lt && lo === Lt.of && lateEvs.current.length) sayLive(Lt, lateEvs.current, 'late'); else showBanner('major', hoodWord('hood.late.title'), hoodWord('hood.late.sub')); lateEvs.current = []; window.setTimeout(persist, 0) }
        // the kiosk's little set (matchday.ts): standing by the kiosk through the evening, the goal comes on it
        if (fno % 30 === 0 && scr === 'playing') { const kq = level.hood!.kiosk, cur = playRef.current.state, tn = Math.hypot(kq.x - sim.x, kq.z - sim.z) < TV_R ? tonight() : null
          // (on shift at the counter it is not the set: a customer comes in with it — the sixth way, matchday.ts)
          const wk = tn ? workTonight({plan: playRef.current.plan, open: tn.of, day: cur.day, clock: clockRef.current, nights, flags: cur.flags}) : null
          const tv = wk ?? (tn ? tvTonight({open: tn.of, day: cur.day, clock: clockRef.current, nights, flags: cur.flags, kicked: cur.flags['stand:kick-off'] === `w${cur.week}d${cur.day}`}) : null)
          if (!tv) tvSince.current = null
          else if (tvSince.current === null) tvSince.current = sim.t
          else if (sim.t - tvSince.current >= TV_DWELL) { tvSince.current = null
            // the set (or the counter) shows what the clock has reached, and nothing before it
            const Lt = liveFor(tv), evs = liveDue(Lt.tl, Lt.sent, liveSec(Lt, sim.t))
            if (evs.length) { Lt.sent += evs.length; sayLive(Lt, evs, wk ? 'work' : 'tv') } } }
        // (what the street tells him waits while a game or a film is in front of him: its picture is its own, and the news keeps)
        const quiet = scr === 'playing' && !playRef.current.plan && !actOpen.current && !filmRef.current && !sliceRef.current && !upRef.current /* (nor over the match he stands in, between two moments of it) */
        // after a loss (gesture.ts): the next time he stands in the living room, Dad has left the radio on
        if (fno % 30 === 15 && quiet && level.hood?.home && roomAt(level.hood.home, sim.x, sim.z) === 'living') { const cur = playRef.current.state, cm = cur.done.includes('the-empty-seat') ? null : comfortFor({done: cur.done, nights, flags: cur.flags})
          if (cm) { setBeats([{k: 'gesture', id: 'after-loss', mission: cm}]); go({t: 'story'}) } }
        // his dream (dream.ts): a mark he has reached is said to him once, in the street, when nothing else is being said
        if (fno % 90 === 45 && quiet) { const cur = playRef.current.state, nw = dreamNews(cur as DreamLife)
          if (nw) { setPlay({...playRef.current, state: {...cur, flags: {...cur.flags, [dreamSaid(nw.id, nw.mark)]: true}}}); cue('objective'); showBanner('major', hoodWord('hood.dream.mark', {n: String(nw.mark)}), hoodWord(`hood.dream.${nw.id}.${nw.mark}`)); window.setTimeout(persist, 0) } }
        // from a friend (matchday.ts): a goal of a night he lived and never saw, heard or caught on the radio is told him by
        // his mate the next time he stands beside him, once
        if (fno % 30 === 0 && quiet) { const mt = level.hood!.people.find(q => q.id === 'mate')
          if (mt && Math.hypot(mt.x - sim.x, mt.z - sim.z) < TOLD_R) { const cur = playRef.current.state, tb = toldBy({done: cur.done, nights, flags: cur.flags})
            if (tb) { setPlay({...playRef.current, state: {...cur, flags: {...cur.flags, [goalFlag(tb.of)]: 'told'}}}); cue('objective')
              showBanner('major', hoodWord('hood.told.title', {who: namesRef.current.mate ?? hoodWord('hood.who.mate')}), hoodWord('hood.told.sub', {result: tb.result})); window.setTimeout(persist, 0) } } }
        // the match, after kick-off: what the clock reaches is said where he stands: in the stand he sees it (the first goal of ours is the film), anywhere else he hears it
        const Lv = liveM.current
        if (sp && Lv && Lv.t0 !== null && fno % 10 === 0 && scr === 'playing' && !actOpen.current /* (a game in his hands is never cut by the goal's film: it is told as he lets go) */ && Lv.sent < Lv.tl.events.length) {
          const evs = liveDue(Lv.tl, Lv.sent, sim.t - Lv.t0)
          if (evs.length) { Lv.sent += evs.length
            const seen = inStand(sp, sim.x, sim.z), first = seen ? evs.find(e => e.kind === 'goal') : undefined
            // another goal of ours: a short one, straight into it (film.ts → GOAL_AGAIN)
            if (first && Lv.filmed) { againRef.current = Lv.tl.events.slice(0, Lv.sent).filter(e => e.kind === 'goal').length - 1
              playFilm('goal-again', () => sayLive(Lv, evs, 'seen'), Lv.of) }
            else if (first) { Lv.filmed = true; goalScore.current = scoreOf(Lv, first); const cur = playRef.current.state
              if (!cur.flags[goalFlag(Lv.of)]) setPlay({...playRef.current, state: {...cur, flags: {...cur.flags, [goalFlag(Lv.of)]: 'seen'}}})
              goalLine.current = lineOf(Lv, first, 'seen'); playFilm('the-goal', () => { window.setTimeout(() => cue(club.id === 'hapoel-tel-aviv' ? 'sing' : 'after'), 700) } /* (the film has said whose it was: it is not said again) */, Lv.of); sayLive(Lv, evs.filter(e => e !== first), 'seen', 1200) }
            else sayLive(Lv, evs, seen ? 'seen' : 'heard')
            // half-time beside him: the one at his shoulder says something, once the line of the half (or the goal's film before it) has been read
            if (seen && evs.some(e => e.kind === 'half') && holdRef.current === Lv.of && Lv.of !== TITLE_NIGHT) halfAt.current = sim.t + 3
            window.setTimeout(persist, 0) } }
        // the stand talks while he watches (story/match-stand.ts): a line over a head, and the game goes on
        if (sp && Lv && Lv.t0 !== null && fno % 10 === 0 && scr === 'playing' && Lv.of !== TITLE_NIGHT && !matchEnd.current && !filmRef.current && !actOpen.current && ambRef.current && inStand(sp, sim.x, sim.z)) {
          const st = standTalk.current, cur = playRef.current, sec = sim.t - Lv.t0, seen = Lv.tl.events.slice(0, Lv.sent).filter(e => e.kind === 'goal')
          if (st.key !== Lv.key) standTalk.current = {key: Lv.key, ball: null, was: null, lastAt: sec, lastBy: null, sawAt: null}
          else { st.sawAt = seen.length ? seen[seen.length - 1]!.t : null
            const now = {sec, seconds: Lv.tl.seconds, half: Lv.tl.events.find(e => e.kind === 'half')?.t, ball: st.ball, was: st.was, sawAt: st.sawAt, next: Lv.tl.events[Lv.sent]?.t ?? null, lastAt: st.lastAt, lastBy: st.lastBy, by: companyNow(), age: cur.state.age, lost: Lv.tl.ours < Lv.tl.theirs}
            const row = halfAt.current === null ? standLine(cur.state.flags, now) : null
            if (row) { st.lastAt = sec; st.lastBy = row.by; st.was = row.when; sayInStreet(ambRef.current, row.by === 'row' ? rowSpot(row.id) : row.by, standKey(row), [])
              setPlay({...cur, state: {...cur.state, flags: {...cur.state.flags, [standFlag(row.id)]: true}}}) }
            st.ball = null } }
        // a night of the club (story/lived.ts): what the one beside him says at his place, and what it asks him while it is on
        if (sp && Lv && Lv.t0 !== null && fno % 10 === 4 && scr === 'playing' && holdRef.current === Lv.of && !matchEnd.current && !filmRef.current && !askedOrPlaying() && inStand(sp, sim.x, sim.z)) {
          const pl = playRef.current, way = pl.plan?.split('/')[1] ?? '', mm = missionById(Lv.of), sec = sim.t - Lv.t0, meet = mm?.lived?.meet?.[way], at = turnInMatch(mm), by = companyNow()
          if (meet && by && sec > 5 && !pl.state.flags[metAt(Lv.of)]) { setPlay({...pl, state: {...pl.state, flags: {...pl.state.flags, [metAt(Lv.of)]: true}}}); window.setTimeout(persist, 0); openTalkRef.current(by, meet) }
          else if (at !== null && mm && !pl.choice && !pl.asked && sim.t >= turnAgain.current && momentAt(Lv.tl, sec) >= at && sec < Lv.tl.seconds - (turnAgain.current ? 1 : 6)) { setPlay({...pl, asked: true}); putTurnRef.current(mm) } }
        // what the whistle asks on a night that ends at home, when he looked away from it (or the page was closed on it): it is put to him again
        if (fno % 10 === 7 && scr === 'playing' && shellRef.current.screen === 'playing' && !holdRef.current && !matchEnd.current && !filmRef.current && !askedOrPlaying() && sim.t >= turnAgain.current) { const pl = playRef.current, mm = pl.plan ? missionById(pl.plan.split('/')[0]!) : null
          if (mm && whistleOwed(mm, pl)) { setPlay({...pl, asked: true}); putTurnRef.current(mm) } }
        if (halfAt.current !== null && sim.t >= halfAt.current && fno % 10 === 0 && scr === 'playing' && !filmRef.current && !actOpen.current) { halfAt.current = null
          const by = companyNow(), cur = playRef.current, row = by && holdRef.current && sp && inStand(sp, sim.x, sim.z) ? halfRow(cur.state.flags, {who: by, age: cur.state.age, mission: holdRef.current}) : null
          if (row) { setPlay({...cur, state: {...cur.state, flags: halfSaid(cur.state.flags, row)}}); openScript(halfTalk(row)); window.setTimeout(persist, 0) } }
        // the last minutes, while it is still open (film.ts → CLOSING): once a night, and only as far as he has seen
        if (sp && Lv && Lv.t0 !== null && fno % 10 === 0 && scr === 'playing' && holdRef.current === Lv.of && Lv.of !== TITLE_NIGHT && !filmRef.current && !actOpen.current && playRef.current.state.flags['match:closing'] !== Lv.key && inStand(sp, sim.x, sim.z)) {
          const last = Lv.tl.events[Lv.sent - 1], open = Lv.tl.order === 'recorded'
          if (closingDue({sec: sim.t - Lv.t0, seconds: Lv.tl.seconds, us: open ? last?.us ?? 0 : Lv.tl.ours, them: open ? last?.them ?? 0 : Lv.tl.theirs, next: Lv.tl.events[Lv.sent]?.t ?? null})) {
            playFilm('closing-minutes', null, Lv.of)
            const cur = playRef.current; setPlay({...cur, state: {...cur.state, flags: {...cur.state.flags, 'match:closing': Lv.key, [MATCH_CLOSINGS]: Number(cur.state.flags[MATCH_CLOSINGS] ?? 0) + 1}}}); window.setTimeout(persist, 0) } }
        // the lads' view still owed after a reload (title-night.ts → viewOwed): beside him again, and the line again
        if (fno % 10 === 5 && scr === 'playing' && !filmRef.current && !actOpen.current) { const pl = playRef.current, [mid, ap] = (pl.plan ?? '').split('/'), mm = mid === TITLE_NIGHT ? missionById(mid) : null, vl = viewOwed(pl.state.flags, mm, ap)
          if (mm && vl) { const by = besideNow(mm, ap, {met: true, held: false, over: false}); besideRef.current = stayBeside(besideRef.current, run, by, 0); if (by) openTalkRef.current(by, vl) } }
        // whoever gave him the way has one more thing to ask, and says it himself while they still stand together (story/ultras.ts)
        if (fno % 10 === 5) { if (scr !== 'playing' || shellRef.current.screen !== 'playing' || filmRef.current || actOpen.current || callRef.current || pgRef.current || pgCarry.current) askAt.current = sim.t + 1
          else if (sim.t > askAt.current && !holdRef.current && level.hood?.city && !askedOrPlaying() && !dueNow(run, playRef.current)) { const st = playRef.current.state, [mid = '', way = ''] = (playRef.current.plan ?? '').split('/'), m = missionById(mid), p = m ? stage?.personAt(m.giver) ?? null : null
            const j = m && p && Math.hypot(p.x - sim.x, p.z - sim.z) < 9 ? ultraFirst({id: mid, way, giver: m.giver, state: st, flares: flaresAllowed(club.id, yearOf(club.born, st.age)), recent: recentOf(st.flags)}) : null
            if (j && putRef.current !== `${mid}:${j}`) { putRef.current = `${mid}:${j}`; stageRef.current?.actSoon?.(def3d(ULTRAS[j].act).kind); openScript(ultraTalk(j)) } } }
        // THE CALL (story/call.ts): the moment of the game has come; the one who gives the mission asks him, or the moment itself does when he is not beside him
        if (fno % 10 === 5 && scr === 'playing' && shellRef.current.screen === 'playing' && !filmRef.current && !actOpen.current) {
          const cl = callRef.current, st = playRef.current.state, left = !cl ? turnAgain.current : cl.mission && cl.again && !cl.asked ? cl.at : 0, tg = left && sim.t > left - 10 ? stepTarget(run.level, sim) : null
          // (he walked away from the question and has come to the next thing: it is put to him there, not later)
          const come = !!tg && Math.hypot(tg.x - sim.x, tg.z - sim.z) < tg.r + 0.4
          // a turn that waited for the game, or was open when he left the game: it is put to him now
          if (gateWaits.current && scr === 'playing' && !filmRef.current && !askedOrPlaying()) { const pl = playRef.current, mine = pl.plan?.split('/')[0] === gateWaits.current; if (!mine || pl.choice) { gateWaits.current = null; if (mine) { raiseRef.current = {until: performance.now() / 1000 + RAISE_FOR, lifted: false}; atGateRef.current() } } }
          if (!askedOrPlaying() && sim.t - freeAt.current > 0.9 && (come || sim.t >= turnAgain.current) && dueNow(run, playRef.current)) { turnAgain.current = 0; afterwardRef.current() }
          // the way he chose is his yes (rule life-one-yes): what he said he would do begins, and nobody asks him about it again
          else if (cl?.mission && !cl.asked && sim.t >= cl.at && saidYes({mission: cl.mission, plan: playRef.current.plan})) { const who = missionById(cl.mission)?.giver ?? 'mate'
            callRef.current = null; setPlay({...playRef.current, state: applyEffects(st, callEffects({mission: cl.mission, act: cl.act, who, yes: true, state: st})).state}); setAct(cl.act); window.setTimeout(persist, 0) }
          else if (cl && !cl.asked && (come || sim.t >= cl.at)) { const who = cl.mission ? missionById(cl.mission)?.giver ?? 'mate' : 'mate', p = stage?.personAt(who) ?? null, here = !!p && Math.hypot(p.x - sim.x, p.z - sim.z) < 7
            const script = callScript({act: cl.act, who, state: st, here, lead: !cl.mission, mission: cl.mission})
            if (cl.mission && !asksHim(st, who)) { callRef.current = null; setPlay({...playRef.current, state: applyEffects(st, callEffects({mission: cl.mission, act: cl.act, who, yes: false, state: st})).state}) } else callRef.current = {...cl, asked: true}
            openScript(script) }
        }
        // a night whose last word waits at home (story/lived.ts): it is held at his place like any other, and the way home opens after it
        if (fno % 10 === 0 && scr === 'playing' && !holdRef.current && run.job === 'active' && run.level.steps[sim.step - 1]?.key === 'story.o.reach.barrier') { const pl = playRef.current, mid = pl.plan?.split('/')[0] ?? '', mm = missionById(mid)
          if (mm?.lived?.end === 'home' && nights[mid]?.match && !livedAs(pl.state.flags, mid)) { holdRef.current = mid; feelInside(feelRef.current); setFeelHud(v => v && {...v, clock: null}); setWaypoint(null); waypointRef.current = null; outSince.current = null; setObjIx(-1); walkOver(run) }
          else if (mm?.lived?.end === 'home' && mm.turnAtWhistle && !nights[mid]?.match && !between.current && !livedAs(pl.state.flags, mid) && sp && (inStand(sp, sim.x, sim.z) || atBarrier(sp, sim.x, sim.z))) wholeMatch.current(mid) }
        // the chapter finishes at full time, or when he walks out of the ground with only what he has lived (liveMatch.ts → chapterEnd)
        { const hd = holdRef.current, Lh = liveM.current
          if (hd && sp && Lh && Lh.of === hd && fno % 10 === 0 && scr === 'playing') {
            if (Lh.t0 === null && !gateFresh()) Lh.t0 = sim.t   // (the kick-off of the day was spent before: the match starts now)
            const sec = sim.t - (Lh.t0 ?? sim.t), inGround = inStand(sp, sim.x, sim.z) || atBarrier(sp, sim.x, sim.z)
            if (inGround) outSince.current = null; else if (outSince.current === null) outSince.current = sim.t
            const outFor = outSince.current === null ? 0 : sim.t - outSince.current
            // the title night (rule life-title-night-2000): in the closing minutes the end spills onto the grass and the one beside
            // him keeps him where he is, a beat on the match clock (titleTick), once; the whistle waits for it
            const kb = keptBack(missionById(hd), playRef.current.plan?.split('/')[1])
            let end = kb ? null : chapterEnd({sec, seconds: Lh.tl.seconds, sent: Lh.sent, total: Lh.tl.events.length, outFor})
            if (kb) { const cur = playRef.current, ph0 = keptPhase(cur.state.flags, hd)
              const tk = titleTick({phase: ph0, sec, seconds: Lh.tl.seconds, sent: Lh.sent, total: Lh.tl.events.length, outFor, inGround, playing: true, busy: !!filmRef.current || actOpen.current})
              if (tk.phase && tk.phase !== ph0) { setPlay({...cur, state: {...cur.state, flags: {...cur.state.flags, [keptFlag(hd)]: tk.phase}}}); window.setTimeout(persist, 0) }
              if (tk.do === 'see') { cue('roar'); raiseRef.current = {until: performance.now() / 1000 + RAISE_FOR, lifted: false}; showBanner('major', w(KEPT_SEE_LINE)) }
              if (tk.do === 'say') openTalkRef.current(kb.by, kb.line)
              end = tk.end }
            if (end) { const mh = missionById(hd), by = companyNow(), way = playRef.current.plan?.split('/')[1], homeward = mh?.lived?.end === 'home'
              { const p0 = playRef.current; setPlay({...p0, state: {...p0.state, flags: {...p0.state.flags, [livedFlag(hd)]: livedMark({end, by: end === 'left' || inGround ? by : null, minute: minuteAt(sec, Lh.tl.seconds, Lh.tl.long)}), ...(end === 'full-time' ? {'story:been-inside': true} : {})}}}) }
              lastWord.current = end === 'full-time' && inGround && by && mh?.lived?.end === 'stand' && way ? {by, key: mh.lived.last ?? `story.s.${hd}.end`} : null
              holdRef.current = null; matchEnd.current = end; pendingDone.current = !homeward; setMatchMin(null)
              // the walk home, once he is back in the street: only after a night lived to the whistle, and it prints nothing of it (film.ts → walkHomeOf)
              { const wh = walkHomeOf({lived: end === 'full-time', ours: Lh.tl.ours, theirs: Lh.tl.theirs, decided: decidedOf(Lh.night)}); if (wh && !bridgeSeen.current.has(`home:${Lh.key}`)) { bridgeSeen.current.add(`home:${Lh.key}`); { const s0 = playRef.current.state; askBridge.current({id: wh, out: true, until: dayIndex(s0.week, s0.day) + 1}) } } }
              halfAt.current = null
              // the whistle in the stand, by how it ended (film.ts → WHISTLE_*): what he said at half-time comes back; then the night's cards
              const oc = decidedOf(Lh.night) ?? outcomeOf(Lh.night.match)
              // (the way home goes on from here: what the whistle asks is asked now, and he is given back his steps)
              const on = !homeward ? () => afterwardRef.current() : () => { matchEnd.current = null; setObjIx(openStep(run)); window.setTimeout(persist, 0)
                const pl = playRef.current, asks = end === 'full-time' && mh?.turnAtWhistle && !pl.choice && !pl.asked; if (asks) { setPlay({...pl, asked: true}); putTurnRef.current(mh!) } }
              if (end === 'full-time' && !kb && oc && inGround) playFilm(`whistle-${oc}`, on, hd); else on() }
          } }
        // the match is over and answered, and the last word waits at home: the road there is cut, once (story/play.ts → homeAfter)
        if (sp && fno % 10 === 7 && scr === 'playing' && !holdRef.current && !between.current && !matchEnd.current && !filmRef.current && !askedOrPlaying() && !pgStood.current && sim.t >= turnAgain.current && inStand(sp, sim.x, sim.z)) { const pl = playRef.current, at = livedAs(pl.state.flags, pl.plan?.split('/')[0] ?? '')?.end === 'full-time' ? homeAfter(run, pl) : null
          if (at) { const q = handBack(level, at.x, at.z); sim.x = q.x; sim.z = q.z; sim.vx = 0; sim.vz = 0; sim.heading = at.face; wholeOn.current = null; outSince.current = null; landDay(clockRef.current + 30); if (goneBy.current) goneBy.current.days = 0 /* (the evening of that same match) */; slateRef.current(true); turnAgain.current = sim.t + 1.4; setObjIx(openStep(run)); window.setTimeout(persist, 0) } }
        // (the game of a night with no row is on the grass while he is in the ground, and after its whistle it is over)
        if (wholeOn.current && !between.current && fno % 10 === 3 && !(sp && (inStand(sp, sim.x, sim.z) || atBarrier(sp, sim.x, sim.z) || inTunnel(sp, sim.x, sim.z)))) wholeOn.current = null
        // the small moments of a matchday (story/slice.ts): their piece of a match, from the gate to the end of the moment
        if (sp && fno % 10 === 3 && scr === 'playing') { const pl = playRef.current, [mid = '', way = ''] = (pl.plan ?? '').split('/'), mm = pl.state.day === MATCHDAY && pl.plan ? missionById(mid) : null, s = sliceOf(mm, way)
          const inG = inStand(sp, sim.x, sim.z) || atBarrier(sp, sim.x, sim.z) || inTunnel(sp, sim.x, sim.z), was = sliceRef.current
          if (s && was?.of !== pl.plan) sliceRef.current = {of: pl.plan!, s, tl: sliceMatch(s), came: null, t0: null, rail: null, base: 0, heard: 0, line: sliceLine(mm, way), word: 'owed'}
          else if (!s && was && (!inG || pl.state.day !== MATCHDAY)) { sliceRef.current = null; setSliceNow(null) }
          const L = sliceRef.current
          if (L && inG && L.came === null) { L.came = sim.t
            // (a match that is already on is not begun again for him: its whistle was before he came)
            if (!L.s.kick && L.s.from !== null) { const key = `w${pl.state.week}d${pl.state.day}`; if (pl.state.flags['stand:kick-off'] !== key) setPlay({...pl, state: {...pl.state, flags: {...pl.state.flags, 'stand:kick-off': key}}}) } }
          // what is said in his ear up here, and the game of his way on it (never at the door of the house: job.ts → sliceLine)
          if (L && L.word === 'saying') L.word = 'over'
          if (L && L.t0 !== null && L.rail === null) L.rail = sim.t
          if (L && mm && L.rail !== null && sim.t - L.rail >= SEES_IT && L.word === 'owed' && inG && !filmRef.current && !pgRef.current && !pgStood.current && !callRef.current && shellRef.current.screen === 'playing') {
            const own = pl.state.flags[`act:${mid}`] ? null : wayAct(mm, way)?.act ?? null
            if (L.line) { L.word = 'saying'; besideRef.current = stayBeside(besideRef.current, run, L.line.who, 0); openTalkRef.current(L.line.who, L.line.say) }
            else { L.word = 'over'; if (own) callFor(own, mid) } }
          const game = !!pgRef.current || !!pgStood.current || (!!L && (L.word !== 'over' || askedOrPlaying())) || playOwed(feelRef.current.ch, run.level, sim, !!pgRef.current) !== null
          // (the end counts the first ball in: it does not roll before they have)
          if (L && L.t0 !== null && L.s.kick && game) { L.t0 = sim.t; L.base = 0 }
          // (his hands are busy: the whistle that is not this moment's waits for him, slice.ts → busySec)
          if (L && L.t0 !== null && game) { const s0 = sliceSec(L, sim.t); if (s0 !== null && L.heard < s0) L.t0 += Math.min(sim.t - L.t0, s0 - Math.max(busySec(L.s, s0), L.heard)) }
          if (L && L.t0 !== null) { const sec = sliceSec(L, sim.t), at = sliceAge({...L, t0: L.t0}, sim.t), goal = L.tl.events.find(e => e.kind === 'goal'), half = L.tl.events.find(e => e.kind === 'half')!, end = L.tl.seconds
            const passed = (t: number) => sec !== null && L.heard < t && sec >= t
            if (passed(half.t) || passed(end)) { cue('whistle'); if (passed(end)) window.setTimeout(() => cue('swell'), 500) }
            const up = !!goal && passed(goal.t); if (sec !== null) L.heard = sec
            const now = sec === null ? 'soon' as const : sec >= end ? 'after' as const : L.s.rest && sec >= half.t ? 'break' as const : 'now' as const; setSliceNow(v => (v === now ? v : now))
            if (up && inG && !filmRef.current && !game) { againRef.current = 2; playFilm('goal-again', null, holdRef.current) }
            else if (mm && holdRef.current === mid && !game && !filmRef.current && !askedOrPlaying() && shellRef.current.screen === 'playing') {
              if (inG) outSince.current = null; else if (outSince.current === null) outSince.current = sim.t
              const left = outSince.current !== null && sim.t - outSince.current >= LEAVE_AFTER
              if (!left && !pl.choice && mm.complication) { if (!pl.asked && at >= L.s.ask && sim.t >= turnAgain.current) { setPlay({...pl, asked: true}); putTurnRef.current(mm) } }
              else if (left || at >= L.s.last) { holdRef.current = null; pendingDone.current = true; outSince.current = null; setMatchMin(null)
                const home = () => { afterwardRef.current(); if (!upRef.current) homeFrom.current = clockRef.current % 1440 } /* (the glass keeps where the match is: it never says "any minute now" after the whistle) */
                // the last thing this afternoon asked of him, and the match is still on: he sees it out, and the evening with it (next-up.ts → restOf)
                const rest = !left && restOf(pl.state, mm, way, pl.choice ?? null, sec, st => focusOf(newPlay(st)))
                const on = !rest ? home : () => { const to = Math.max(sliceHour(SLICES['md16-whistle']!), clockRef.current % 1440 + 12); restHours.current = {from: clockRef.current % 1440, to}; leadRead.current = 0
                  playFilm('match-rest', () => { restHours.current = null; if (clockAt === undefined) clockRef.current += to + 30 - clockRef.current % 1440 /* (and the road home) */
                    const c = playRef.current; setPlay({...c, state: {...c.state, flags: {...c.state.flags, [MATCH_RESTS]: Number(c.state.flags[MATCH_RESTS] ?? 0) + 1}}})
                    const Le = sliceRef.current; if (Le) { Le.t0 = run.sim.t; Le.base = end + 5; Le.heard = end + 5; setSliceNow('after') } home() }, mid) }
                // (he came before it began: the warm-up is over, and the match he came for starts)
                const key = `w${pl.state.week}d${pl.state.day}`
                if (!left && L.s.from === null && !rest /* (the evening of it begins with the match: one film, not two) */ && pl.state.flags['stand:kick-off'] !== key) { setPlay({...pl, state: {...pl.state, flags: {...pl.state.flags, 'stand:kick-off': key}}}); cue('whistle'); cue('swell'); playFilm('kick-off', on, null) } else on() } } } }
        // the clock on the glass: the minute only, while the match is on and he is in the ground, held chapter or free matchday (liveMatch.ts → minuteAt)
        { const Lc = liveM.current
          if (sp && fno % 10 === 0 && scr === 'playing') {
            const sec = Lc && Lc.t0 !== null ? sim.t - Lc.t0 : -1, on = Lc && sec >= 0 && sec < Lc.tl.seconds && !matchEnd.current && (inStand(sp, sim.x, sim.z) || atBarrier(sp, sim.x, sim.z))
            const Ls = sliceRef.current, ss = Ls && Ls.t0 !== null && holdRef.current ? sliceSec(Ls, sim.t) : null
            setMatchMin(m0 => { const m1 = on && Lc ? minuteAt(sec, Lc.tl.seconds, Lc.tl.long) : ss !== null && ss < Ls!.tl.seconds ? minuteAt(ss, Ls!.tl.seconds, Ls!.tl.long) : null; return m0 === m1 ? m0 : m1 }) } }
        // U14 / U15: on a matchday the walkway is the terrace and the tunnel is the concourse (terrace.ts, concourse.ts)
        if (fno % 10 === 0) { const Lz = liveM.current, crowd = !!Lz || playRef.current.state.day === MATCHDAY, z = sp && crowd ? (onWalkway(sp, sim.x, sim.z) ? 'walkway' as const : inTunnel(sp, sim.x, sim.z) && sp.wallZ - sim.z < WAY.t0 /* before the turnstile: nothing lies over the climb */ ? 'tunnel' as const : null) : null
          // the playable door in the shut years (groundEra.ts): the gate is fenced, so he stays on the street side of it
          if (sp && scr === 'playing' && groundShut() && sim.z < sp.wallZ && inTunnel(sp, sim.x, sim.z)) { sim.z = sp.wallZ + 1.5; sim.vx = 0; sim.vz = 0; sim.heading = 0 }
          // the two routes in (standRoute.ts): settled in the street, fixed at the gate he walks through
          if (sp && crowd) { const st0 = playRef.current.state, night = Lz?.of ?? `w${st0.week}d${st0.day}`
            if (routeRef.current?.night !== night) { routeRef.current = {night, locked: false, called: false}; setRouteNow(null) }
            const rt = routeRef.current
            if (!rt.locked) {
              standMode.current = storyStand(); awayAt.current = awayTonight(playRef.current.plan?.split('/')[0])
              // the callback: as he nears the ground, where he stood the last home night (once)
              const awayNow = awayNight(nights[playRef.current.plan?.split('/')[0] ?? ''])
              if (!rt.called && sim.z >= sp.wallZ && sim.z < sp.wallZ + 40) { rt.called = true; const last = awayNow ? null : routeCallback(st0.flags, night)
                if (last) { const rc = standRoute(club.id, last, {endName: endNameRef.current}); showBanner('minor', w(rc.callback, rc.gate ? {gate: rc.gate} : undefined)) } }
              // the other real gate in the street (Gate 7 at Bloomfield, owner decision 1): the one street trigger, with every
              // guard (playing, no film, not on the bus or driving, the ground open, once a night, 5 s after a cut)
              // A gate that is not his tonight (a child at Gate 5, a story night for the other stand) turns him back toward
              // the right one with a short line (standRoute.ts turnBack); he is never let in at one and told it was the other.
              const who = {age: st0.age, mission: playRef.current.plan?.split('/')[0] ?? null, approach: playRef.current.plan?.split('/')[1] ?? null, away: awayNow}
              const sendBack = (tb: {key: string; gate: string | null}) => { if (sim.t - turnAt.current > 6) { turnAt.current = sim.t; cue('door'); showBanner('minor', w(tb.key, tb.gate ? {gate: tb.gate} : undefined)) } }
              if (extraGate && scr === 'playing' && !filmRef.current && !busRef.current && !carRef.current?.driving && !groundShut()
                && !gateNights.current.has(night) && sim.t - gateCutAt.current > 5 && atStreetGate(extraGate, sim.x, sim.z) && !inStand(sp, sim.x, sim.z)) {
                const tb = gates.door ? turnBack(club.id, extraGate.stand, who) : null
                if (tb) sendBack(tb)
                else { gateCutAt.current = sim.t; gateNights.current.add(night); enterRoute(extraGate.stand, night) } }
              // or the playable door (Gate 5 at Bloomfield), shut in the shut years
              // (nobody asks him for a gate in the middle of the match he has been standing in: he was only down under the stand)
              else if (!upRef.current && !(upYes.current && upYes.current === playRef.current.plan?.split('/')[0]) && scr === 'playing' && !filmRef.current && !groundShut() && sim.z < sp.wallZ && inTunnel(sp, sim.x, sim.z)) {
                const tb = gates.door && extraGate ? turnBack(club.id, gates.door, who) : null
                if (tb) { sim.z = sp.wallZ + 1.5; sim.vx = 0; sim.vz = 0; sim.heading = 0; sendBack(tb) }
                else enterRoute(gates.door ?? standMode.current, night) }
            } }
          // no crowd today: no route, so neither its tag nor its sound reaches the empty stand
          else if (routeRef.current) { routeRef.current = null; setRouteNow(null) }
          { const ig = !!sp && (inStand(sp, sim.x, sim.z) || atBarrier(sp, sim.x, sim.z)); setInGround(v => v === ig ? v : ig) }
          setStandZone(z0 => (z0 === z ? z0 : z)); if ((z === 'walkway' || !sp) && !walkInRef.current?.floor) walkInRef.current = null } }
      // after school hours nobody is in the yard: its children leave the level too (a stander is solid in the sim)
      if (fno % 30 === 0) { const now = crewsNow(level.standers, level.hood?.crews ?? [], {clock: clockRef.current, ground: groundFull({matchday: playRef.current.state.day === 6, clock: clockRef.current, live: (!!liveM.current && liveM.current.t0 !== null) || !!sliceRef.current, film: !!filmRef.current || stays()})}); if (now) level.standers.splice(0, level.standers.length, ...now) }
      // the first minutes (entry.ts): one hint at a time, from what he has done; gone once he has talked to whoever has the first goal
      if (fno % 6 === 0 && firstRef.current) { const f = firstRef.current, hp0 = level.hood?.home
        // (only the first offer's talk counts: a line on the way is not "he has talked")
        if (scr === 'dialogue' && !wokeRef.current) f.talked = true
        f.moved = Math.max(f.moved, Math.hypot(sim.x - f.x, sim.z - f.z))
        const g = focusOf(playRef.current)?.giver ?? null, gp = g ? level.hood?.people.find(q => q.id === g) : null
        const h = firstHint({moved: f.moved, inFlat: !!hp0 && roomAt(hp0, sim.x, sim.z) !== null, toGiver: gp ? Math.hypot(gp.x - sim.x, gp.z - sim.z) : null, talked: f.talked, touch: touchRef.current, t: (performance.now() - f.t0) / 1000})
        if (!h) { firstRef.current = null; setHint(null); showBanner('minor', w('story.entry.hint.done')) }
        else if (h.hint !== hintRef.current) { hintRef.current = h.hint; setHint({step: h.hint, text: w(h.key)}) } }
      if (fno % 6 === 0) { const hp = level.hood?.home, yp = level.hood?.yard, u = scr !== 'playing' || busRef.current ? null : /* A1 (audit 18.12): a person in reach owns the press — the button says "Talk to …" */ personNear(run) && !carRef.current?.driving && !(threshRef.current && threshRef.current !== 'due' && thresholdHis(threshRef.current, sim)) ? null : (busStopAt(sim.x, sim.z) !== null ? 'bus' as const : null) ?? (carRef.current && wheelAt({driving: carRef.current.driving, car: carRef.current.car, x: sim.x, z: sim.z, flags: playRef.current.state.flags}) ? 'car' as const : null) ?? (castSpotAt(sim.x, sim.z) ? 'cast' as const : null) ?? (shopSpotAt(sim.x, sim.z) ? 'shop' as const : null) ?? (venueSpotAt(sim.x, sim.z) ? 'venue' as const : null) ?? (hp && roomAt(hp, sim.x, sim.z) !== null ? petUseAt(hp, sim.x, sim.z) : null) ?? (hp ? homeUse(hp, sim.x, sim.z, doorScarfThere(playRef.current.state)) : null) ?? (yp ? schoolUse(yp, sim.x, sim.z) : null) ?? (level.hood?.court && !inMorning(playRef.current.state) /* (the match he is in, not a game to two) */ && inCircle(level.hood.court, sim.x, sim.z) ? 'court' as const : null) ?? (threshRef.current && threshRef.current !== 'due' && thresholdHis(threshRef.current, sim) ? 'ball' as const : null) ?? (() => {
          // a scene of the screenplay that is there where he stands (scenes.ts): the glass says so, and looking is his
          // (never beside somebody he could talk to: the press there is the talk's, and a scene waits a step away)
          if (scr !== 'playing' || personNear(run)) return null
          const h = level.hood!, ps = playRef.current.state, rm = hp ? roomAt(hp, sim.x, sim.z) : null, at: SceneAt[] = []
          if (rm === 'room' || rm === 'living' || rm === 'hall') at.push(rm)
          if (h.court && inCourt(h.court, sim.x, sim.z) && !inMorning(playRef.current.state)) at.push('court')
          if (h.stand && atBarrier(h.stand, sim.x, sim.z)) at.push('barrier')
          for (const id of ['corner', 'kiosk'] as const) { const q = h.places.find(pl => pl.id === id); if (q && Math.hypot(q.x - sim.x, q.z - sim.z) < 4) at.push(id) }
          // (and an echo of something his hands once did comes back here, once: a line in the street that asks nothing)
          if (at.length && fno % 30 === 0) { const ec = echoAt({age: ps.age, at, flags: ps.flags, busy: !!playRef.current.plan})
            if (ec) { setPlay({...playRef.current, state: {...ps, flags: {...ps.flags, [echoFlag(ec.id)]: true}}}); cue('objective'); showBanner('major', hoodWord(`hood.echo.${ec.id}`), hoodWord(`hood.echo.${ec.id}.sub`), undefined, shownOnce(`hood.echo.${ec.id}`, `hood.echo.${ec.id}.sub`)); window.setTimeout(persist, 0); return null } }
          // the street radio at the kiosk: the season's results he has lived, as recorded, once a week (streetRadio.ts)
          if (at.length && fno % 30 === 15) { const rl = seasonOnRadio({done: ps.done, nights, year: yearOf(club.born, ps.age)})
            if (radioNow({at, week: ps.week, flags: ps.flags, lines: rl})) { setPlay({...playRef.current, state: {...ps, flags: {...ps.flags, [radioFlag(ps.week)]: true}}}); cue('click'); showBanner('minor', hoodWord('hood.radio.title'), rl.join(' · ')); window.setTimeout(persist, 0) } }
          // (Mum's loaf first: the kiosk is folding up — bread.ts)
          if (breadRef.current?.phase === 'out' && at.includes('kiosk')) { if (sceneRef.current) { sceneRef.current = null; setSceneNow(null) } return 'bread' as const }
          const sc = at.length && othersMeet(ps) ? sceneAt({age: ps.age, at, flags: ps.flags, busy: !!playRef.current.plan, matchday: ps.day === 6, week: ps.week}) : null
          // (with no scene there, the kiosk's window has this week's shirt: shirtEye.ts)
          const eye = !sc && at.includes('kiosk') && !playRef.current.plan && shirtEye({things: club.things, born: club.born, age: ps.age, week: ps.week, flags: ps.flags}) ? 'the-eye' : null
          // (and at the corner, once a year, the away list is pinned up: trip.ts)
          const trip = !sc && !eye && at.includes('corner') && tripNow({age: ps.age, matchday: ps.day === 6, busy: !!playRef.current.plan, flags: ps.flags}) ? 'the-list' : null, sid = openingSeen.current && wokeRef.current ? null /* (his father is on his way to him: nothing else asks for him first) */ : sc?.id ?? eye ?? trip
          if (sid !== sceneRef.current) { sceneRef.current = sid; setSceneNow(sid) }
          return sid ? 'scene' as const : null })() ?? (() => {
          // the song (chant.ts): at the barrier or in the stand, after kick-off, once a matchday
          const sp = level.hood?.stand, ps = playRef.current.state, key = `w${ps.week}d${ps.day}`
          if (scr !== 'playing' || !sp || pgStood.current || !(atBarrier(sp, sim.x, sim.z) || inStand(sp, sim.x, sim.z)) || (personNear(run) && !(chantRef.current && !chantRef.current.over) && !(shutRef.current && !shutRef.current.over) && !dispRef.current)) return null
          // (a small moment of a match is about one thing: no card, no song and no picture is offered on top of it; what is in his hands already goes on)
          if (sliceRef.current && (holdRef.current || upRef.current) && !dispRef.current && !(chantRef.current && !chantRef.current.over) && !(shutRef.current && !shutRef.current.over)) return null
          // (first, as the teams come out, the card that comes down the row: display.ts)
          if (!(chantRef.current && !chantRef.current.over) && !(shutRef.current && !shutRef.current.over) && (dispRef.current || canLift({age: ps.age, kicked: ps.flags['stand:kick-off'] === key, flags: ps.flags, dayKey: key, scene: isMatchScene(playRef.current.plan?.split('/')[0]) || !!sliceRef.current}))) return 'display' as const
          if ((chantRef.current && !chantRef.current.over) || !underCoat(playRef.current.plan) && canChant({age: ps.age, kicked: ps.flags['stand:kick-off'] === key, flags: ps.flags, dayKey: key})) return 'chant' as const
          // (the song is over, or not his to start: the camera — shutter.ts; where he stands is the angle the picture keeps)
          if ((shutRef.current && !shutRef.current.over) || canShoot({age: ps.age, kicked: ps.flags['stand:kick-off'] === key, flags: ps.flags, dayKey: key})) { angleRef.current = inStand(sp, sim.x, sim.z) ? 'stand' : 'barrier'; return 'camera' as const }
          return null })() ?? (scr === 'playing' && !personNear(run) && fixtureAt(sim.x, sim.z) ? 'venue' as const : null); if (u === 'dog') setPetAsks(!!stageRef.current?.pet?.()?.asks); if (u !== useRef_.current) { useRef_.current = u; setUseAt(u)
        // (walking off the lines stops the game: nothing is lost, it simply goes on without him)
        if (u !== 'chant' && chantRef.current && !chantRef.current.over) chantEvents([{k: 'over', blocks: chantRef.current.blocks, carried: false}])
        if (u !== 'camera' && shutRef.current && !shutRef.current.over) rollOver({...shutRef.current, over: true})
        // (he walks off with the card in his hand: it never went up, and nothing is said about it; next matchday another comes down the row)
        if (u !== 'display' && dispRef.current) { dispRef.current = null; setLifting(false) }
        if (u !== 'radio' && tuneRef.current) { tuneRef.current = null; setTuning(false) } } }
      // Mum's loaf (bread.ts): she calls as he steps out; through the door with the bag it is on the table
      if (fno % 6 === 3 && scr === 'playing' && level.hood?.home) homeTalkRef.current(roomAt(level.hood.home, sim.x, sim.z))
      if (fno % 6 === 3 && scr === 'playing' && level.hood?.home) { const inside = roomAt(level.hood.home, sim.x, sim.z) !== null, ps = playRef.current.state, br = breadRef.current
        if (insideRef.current && !inside && !br && !threshRef.current && !wokeRef.current && breadNow({age: ps.age, week: ps.week, matchday: ps.day === 6, busy: !!playRef.current.plan, flags: ps.flags})) {
          breadRef.current = breadStart(performance.now() / 1000); setPlay({...playRef.current, state: {...ps, flags: {...ps.flags, [breadFlag(ps.week)]: 'asked'}}})
          if (!waypointRef.current) { setWaypoint('kiosk'); waypointRef.current = 'kiosk' }
          cue('objective'); showBanner('major', hoodWord('hood.bread.call'), hoodWord('hood.bread.call.sub')); window.setTimeout(persist, 0) }
        else if (inside && br) { const end = breadHome(br); if (end) breadEnd(end, br.slate) }
        // (the front door: a sound every time he goes through it, in or out)
        if (insideRef.current !== inside) cue('door')
        insideRef.current = inside }
      if (sights.length && fno % 10 === 5 && scr === 'playing' && !filmRef.current) { const sg = sightAt(sights, sim.x, sim.z, sightSeen.current, yearOf(club.born, playRef.current.state.age) ?? undefined); if (sg) { sightSeen.current.add(sg.id); window.clearTimeout(timers.current.voice); setVoice({id: ++bannerId.current, text: w(sg.key), thing: shownOnce(sg.key)}); timers.current.voice = window.setTimeout(() => setVoice(null), OPEN.voiceMs) } }
      const snd = soundOn.current ? soundRef.current : null
      // through the gate on a matchday: the stub torn (the bar's clack is the bar's own, as he goes through it), and the ground opens up (matchday audit 18.12.2026: the turnstile was a box; a ticket is torn whether or not anybody hears it)
      if (fno % 20 === 0) { const inside = !!level.hood?.stand && throughGate(level.hood.stand, sim.x, sim.z)
        if (inside && !gateWas.current && playRef.current.state.day === 6 && scr === 'playing') {
          // (the gate's own beat has torn one already: nothing is torn twice)
          const st = playRef.current.state, cut = [...gateRef.current].some(id => st.open?.id === id); if (!(cut && gateTears(st.open!.id)) && !st.flags[tornFlag(st.week)]) cue('ticket-tear')
          // the ticket bought at the window this week (places/ticketOffice.ts): the steward tears it and waves him in
          { const torn = tornAtGate(st); if (torn) { setPlay({...playRef.current, state: torn}); window.setTimeout(persist, 0); showBanner('minor', hoodWord('hood.ticket.gate'), hoodWord('hood.ticket.gate.sub'), 2600, {id: 'first-stub', art: ticketHand(torn)!, year: yearRef.current}) } } }
        gateWas.current = inside }
      if ((snd || capOn.current) && fno % 20 === 0) {
        // the room he is in, as the ear hears it: its tone, how much street comes through the walls, the floor under his feet
        const hr = level.hood, rk = roomKind({home: hr?.home ? roomAt(hr.home, sim.x, sim.z) : null, school: hr?.yard ? schoolRoomAt(hr.yard, sim.x, sim.z) : null, yard: !!hr?.yard && inYard(hr.yard, sim.x, sim.z), tunnel: !!hr?.stand && inTunnel(hr.stand, sim.x, sim.z) && hr.stand.wallZ - sim.z < 9.4, stand: !!hr?.stand && (inStand(hr.stand, sim.x, sim.z) || atBarrier(hr.stand, sim.x, sim.z)), place: atPlaceRef.current, green: greenAt(hr?.city?.district, sim.x, sim.z)})
        const g = level.goal, sc = soundScene({clock: clockRef.current, toGround: Math.hypot(sim.x - g.x, sim.z - g.z), matchday: playRef.current.state.day === 6 && !HALL_NIGHTS.includes(playRef.current.plan?.split('/')[0] ?? ''), live: (!!liveM.current && liveM.current.t0 !== null) || !!sliceRef.current, speed: sim.speed, sprinting: sim.sprinting, covered: isFull(scr) || isCrane(scr), talking: scr === 'dialogue', room: rk, way: hr?.stand && inTunnel(hr.stand, sim.x, sim.z) ? wayOpen(hr.stand.wallZ - sim.z) : undefined, town: townOfClub(club.id)})
        snd?.room(sc.room?.name ?? null, sc.room?.level ?? 0); snd?.loop('street', sc.street.name, sc.street.level); snd?.loop('ground', sc.ground?.name ?? null, sc.ground?.level ?? 0); snd?.loop('stand', sc.stand?.name ?? null, sc.stand?.level ?? 0)
        // an act has the sound of its own place (acts3d/film.ts → airOf): at the end the street is not heard at all
        { const air = arenaRef.current?.air ?? null; snd?.loop('act', air?.name ?? null, air?.level ?? 0); if (air) { snd?.loop('street', sc.street.name, 0.02); snd?.loop('ground', null, 0); snd?.loop('stand', null, 0) } }
        // the stand's own sound under the crowd (standRoute.ts): the long side claps, the end has its voice
        { const rr = routeRef.current?.locked ? standRoute(club.id, standMode.current) : null; snd?.loop('route', rr && rk === 'stand' ? rr.bed : null, rr && rk === 'stand' ? 0.24 : 0) }
        if (crowdRose(crowdWas, sc.ground?.level ?? 0) && !(level.hood?.stand && throughGate(level.hood.stand, sim.x, sim.z))) caption('crowd'); crowdWas = sc.ground?.level ?? 0
        // the city's own air under the street (the sea, the river) and, now and then, a call across it (a horn, a tram, bells)
        let toSea: number | null = null
        if (coastPts.length) { toSea = Infinity; for (let i = 0; i < coastPts.length; i += 2) { const c = coastPts[i]!; const dd = Math.hypot(c.x - sim.x, c.z - sim.z); if (dd < toSea) toSea = dd } }
        const air = cityAir({club: club.id, year: playRef.current.state.age ? (club.born ?? 1978) + playRef.current.state.age : null, clock: clockRef.current, covered: isFull(scr) || isCrane(scr) || scr === 'dialogue', toSea})
        snd?.city(air.bed, air.level)
        if (air.every && air.calls.length) { cityCallIn -= 20 / 60; if (cityCallIn <= 0) { cityCallIn = air.every * (0.7 + Math.random() * 0.8); const call = air.calls[Math.floor(Math.random() * air.calls.length)]!; snd?.cityCall(call); caption(call) } }
        stepGap = runRef.current?.sim.ride ? 0 : sc.stepEvery // no footsteps on a bike
        // the score (music.ts): by place, town, hour and mission; under talk, gone under a film, below the crowd
        const h = level.hood, ps = playRef.current.state, open = playRef.current.plan ? ps.open : null
        const mp: MusicPlace = musicPlace({inHome: !!h?.home && roomAt(h.home, sim.x, sim.z) !== null, inSchool: !!h?.yard && (inYard(h.yard, sim.x, sim.z) || schoolRoomAt(h.yard, sim.x, sim.z) !== null), inStand: !!h?.stand && (inStand(h.stand, sim.x, sim.z) || atBarrier(h.stand, sim.x, sim.z)), nearKiosk: atPlaceRef.current === 'kiosk'})
        const mu = direct({act: arenaRef.current ? trackOf(arenaRef.current.act) : null, place: mp, town: townOfClub(club.id), clock: clockRef.current, dayIx: dayIndex(ps.week, ps.day), matchday: ps.day === 6, mood: open ? moodOf({id: open.id, challenge: feelRef.current.ch?.c.kind ?? null}) : null, talking: scr === 'dialogue', moment: musicMoment(scr, !!dramaRef.current, endOpenRef.current), film: !!filmRef.current, crowd: Math.min(1, (sc.ground?.level ?? 0) * 2), covered: isFull(scr) || isCrane(scr), volume: musicVol.current, quiet: reducedRef.current})
        // (a film cut to a track of the owner's plays it itself, below, on every frame)
        if (!(filmRef.current && filmHasScore(filmRef.current.id))) { /* an act that asks for no sound at all (airOf level 0) stops the music inside the note */ const cut = arenaRef.current?.air?.level === 0 || !!arenaRef.current?.air?.dry; snd?.music(mu.track, cut ? 0 : mu.level, cut ? 0.06 : mu.fade) }
        surface = sc.floor
      }
      if (snd && playing && stepGap > 0) { stepIn -= real; if (stepIn <= 0) { stepIn = stepGap; snd.setSurface(surface); snd.play('step') } } else stepIn = 0.1
      if (playing) {
        const fm = playRef.current.plan ? null : facingRef.current()
        // (lost: no progress for a while, and the way is shown to the one who has something for him: guide.ts)
        // (nor to a place he is already standing in, for a game of the end)
        // (nor eight hundred metres to somebody who is about to walk over to him: rule life-they-come-themselves)
        const onTheirWay = !!fm && !playRef.current.plan && !waypointRef.current && idleRef.current > 0 && idleRef.current < COMES.rest + 1 && !cameRef.current.has(fm.id) && noWayRef.current?.id !== fm.id
        const tg0 = pgStood.current || onTheirWay ? null : aimAt(run, waypointRef.current, fm && (level.hood?.city || tracksGiver({done: playRef.current.state.done.length, looking: lookingRef.current, giver: fm.giver}) || (isLost(guideRef.current) && (!roaming(roamRef.current) || roamRef.current.lost))) ? fm.giver : null)
        // the waypoint points to the night's gate (rule life-stand-gates): the end's own gate when the night is the end's; the other stays open
        const gp0 = level.hood?.places.find(q => q.id === 'ground'), tg = tg0 && extraGate && gp0 && routeRef.current && !routeRef.current.locked && standMode.current === extraGate.stand && Math.hypot(tg0.x - gp0.x, tg0.z - gp0.z) < gp0.r ? {...tg0, x: extraGate.x, z: extraGate.z} : tg0
        // the way there goes round corners and through doors (steer.ts → wayTo); the arrow turns with the PICTURE, not with him
        const path = level.hood?.city && tg ? routeTo(level, sim, tg) : null
        // Look along the next few metres. Keep the existing doorway and obstacle
        // detours; aiming at a faraway destination can lead straight into a wall.
        const via = path?.find((p, i) => i > 0 && Math.hypot(p.x - sim.x, p.z - sim.z) >= 4)
        const wp = tg ? wayTo(way, sim, via ?? tg) : null; wayRef.current = wp
        const metres = path ? Math.round(path.reduce((sum, p, i) => i ? sum + Math.hypot(p.x - path[i - 1]!.x, p.z - path[i - 1]!.z) : sum, 0)) : tg ? metresTo(run, tg) : 0
        if (hud.arrow.current) { hud.arrow.current.style.opacity = wp ? '1' : '0'; if (wp) hud.arrow.current.style.transform = `rotate(${-(Math.atan2(wp.x - sim.x, wp.z - sim.z) - stage.viewYaw())}rad)` }
        if (hud.dist.current) hud.dist.current.textContent = tg ? /* (how far comes first: a long name of a place is what is cut) */ hoodWord('guide.edge.step', {m: String(metres)}) + (race.current ? ` · 0:${String(Math.max(0, Math.ceil(race.current.left))).padStart(2, '0')}` : '') : ''
        // (the place is said beside it, when there is room for it; who waits is said by the line itself)
        const at = tg?.kind === 'waypoint' && wayLabelRef.current ? ` · ${wayLabelRef.current}` : ''; if (hud.dist.current && hud.dist.current.dataset.place !== at) hud.dist.current.dataset.place = at
        // GUIDANCE: what he is after (the open step, else the person with the next thing), the clock of no progress, the edge glow
        { const gp = fm ? run.level.hood!.people.find(q => q.id === fm.giver) ?? null : null, st0 = run.job === 'active' && !pgStood.current && !watching() ? stepTarget(run.level, sim) : null, gt = st0 ?? (gp ? {x: gp.x, z: gp.z} : null)
          const gd = gt ? Math.hypot(gt.x - sim.x, gt.z - sim.z) : null, pl = playRef.current
          const gs = guideStep(guideRef.current, {dt: real, key: `${pl.plan ?? ''}|${run.job === 'active' ? sim.step : '-'}|${pl.state.done.length}`, d: gd, tips: hudPrefsRef.current.tips === 'on' && (!roaming(roamRef.current) || roamRef.current.lost), near: gp && !pl.plan && gd !== null && gd < GUIDE.call ? gp.id : null})
          guideRef.current = gs.g; for (const ge of gs.ev) guideEv.current(ge)
          const ed = edgeRef.current
          if (ed && fno % 3 === 0) { // (one truth: far off, the pointer turns the way the map's line and the arrow on the ground go, never through the houses)
            const to = wp && gd !== null && gd > 25 ? {x: sim.x + (wp.x - sim.x) * 6, z: sim.z + (wp.z - sim.z) * 6} : gt
            const pr = to && gd !== null && gd > 3.5 && !(level.hood?.home && roomAt(level.hood.home, sim.x, sim.z)) ? stage.project(to.x, 1.7, to.z) : null, box = ed.parentElement?.getBoundingClientRect()
            const up = 96, low = 104, at0 = pr && box ? edgeAt({x: pr.x, y: pr.y - up, behind: !pr.visible}, box.width, box.height - up - low, 48) : null, at1 = at0 && to && box ? sideOf(to.x - sim.x, to.z - sim.z, stage.viewYaw(), box.width, box.height) : null, at = at1 && !(to !== gt && Math.cos(at1.angle) > 0.62) ? at1 : null // (the way is in front of him: the arrow on the ground says it, one mark at a time)
            // (it stands at the side he has to turn to, and points there)
            ed.dataset.on = at ? 'true' : 'false'
            // (the name under it is wider than the arrow: it stands in by half of that, or its end was off the glass)
            const half = ((ed.lastElementChild as HTMLElement | null)?.offsetWidth ?? 0) / 2 + 8
            if (at) { ed.style.transform = `translate(${Math.round(Math.max(half, Math.min(box!.width - half, at.x)))}px, ${Math.round(at.y)}px)`; (ed.firstElementChild as HTMLElement | null)?.style.setProperty('transform', `rotate(${at.angle}rad)`)
              // (one distance on the screen: the walk the card above counts, when both speak of the same one)
              const m = String(gt && tg && Math.hypot(tg.x - gt.x, tg.z - gt.z) < 3 ? metres : Math.round(gd!)), lb = ed.lastElementChild as HTMLElement | null; if (lb) lb.textContent = st0 || !fm ? hoodWord('guide.edge.step', {m}) : hoodWord('guide.edge', {who: namesRef.current[fm.giver] ?? speakerRef.current(fm.giver), m}) } } }
        const np = personNear(run)?.id ?? null
        // At street level the club news is overheard, leaving the interaction for the offer.
        if (np && discoverCity && scr==='playing' && !busRef.current && !carRef.current?.driving &&
            !playRef.current.plan && !race.current && nextOfFirstDay(playRef.current.state) === null /* (on the first morning the first thing his father says is “There he is!”) */ && (np==='dad'||np==='mate'||np==='kiosk'||np==='neighbour') &&
            lastStreet.current?.who!==np && performance.now() >= (lastStreet.current?.until ?? 0)) {
          lastStreet.current={who:np,until:performance.now()+12000}
          const st=playRef.current.state, turn=talksRef.current[np] ?? 0
          const lived=st.done.flatMap(id=>{const n=nights[id], result=n ? view(n,'result') : null
            return result?.result ? [{date:result.date,result:result.result}] : []})
          const line=streetLine({who:np,age:st.age,things:club.things,year:yearOf(club.born,st.age),have:cardsRef.current,lived,turn,dad:dadName})
          // (life-visual-target: a line of the street is speech low in the middle, the speaker's name first)
          if(line) { talksRef.current[np]=turn+1; window.clearTimeout(timers.current.voice); setVoice({id: ++bannerId.current, who: namesRef.current[np] ?? hoodWord('hood.who.'+np), text: hoodWord(line.key,line.vars), thing: shownOnce(line.key)}); timers.current.voice = window.setTimeout(() => setVoice(null), 3600) }
        }
        // the prompt stands beside the person in reach; for a thing, just ahead of him, where his hand is
        { const el = hud.use.current
          if (el) { const near = np ? personNear(run) : null, q = near && (stage.personAt(near.id) ?? near), ux = q ? q.x : sim.x + Math.sin(sim.heading) * 0.8, uz = q ? q.z : sim.z + Math.cos(sim.heading) * 0.8
            const pr = stage.project(ux, q ? 1.95 : 1.35, uz), box = el.parentElement?.getBoundingClientRect(), at = box && camRef.current !== 'eyes' ? promptAt(pr, box.width, box.height) : null, pill = el.firstElementChild as HTMLElement | null
            // over a face it goes down to its place above the buttons: his own when he looks at us, and whoever he stands before
            const [ex, , ez] = stage.ray(0, 0).o, seen = Math.sin(sim.heading) * (ex - sim.x) + Math.cos(sim.heading) * (ez - sim.z) > 0
            const face = !!at && !!pill && overFace(at, pill.offsetWidth, pill.offsetHeight, [seen ? stage.voiceAt('hero') : null, near ? stage.voiceAt(near.id) : null], el.dataset.face === 'true')
            el.dataset.face = String(face); el.dataset.at = at && !face ? 'thing' : 'rest'; if (at) el.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px)` }
          // the mark at the side (how far, which way) never lies over what his hand can do now: it steps back until the two are clear
          const ed = edgeRef.current; if (ed && fno % 3 === 0) { const was = ed.dataset.hush === 'true', pb = ed.dataset.on === 'true' ? el?.firstElementChild?.getBoundingClientRect() : null
            const over = !!pb && pb.width > 0 && [...ed.children].some(q => rectsMeet(q.getBoundingClientRect(), pb, was ? 18 : 4)); if (over !== was) ed.dataset.hush = String(over) } }
        const by = !!ambRef.current && !np && ballYours(ambRef.current, sim)
        if (by !== kickNow) { kickNow = by; setKick(by) }
        // the aim (three at the wall): moved on the glass by the frame, never by a render
        // (the same glass carries the dial at home, tune.ts, and the shot at the wall: one skill bar, whatever his hand is on)
        if (chantRef.current && !chantRef.current.over && scr === 'playing') { const r = chantStep(chantRef.current, performance.now() / 1000); chantRef.current = r.c; if (r.ev.length) chantEvents(r.ev) }
        if (dispRef.current && scr === 'playing') { const r = displayStep(dispRef.current, performance.now() / 1000); dispRef.current = r.d; if (r.ev.length) displayEvents(r.ev) }
        if (shutRef.current && !shutRef.current.over && scr === 'playing') { const n = shutterStep(shutRef.current, performance.now() / 1000); if (n.over) rollOver(n) }
        { const tu = tuneRef.current, shu = shutRef.current && !shutRef.current.over ? shutRef.current : null, dsp = dispRef.current, ch = chantRef.current && !chantRef.current.over ? chantRef.current : null, ba = by && ambRef.current ? ballAim(ambRef.current, sim) : null, pgb = pgRef.current ? glassBar(pgRef.current) : null, aim = pgb ? pgb.aim : ba ?? (ch ? chantAim(ch, performance.now() / 1000) : dsp ? displayAim(dsp, performance.now() / 1000) : shu ? shutterAim(shu, performance.now() / 1000) : tu ? tuneAt(tu, performance.now() / 1000) : null), zone = pgb ? pgb.zone : ba !== null ? AIM.zone : ch ? CHANT.zone : dsp ? DISPLAY.zone : shu ? SHUTTER.zone : tu ? tuneZone(tu) : AIM.zone, el = aimEl.current
          if (el) { if (aim === null) { if (!el.hidden) { el.hidden = true; setShoot(false) } } else { if (el.hidden) { el.hidden = false; if (ba !== null) setShoot(true) } el.style.setProperty('--aim', aim.toFixed(3)); el.style.setProperty('--zone', String(zone)); el.dataset.in = Math.abs(aim) < zone ? 'true' : 'false' } } }
        // the play glass: what moves is written onto its element, and the component hears only of a new view
        { const pg = pgRef.current, el = pgEl.current, sig = pg ? glassSig(pg) : ''
          if (!pg && pgCarry.current) pgWalk.current(run)
          if (pg && el) { const m = glassMeter(pg); el.style.setProperty('--m', m.m.toFixed(3)); el.style.setProperty('--p', m.p.toFixed(3)); el.dataset.ok = m.ok ? 'true' : 'false' }
          if (sig !== pgSig.current) { pgSig.current = sig; setPgView(pg ? glassView(pg) : null) } }
        if ((np ?? '') !== ph) { ph = np ?? ''; setNearId(np) }
        tick++
        if (hud.map.current && tick % 3 === 0) {
          const c = hud.map.current.getContext('2d'), size = hud.map.current.clientWidth || 80
          if (c) {
            // the corner map in the district map's own hand (lib/life/hood/map/mini.ts): the givers, the places, the way to the next thing
            const gv = giversOf(playRef.current, hereNow), ppl = [...level.hood!.people, ...(level.hood!.cast ?? [])]
            const list = [...(gv.main ? [gv.main] : []).map(id => ({id, main: true})), ...gv.side.map(id => ({id, main: false}))].flatMap(g => { const p = ppl.find(q => q.id === g.id); return p ? [{x: p.x, z: p.z, main: g.main}] : [] })
            const miniTarget = aimAt(run, waypointRef.current, gv.main ?? null)
            drawAtlasMini(c, size, level, sim, {year: yearRef.current, accent: inkFor(club.skin, club.id), heading: sim.heading, givers: list, route: level.hood?.city ? path : miniTarget ? routeTo(level, sim, miniTarget) : null, places: level.hood!.places.filter(p => !level.hood!.shut?.has(p.id) && (!discoverCity || knowsPlace(playRef.current.state.flags, p.id))).map(p => ({x: p.x, z: p.z, job: false}))})
          }
        }
        if (tick % 6 === 0) {
          if (hud.ring.current) hud.ring.current.style.strokeDashoffset = String(RING_LEN * (1 - ringProgress(run)))
          if (hud.clock.current) { hud.clock.current.textContent = clockLabel(clockRef.current); hud.clock.current.dataset.part = dayPart(clockRef.current) }
          // the glass thickens with the light under it (hud.ts scrimNow: never under 4.5:1 over the brightest thing measured there, or the hour's worst case)
          hud.acts.current?.style.setProperty('--lg-scrim', scrimPct(scrimNow(clockRef.current, hudPrefsRef.current.glass, underRef.current)))
        }
        // the action bar: breath, a knock's wait, somebody in reach (read off the sim; the sim is not touched)
        if (tick % 2 === 0) { if (sim.stagger <= 0) knockOf.current = 0; else if (sim.stagger > knockOf.current) knockOf.current = sim.stagger; paintActions(hud.acts.current, {stamina: sim.stamina, stagger: sim.stagger, staggerOf: knockOf.current, sprinting: sim.sprinting, near: nearNow.current, eyes: camRef.current === 'eyes'}, (id, st) => w(touchRef.current ? 'hud.act.label.touch' : 'hud.act.label', {act: w(id === 'talk' && nearThingNow.current ? 'hud.act.use' : `hud.act.${id}`), state: w(`hud.state.${st}`), key: id === 'sprint' ? 'Shift' : id === 'cam' ? 'V' : id === 'talk' ? 'E' : id === 'map' ? 'M' : 'B'}), Math.hypot(sim.vx, sim.vz) > 0.6) }
      }
      const live = playing || isCrane(scr) || scr === 'dialogue' || scr === 'film' || /* the wall he sprays: its lens walks up to it */ scr === 'spray' || floorMoves(scr, floorBusy.current)
      const narrate = (nk: string) => { const tx = storyWord(nk as never, {}); setNarr({key: nk, text: tx, thing: shownOnce(nk)}); /* a line stays for as long as it is said, then the picture is left alone */ window.setTimeout(() => setNarr(n => n?.key === nk ? null : n), (1.6 + tx.split(/\s+/).length * 0.42) * 1000); voiceSay.current(nk.endsWith('.dad') ? 'dad' : 'narrator', nk, tx) }
      // a film moment: the seconds are counted here, the frame is the stage's, the glass hears only of a new shot
      const fm = scr === 'film' ? filmRef.current : null
      // the cold open is a picture of the two of them, not a crane over roofs: Dad on his step, then the boy (film.ts)
      let cold: FilmFrame | null = null
      if (scr === 'intro' && !reducedRef.current) {
        const dad = level.hood!.people.find(q => q.id === 'dad'), c = coldRef.current
        // (the boy of the cold open is where this life gets the stick: on the pavement by his door, Dad in front of him)
        if (level.hood?.home && dad && !chapterAt && c.t === 0) { const st = stepSpot({door: level.hood.home.door, giver: dad, ok: (x, z) => openGround(level, x, z), inside: (x, z) => roomAt(level.hood!.home!, x, z) !== null}); sim.x = st.x; sim.z = st.z; sim.heading = st.heading }
        if (dad) { c.t += Math.min(real, 0.1); cold = filmFrame('cold-open', c.t, {hero: {x: sim.x, z: sim.z}, who: {x: dad.x, z: dad.z}, toward: {x: level.goal.x, z: level.goal.z}, seenFrom: level.start, tall: window.innerWidth < window.innerHeight * 0.8}, c.shot); c.shot = cold.shot }
      } else if (scr !== 'intro') { coldRef.current.t = 0; coldRef.current.shot = -1 }
      { const l = scr === 'dialogue' ? turnStays.current?.look : null; if (l && turnStays.current) { l.t = Math.min(l.t + real, filmLength(l.id) - 0.01); turnStays.current.frame = {...filmFrame(l.id, l.t, turnStays.current.world), fx: null, caption: null} } }
      const onto = scr === 'playing' && actLive.current && !!turnStays.current, stay = (scr === 'dialogue' && (turnOpen.current || turnStays.current?.look)) || onto ? turnStays.current?.frame ?? null : null; if (scr !== 'dialogue' && scr !== 'film' && !onto) turnStays.current = null
      if (fm) {
        // (a QA film slowed by ?filmrate= counts the real seconds uncapped, so a slow machine films it at exactly that rate)
        let ahead = false
        // the opening waits on black until its set is on the card; a phone that takes too long over it, or gives the card up, opens the life without it
        if (fm.id === 'opening') {
          const film = stage.opening, late = () => { if (openingAt.current === 'over') return; openingAt.current = 'over'; setRebuilding(true); void film.off().finally(() => { setRebuilding(false); endFilmRef.current() }) }
          if (openingAt.current === 'over') return
          if (openingAt.current === 'failed') { late(); return }
          if (fm.t === 0 && openingAt.current !== 'ready') { fm.held = (fm.held ?? 0) + real; if (fm.held > BIRTH_WAIT && !patient.current) late(); return }
          openingSeen.current = true
          if (fm.t < birthSetEnd() && !film.frame(fm.t, Math.min(real, 0.1))) { late(); return }
          // the street comes back to the card while he is in the stand and at the table; the light in the window stands until it is whole
          if (fm.t >= birthBack() && !openingBack.current) { openingBack.current = true; film.back() }
          if (fm.t >= birthSetEnd() && underLight.current <= LANDS.length) {
            fm.t = birthSetEnd(); if (!film.home()) return
            // (drawn first from where the lens will come down, under the light, so nothing of it is new to the card when it clears)
            // (and one the stage put off, to send its pictures first, is asked for again)
            if (fm.wait?.on && underLight.current > 0 && underLight.current <= LANDS.length) underLight.current--
            const at = LANDS[underLight.current++]; if (underLight.current === 1) void film.off()
            if (at !== undefined) { fm.frame = {...filmFrame('opening', birthSetEnd() + 0.01 + at * 4.8, fm.world, -1), cut: true, wait: fm.wait ??= {on: false}}; ahead = true }
          }
        }
        if (!ahead) {
        if (fm.wait?.on) { /* whoever is in it is still being dressed (stage.ts): the picture waits for them */ }
        else fm.t += (filmRate.current === 1 ? Math.min(real, 0.1) : real) * filmRate.current
        // cut to music: the film's seconds are the track's own, so every cut falls on its beat; with the sound off or the file late it keeps its own time
        { const sc = filmScoreAt(fm.id, fm.t); if (!sc && filmHasScore(fm.id)) soundRef.current?.music(null, 0, 0.12)
          if (sc) { const at = soundRef.current?.filmMusic(sc.track, sc.from, sc.level * 0.6 * Math.min(1, musicGain(musicVol.current)), fm.t, sc.open) ?? null; if (at !== null && !fm.wait?.on && Math.abs(at - fm.t) < 1.2) fm.t += Math.max(-real * 0.5, (at - fm.t) * Math.min(1, real * 6)) } }
        while (fm.cues.length && fm.cues[0]!.at <= fm.t) { const c = fm.cues.shift()!; cue(c.cue, c.seen) }
        const fr = filmFrame(fm.id, fm.t, fm.world, fm.shot)
        fr.wait = fm.wait ??= {on: false}
        fm.frame = fr
        if (fr.shot !== fm.shot) { if (fr.mark === 'turn') { turnRef.current?.(); turnRef.current = null; stageRef.current?.tidy() } if (fr.street && isMood(fm.id)) { lineLate.current?.(); lineLate.current = null } if (isDayCut(fm.id) && fr.shot >= DAY_CUT_SAYS) { lineLate.current?.(); lineLate.current = null } fm.shot = fr.shot; if (fr.fx?.say) narrate(fr.fx.say); setGlass({fx: fr.fx, shot: fr.shot, caption: fr.caption, insert: fr.insert, inPicture: !!fr.prop && !!shirtRef.current && fr.insert !== 'shirt', prompt: lookPrompt(fm.id, fr.shot)}) }
        { const len = filmLength(fm.id)
          if (fm.t >= len && (speaking.current || ((!!fm.world?.hours || !!fm.world?.won) && fm.t < leadRead.current)) && fm.t < len + 6) fm.t = Math.min(fm.t, len + 6)
          else if (fm.t >= len) { endFilmRef.current(); return } }
        if (fm.id === 'opening' && fm.t < birthSetEnd()) return
        // under a paper film the street is drawn only while a print of it is in the picture (the step is counted all the same: the music listens by it)
        { const pid = paperOfFilm(fm.id); if (pid && fm.t > 0.4 && coveredAt(paperOf(pid), viewOf(window.innerWidth, window.innerHeight), fm.t)) { fno++; return } }
        }
      }
      // What is not seen is not drawn. Behind a full panel (pause, map, bag, a story card) the street is a still: it is
      // drawn once and kept, so a menu never runs the phone hot. The title's slow crane is drawn every other frame.
      fno++
      // (the title and the name stand on their own picture, which covers the glass: the street behind it is not drawn at all. Its crane saw the
      // whole of Tel Aviv, 1,364 draws in one frame, for nobody: phone gate, 29.12.2026)
      if ((scr === 'title' || scr === 'name') && !arenaRef.current) { drawn = scr; return }
      if ((isFull(scr) && !arenaRef.current && !floorMoves(scr, floorBusy.current)) || document.hidden) { if (drawn === scr) return; drawn = scr } else { drawn = ''; if (isCrane(scr) && scr !== 'cutscene' && scr !== 'intro' && fno % 2) return }
      // the conversation as the picture plays it: who speaks, the line's feeling, the lips while the words are typed
      const tk = scr === 'dialogue' ? talkRef.current : null, tn = tk ? nodeOf(tk.script, tk.id) : null, feel = tn ? feelOf(tn) : null
      // (he had walked right up to him, and talked with his head inside the man's arms: half a step back, at once when a film has just ended)
      if (tk && tn && !turnStays.current && !tk.script.narration && !onPhone(tn.line)) { const b = halfStepBack(sim, standsAt(tk.script.cast ?? tk.script.who), (x, z) => openGround(level, x, z), sim.t - filmEnd.current < 0.3 ? 9 : real * 1.4); if (b) { sim.x = b.x; sim.z = b.z } }
      const a = ambRef.current
      { const cr = carRef.current, own = carOwner(playRef.current.state.flags); stage.setFamilyCar?.(cr && !fm ? {x: cr.car.x, z: cr.car.z, heading: cr.car.heading, colour: carPaint(own)} : null, !!cr?.driving) }
      // the ride: the bus carries him along its real line, he gets off at the next stop's shelter
      { const br = busRef.current
        if (br && busLine) { Object.assign(br, rideClock(br, performance.now() / 1000)); const k = Math.min(1, (br.at - br.t0) / br.dur), {line, cum} = br.way, {u, dark, k: e} = drive(br.at - br.t0, br.dur, cum[cum.length - 1]!)
          const lane = laneAt(br.lanes, u), on = beside(line, cum, u, lane); sim.x = on.x; sim.z = on.z; sim.vx = 0; sim.vz = 0; sim.heading = on.ry; stage.setBusRide?.({line, cum, u, k: droneK(k), lane}); busDark.current?.style.setProperty('opacity', String(dark)); if (fno % 8 === 0) setBusView({from: br.from, to: br.to, k: e})
          if (k >= 1) { const at = shelterOf(busLine, busCum, br.to), off = standSpot(run.level, at.x + Math.sin(on.ry) * 5.5, at.z + Math.cos(on.ry) * 5.5) /* past the shelter, not on its bench */; sim.x = off.x; sim.z = off.z; busRef.current = null; stage.setBusRide?.(null); setBusView(null); showBanner('minor', hoodWord('hood.bus.off'), stopNames(busLine.stops, yearRef.current, hoodWord)[br.to] ?? hoodWord('hood.bus.stop')) } } }
      const lineInHall = scr === 'story' ? hallBeat.current : tn?.line ?? null
      const hall = {year: yearRef.current ?? level.hood?.year ?? 1990, crest: club.things?.crest,
        scene: hallVisit(playRef.current.plan?.split('/')[0]),
        night: clockRef.current < 6 * 60 || clockRef.current >= 18 * 60,
        shot: hallShot(lineInHall, playRef.current.state.flags['script:HALL.01:hall'] === 'door')}
      // (the street steps at 60 Hz and the screen draws at its own rate: the picture is drawn between the last two steps, so a
      // walk never judders on a 50, 90 or 120 Hz screen or when a step is skipped — owner, 16.12.2026: "smooth, smooth, smooth")
      const pv = prevSim.current, k = playing && real >= STEP * 2 ? 1 : Math.max(0, Math.min(1, acc / STEP))
      const shown = pv && Math.hypot(sim.x - pv.x, sim.z - pv.z) < 2 ? {...sim, x: pv.x + (sim.x - pv.x) * k, z: pv.z + (sim.z - pv.z) * k, heading: pv.heading + Math.atan2(Math.sin(sim.heading - pv.heading), Math.cos(sim.heading - pv.heading)) * k, t: pv.t + (sim.t - pv.t) * k} : sim
      // Only a persistently overloaded dialogue may hold its background shot.
      // Keep input and story clocks live. Repaint on a cut or resize.
      if(discoverCity && scr==='dialogue' && tn && !fm){
        const shot=tn.id+'|'+tn.line+'|'+typingRef.current+'|'+window.innerWidth+'x'+window.innerHeight
        if(shot!==lastShot){lastShot=shot;stillUntil=0}
        else if(now<stillUntil)return
        if(now>=probeAgain){
          slowTalk=real>.12?slowTalk+1:0
          if(slowTalk>=3){slowTalk=0;probeAgain=now+12000}
        }
        if(now<probeAgain)stillUntil=now+2200
      }else{lastShot='';slowTalk=0;probeAgain=0}
      // a rendered clip covers the whole phone: the street under it is not drawn
      if (clipRef.current) return
      // an act drawn on the glass covers the whole phone: once the lens has gone in, the street under it is not painted (the game has the phone to itself)
      if (flatAct.current) { flatFor += real; if (flatFor > 1.6 && !studioBusy()) return } else flatFor = 0
      if (fno % 6 === 0) { const pl = playRef.current, fh = filmRef.current, nx = pl.plan || /* (a day going by meets this hour the evening before too: it rained on the stars, and stopped for the scene) */ (fh?.world?.hours && fh.t < filmLength(fh.id) * 0.7) ? null : focusOf(pl); chairRef.current = onTheChair(pl.plan, focusOf(pl)?.id); rainRef.current = rainOf({plan: pl.plan, next: nx ? {id: nx.id, hour: missionStart(nx)} : null, clock: filmRef.current?.frame?.clock ?? clockRef.current}) }
      if (sim.t === streetSaw.current && (scr === 'dialogue' || fm)) streetOn(level, sim, Math.min(real, 0.1)); streetSaw.current = sim.t
      stage.render(shown, {rain: rainRef.current, roofed: !!atPlaceRef.current && INDOOR.has(atPlaceRef.current), hall, cam: eyesLive.current ? 'eyes' : 'chase', side: stick.current.id !== -1 ? stick.current.x : 0, ending: false, endT: 0, outcome: null, intro: 0, brief: isCrane(scr), halved: isCrane(scr) && scr !== 'cutscene' && scr !== 'intro', film: fm?.frame ?? stay ?? cold, onto, into: flatAct.current && !reducedRef.current, arena: arenaRef.current, hood: {matchday: playRef.current.state.day === 6, kept: chairKept(playRef.current.state, playRef.current.plan), chair: chairOf.current && {face: chairOf.current.face, there: chairOf.current.leg === 'on'}, folk: fm?.id === 'later-gone' && fm.shot > 0 ? 'gone' : folkNow(playRef.current.state, fm?.frame?.clock ?? clockRef.current), groundFull: groundFull({matchday: playRef.current.state.day === 6, clock: clockRef.current, live: (!!liveM.current && liveM.current.t0 !== null) || !!sliceRef.current, film: !!fm || stays()}), relations: discoverCity ? playRef.current.state.flags : undefined, lens: playRef.current.plan ? focusOf(playRef.current)?.lens ?? null : null, chant: 0, match: (() => { const Lm = liveM.current; if (Lm && Lm.t0 !== null) return {tl: Lm.tl, sec: sim.t - Lm.t0}; const Ls = sliceRef.current, ss = Ls && fm?.id === 'match-rest' ? MATCH_SECONDS - REST_WHISTLE + fm.t : Ls ? onGrass(Ls.s, sliceSec(Ls, sim.t)) : null; return Ls && ss !== null ? {tl: Ls.tl, sec: ss} : wholeOn.current ? {tl: wholeOn.current.tl, sec: wholeOn.current.base + sim.t - wholeOn.current.t0} : null })(), courtBall: threshRef.current && threshRef.current !== 'due' ? thresholdBall(threshRef.current, performance.now() / 1000) : null, doorScarf: doorScarfThere(playRef.current.state), shirt: hasThing(playRef.current.state, 'shirt') || (wardRef.current?.view.worn ?? null) !== null /* one he bought himself, before Rafi's */ || !!wornDesign(playRef.current.state.flags), kit: shirtRef.current, got: {name: hoodWord('hood.packet'), card: packetRef.current ? packetRef.current.src ?? packetRef.current.kit : null}, ink: inkRef.current, wear: wearRefK.current, way: playing ? wayRef.current : null, giver: (() => { if (!playing || playRef.current.plan) return null; const f = facingRef.current(), q = standsAt(f?.giver ?? null); return q ? {x: q.x, z: q.z} : null })(), job: run.job, ...(() => { const ps = playRef.current.state, sc = sceneOfId(playRef.current.plan?.split('/')[0]) ?? (probe ? sceneOfId(qaScene.current) : null), has = hasThing(ps, 'scarf') || (!!playRef.current.plan?.startsWith('first-noise/') && ps.flags[closeFlag('first-noise')] === 'said') /* it is round him from the moment Dad laid it there */, r = raiseRef.current, up = performance.now() / 1000 < r.until
        // a scarf he lost or gave away is never put back on him: a scene with no scarf to raise raises the flag (matchday-day.ts → heldProp)
        // (under a coat nothing goes up: the scarf stays where the story put it, lentCoat.ts)
        const coat = underCoat(playRef.current.plan), raised = coat ? null : raiseNow({scene: sc, hasScarf: has, lifted: up && r.lifted, chanting: !!chantRef.current && !chantRef.current.over, fullTime: matchEnd.current === 'full-time', arrived: up && !r.lifted})
        const dads = dadsScarf(ps, playRef.current.plan, level.steps, sim.step, scr === 'dialogue' ? tn?.line : null)
        return {scarf: (has && wearRef.current && !coat && !chairRef.current) || raised === 'scarf' || dads === 'worn', ...(dads ? {dads: true} : {}), raise: !!raised, carry: feelRef.current.ch?.c.kind === 'carry', smokes: smokes(ps) && !(level.hood?.home && roomAt(level.hood.home, sim.x, sim.z)) && !(level.hood?.yard && inYard(level.hood.yard, sim.x, sim.z)) && !atPlaceRef.current, surge: surgeNow(raised), hold: raised ?? (sc && !coat ? raiseNow({scene: sc, hasScarf: has, lifted: false, chanting: false, fullTime: false, arrived: true}) : null)} })(), street: playing ? streetNow() : null, amb: playing || scr === 'dialogue' ? a : null,
        talk: tn && feel && !stay && !onPhone(tn.line) ? (c => c && Math.hypot(c.x - sim.x, c.z - sim.z) < 3.2 /* one of the cast book's people is filmed on himself, when he stands there */ ? talkView(tk!.script.who, {...tn, who: c.id as PersonId}, feel, saidNow.current, typingRef.current, STORY_WORDS[tn.line] ?? HOOD_WORDS[tn.line]) : tk!.script.cast ? null /* and nobody else with his mouth shut is filmed under his name */ : !tk!.script.narration || besideHim(tn, sim, level.hood?.people, tk!.script.beside) ? talkView(tk!.script.who, tn, feel, saidNow.current, typingRef.current, STORY_WORDS[tn.line] ?? HOOD_WORDS[tn.line]) : null)(tk!.script.cast ? level.hood?.cast?.find(q => q.id === tk!.script.cast) : null) : null}}, live ? (isCrane(scr) && scr !== 'cutscene' && scr !== 'intro' ? Math.min(0.25, real * 2) : real) : 0)
      // the stand breathes with the ball: up as an attack nears a goal, a gasp when it comes to nothing (a goal has its own roar)
      { const cr = stage.crowd(), m = crowdBeat.current
        if (cr && cr.phase === 'play') {
          if (!m.up && cr.danger > 0.72 && now - m.at > 9000) { m.up = true; m.at = now; m.peak = cr.danger; standTalk.current.ball = 'up'; cue('build') }
          else if (m.up) { m.peak = Math.max(m.peak, cr.danger); if (cr.danger < 0.28) { m.up = false; if (m.peak > 0.9) { standTalk.current.ball = 'miss'; cue('miss') } } }
        } else if (cr && cr.phase !== 'play') m.up = false }
      // the glass's eye: what is under the corners, read in the frame it was drawn (glassProbe.ts), about twice a second
      // (reading the picture back stalls the GPU's pipeline: once in two seconds, one glass corner at a time, and the
      // brightest of the last three readings stands — it was three readbacks every fifth of a second, a stutter in the walk)
      if (playing && tick % 40 === 5) { const r = hud.acts.current, glass = r ? [r.querySelector('[data-life="hood-job"]'), r.querySelector('[data-life="hood-ticket"]'), r.querySelector('[role="toolbar"]')] : [], i = Math.floor(tick / 40) % 3
        const v = measureUnder(canvasRef.current, glass[i] ? [glass[i]!] : []); underK.current[i] = v; const known = underK.current.filter((x): x is number => x !== null); underRef.current = known.length ? Math.max(...known) : null }
      // street voices: soft captions beside whoever spoke (DOM, placed from the picture)
      const list = playing && a ? a.captions : [], sig = list.map(c => c.id).join(',')
      if (sig !== capSig) { capSig = sig; capsRef.current = list.map(c => ({id: c.id, spot: c.spot, key: c.key})); setCaps(capsRef.current) }
      if(!discoverCity){
      for (const c of capsRef.current) { const el = capEls.current[c.id], at = el ? stage.captionAt(c.spot) : null; if (el) { el.style.opacity = at?.visible && at.y > 90 ? '1' : '0'; if (at) el.style.transform = `translate(${Math.round(Math.max(84, Math.min((canvasRef.current?.clientWidth ?? 390) - 84, at.x)))}px, ${Math.round(Math.max(120, at.y))}px) translate(-50%, -100%)` } }
      }else if(capsRef.current.length){
        const width=canvasRef.current?.clientWidth??390,height=canvasRef.current?.clientHeight??720
        const occupied:{x:number;y:number;w:number;h:number}[]=[]
        for(const c of capsRef.current){
          const el=capEls.current[c.id]
          if(!el)continue
          const at=stage.captionAt(c.spot)
          if(!at?.visible||at.y<90){el.style.opacity='0';continue}
          const w=el.offsetWidth,h=el.offsetHeight
          const x=Math.round(Math.max(10,Math.min(width-w-10,at.x-w/2)))
          let y=Math.round(Math.min(height-122,at.y)-h)
          for(const prior of occupied)if(x<prior.x+prior.w+6&&x+w+6>prior.x&&y<prior.y+prior.h+8&&y+h+8>prior.y)y=prior.y-h-10
          if(y<90||occupied.some(p=>x<p.x+p.w&&x+w>p.x&&y<p.y+p.h&&y+h>p.y)){el.style.opacity='0';continue}
          occupied.push({x,y,w,h});el.style.opacity='1';el.style.transform='translate('+x+'px,'+y+'px)'
        }
        // what somebody says is never under the button beside him: it waits until he has said it (the pill keeps the same action)
        const use=hud.use.current,ub=use?.firstElementChild?.getBoundingClientRect(),cb=canvasRef.current?.getBoundingClientRect()
        if(use)use.dataset.hush=String(!!ub&&!!cb&&use.dataset.at==='thing'&&occupied.some(o=>o.x+cb.left<ub.right&&o.x+o.w+cb.left>ub.left&&o.y<ub.bottom-cb.top+6&&o.y+o.h>ub.top-cb.top-6))
      }else if(hud.use.current?.dataset.hush==='true')hud.use.current.dataset.hush='false'
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', redraw) }
  }, [level, club.skin, handle, sl, setPlay, showNotes, openScript, clockAt])

  /* progress is saved while he plays, and when the page goes away (lifecycle.ts, GOLD P0): hidden or closed, the street
     stops, his keys clear, a checkpoint is written and he comes back to Resume, never to a street that ran on without him */
  useEffect(() => {
    const id = window.setInterval(() => { if (shellRef.current.screen === 'playing') persist() }, CHECKPOINT_MS)
    const away = () => {
      const h = onHide(shellRef.current.screen)
      keys.current = {}; pendingMove.current.clear(); stickPaint.current = false
      if (h.save) persist(true)
      if (h.pause) { backRef.current = true; go({t: 'open', to: 'pause'}) }
    }
    const vis = () => { if (document.visibilityState === 'hidden') away() }
    const blur = () => { keys.current = {}; pendingMove.current.clear(); stickPaint.current = false }
    // a link out of the game (archive, kits, album, trivia) is a checkpoint before he leaves: pagehide alone is not reliable on a phone
    const out = (e: MouseEvent) => { const a = (e.target as Element | null)?.closest?.('a[href]'); if (a && onHide(shellRef.current.screen).save) persist(true) }
    document.addEventListener('visibilitychange', vis); window.addEventListener('pagehide', away); window.addEventListener('blur', blur); document.addEventListener('click', out, true)
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', vis); window.removeEventListener('pagehide', away); window.removeEventListener('blur', blur); document.removeEventListener('click', out, true) }
  }, [persist, go])

  /* and at every step of the story: a choice, a step done, a card or a talk opened or turned. What is open is kept with it (spot.ts) */
  useEffect(() => {
    if (!ready || !runRef.current || !onHide(shell.screen).save) return
    const t = window.setTimeout(() => {
      if (!runRef.current || leaving.current || !onHide(shellRef.current.screen).save) return
      persist()
      const cards = shellRef.current.screen === 'story' && beats.length ? beats : null, said = shellRef.current.screen === 'dialogue' && talk && !dramaRef.current && !turnOpen.current && !ultraRef.current ? talk : null
      keepSpot(storeRef.current, club.id, spotSign(), cards ? {beats: cards} : said ? {talk: said, say: sayRef.current} : null)
    }, 250)
    return () => window.clearTimeout(t)
  }, [ready, play, shell.screen, beats, talk, objIx, persist, club.id, spotSign])

  /* a life is open while he is in the street; leaving through the menu closes it (save.ts → U30 at the next launch if not) */
  useEffect(() => { const s = shell.screen; if (s === 'playing') markOpen(storeRef.current, club.id, true); else if (s === 'title') markOpen(storeRef.current, club.id, false) }, [shell.screen, club.id])
  /* the screen stays awake only while he plays, the page is seen and the setting is on (wake.ts) */
  const wakeRef = useRef<ReturnType<typeof makeWake> | null>(null)
  useEffect(() => {
    const nav = typeof navigator !== 'undefined' ? navigator as unknown as WakeNav : null
    wakeRef.current = makeWake(nav, () => {})
    return () => { void wakeRef.current?.sync(false) }
  }, [])
  useEffect(() => {
    const sync = () => { void wakeRef.current?.sync(wakeWanted(lifeOf(shellRef.current.screen, {visible: document.visibilityState === 'visible'}), settings.keepAwake)) }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [shell.screen, settings.keepAwake])

  /* the keyboard */
  useEffect(() => {
    const down = (e0: KeyboardEvent) => {
      if(document.querySelector('dialog[data-life="club-break"][open],dialog[data-life="signal"][open]'))return
      const scr = shellRef.current.screen, t = e0.target as HTMLElement | null
      // his own keys (keymap.ts): the rest of this handler reads the default codes
      const e = {code: translate(e0.code, bindsRef.current), repeat: e0.repeat, preventDefault: () => e0.preventDefault()}
      if (e.code === 'Escape') {
        e.preventDefault()
        if (leaveRef.current) return // the leave card answers its own Escape; the screen under it stays
        if (sheetRef.current) { setPeopleOpen(false); setHub(false); setDesk(null); setPackAt(null); closeInk(); return }
        if (scr === 'intro') finishIntro(); else if (scr === 'cutscene') go({t: 'cutDone'}); else if (scr === 'dialogue') endTalk(); else if (scr === 'story') { if (entryGoRef.current.on) entryGoRef.current.go(); else if (!escHold.current) nextBeat() } else if (scr === 'film') { if (!e.repeat) skipFilm() } else { if (scr === 'playing') persist(); go({t: 'esc'}) }
        return
      }
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (scr === 'playing') {
        if (!e.repeat && /^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)) pendingMove.current.add(e.code)
        keys.current[e.code] = true
        if (e.code === 'KeyV') setCam(c => c === 'chase' ? 'eyes' : 'chase')
        if (e.code === 'KeyE' || e.code === 'Space') { if (!e.repeat) { act.current = true; if (e.code === 'KeyE') pressAct(hud.acts.current, 'talk', {touch: false, reduced: reducedRef.current}) } e.preventDefault() }
        if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) pressAct(hud.acts.current, 'sprint', {touch: false, reduced: reducedRef.current})
        if (e.code === 'KeyP') go({t: 'open', to: 'pause'})
        if (e.code === 'KeyM') go({t: 'open', to: 'map'})
        if (e.code === 'KeyB') go({t: 'open', to: 'bag'})
        if (e.code === 'KeyC') go({t: 'open', to: 'cupboard'})
        if (e.code.startsWith('Arrow')) e.preventDefault()
      } else if (scr === 'map' || scr === 'bag' || scr === 'pause') {
        if (e.code === 'KeyM') go(scr === 'map' ? {t: 'back'} : {t: 'open', to: 'map'})
        if (e.code === 'KeyB') go(scr === 'bag' ? {t: 'back'} : {t: 'open', to: 'bag'})
      }
    }
    const up = (e: KeyboardEvent) => { keys.current[translate(e.code, bindsRef.current)] = false; keys.current[e.code] = false }
    const blur = () => { keys.current = {}; pendingMove.current.clear(); stickPaint.current = false }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
  }, [go, finishIntro, endTalk, persist, nextBeat])

  /* touch the world (touch.ts): a short tap on a person, on DUBEL or TUL, on a thing he can use */
  const tapAt = useRef({x: 0, y: 0, t: 0}), [ring, setRing] = useState<{x: number; y: number; n: number} | null>(null)
  const touchList = (): (Touchable & {on: (() => void) | null})[] => {
    const rn = runRef.current!, {x, z} = rn.sim, hp = level.hood?.home, sc = level.hood?.yard, out: (Touchable & {on: (() => void) | null})[] = []
    const spot = (id: string, s: {x: number; z: number}, r: number, on: () => void) => out.push({k: 'spot', id, x: s.x, z: s.z, lo: 0.2, hi: 1.5, wide: 0.6, r, on})
    for (const p of level.hood!.people) if (!p.gone && !p.beside) out.push({k: 'person', id: p.id, x: p.x, z: p.z, lo: 0, hi: 1.8, wide: 0.5, r: p.r, on: null})
    if (othersMeet(playRef.current.state)) for (const c of streets?.cast(x, z) ?? level.hood?.cast ?? []) { const e = castEntry(c.id); if (e && castHere(e, playRef.current.state.age)) out.push({k: 'spot', id: c.id, x: c.x, z: c.z, lo: 0, hi: 1.8, wide: 0.5, r: 1.8, on: () => { castSpotRef.current = c; actOn('cast') }}) }
    if (hp && roomAt(hp, x, z) !== null) { const d = stageRef.current?.pet?.()
      if (d) { out.push({k: 'dog', id: 'dubel', x: d.x, z: d.z, lo: 0, hi: 0.7, wide: 0.5, r: 1.25, on: () => actOn('dog')}); out.push({k: 'cat', id: 'tul', x: d.cat.x, z: d.cat.z, lo: d.cat.up * 0.4, hi: 0.3 + d.cat.up * 0.5, wide: 0.4, r: 1.05, on: () => actOn('cat')}) }
      spot('cupboard', hp.spots.cupboard, 1.1, () => actOn('cupboard')); spot('table', hp.spots.table, 1.2, () => actOn('table')); spot('radio', hp.spots.radio, 1.1, () => actOn('radio')) }
    if (sc) { spot('desk', sc.spots.desk, 0.9, () => actOn('desk')); spot('swap', sc.spots.swap, 1.6, () => actOn('swap')); spot('bell', sc.spots.bell, 1.1, () => actOn('bell')) }
    for (const v of Object.values(level.hood?.venues ?? {})) if (v && inVenue(v, x, z)) for (const s of v.spots) if (s.shape !== 'door') spot(s.id, s, s.r, () => { venueSpotRef.current = s; actOn('venue') })
    for (const s of streets?.fixtures(x, z) ?? level.hood?.fixtures ?? []) if (usable(s)) spot(s.id, s, s.r, () => { venueSpotRef.current = s; actOn('venue') })
    const sh = level.hood?.shops; if (sh) for (const id of ['club', 'fanlife'] as const) if (inShop(sh[id], x, z)) for (const s of sh[id].spots) if (s.use !== 'door' && !FLOOR_USES.has(s.use)) spot(s.id, s, s.r, () => { floorHit.current = false; shopSpotRef.current = {shop: id, spot: s}; actOn('shop') })
    return out
  }
  const touchWorld = (cx: number, cy: number) => {
    const st = stageRef.current, cv = canvasRef.current, rn = runRef.current; if (!st || !cv || !rn || shellRef.current.screen !== 'playing' || arenaRef.current || filmRef.current || pgRef.current || pgStood.current || actOpen.current || busRef.current || carRef.current?.driving) return
    const b = cv.getBoundingClientRect(), list = touchList(), hit = touched(st.ray((cx - b.left) / b.width * 2 - 1, 1 - (cy - b.top) / b.height * 2), list, rn.sim, level.hood?.home && roomAt(level.hood.home, rn.sim.x, rn.sim.z) ? level.hood.home.y : 0.1)
    if (!hit) return
    const lv = rn.level, way = hit.k === 'person' ? [] : Math.hypot(hit.x - rn.sim.x, hit.z - rn.sim.z) < hit.r * 0.9 ? [] : pathTo((x, z) => openGround(lv, x, z), rn.sim, hit, hit.r * 0.85)
    if (!way) return
    cue('tick'); setRing({x: cx, y: cy, n: Date.now()}); goRef.current = {t: hit, on: list.find(q => q === hit)?.on ?? null, way, since: performance.now() / 1000}
  }
  const tapEnd = (e: React.PointerEvent<HTMLDivElement>) => { const a = tapAt.current; if (e.type === 'pointerup' && isTap(e.clientX - a.x, e.clientY - a.y, e.timeStamp - a.t)) touchWorld(e.clientX, e.clientY) }
  const onStickDown = (e: React.PointerEvent<HTMLDivElement>) => { setGhost(false); stick.current = {id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0}; tapAt.current = {x: e.clientX, y: e.clientY, t: e.timeStamp}; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); setStickAt({x: e.clientX, y: e.clientY, dx: 0, dy: 0}) }
  const onStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== stick.current.id) return
    // dead zone, soft curve, a base that follows the thumb past the rim (stick.ts)
    const s = stickPush(stick.current, e.clientX, e.clientY)
    stick.current.ox = s.ox; stick.current.oy = s.oy; stick.current.x = s.x; stick.current.y = s.y
    stickPaint.current = true
  }
  const onStickUp = (e: React.PointerEvent<HTMLDivElement>) => { if (e.pointerId !== stick.current.id) return; tapEnd(e); stick.current = {id: -1, ox: 0, oy: 0, x: 0, y: 0}; setStickAt(null) }
  // the other hand turns the view (owner, 19.12.2026: walk with one thumb, look at a shop window with the other): a drag
  // across the screen turns the lens round him (a full width is a little more than half a turn) and tips it up or down
  const onLookDown = (e: React.PointerEvent<HTMLDivElement>) => { /* (a new finger always takes it over: a talk that opened under the last one took its lifting away, and the look was dead from then on, 31.12.2026) */ lookPtr.current = {id: e.pointerId, x: e.clientX, y: e.clientY}; tapAt.current = {x: e.clientX, y: e.clientY, t: e.timeStamp}; (e.target as HTMLElement).setPointerCapture?.(e.pointerId) }
  const onLookMove = (e: React.PointerEvent<HTMLDivElement>) => { const L = lookPtr.current; if (e.pointerId !== L.id) return
    const dx = e.clientX - L.x, dy = e.clientY - L.y; L.x = e.clientX; L.y = e.clientY
    if (eyesLive.current) { stageRef.current?.look(-dragOf(dx, window.innerWidth), -dragOf(dy, window.innerWidth)); return }
    stageRef.current?.look(-dx * 3.6 / Math.max(320, window.innerWidth), -dy * 1.4 / Math.max(480, window.innerHeight)) }
  const onLookUp = (e: React.PointerEvent<HTMLDivElement>) => { if (e.pointerId === lookPtr.current.id) { lookPtr.current = {id: -1, x: 0, y: 0}; tapEnd(e) } }

  /* what the HUD says */
  const run = runRef.current!, job = level.hood!.jobs[0] ?? null
  const stepKey = objIx >= 0 ? level.steps[objIx]?.key : null
  const active = jobState === 'active' && !!stepKey && !!job
  const known = (id:string) => !shutHomes.has(id) && knowsPlace(play.state.flags, id)
  const wayName = waypoint ? w(`hood.place.${waypoint}`) : ''
  const cab = (id: PlaceId) => {
    const p = level.hood?.places.find(q=>q.id===id), st = playRef.current.state
    const x = st.flags['cabX:'+id], z = st.flags['cabZ:'+id]
    if (!p || typeof x!=='number' || typeof z!=='number' || !(Math.hypot(p.x-x,p.z-z)<p.r) ||
        !st.flags[BEEN+id] || run.lastPlace===id || run.job==='active' || carRef.current?.driving || busRef.current || pgRef.current || feelRef.current.ch || race.current) return null
    const d = Math.hypot(run.sim.x-x,run.sim.z-z)
    return d>=25 ? {x,z,cost:fare(d)} : null
  }
  // the HUD names what is in front of him: the step of the open mission, or the PERSON who has something for him.
  // Never the next mission's title: he reaches it by walking up and talking (streetTalk.ts), not off a list.
  const focus = play.plan ? null : facing(play)
  // the right moment (owner, 25.12.2026): when the story, or a way it set, first points at a place, the place is told and stays on his map
  const toldNow = discoverCity && ready ? waypoint ?? placeAt(aimAt(run, null, focus?.giver ?? null), level.hood?.places ?? []) : null
  useEffect(() => { const pl = playRef.current; if (!toldNow || knowsPlace(pl.state.flags, toldNow)) return
    setPlay({...pl, state: {...pl.state, flags: {...pl.state.flags, [TOLD + toldNow]: true}}}); window.setTimeout(persist, 0) }, [toldNow, setPlay, persist])
  // the city place the story points at now (lib/life/hood/city/beats.ts): the map marks it, the horizon lights it
  const cityPoint = (() => { const m = focusOf(play); return cityBeat(club.id, m?.id ?? null, m?.place ?? null) })()
  const cityMark = cityPoint?.landmark ?? null
  useEffect(() => { stageRef.current?.cityFocus?.(cityMark); if (probe && ready) (window as unknown as {__hoodCity?: unknown}).__hoodCity = () => ({horizon: stageRef.current?.cityHorizon?.() ?? null, beat: cityMark}) }, [cityMark, ready, probe])
  const tracked = (!!level.hood?.city && !play.plan && !!focus) || tracksGiver({done: play.state.done.length, looking, giver: focus?.giver ?? null})
  const book = notebookOf({today: play.state.day === MATCHDAY, offers: play.plan ? [] : (all => { const i = all.findIndex(o => o.mission.id === focus?.id); return i > 0 ? [all[i]!, ...all.filter((_, k) => k !== i)] : all })(nextMissions(play.state)).map(o => ({mission: {...o.mission, giver: bringerOf(play, hereNow, o.mission) ?? o.mission.giver}})), open: play.plan && job ? {title: w(job.titleKey), step: objIx >= 0 ? w(run.level.steps[objIx]?.key ?? job.titleKey) : w(job.titleKey)} : null, flags: play.state.flags, places: level.hood!.places.filter(q => !shutHomes.has(q.id)).map(q => q.id)})
  // the album: a page to a season of his life, the page of the season he is living on the glass (album.ts)
  const album = useMemo(() => albumPages(club.things, club.born, play.state.age, cards), [club.things, club.born, play.state.age, cards])
  // the table: his street and the friends who came in by a link (prideTable.ts); what he has to be proud of is said once, on the street
  const [mates, setMates] = useState<ReturnType<typeof friendsOf>>([]), [tableShare, setTableShare] = useState(false)
  useEffect(() => { setMates(friendsOf(storeRef.current)) }, [ready])
  const myLife = useMemo(() => tableLife(club.id, shell.name, play.state, cards.length), [club.id, shell.name, play.state, cards.length])
  const table = useMemo(() => tableOf(myLife, play.state.week, mates), [myLife, play.state.week, mates])
  const rowName = (r: (typeof table)[number]) => r.who ? names[r.who] ?? w(`hood.who.${r.who}`) : r.name || w('hood.name.default')
  useEffect(() => {
    if (!ready || shell.screen !== 'playing') return
    const {say, stood} = prideOf(playRef.current.state.flags[STOOD_FLAG], table); if (stood === playRef.current.state.flags[STOOD_FLAG]) return
    const p = playRef.current; setPlay({...p, state: {...p.state, flags: {...p.state.flags, [STOOD_FLAG]: stood}}}); window.setTimeout(persist, 0)
    if (say && !rehearsal) { cue('keep'); cardBus.say({id: `table:${stood}`, kind: 'toast', view: {t: 'toast', tone: 'up', icon: 'rep', text: say.k === 'rank' ? w('hood.table.rose', {rank: w(`hood.table.rank.${say.rank}`)}) : w('hood.table.passed', {who: rowName(say.row)})}}) }
  }, [table, ready, shell.screen]) // eslint-disable-line react-hooks/exhaustive-deps
  // the album is in his hands from the first sticker he picks up, and gone from the day he sells it (reveal.ts → albumHeld)
  const albumOn = albumHeld(play.state, cards.length)
  /** his five screens (ScreenHead.tsx): from any to any; the album only once there is something to stick in it */
  const toKit = (to: KitTab) => go({t: 'open', to}), noKit: readonly KitTab[] = club.things?.cards.length && albumOn ? [] : ['album']
  const albumNow = albumOn ? pageNow(album) : null
  // what he has found and not stuck in yet: it waits in his hand, on the chip and at the foot of the album
  const albumHand = useMemo(() => handOf(play.state.flags, cards), [play.state.flags, cards])
  const albumWhere = (() => { if (!albumNow || albumNow.whole && album.every(p => p.whole)) return []
    const loose = looseIx(sl, play.state), lp = loose === null ? null : run.level.pickups[loose], near = lp ? [...level.hood!.places].filter(q => !shutHomes.has(q.id)).sort((a, b) => Math.hypot(a.x - lp.x, a.z - lp.z) - Math.hypot(b.x - lp.x, b.z - lp.z))[0] : null, packs = packsLeft(play.state.flags, play.state.week), dbl = doublesOf(play.state.flags), sw = swapState({age: play.state.age, week: play.state.week, flags: play.state.flags})
    return [near ? looseFound(play.state.flags) ? w('hood.album.where.loose', {place: w(`hood.place.${near.id}`)}) : w('hood.album.where.loose.first') : w('hood.album.where.loose.none'), packs > 1 ? w('hood.album.where.packs', {n: String(packs)}) : packs ? w('hood.album.where.packs.one') : w('hood.album.where.packs.none'), ...(dbl > 0 && sw !== 'grown' ? [w('hood.album.where.wall', {n: String(dbl)})] : dbl > 0 && play.state.age >= COLLECTOR_FROM_AGE ? [w('hood.album.where.collector', {n: String(dbl)})] : []), ...(sw === 'open' ? [w('hood.album.where.swap')] : [])] })()
  const openId = play.plan?.split('/')[0] ?? null, openNight = nightOf(openId)
  const stageWord = w(`story.stage.${stageOfAge(play.state.age)}`)
  const kicker = active ? (openNight ? nightLine(openNight) : w('story.active.kicker', {title: w(job!.titleKey), n: String(objIx - job!.from + 1), m: String(job!.steps)}))
    : focus ? w('story.next.kicker', {stage: stageWord, n: String(play.state.age), day: w(`story.day.${play.state.day}`)}) : waypoint ? w('hood.hud.waypoint') : w('hood.kicker')
  // (a quest starts by his own act: after the first chapter nobody is put on the glass for him; he has only heard about them)
  // a game of the end is played inside the ground: the glass says where he is, never the way there
  const inEnd = active && !!pgView && IN_THE_END.has(play.plan ?? '')
  // (between the last thing he was sent for and its game: the game is what he is about to do)
  const closing = closingOwed(play.plan, play.state)
  const objective = upRef.current && !upRef.current.home && !active ? w(({'hood.up.on': 'hood.md.now', 'hood.up.half': 'hood.md.break', 'hood.up.after': 'hood.md.after'} as const)[upSlate(upRef.current).key]) : closing ? w(`story.act3d.do.${closing.act}`) : active && sliceNow && holdRef.current ? w(`hood.md.${sliceNow}`) : active && holdRef.current && !matchEnd.current ? w(matchMin !== null ? 'hood.md.now' : 'hood.md.soon') : active ? (inEnd ? w('hood.place.ground') : pgView?.skill === 'pace' ? w('hood.play.pace.goal', {place: w(`hood.place.${pgView.at}`)}) : w(stepKey!)) : matchMin !== null ? w('hood.md.now') : play.plan && holdRef.current && !matchEnd.current ? w(`hood.md.${sliceNow ?? 'soon'}`) : play.plan ? /* (all of it is done and he is still to be told so: whoever sent him waits; never “free roam” in the middle of a story) */ w('story.next.life', {who: whoIs(missionById(play.plan.split('/')[0]!)?.giver ?? 'dad')}) : tracked ? w('story.next.life', {who: whoIs(focus!.giver)}) : waypoint ? wayName : book.heard.length ? w('hood.free.heard', {n: String(book.heard.length)}) : w('hood.free')
  objRef.current = active ? objective : null
  // GUIDANCE: what each guide event does (guide.ts). Never a card: a line in the world's voice, the call of the one who has something for him
  guideEv.current = (e: GuideEv) => {
    // (nor over a game in his hands: the tip read as a ghost behind its end card, 26.12.2026)
    if (shellRef.current.screen !== 'playing' || actOpen.current) return
    const pl = playRef.current, f = pl.plan ? null : facing(pl), who = f ? whoIs(f.giver) : null
    // (the first morning has its own call from the step: never a second one over it)
    if (e.k === 'call') { if (who && pl.state.done.length > 0 && !nextOfFirstDay(pl.state)) showBanner('minor', w('guide.call', {who})); return }
    if (e.k !== 'tip') return
    const tk = tipKey(f ? e.n : 2, {who, place: f ? w(`hood.place.${f.place}`) : null})
    window.clearTimeout(timers.current.voice); setVoice({id: ++bannerId.current, text: w(tk.key, tk.vars)}); timers.current.voice = window.setTimeout(() => setVoice(null), OPEN.voiceMs * 1.5)
    // the second tip gives him the way: the person goes on the glass and the map (the same as Look for in the notebook)
    if (e.n >= 2 && f) { lookingRef.current = f.giver; setLooking(f.giver) }
  }
  /** the quiet words of a man who roams (roam.ts): when it is, then the way, then that it will not wait, or how a day is moved on */
  roamSay.current = (n: number) => { const pl = playRef.current, f = pl.plan ? null : facing(pl); if (!f || shellRef.current.screen !== 'playing' || actOpen.current) return
    const who = whoIs(f.giver), later = turnWantRef.current(), hour = missionStart(f)
    const line = n === 1 ? (later && hour !== null ? w('roam.word.hour', {who, hour: clockLabel(hour)}) : (k => w(k.key, k.vars))(tipKey(1, {who, place: w(`hood.place.${f.place}`)}))) : n === 2 ? w('guide.tip.way') : w(mayPassBy(f) ? 'roam.word.last' : later ? 'roam.word.day' : 'guide.tip.way', {who})
    window.clearTimeout(timers.current.voice); setVoice({id: ++bannerId.current, text: line}); timers.current.voice = window.setTimeout(() => setVoice(null), OPEN.voiceMs * 2)
    if (n >= 2) { lookingRef.current = f.giver; setLooking(f.giver) } }
  /** WHAT NOW: a tap on the objective says the next step in one line; the way and the notebook are one tap from it */
  const whatNowTap = () => {
    const r = runRef.current; if (!r) return
    const pl = playRef.current, f = pl.plan ? null : facing(pl), st = r.job === 'active' && !watching() ? stepTarget(r.level, r.sim) : null
    const gp = f ? standsAt(f.giver) : null, t = st ?? gp, d = t ? Math.hypot(t.x - r.sim.x, t.z - r.sim.z) : null
    const k = whatNow({step: st ? objRef.current : null, who: f ? whoIs(f.giver) : null, place: f ? w(`hood.place.${f.place}`) : null, dist: d})
    cue('click'); setWhatOn({id: performance.now(), text: w(k.key, k.vars), way: !!f && !st && lookingRef.current !== f.giver, wait: !!f && !st && !!turnWant()})
    window.clearTimeout(timers.current.what); timers.current.what = window.setTimeout(() => setWhatOn(null), 9000)
  }
  const nearPerson = nearId ? w('hood.hud.talk.to', {name: names[nearId] ?? ''}) : null
  /** the line of the scene he stands at, a neighbour's own one included: the prompt shows the thing it names */
  const nearSee = useAt === 'scene' ? (sceneNow ? `hood.scene.${sceneNow}.see` : null) : useAt === 'cast' && castSpotRef.current ? (id => { const c = castEntry(id); return c && !storyFor(id) && castMeet(c, play.state.flags).kind === 'scene' ? `hood.scene.cb-${id}.see` : null })(castSpotRef.current.id) : null
  const nearUse = useAt === 'bus' && busLine ? (() => { const i = busStopAt(run.sim.x, run.sim.z); if (i === null) return null; if (busLine.stops.length > 2) return w('hood.bus.board'); return w('hood.bus.take', {stop: stopNames(busLine.stops, streetYear, w)[rideFrom(busLine, i, busGoal(), busCum).to]!}) })() : useAt === 'car' && carRef.current ? (() => { const cr = carRef.current!, k = String(kmh(cr.car.v)); return cr.driving ? w(Math.abs(cr.car.v) < 0.8 ? 'hood.car.out' : 'hood.car.moving', {kmh: k}) : w(mayDrive(play.state.flags) ? (carOwner(play.state.flags) === 'own' ? 'hood.car.drive.own' : 'hood.car.drive') : 'hood.car.look') })() : useAt === 'cast' && castSpotRef.current ? (() => { const id = castSpotRef.current.id, c = castEntry(id), f = c ? storyFor(id) : null; return f ? ('drama' in f ? w('dr.see', {name: castNameOf(id), title: w(`dr.${f.drama}.title`)}) : w('dr.see.street', {name: castNameOf(id)})) : c && castMeet(c, play.state.flags).kind === 'scene' ? w(`hood.scene.cb-${id}.see`, {name: castNameOf(id)}) : w('hood.cb.greet', {name: castNameOf(id)}) })() : useAt === 'shop' && floorHit.current ? w('hood.floor.use') : useAt === 'shop' && shopSpotRef.current ? w(shopSpotRef.current.shop === 'fanlife' && shopSpotRef.current.spot.use === 'curtain' ? 'hood.swap.use' : `hood.shop.use.${shopSpotRef.current.spot.use}`) : useAt === 'venue' && venueSpotRef.current ? w('hood.venue.use', {what: w(`hood.venue.${venueSpotRef.current.id}`)}) : useAt === 'dog' || useAt === 'cat' ? w(useAt === 'dog' && petAsks ? 'hood.pet.kick' : 'hood.pet.use', {name: w(`hood.pet.${useAt === 'dog' ? 'dubel' : 'tul'}.name`)}) : useAt === 'bread' ? w('hood.bread.use') : useAt === 'camera' ? w(shooting ? 'hood.frame.press' : 'hood.frame.use') : useAt === 'display' ? w(lifting ? 'hood.display.press' : 'hood.display.use') : useAt === 'scene' && sceneNow === 'the-eye' ? w('hood.eye.see') : useAt === 'scene' && sceneNow === 'the-list' ? w('hood.trip.see') : useAt === 'chant' ? w(chanting ? 'hood.chant.keep' : 'hood.chant.use') : useAt === 'ball' ? w('hood.threshold.pass') : useAt === 'scene' ? (sceneNow ? w(`hood.scene.${sceneNow}.see`) : null) : useAt === 'court' ? w('hood.court.use') : useAt === 'desk' || useAt === 'swap' || useAt === 'bell' ? w(`hood.school.use.${useAt}`) : useAt ? w(useAt === 'table' && !morningAfter({age: play.state.age, done: play.state.done, nights, flags: play.state.flags}) ? (captionFor({age: play.state.age, done: play.state.done, nights, flags: play.state.flags}) ? 'hood.home.use.caption' : 'hood.home.use.table.none') : useAt === 'radio' && tuning ? 'hood.home.use.tune' : `hood.home.use.${useAt}`) : null
  // the first evening is his father's: no place names, no explanations of the glass, until the first thing they do together is done
  const firstEvening = play.state.done.length === 0
  // somebody who comes back is told once how he walks, in one line beside the thumb: gone the moment he has walked (by the ring or by a touch), has talked, or has had time to read it (entry.ts COACH)
  const coachOn = !firstEvening && coach && ghost && shell.screen === 'playing' && !hint && !pgView && !voice /* (never over a line that is being said) */
  useEffect(() => { if (!coachOn) return; const at = runRef.current?.sim, x = at?.x ?? 0, z = at?.z ?? 0, t0 = performance.now()
    const id = window.setInterval(() => { const q = runRef.current?.sim; if (coachDone({moved: q ? Math.hypot(q.x - x, q.z - z) : 0, t: (performance.now() - t0) / 1000})) setCoach(false) }, 250)
    return () => window.clearInterval(id) }, [coachOn])
  const placeName = place && !busView ? w(`hood.place.${place}`) : null
  const screen = shell.screen
  // the cold open is a picture of people (film.ts), so it is shown clean; with reduced motion it stays the soft crane
  const hudNear = kick ? w(shoot ? 'hood.hud.shoot' : 'hood.hud.kick') : nearPerson ?? nearUse ?? (feelHudV?.find && run.level.searches.some((q, i) => q.for === run.sim.step && !run.sim.searched[i] && Math.hypot(q.x - run.sim.x, q.z - run.sim.z) < 1.15) ? w('feel.find.search') : null)
  nearNow.current = !!hudNear; nearThingNow.current = !!hudNear && hudNear === nearUse && useAt !== 'cast'
  // (the wall in the street is painted ON the picture: it is never dimmed behind its own controls — playtest r5 found the piece blurred out)
  const lookV = screen === 'title' || screen === 'name' || (screen === 'intro' && reducedEff) || screen === 'boot' ? 'title' : screen === 'map' ? 'off' : isFull(screen) && !(screen === 'spray' && sprayWorld) && !(screen === 'store' && !shopNow) ? 'dim' : 'none'
  const introLines = COLD_OPEN.lines.map(k => w(k)), outroLines = [1, 2].map(n => w(`hood.outro.${n}`))
  const onIntroBeat = (i: number) => { const r = runRef.current!; r.sim.x = 0; r.sim.z = INTRO_Z[i] ?? INTRO_Z[0]!; r.sim.vx = 0; r.sim.vz = 0 }
  const clubHref = `/clubs/${club.id}`
  const talkNode = talk ? nodeOf(talk.script, talk.id) : null

  /* the story's cards */
  const beat = screen === 'story' ? beats[0] ?? null : null
  // the cinema layer: the narrator says the aftermath while its card is up; when it closes, the documentary inset (a spine
  // chapter or a real night): the person today, one line, in their voice
  const afterMission = beat?.k === 'aftermath' ? beat.mission : null
  useEffect(() => {
    const was = cinemaAfter.current
    if (afterMission === was) return
    cinemaAfter.current = afterMission
    const cn = cinemaRef.current
    if (!cn) return
    if (afterMission && endSeen.current === afterMission) return
    if (afterMission) { cn.push(voCut(w(remembered(play.state, `story.m.${afterMission}.aftermath`)), shell.name || null, {under5: play.state.age < 5, quiet: true})); return }
    if (was) { const m = missionById(was); if (m) cn.push(headCut(m, {spine: cinemaChapter(was) !== null, night: nightKindOf(was) !== null, lost: lostNight(nights[was])}, w)) }
  }, [afterMission, w, shell.name, play.state, nights])
  // an act of the life begins (a new stage): the kiosk's story closes the last one, then the act's title
  const stageNow = stageOfAge(play.state.age)
  useEffect(() => {
    // only a stage he grows into while he plays: a life loaded from a save, or the QA stand's chapter, sets it silently
    if (!ready || screen === 'boot') return
    if (stageWas.current !== null && stageWas.current !== stageNow) stageDue.current = stageNow
    stageWas.current = stageNow
    // the film of his age comes first and has the whole glass: the act's title waits for the street after it (never one over the other)
    if (!stageDue.current || filmRef.current || bridgeQ.current.some(q => q.ages) || screen !== 'playing') return
    stageDue.current = null; cinemaRef.current?.push(stageCut(stageNow, w))
  }, [stageNow, screen, w, ready])
  // a mini-game opens: its family's cut (families.ts)
  useEffect(() => { if (playAct && cinemaAct.current !== playAct) { cinemaAct.current = playAct; cinemaRef.current?.settle(); cinemaRef.current?.untitle(); if (!world) cinemaRef.current?.push(actCut(playAct, 'in')) } }, [playAct, world])
  // a painted Flow plate first, else THE WORKER's universal room or street (Tel Aviv's own streets only for Tel Aviv)
  // the town this club's pictures were painted for, and the people of that part of the world (rule life-flow-art)
  const flowTown = CLUB_TOWN[club.id] ?? null, folk = flowTown ? TOWN_PEOPLE[flowTown] : null
  /** the face of whoever is speaking: his Flow portrait when it has been painted (the mate grows up with the boy), else THE WORKER's */
  const faceOf = (who: string): string | null => {
    // one set of pictures at every club, by his age and the year of the talk (rule life-one-face-every-club)
    const pic = portraitOf(who, play.state.age, streetYear); if (pic) return pic
    const a = play.state.age, as = who === 'dad' ? 'father' : who === 'mate' ? (a >= 19 ? 'man' : a >= 13 ? 'teen' : 'mate') : who === 'kiosk' ? 'kiosk' : who === 'neighbour' ? 'neighbour' : who === 'mum' ? 'mother' : who
    // THE WORKER's club: THE WORKER's own plate of this person at this age; every other club: its town's painted face, else a universal one
    const own = who in CAST_OF_PERSON || who === 'mum' ? castPlate(club.id, who === 'mum' ? 'mum' : castWhoAt(who as keyof typeof CAST_OF_PERSON, yearOf(club.born, a)), a, yearOf(club.born, a)) : null
    // the universal neighbour plate is a woman's face: never put it on Ilan (no plate beats the wrong person)
    if (!own && who === 'neighbour' && castWhoAt('neighbour', streetYear) === 'ilan') return castFace(flow, folk, as)
    return own ?? castFace(flow, folk, as) ?? workerFace(who)
  }
  // the first shirt is the one the club wore the season he was seven (the kit archive's own studio-cut SVG)
  const shirt = kitOfYear(club.things, yearOf(club.born, 7))
  // the last shot's second hand hangs the shirt of the season the game is played in (the future is open: no result)
  const nowKit = kitOfYear(club.things, new Date().getFullYear())
  shirtRef.current = kitCard(club.things, yearOf(club.born, 7))
  // the season he WEARS (kitWear.ts): the first shirt until a chapter gives him another (the window's new season, a bought one)
  const wardState = {born: club.born, age: play.state.age, keeps: play.state.keeps, flags: play.state.flags, bonds: play.state.bonds, bought: shirts}
  const ward = wardrobe(club.things, wardState), wornY = ward.worn
  wardRef.current = {view: ward, state: wardState}
  const wornKit = kitOfYear(club.things, ward.worn ?? yearOf(club.born, 7)), wornCard = kitCard(club.things, ward.worn ?? yearOf(club.born, 7))
  const [filmStill, setFilmStill] = useState(false), [atKiosk, setAtKiosk] = useState(false)
  /** the wardrobe's four hands: put on, lucky, the Box, wear again (flags only, saved with the life: wardrobe.ts) */
  const wardDo = (f: (st: WardState) => Record<string, string | number | boolean> | Readonly<Record<string, string | number | boolean>>) => { const r = wardRef.current; if (!r) return
    setPlay({...playRef.current, state: {...playRef.current.state, flags: {...f(r.state)}}}); window.setTimeout(persist, 0) }
  /* the two shops in the street (places/shop.ts, stores.ts): what he can use where he stands, and what it opens */
  function shopSpotAt(x: number, z: number): boolean {
    const sh = level.hood?.shops; let found: {shop: ShopId; spot: ShopSpot} | null = null
    // a thing on a shelf he faces owns the press (ShopFloor.tsx)
    floorHit.current = !!floorApi.current?.facing(); if (floorHit.current) return true
    if (sh) for (const id of ['club', 'fanlife'] as const) { const s = shopUse(sh[id], x, z); if (s && s.use !== 'door' && !FLOOR_USES.has(s.use)) { found = {shop: id, spot: s}; break } }
    shopSpotRef.current = found; return !!found
  }
  /** the bible's props in the places that were already there (places/fixtures.ts): offered after the place's own uses */
  function fixtureAt(x: number, z: number): boolean {
    const s = fixtureUse(streets?.fixtures(x,z)??level.hood?.fixtures ?? [], x, z); venueSpotRef.current = s; return !!s
  }
  function castSpotAt(x: number, z: number): boolean {
    const age = playRef.current.state.age
    let best: CastSpot | null = null, bd = 1.8
    for (const cs of streets?.cast(x,z)??level.hood?.cast ?? []) { const c = castEntry(cs.id); if (!c || !castHere(c, age) || !othersMeet(playRef.current.state)) continue; const d = Math.hypot(cs.x - x, cs.z - z); if (d < bd) { bd = d; best = cs } }
    castSpotRef.current = best; return !!best
  }
  /** his name on this club, or his role */
  /** a drama's speaker (story/drama): the hero, a person of the street, one of the cast book, or a role with no body */
  /** THE WORKER's own names for the family roles (Kobi is Dad, Ofir the little one, Pogi the hero) speak as the club's people */
  function speakerName(sp: string): string { sp = SPEAKER_ALIAS[sp] ?? sp; return sp === 'n' ? '' : isMother(sp) ? /* (his own mother, as he calls her: Dad is "Dad" here too) */ hoodWord('hood.who.mum') : sp === 'hero' ? (shell.name || heroDefault) : sp in names ? names[sp]! : castEntry(sp) ? castNameOf(sp) : sp === 'child' || sp === 'partner' ? w(`hood.who.${sp}`) : w(`dr.who.${sp}`) }
  speakerRef.current = speakerName
  function speakerFace(sp: string): string | null { sp = SPEAKER_ALIAS[sp] ?? sp; return sp === 'n' ? null : isMother(sp) ? faceOf('mum') : sp in names ? faceOf(sp) : sp.startsWith('player:') ? playerFace(club.things?.cards ?? [], sp) : portraitOf(sp, play.state.age, streetYear) ?? dramaFace(club.id, sp, play.state.age) }
  function wd(k: string, extra: Record<string, string> = {}): string { return w(k, {...FARES, ...extra}) }
  /** a voice of a beat (rule life-speech): the crowd, the radio and the teller have no name and no face of their own */
  /** who says this line of a turn's own scene: as it is staged, not whoever gave the mission (28.12.2026: the commentary came out of Dad's mouth) */
  /** the line of a turn that is not staged, breath by breath: what is quoted is said by the one it is about, the rest is told */
  // (a mission's end: his last words, then what came of it, one after the other)
  const endBeats = (id: string, who: string) => { const m = endOf(id), t = (k: string) => w(remembered(playRef.current.state, `story.m.${m}.${k}`)); return [...(endSays(m) ? saysOf(t('done'), who) : []), ...saysOf(t('aftermath'), who)] }
  endWords.current = id => endBeats(id, filmWith(id as TurnFilmId) ?? 'crowd')
  function turnSays(caption: string) { const film = filmRef.current!.id, with0 = filmWith(film) ?? null, who = with0 && !with0.includes(':') && with0 !== 'steward' && with0 !== 'kid' ? with0 : null, key = `${film}|${screenLang()}`
    if (saysRef.current?.key !== key) saysRef.current = {key, says: (isEnd(film) ? endBeats(film, with0 ?? 'crowd') : isEcho(film) ? beatsOf(with0 ?? 'crowd', w(caption)) : saysOf(w(caption), with0 ?? 'crowd')).map(b => b.who === 'n' ? {...b, name: null, face: null, ink: 'other' as const} : {...b, ...(with0 ? {} : {as: 'phone' as const}), name: (who && voiceName(who)) || null, face: who ? voiceFace(who) : null, ink: who && ourSide(who) ? 'side' as const : 'other' as const})}
    return saysRef.current.says }
  function turnVoice(caption: string | null | undefined) { if (caption && (isEcho(filmRef.current?.id) || saidWhole(filmRef.current?.id ?? ''))) return {who: 'n', name: null, face: null, ink: 'other' as const, says: turnSays(caption)}
    const film = filmRef.current?.id, m = Object.keys(TURN_FILMS).find(k => TURN_FILMS[k] === film), b = m ? beatSaid(m, caption) : null, who = (b?.who === 'them' ? TURN_SHOTS[film as TurnFilmId].with ?? (g => (g ? byOf(g) : undefined))(missionById(m!)) : b?.who) ?? 'n', told = !b || who === 'n' || who === 'hero' || who === 'crowd' || who === 'radio' || b.as === 'aside'
    return {who, as: b?.as ?? ('aside' as const), name: told ? null : voiceName(who) || null, face: told ? null : voiceFace(who), ink: who === 'hero' ? 'hero' as const : ourSide(who) ? 'side' as const : 'other' as const} }
  function voiceName(who: string): string { return who === 'crowd' || who === 'radio' ? '' : speakerName(who) || (names[who] ?? '') }
  function voiceFace(who: string): string | null { return who === 'crowd' || who === 'radio' || who === 'n' ? null : speakerFace(who) }
  function castNameOf(id: string): string { if (isMother(id)) return speakerName(id); const c = castEntry(id); return c ? castBookName(club.id, c, hoodWord) ?? hoodWord(`hood.cb.${id}.role`) : id }
  /** DUBEL in reach (wherever he has trotted to) or TUL on the sofa */
  function petUseAt(hp: NonNullable<NonNullable<typeof level.hood>['home']>, x: number, z: number): 'dog' | 'cat' | null {
    const d = stageRef.current?.pet?.(); if (d && Math.hypot(d.x - x, d.z - z) < 1.3) return 'dog'
    return d && roomAt(hp, x, z) && Math.hypot(d.cat.x - x, d.cat.z - z) < 1.1 ? 'cat' : null
  }
  function venueSpotAt(x: number, z: number): boolean {
    let found: VenueSpot | null = null
    for (const vp of Object.values(level.hood?.venues ?? {})) { if (!vp) continue; const s = venueUse(vp, x, z); if (s) { found = s; break } }
    venueSpotRef.current = found; return !!found
  }
  /** a prop of the neighbourhood (GOLD §18): what the bible says it is for; the ones that are already a part of the game open it */
  function operateVenueThing(s: VenueSpot) {
    const o = s.object.toLowerCase(), title = w(`hood.venue.${s.id}`), sub = w(`hood.venue.${s.id}.do`)
    cue('click')
    // whichever seat he takes, the room opens at it (cafe.ts): every thing in it is a game he knows
    if (s.id.startsWith('tattoo.')) { if (playRef.current.state.age >= INK_FROM) { setInkTry(null); setInkAt(INK_PARTS.find(p => !playRef.current.state.flags[`ink:${p}`]) ?? INK_PARTS[0]) } return }
    if (SEAT_AT[s.id]) { setCafeTable(SEAT_AT[s.id]!); return }
    if (s.id.startsWith('office.meeting-room.') || s.id === 'business.shop-floor.03') { const k = deskOf(playRef.current.state); if (k) { setDesk(k); return } }
    // adoption day at the quiet square (hood/pets.ts): a dog from the volunteers' bench, a cat from the colony by the fountain
    if (s.id === 'park.square.01' || s.id === 'park.square.05') { const kind = s.id === 'park.square.01' ? 'dog' : 'cat', st = playRef.current.state, n = adoptedCount(st.flags, kind)
      // too young to take one home, never too young to sit with him: the volunteers ask him to the shelter's shift
      // (and whoever has not met one yet meets him first, slowly; years later there is one who knows the step)
      if (kind === 'dog' && st.age >= 8 && !st.flags['crew:day:care']) { openScript(ultraTalk('shelter')); return }
      if (kind === 'dog' && st.age >= 30 && n < ADOPT_MAX[kind] && !st.flags['shelter:max']) { openScript(ultraTalk('max')); return }
      if (st.age < ADOPT_AGE) { showBanner('major', title, w(`hood.pet.adopt.${kind}.young`)); return }
      if (n >= ADOPT_MAX[kind]) { showBanner('major', title, w(`hood.pet.adopt.${kind}.full`, {n: String(n)})); return }
      // one press on a bench never took an animal home unasked: first he sees who is there, and comes back to it for the yes
      const asked = `pet:asked:${kind}:${n}`
      if (!st.flags[asked]) { setPlay({...playRef.current, state: {...st, flags: {...st.flags, [asked]: true}}}); showBanner('major', title, w(`hood.pet.adopt.${kind}.ask`)); return }
      setPlay({...playRef.current, state: {...st, flags: adopt(st.flags, kind, st.age, st.week)}}); cue('stamp-new')
      showBanner('major', w(`hood.pet.${kind}.${n}.name`), w(`hood.pet.adopt.${kind}.done`, {name: w(`hood.pet.${kind}.${n}.name`)})); return }
    { const tu = ticketUse(s.id); if (tu) { const st = playRef.current.state, out = atTicketOffice(st, tu); if (out.state !== st) { setPlay({...playRef.current, state: out.state}); cue('stamp-new') } showBanner('major', title, w(`hood.ticket.${out.say}`, {price: String(TICKET_PRICE), money: String(st.money)}), undefined, ticketHand(out.state) && !['queue', 'price'].includes(out.say) ? {id: 'first-stub', art: ticketHand(out.state)!, year: yearRef.current} : undefined); return } }
    if (o === 'album') { go({t: 'open', to: club.things?.cards.length ? 'album' : 'bag'}); return }
    if (o === 'calendar') { go({t: 'open', to: 'notebook'}); return }
    if (o === 'photo frame' || o === 'shelf') { go({t: 'open', to: 'cupboard'}); return }
    if (o === 'radio' || o === 'tv') { const ps = playRef.current.state, rl = seasonOnRadio({done: ps.done, nights, year: yearOf(club.born, ps.age)}); showBanner('major', title, rl.length ? rl.join(' · ') : sub); return }
    showBanner('major', title, sub)
  }
  /** the Swap Room's rails: the signed-in player's own closet, read once a visit and never shown to anybody else */
  const [swapItems, setSwapItems] = useState<{s: 'loading' | 'out' | 'ready'; items: RealShirt[]} | null>(null)
  const loadSwap = () => {
    if (rehearsal) { setSwapItems({s: 'out', items: []}); return }
    setSwapItems({s: 'loading', items: []})
    void import('@/lib/collector/api').then(m => m.closetMine()).then(r => setSwapItems(r.ok ? {s: 'ready', items: r.items.map(i => ({id: i.id, kitId: i.kitId, forTrade: i.forTrade, forSale: i.forSale, wanters: i.wanters, state: i.state}))} : {s: 'out', items: []}), () => setSwapItems({s: 'out', items: []}))
  }
  const shopCtx = () => { const s = playRef.current.state; return {clubId: club.id, things: club.things, ward: wardRef.current?.state ?? wardState, money: s.money, week: s.week, day: s.day, born: club.born, age: s.age} }
  const closeShop = () => { setShopNow(null); go({t: 'back'}) }
  closeShopRef.current = closeShop
  const openShop = (shop: ShopId, mode: ShopMode) => { setShopNow({shop, mode}); go({t: 'open', to: 'store'}) }
  const archiveList = () => kitPictures(storeOf('club', shopCtx()).heritage, club.things?.wing?.name ?? club.id)
  const storyYear = () => (club.born ?? 0) + playRef.current.state.age
  const openPhoto = (i: number) => setArchiveP(openPreview(archiveList(), storyYear(), 'club:heritage', i))
  // the full archive from the preview: the checkpoint first, then the return ticket naming this very picture (26 P0)
  const leaveForArchive = () => {
    const saved = persist(true)
    if (!rehearsal && saved && archiveP) { try { localStorage.setItem(TICKET_KEY(club.id), JSON.stringify(ticketOf(club.id, archiveP, Date.now()))) } catch { /* no storage: the game is saved, the picture is not kept */ } }
    setLeave({href: `${clubHref}/history`, saved, kind: 'archive'})
  }
  function operateShopThing(shop: ShopId, spot: ShopSpot) {
    cue('click')
    switch (spot.use) {
      case 'mirror': case 'fit-mirror': case 'hook': case 'fit-bench': floorApi.current?.open(shop, 'mirror'); return
      case 'register': case 'bag': case 'receipt': case 'tray': case 'return': floorApi.current?.open(shop, 'counter'); return
      case 'terminal': if (openTo('fanlife-real', playRef.current.state.age) && shop === 'fanlife') { floorApi.current?.open(shop, 'terminal'); return } floorApi.current?.open(shop, 'counter'); return
      case 'frame': openShop(shop, {m: 'heritage', i: 0}); if (shop === 'club') openPhoto(0); return
      case 'case': case 'tickets': case 'model': case 'album': case 'label': openShop(shop, {m: 'heritage', i: 0}); return
      // the FAN LIFE store's curtain is the Swap Room's: his real closet from the site on the rails (swapRoom.ts)
      case 'curtain': if (shop === 'fanlife') { openShop(shop, {m: 'swap'}); loadSwap(); return } openShop(shop, {m: 'note', key: 'hood.shop.note.curtain'}); return
      case 'sign': openShop(shop, {m: 'note', key: 'hood.shop.note.sign'}); return
      case 'bench': openShop(shop, {m: 'note', key: 'hood.shop.note.bench'}); return
      default: return
    }
  }
  /** U25 confirmed: one transaction — the shirts, what kind each is, the money — then saved; never a partial purchase */
  function payShop(shop: ShopId, keys: readonly string[]): boolean {
    const r = wardRef.current; if (!r) return false
    const store = storeOf(shop, shopCtx()), out = commit(keys, store, r.state); if (!out) return false
    const st = playRef.current.state
    shirtsRef.current = out.bought; setShirts(out.bought)
    setPlay({...playRef.current, state: {...st, money: out.money, flags: out.flags}})
    window.setTimeout(persist, 0); return true
  }
  const [wearK, setWearK] = useState<KitWear | null>(null)
  useEffect(() => { let on = true; if (wornY === null) { setWearK(null); return }
    void loadKitWear(club.things, wornY, {main: club.skin.p, second: club.skin.s}).then(k => { if (on) setWearK(k) }); return () => { on = false } }, [wornY, club.things, club.skin.p, club.skin.s])
  // U26 on his back: the print of the reproduction he wears (print.ts); an original is never printed. The key changes
  // with the print so the shirt is repainted once when it does
  const wornPrint = wornY !== null && wardState.flags[kindFlag(wornY)] === 'reproduction' ? readPrint(play.state.flags, wornY) : null
  const wearPrinted = useMemo(() => !wearK || !wornPrint || (!wornPrint.name && wornPrint.number === null) ? wearK : {...wearK, print: wornPrint, key: `${wearK.key}|p:${wornPrint.name}|${wornPrint.number ?? ''}`}, [wearK, wornPrint?.name, wornPrint?.number]) // eslint-disable-line react-hooks/exhaustive-deps
  // the FAN LIFE store's own line on him: its tee or sweatshirt in the shirt's place, its hat over either (shopWear.ts)
  const printTop = wornDesign(play.state.flags), printHat = wornHat(play.state.flags)
  const wearShop = useMemo(() => shopWear(printTop, printHat, wearPrinted), [wearPrinted, printTop?.ref, printHat?.ref]) // eslint-disable-line react-hooks/exhaustive-deps
  // his own clothes over and under all of it (closet.ts); in the store, the one thing he tries on as if it were his
  const [tryOn, setTryOn] = useState<string | null>(null), tried = garment(tryOn), closet: ClosetState = {flags: play.state.flags, done: play.state.done, year: yearOf(club.born, play.state.age)}
  const wornKey = `${SLOTS.map(s => play.state.flags[onFlag(s)] ?? '').join('|')}|${tryOn ?? ''}|${closet.year}|${play.state.done.length}`
  const wearMine = useMemo(() => closetWear(tried ? {...closet, flags: {...closet.flags, [wearFlag(tried.id)]: true, [onFlag(tried.slot)]: tried.id}} : closet, wearShop, clothOf(club.id, club.skin)), [wearShop, wornKey, club.id, club.skin]) // eslint-disable-line react-hooks/exhaustive-deps
  const dressScreen = shell.screen === 'cupboard' || shell.screen === 'store' && shopNow?.mode.m === 'rail'
  // (before a mirror the coat is off: what he taps is what he sees)
  const wearRefK = useRef<KitWear | null>(null), wearCoat = dressScreen ? null : play.plan; wearRefK.current = useMemo(() => inkAt ? closetWear({...closet, flags: {[onFlag('top')]: 'tee', [onFlag('bottom')]: 'gym-shorts'}}, null, clothOf(club.id, club.skin)) : lentCoat(wearCoat, wearMine), [wearCoat, wearMine, !!inkAt]) // eslint-disable-line react-hooks/exhaustive-deps
  // what is on his skin (ink.ts), and what the artist knows of the club and of him
  const inkFacts = useMemo((): InkFacts => ({crest: club.things?.crest ?? null, founded: club.skin.founded ?? null, born: closet.year !== null ? closet.year - play.state.age : null, gate: /\d+/.exec(venueSigns(club.id).gate ?? '')?.[0] ?? null, p: club.skin.p, s: club.skin.s}), [club, closet.year !== null ? closet.year - play.state.age : null]) // eslint-disable-line react-hooks/exhaustive-deps
  const inkRef = useRef<{marks: InkMark[]; facts: InkFacts} | null>(null), inkFlags = INK_PARTS.map(p => play.state.flags[`ink:${p}`] ?? '').join(); inkRef.current = useMemo(() => ({marks: play.state.age >= INK_FROM ? inkOn(play.state.flags, inkTry) : [], facts: inkFacts}), [inkFlags, inkTry, inkFacts, play.state.age >= INK_FROM]) // eslint-disable-line react-hooks/exhaustive-deps
  const [inkPhoto, setInkPhoto] = useState<string | null>(null)
  useEffect(() => { if (!inkAt) { setInkPhoto(null); return }
    const take = () => { const st = stageRef.current; st?.dress({shirt: true, wear: wearRefK.current, ink: inkRef.current}); setInkPhoto(st?.heroPhoto(true, inkAt) ?? null) }, ts = [60, 420, 1300].map(ms => window.setTimeout(take, ms)); return () => ts.forEach(t => window.clearTimeout(t)) }, [inkAt, inkTry, inkFlags])
  const buyInk = (at: InkPart, id: string) => { const st = playRef.current.state, next = inkHim(st, at, id, inkFacts); if (!next) return; setInkTry(null); setPlay({...playRef.current, state: next}); cue('stamp-new'); window.setTimeout(persist, 0) }
  useEffect(() => { if (!dressScreen) { setTryOn(null); return } // the cloth is on him within a few frames, a new picture of a garment a moment later
    const take = () => { const st = stageRef.current; st?.dress({shirt: wearRef.current && playRef.current.state.keeps.includes('shirt'), wear: wearRefK.current, ink: inkRef.current}); setMePhoto(st?.heroPhoto(true) ?? null) }, ts = [60, 420, 1300].map(ms => window.setTimeout(take, ms)); return () => ts.forEach(t => window.clearTimeout(t)) }, [dressScreen, wearMine?.key, wear])
  const putOn = (flags: ClosetState['flags'], t: Tile): ClosetState['flags'] => t.kind === 'print' ? togglePrint(flags, t.ref) : t.kind === 'shirt' ? chooseShirt(club.things, {...wardState, flags}, Number(t.ref)) : toggleWear({...closet, flags}, t.ref)
  const wearTile = (t: Tile) => { cue('pickup'); wardDo(st => putOn(st.flags, t)) }
  const surprise = () => { cue('pickup'); wardDo(st => mixOf({...closet, flags: st.flags}, club.id, ward, ownedPrints(st.flags), Math.floor(Math.random() * 1e6)).reduce((f, t) => putOn(f, t), st.flags)) }
  const railsOf = (sale: boolean) => Object.fromEntries(SLOTS.map(s => [s, sale ? saleOf(s, closet, club.id) : railOf(s, closet, club.id, ward, ownedPrints(play.state.flags))])) as Record<Slot, Tile[]>
  const buyWear = (t: Tile) => { if (!payShop('fanlife', [wearKey(t.ref)])) return; cue('coin')
    // the till has just written the life: he is dressed from that, never from the wardrobe of the last picture (it lost him what he paid for)
    const st = playRef.current.state, f = st.flags; setPlay({...playRef.current, state: {...st, flags: f[onFlag(garment(t.ref)!.slot)] === t.ref ? f : toggleWear({...closet, flags: f}, t.ref)}}) }
  // a chapter left him something to wear: said once, when the street is his again
  const doneSeen = useRef(play.state.done.length), wonWear = useRef<string | null>(null)
  useEffect(() => { const d = play.state.done; if (d.length === doneSeen.current + 1) wonWear.current = wonBy(d[d.length - 1]!, closet.year)[0]?.id ?? wonWear.current; doneSeen.current = d.length }, [play.state.done.length]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (shell.screen !== 'playing' || !wonWear.current) return; const t = window.setTimeout(() => { const id = wonWear.current; if (!id || shellRef.current.screen !== 'playing') return; wonWear.current = null; showBanner('minor', w(`hood.wear.${id}`), w(`hood.wear.from.${id}`), 4200) }, 2600); return () => window.clearTimeout(t) }, [shell.screen, play.state.done.length]) // eslint-disable-line react-hooks/exhaustive-deps
  // the team's shirt of the year he is in is read before a night of that year is filmed (the stage asks for it at once)
  useEffect(() => { if (typeof club.born === 'number') void loadKitWear(club.things, club.born + play.state.age, {main: club.skin.p, second: club.skin.s}) }, [play.state.age, club.born, club.things, club.skin.p, club.skin.s])
  /* the cupboard: what the life kept, with when and how (cupboard.ts) */
  const keepSources = useMemo<KeepSource[]>(() => [...MISSIONS.flatMap(m => [...new Set([...m.aftermath, ...m.approaches.flatMap(a => a.effects)].flatMap(e => 'keep' in e ? [e.keep] : []))].map(keep => ({keep, mission: m.id, age: m.age}))), ...STREET_KEEPS.map(k => ({keep: k.keep, mission: k.scene, age: k.from, lineKey: `hood.scene.${k.scene}.${k.pick}.after`}))], [])
  const nightYears = useMemo(() => greatYears(greatRowsOf(club.things?.great)), [club.things])
  /** a kept thing's one name, one drawing and one year, on every screen (keepName.ts) */
  const keepIs = useCallback((id: string) => { const f = playRef.current.state.flags; return {nameKey: keepKey(id, f, storyKnown), look: keepLook(id, f), year: keepYear(id, {flags: f, born: club.born, nights: nightYears, age: keepSources.find(q => q.keep === id && playRef.current.state.done.includes(q.mission))?.age ?? null})} }, [club.born, nightYears, keepSources])
  const stubs = useMemo<Stub[]>(() => play.state.done.flatMap(id => { const n = stubKept(missionById(id), play.state.flags) && play.state.flags[`story:witness:${id}`] !== 'heard-outside' ? nights[id] : undefined, v8 = n ? view(n, 'result') : null, r = v8?.result; return n && v8 && r ? [{mission: id, date: v8.date, result: r, title: v8.title ?? '', watch: !!watchForNight(club.id, n), clipped: !!play.state.flags[clipFlag(id)], ...(wasOf(play.state.flags, id) ? {how: wasOf(play.state.flags, id)!} : {})}] : [] }), [play.state.done, play.state.flags, nights, club.id])
  const cup = useMemo(() => cupboardOf({things: club.things, born: club.born, age: play.state.age, money: play.state.money, keeps: play.state.keeps, moments: Object.fromEntries(MOMENTS.flatMap(m => { const id = momentOf(play.state, m.mission); return id ? [[m.mission, id]] : [] })), sources: keepSources, done: [...play.state.done, ...STREET_KEEPS.flatMap(k => play.state.flags[sceneFlag(k.scene)] === k.pick ? [k.scene] : [])], flags: play.state.flags, said: k => remembered(play.state, k), known: storyKnown, nights: nightYears, noted: k => noteOfKeep(play.state.flags, k), shirts, cards, stubs, dadsRail: typeof play.state.flags['story:dads-rail'] === 'string' ? play.state.flags['story:dads-rail'] as string : null, mended: mendedOf(play.state.flags)}), [club.things, club.born, play.state, keepSources, nightYears, shirts, cards, stubs])
  const onBuy = (year: number) => {
    const st = playRef.current.state, out = buyAtKiosk(club.things, wardState, st.money, st.week, year, st.day)
    if (!out) return
    shirtsRef.current = out.bought; setShirts(out.bought)
    setPlay({...playRef.current, state: {...st, money: out.money}})
    cue('stamp-new'); window.setTimeout(persist, 0)
    const k = club.things?.kits.find(x => x.year === year); if (k) showBanner('minor', w('hood.cup.got', {season: k.season}))
  }
  const slipFrozen = useRef<ReturnType<typeof slipToday>>([]), slipWas = useRef(false)
  if (shell.screen === 'slip' && !slipWas.current) slipFrozen.current = slipToday()
  slipWas.current = shell.screen === 'slip'
  const onSlipPaid = (pay: number) => {
    const st = playRef.current.state
    slipRef.current = slipKey(st.week, st.day)
    if (pay > 0) { setPlay({...playRef.current, state: {...st, money: st.money + pay}}); cue('stamp-new') }
    window.setTimeout(persist, 0)
  }
  // the night on the glass in the walk with Dad: the archive's own row for that chapter, or nothing
  const plateFor = (id: string | null, salt: number) => { const p = pick(flow, {kind: 'story', club: club.id, town: flowTown, hint: id ? PLATE_HINT[id] ?? [id] : [], salt}); return p && flow ? urlOf(flow, p, 1080) : workerPlate(id, club.town) }
  const aerialP = pick(flow, {kind: 'aerial', club: club.id, town: flowTown})
  const aerial = aerialP && flow ? {href: urlOf(flow, aerialP, 1600), world: aerialP.world} : null
  const cardOf = (b: Beat): StoryCardView | null => {
    if (b.k === 'chapter') {
      const n = chapterOf(play.state) + 1, yrs = b.from === null ? 0 : b.to - b.from
      // what somebody remembers of him from a chapter ago (moments.ts)
      const echo = echoFor(play.state, b.next)
      // a big night ahead (heist.ts): the slate says where and when, as recorded: the town, the day and the two sides, never the result
      const big = !!b.next && !!heistOf(b.next), bn = big ? nights[b.next!] : null, yr = yearOf(club.born, b.to), bigNight = big ? [club.town, bn ? view(bn, 'sides').kicker : yr === null ? null : String(yr)].filter(Boolean).join(' · ') || null : null
      const when = b.from === null ? w('story.begin') : yrs === 1 ? w('story.later.1') : w('story.later.n', {k: w(`story.num.${Math.min(6, yrs)}`)})
      // every time jump: the age, the year only when the Fitter knows it, the town, and what changed (entry.ts)
      const at = plateTime(b.to, club.born, b.next ? nights[b.next]?.year : null, unsure), cc = chapterCard({to: b.to, from: b.from, aged: at.age !== null, year: at.year, town: club.town ? clubShown(club.town) : null, next: b.next}), sayL = (l: {key: string; vars?: Record<string, string>}) => w(l.key, l.vars)
      if (b.next) shownCard.current = b.next
      return {kind: 'chapter', kicker: `${w(`story.stage.${b.stage}`)} · ${w('story.chapter', {n: String(n)})}`, title: b.next ? w(`story.m.${b.next}.title`) : w(`story.stage.${b.stage}`), lines: [`${when} ${sayL(cc.stamp)}`, ...(cc.changed ? [sayL(cc.changed)] : []), ...(b.from === null || stageOfAge(b.from) !== b.stage ? [w(`story.theme.${b.stage}`)] : []), ...(echo ? [w(`story.moment.${echo.mission}.${echo.id}.later`)] : []), ...(bigNight ? [bigNight] : [])], things: insertOf([], enLine(cc.changed?.key)), year: at.year ?? streetYear, chips: [], archive: null, plate: plateFor(b.next, n), go: w('story.card.continue')}
    }
    if (b.k === 'stage-end') return {kind: 'stage-end', kicker: w(`story.stage.${b.stage}`), title: w(`story.stage-end.${b.stage}`), lines: [...(b.stage === 'adult' && typeof play.state.flags[ENDING] === 'string' ? [w(wayHomeAfter(play.state.flags[ENDING] as WayHome))] : []), w(b.stage === 'adult' ? 'story.stage-end.last' : 'story.stage-end.line')], chips: [], archive: null, plate: plateFor('the-box', 0), go: w('story.card.go')}
    if (b.k === 'paper') {
      // the paper the morning after: its headline is the archive row's own; his name is in the crowd photo's caption
      const s8 = view(b.night, 'result').slate
      return {kind: 'aftermath', kicker: w('feel.paper.kicker'), title: s8?.result ?? s8?.title ?? '', lines: [b.heard ? w('feel.paper.heard') : w('feel.paper.caption', {name: shell.name || heroDefault, age: String(b.age)}), w('feel.paper.line')], chips: [],
        archive: s8 ? {kicker: w('story.archive.paper'), date: s8.date ? slateDate(s8.date) : null, result: s8.result, title: s8.title, titleLocale: s8.titleLocale, source: s8.publisher ? w('story.archive.source', {publisher: s8.publisher}) : null} : null, plate: plateFor(b.mission, 2), paper: WORKER_PAPER, go: w('story.card.continue')}
    }
    if (b.k === 'recap') {
      // the stage looked back on: his name and age, the ways he chose, the Box, who stood by him, the Heart
      const r = recapOf(play.state, b.stage as 'child' | 'teen' | 'young' | 'adult')
      const ways = r.ways.map(x => w(`story.m.${x.mission}.a.${x.approach}`)).filter(x => !x.startsWith('story.')).slice(-4)
      return {kind: 'stage-end', kicker: w('feel.recap.kicker', {stage: w(`story.stage.${b.stage}`).toLowerCase()}), title: w('feel.recap.title', {name: shell.name || heroDefault, age: String(r.age)}),
        lines: [`${w('feel.recap.ways')}: ${ways.join(' · ')}`, w('feel.recap.heart', {n: String(r.heart)}), ...(r.slips ? [w('feel.recap.slips', {n: String(r.slips)})] : [])],
        things: r.keeps.slice(-3).flatMap(k => insertOf([k], null, keepIs)), year: streetYear, chips: [...r.keeps.map(k => ({label: w('feel.recap.box'), value: w(keepIs(k).nameKey), tone: 'box' as const})), ...r.people.map(x => ({label: w('feel.recap.people'), value: names[x.who] ?? w(`hood.who.${x.who}`), tone: 'up' as const}))],
        archive: null, plate: plateFor('the-box', 3), go: w('story.card.continue')}
    }
    if (b.k !== 'aftermath') return null
    const d = b.delta, sign = (n: number) => (n > 0 ? `+${n}` : String(n))
    const chips: StoryCardView['chips'] = [
      ...d.bonds.map(x => ({label: names[x.who] ?? w(`hood.who.${x.who}`), value: sign(x.n), tone: x.n > 0 ? 'up' as const : 'down' as const})),
      ...(d.money ? [{label: w(play.state.age >= 18 ? 'story.delta.wage' : 'story.delta.money'), value: sign(d.money), tone: d.money > 0 ? 'up' as const : 'down' as const}] : []),
      ...(d.rep ? [{label: w('story.delta.rep'), value: sign(d.rep), tone: d.rep > 0 ? 'up' as const : 'down' as const}] : []),
      ...d.kept.map(k => ({label: w('story.delta.kept'), value: w(keepIs(k).nameKey), tone: 'box' as const})),
    ]
    const sl8 = b.night ? view(b.night, 'result').slate : null
    const archive = b.night && sl8 ? {kicker: w(b.approach === 'radio' || b.approach === 'next-door' ? 'story.archive.radio' : 'story.archive.paper'), date: sl8.date ? slateDate(sl8.date) : null, result: sl8.result, title: sl8.title, titleLocale: sl8.titleLocale, source: sl8.publisher ? w('story.archive.source', {publisher: sl8.publisher}) : null} : null
    const art = (d.kept.includes('shirt') ? wornCard : null) ?? workerDoc(b.mission, club.town), things = insertOf(art === wornCard ? d.kept.filter(k => k !== 'shirt') : d.kept, art ? null : [remembered(play.state, `story.m.${b.mission}.aftermath`), ...afterLines(play.state, b.mission)].map(enLine).join(' '), keepIs)
    return {kind: 'aftermath', kicker: w('story.aftermath'), title: w(`story.m.${b.mission}.title`), lines: [...(endSeen.current === b.mission ? [] : [w(remembered(play.state, `story.m.${b.mission}.aftermath`))]), ...afterLines(play.state, b.mission).map(k => w(k)), ...heistLines(play.state, b.mission).map(k => w(k)), ...dayLines(b.mission, b.approach).map(k => w(remembered(play.state, k))), ...(matchdayCard(play.state.flags, b.mission) ? mdText(matchdayLines(play.state.flags, b.mission, cardGate(club.id, b.mission, play.state.flags)), l => w(l.key, {...(l.vars ?? {}), ...(l.who ? {who: names[l.who] ?? w(`hood.who.${l.who}`)} : {})})) : knewHow(play.state.flags, b.mission) ? [w(`hood.knew.${knewHow(play.state.flags, b.mission)}`)] : []), ...((s0 => s0 ? [(rr => w(rr.after, rr.gate ? {gate: rr.gate} : undefined))(standRoute(club.id, s0, {away: (g => g === 'home' ? null : g)(nightGround(nights[b.mission]))}))] : [])(routeOfMission(play.state.flags, b.mission))), ...(noteHow(play.state.flags, b.mission) ? [w(`hood.note2.${noteHow(play.state.flags, b.mission)}`)] : []), ...(momentOf(play.state, b.mission) ? [w(`story.moment.${b.mission}.${momentOf(play.state, b.mission)}.after`)] : []), ...(chips.length || endSeen.current === b.mission ? [] : [w('story.delta.none')])], chips, archive, plate: plateFor(b.mission, 1), art, things, year: streetYear, paper: archive ? WORKER_PAPER : null, go: w('story.card.continue'), remember: {label: w(play.state.flags[`memory:${b.mission}`] ? 'story.card.remembered' : 'story.card.remember'), done: !!play.state.flags[`memory:${b.mission}`]}}
  }
  // THE CUT (cut.ts): a long road to the next step is an edit, offered once a second while it holds; the arrival stays his
  const [cutOk, setCutOk] = useState(false), [cutN, setCutN] = useState(0), roadFrom = useRef<{run: HoodRun; step: number; x: number; z: number} | null>(null)
  const roadBusy = () => shellRef.current.screen !== 'playing' || !!filmRef.current || !!busRef.current || !!carRef.current?.driving, cutBusy = () => roadBusy() || !!feelHudV?.clock
  useEffect(() => { const t = window.setInterval(() => { const r = runRef.current; if (!r) return
    const ok = cutDue({from: r.sim, to: aimAt(r, waypointRef.current), busy: cutBusy()}); setCutOk(v => v === ok ? v : ok)
    // a child's road across the town cuts by itself once he is on his way (cut.ts → CHILD_CUT); a clock does not hold it, a talk, a film or a ride does
    const at = roadFrom.current; if (!at || at.run !== r || at.step !== r.sim.step) { roadFrom.current = {run: r, step: r.sim.step, x: r.sim.x, z: r.sim.z}; return }
    if (childCutDue({age: playRef.current.state.age, at: r.sim, from: at, to: aimAt(r, waypointRef.current), busy: roadBusy() || rideMode.current !== 'walk' || !!arenaRef.current || !!callRef.current})) cutRoad() }, 1000)
    return () => window.clearInterval(t) }, [feelHudV]) // eslint-disable-line react-hooks/exhaustive-deps
  const doCut = () => { const r = runRef.current, to = r ? aimAt(r, waypointRef.current) : null
    if (!r || !to || !cutDue({from: r.sim, to, busy: cutBusy()})) { setCutOk(false); return }
    cutRoad() }
  const cutRoad = () => { const r = runRef.current, to = r ? aimAt(r, waypointRef.current) : null; if (!r || !to) return
    const at = cutSpot(r.sim, to, (x, z) => openGround(level, x, z)); if (!at) { setCutOk(false); return }
    cue('click'); setCutN(n => n + 1); setCutOk(false)
    window.setTimeout(() => { const q = runRef.current; if (!q) return; q.sim.x = at.x; q.sim.z = at.z; q.sim.heading = at.heading; q.sim.vx = 0; q.sim.vz = 0
      showBanner('minor', hoodWord('hood.cut.later')) }, reducedEff ? 0 : CUT_MS / 2) }
  const cafeDay = [play.state.age,play.state.week,play.state.day].join('/')
  const saveRound:SaveRound = (kind,value) => {
    const st=playRef.current.state, win=kind==='win'
    if (win && (st.flags['club:win']===cafeDay || [st.age,st.week,st.day].join('/')!==cafeDay)) return
    // the table's record: every full time counts, paid or not
    if (kind==='rumble') { const [us,them]=value.split('-').map(Number); setPlay({...playRef.current,state:{...st,flags:{...st.flags,[RUMBLE_FLAG]:afterGame(recordOf(st.flags),us!,them!)}}}); window.setTimeout(persist,0); return }
    // two of these can come together (a record of the café, and what the day pays): the second must see the first
    const kept={...playRef.current,state:{...st,money:st.money+(win?2:0),flags:{...st.flags,['club:'+kind]:win?cafeDay:value}}}
    playRef.current=kept; setPlay(kept)
    if (win) cue('stamp-new'); else if (kind==='vote'||kind==='team') cue('pickup')
    window.setTimeout(persist,0)
  }
  const rumbleLine = String(play.state.flags[RUMBLE_FLAG] ?? '')
  // chalked behind the counter: who leads, and how the last one ended
  useEffect(() => { const r = recordOf({[RUMBLE_FLAG]: rumbleLine}); writeSlate(played(r) ? ['ROYAL RUMBLE', `${hoodWord('hood.break.cafe.you')}  ${r.w} : ${r.l}  ${names.mate ?? hoodWord('hood.who.mate')}`, hoodWord('hood.break.cafe.last', {score: `${r.us}–${r.them}`})] : []) }, [rumbleLine, names, langGen])
  const archiveBreak = (mission:string,night:string|null) => <ClubBreak key={mission} things={club.things ?? undefined} club={club.id} year={yearOf(club.born,age)} age={age} mission={mission} night={night}
    kiosk={mission==='cupboard'&&atKiosk} seed={mission+'-'+cafeDay} reduced={reducedEff} save={saveRound} paid={play.state.flags['club:win']===cafeDay}
    rival={names.mate ?? hoodWord('hood.who.mate')} record={recordOf(play.state.flags)} manager={managerOf(play.state.flags)}
    vote={String(play.state.flags['club:vote']??'')} team={String(play.state.flags['club:team']??'')}/>
  const noteNow = beat?.k === 'aftermath' && !noteHow(play.state.flags, beat.mission) ? noteOf(beat.night ?? nights[beat.mission], club.legs?.[beat.mission]) : null
  // one card after a mission, not two (owner, 18.12.2026: "flowing"): the time card of the chapter ahead rides on the aftermath card's foot
  const foldBeat = beat?.k === 'aftermath' && !noteNow && beats[1]?.k === 'chapter' ? beats[1] : null, foldNext = foldBeat ? cardOf(foldBeat) : null
  const watchAns = beat?.k === 'watch' ? watchForNight(club.id, beat.night) : null
  // a card answered with his hands (a gesture, the way home) is never skipped by Escape: the answer is the story (audit 21.12.2026:
  // Escape on the way home skipped the ending, the last shot and the end card)
  const wayHomeCard = beat?.k === 'stage-end' && beat.stage === 'adult' && wayHomeNow(play.state.flags)
  escHold.current = beat?.k === 'gesture' || wayHomeCard
  /** a gesture with something to offer now (each one's card below draws only then) */
  const gestureShows = (b: Extract<Beat, {k: 'gesture'}>): boolean => {
    if (b.id === 'long-way') return true
    if (b.id === 'scene') return !!b.mission && !!sceneById(b.mission)
    if (b.id === 'caption') { const cp = b.mission ? captionFor({age: play.state.age, done: play.state.done, nights, flags: play.state.flags}) : null; return !!cp && cp.of === b.mission }
    if (b.id === 'eye') return !!shirtEye({things: club.things, born: club.born, age: play.state.age, week: play.state.week, flags: play.state.flags})
    if (b.id === 'trip') return b.mission === 'way' || !!b.mission?.startsWith('seat:')
    if (b.id === 'print' || b.id === 'after-loss') return !!b.mission
    return false
  }
  // a card with nothing to draw goes on by itself: never a blank story screen with no way out (audit 21.12.2026)
  const storyBlank = screen === 'story' && (beat ? (beat.k === 'gesture' ? !gestureShows(beat) : beat.k !== 'watch' && !(beat.k === 'aftermath' && noteNow) && !wayHomeCard && !cardOf(beat)) : !entry)
  // the last card's close already sent storyDone on its own timer: only a card still on the story screen moves on, so nextBeat never runs twice
  useEffect(() => { if (!storyBlank) return; const t = window.setTimeout(() => { if (shellRef.current.screen === 'story') nextBeat() }, 0); return () => window.clearTimeout(t) }, [storyBlank, beats, nextBeat])
  const giverMarks: MapGiver[] = (() => { const g = giversOf(play, hereNow), ppl = [...level.hood!.people, ...(level.hood!.cast ?? [])]; return [...(g.main ? [{id: g.main, kind: 'main' as const}] : []), ...g.side.map(id => ({id, kind: 'side' as const}))].flatMap(x => { const p = ppl.find(q => q.id === x.id); return p ? [{id: x.id, x: p.x, z: p.z, kind: x.kind, label: `${whoIs(x.id)} · ${w(x.kind === 'main' ? 'story.map.next' : 'story.map.side')}`, letter: x.kind === 'main' ? '!' : '·'}] : [] }) })()

  return (
    <ThingYear.Provider value={streetYear}><div className={css.lgRoot} lang={langEff} data-lang={langEff} data-dir={langDir(langEff)} style={{'--lg-brand': brand, '--lg-accent': accent, '--lg-on-accent': onAccent, '--lg-hot': hot, '--lg-cloth': kitRed(hot, club.id === 'hapoel-tel-aviv'), '--lg-on-hot': onHot, '--lg-paper-accent': inkFor(club.skin, club.id), ...livery, '--hud-scale': String(TEXT_SCALE[hudPrefs.text])} as React.CSSProperties} role="application" aria-label={w('hood.brand')} data-life="hood" data-district={discoverCity} data-screen={screen} data-job={jobState} data-reduced={reducedEff}>
      {discoverCity && screen==='playing' && !ghost && !banner && jobState!=='active' && !play.plan && matchMin===null && !race.current && !busRef.current && !carRef.current?.driving && !pgRef.current && !feelRef.current.ch &&
        <StreetSignal key={club.id} club={club.id} year={streetYear} w={w} canvas={()=>canvasRef.current} cue={cue} locate={()=>{
          const r=runRef.current
          return !r||r.job==='active'||race.current||busRef.current||carRef.current?.driving||liveM.current||pgRef.current||feelRef.current.ch||rideMode.current!=='walk'?null:signalAt(streets?.fixtures(r.sim.x,r.sim.z)??[],r.sim.x,r.sim.z,streetYear)
        }}/>}
      {(owner || !!rehearsal) && (screen==='playing'||screen==='pause') && <LifeReport w={w} photo={() => stageRef.current?.photo() ?? null} context={() => ({club: club.id, take: rehearsal ?? null, year: streetYear, screen, mission: play.state.open?.id ?? play.plan ?? null, place, x: runRef.current?.sim.x ?? null, z: runRef.current?.sim.z ?? null, stats: stageRef.current ? {...stageRef.current.stats(), build} : null, state: {age: play.state.age, day: play.state.day, week: play.state.week, job: jobState, beat: beat?.k ?? null, district: !!district}})} />}
      {rehearsal && (screen==='playing'||screen==='pause') && <details style={{position:'absolute',top:'12%',right:6,zIndex:9999,background:'var(--lg-glass-solid)',color:'var(--lg-paper)',padding:8,maxWidth:'85%'}}>
        <summary>QA · {rehearsal}</summary>
        <p>{streetYear} · {place} · {Math.round(run.sim.x)}, {Math.round(run.sim.z)}</p>
        <button className="min-h-tap px-2" disabled={screen!=='playing'||!!beat||!!liveM.current} onClick={()=>{if(persist(true)){takeRef.current=readSave(storeRef.current,club.id);setCanRestore(!!takeRef.current)}}}>Snapshot</button>
        <button className="min-h-tap px-2" disabled={!canRestore||screen!=='playing'||!!beat||!!liveM.current} onClick={()=>{if(takeRef.current)loadSave(takeRef.current)}}>Restore</button>
        <button className="min-h-tap px-2" onClick={()=>window.location.reload()}>Restart</button>
        <button className="min-h-tap px-2" onClick={()=>{
          const report={district:streets?.audit(),club:club.id,take:rehearsal,year:streetYear,x:run.sim.x,z:run.sim.z,screen,plan:play.plan,day:play.state.day,week:play.state.week,viewport:[innerWidth,innerHeight],stats:stageRef.current?.stats()}
          const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report)],{type:'application/json'}));a.download='life-take.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
        }}>{w('hood.crew.report')}</button>
        <a className="block min-h-tap" href="/master/admin/director">Director</a>
      </details>}
      <canvas key={canvasKey} ref={canvasRef} className={css.lgCanvas} data-look={lookV} aria-hidden="true" />
      {ring && screen === 'playing' && <span key={ring.n} className={css.lgTouch} style={{left: ring.x, top: ring.y}} aria-hidden="true" data-life="hood-touch" onAnimationEnd={() => setRing(null)} />}
      <div className={css.lgVeil} data-v={lookV === 'title' ? 'title' : 'none'} />
      {/* a film is a scene: the frame closes to a film's shape. A conversation keeps the whole street (rule life-speech) */}
      <div className={css.lgBars} data-on={screen === 'cutscene'} aria-hidden="true"><i /><i /></div>
      {/* the documentary's slate: where, when, and that it happened */}
      {busLine && (busPick !== null || busView) && (() => {
        const here = busPick ?? busView!.from, g = busPick !== null ? busGoal() : undefined, best = g ? rideFrom(busLine, here, g, busCum).to : null
        const names = stopNames(busLine.stops, streetYear, w), spot = busLine.stops.map((_, i) => shelterOf(busLine, busCum, i))
        // each stop says what he knows beside it, so a name on a pole means something (a place he has not found is not given away)
        const by = (i: number) => (level.hood?.places ?? []).filter(p => (known(p.id) || p.id === 'ground' /* a supporter always knows the way to the ground */) && spot.every(s => Math.hypot(s.x - p.x, s.z - p.z) >= Math.hypot(spot[i]!.x - p.x, spot[i]!.z - p.z))).map(p => w(`hood.place.${p.id}`))
        const stops = busLine.stops.map((_, i) => ({i, name: names[i]!, by: by(i), m: Math.round(Math.hypot(spot[i]!.x - spot[here]!.x, spot[i]!.z - spot[here]!.z) / 10) * 10}))
        return busPick !== null && screen === 'playing'
          ? <BusSheet w={w} here={here} best={best} stops={stops} onPick={j => { cue('click'); boardBus(here, j) }} onCancel={() => { cue('click'); setBusPick(null) }} />
          : busView && busRef.current && screen === 'playing' ? <><i ref={busDark} className={bs.dark} aria-hidden="true" /><BusStrip w={w} icon={<Icon n="pause" />} onPause={() => go({t: 'open', to: 'pause'})} k={busView.k} to={names[busView.to]!} dots={passed(busLine, busView.from, busView.to, busRef.current.way)} /></> : null })()}
      {cutN > 0 && !reducedEff && <i className={css.lgCut} key={cutN} aria-hidden="true" onAnimationEnd={e => { (e.currentTarget as HTMLElement).style.display = 'none' }} />}
      {slate && screen === 'playing' && (slate.alone || !banner) && <p className={css.lgSlate} key={slate.id} role="status" data-life="hood-slate" data-gone={slate.gone || undefined}><b>{slate.place}</b><span>{slate.when}</span>{!slate.gone && <i>{w('hood.true')}</i>}</p>}
      <div style={{display: 'contents', visibility: photoMode ? 'hidden' : undefined}} data-life="hood-hud-wrap">
      <Hud
        opening={openingShows({since: openAt.current, now: openAt.current === null ? 0 : performance.now(), live: false, screen})} w={w} refs={hud} hidden={screen !== 'playing' || !!world || !!busView} touch={touch} cam={cam} sprintOn={sprintOn} ride={discoverCity && !insideRef.current ? {mode: rideMode.current, no: rideNow.current.no, onNext: () => { const all = rides(streetYear), i = all.indexOf(rideMode.current); rideMode.current = all[(i + 1) % all.length]!; refreshRide(n => n + 1)
          const why = rideMode.current !== 'walk' && level.hood && noRide(level.hood, {x: runRef.current?.sim.x ?? 0, z: runRef.current?.sim.z ?? 0, holding: !!runRef.current?.sim.holding, company: !!level.escort}); if (why) showBanner('minor', w('hood.ride.off'), w(`hood.ride.no.${why}`)) }} : undefined} learn={!!hint && hint.step === 'walk' && !hintLater.current}
        title={active ? w(job!.titleKey) : undefined} steps={active ? {n: objIx - job!.from + 1, of: job!.steps} : null} kicker={active && !openNight ? '' : kicker} objective={objective} free={!active} hasTarget={!inEnd && !!aimAt(run, waypoint, tracked ? focus!.giver : null)} onNotebook={whatNowTap}
        place={hint || firstEvening ? null : placeName} first={!!hint} banner={banner} near={slate?.alone || inkAt || packAt ? null : hudNear} nearIsThing={!!hudNear && hudNear === nearUse && useAt !== 'cast'} nearThing={hudNear === nearUse ? thingOnCard(streetYear, nearSee) : undefined} cash={play.state.money} stickAt={stickAt}
        onMap={() => go({t: 'open', to: 'map'})} onPause={() => { persist(); go({t: 'open', to: 'pause'}) }} onBag={() => go({t: 'open', to: 'bag'})} onCam={() => setCam(c => c === 'chase' ? 'eyes' : 'chase')}
        onTalk={() => { act.current = true }} onSprint={setSprintOn} onTable={!play.plan && tableOpenFor(play.state, aheadOf(play.state)) ? () => setTableOn(true) : undefined}
        onCut={cutOk ? doCut : undefined} feel={play.plan ? feelHudV : null} voice={voice} heart={heartOf(play.state)}
        album={albumNow ? {season: albumNow.season || w('hood.album.all'), n: stuckOn(albumNow, albumHand), all: albumNow.all, whole: albumNow.whole && !albumHand.length, hand: albumHand.length} : null} onAlbum={() => go({t: 'open', to: 'album'})}
        stick={{down: onStickDown, move: onStickMove, up: onStickUp}}
        look={{down: onLookDown, move: onLookMove, up: onLookUp}}
        hello={shell.name ? w(greetingKey(clockRef.current), {name: shell.name}) : undefined} people={Object.values(play.state.bonds).filter(n => n > 0).length} hand={hudPrefs.hand} quiet={!!pgView} reduced={reducedEff}
      />
      </div>
      {/* GUIDANCE: the glow at the edge of the glass toward what he is after, and the what-now line under the objective */}
      {screen === 'playing' && !world && !busView && !inkAt && !packAt && <div ref={edgeRef} className={css.lgEdge} data-on="false" aria-hidden="true" data-life="hood-edge"><i /><b dir={langDir(langEff)} /></div>}
      {screen === 'playing' && whatOn && (
        <div className={css.lgWhat} role="status" key={whatOn.id} data-life="hood-what-now">
          <p>{whatOn.text}</p>
          <div>
            {whatOn.way && <button type="button" className="min-h-tap" data-primary="true" data-life="hood-what-way" onClick={() => { const f = facing(); if (f) { lookingRef.current = f.giver; setLooking(f.giver) } setWhatOn(null) }}>{w('guide.now.way')}</button>}
            {whatOn.wait && <button type="button" className="min-h-tap" data-life="hood-what-wait" onClick={() => { const t = turnWant(), sm = runRef.current?.sim; setWhatOn(null); if (t && sm) playTurn(t, !!level.hood?.home && roomAt(level.hood.home, sm.x, sm.z) !== null) }}>{w('guide.now.wait')}</button>}
            <button type="button" className="min-h-tap" data-life="hood-what-book" onClick={() => { setWhatOn(null); go({t: 'open', to: 'notebook'}) }}>{w('guide.now.book')}</button>
          </div>
        </div>
      )}
      {found && screen === 'playing' && (
        <FoundCard key={`${found.card.id}:${found.double}`} w={w} card={found.card} wing={club.things?.wing} double={found.double} reduced={reduced} onStick={albumOn ? () => { setFound(null); go({t: 'open', to: 'album'}) } : undefined}
          {...(pg => ({share: pg ? pg.got / pg.all : null, line: found.double !== null ? w('hood.album.double.sub', {n: String(found.double)}) : pg ? w('hood.album.pasted', {season: pg.season || w('hood.album.all'), n: String(pg.got), all: String(pg.all)}) : `${found.card.code}${found.card.code ? ' · ' : ''}${w('hood.card.years', {from: String(found.card.from), to: String(found.card.to)})}`}))(pageOfCard(album, found.card.id))} />
      )}
      {screen === 'story' && entry && !beats.length && <EntryCard w={w} view={entry} crest={club.things?.crest ?? null} onGo={entryGo} />}
      {coachOn && touch && !banner && <FirstHint text={w('hood.coach')} step="coach" hand={hudPrefs.hand} />}
      {screen === 'playing' && hint && !hintLater.current && <FirstHint text={hint.text} step={hint.step} hand={hudPrefs.hand} later={w('hood.hint.later')} onLater={() => { hintLater.current = true; setHint(h => (h ? {...h} : h)) }} />}
      {screen === 'intro' && !ownOpening && <Cinematic lines={introLines} w={w} reduced={reducedEff} ms={COLD_OPEN.ms} onBeat={onIntroBeat} onDone={finishIntro} />}
      {screen === 'cutscene' && <Cinematic lines={outroLines} w={w} reduced={reducedEff} ms={3000} onDone={() => go({t: 'cutDone'})} />}
      {screen === 'dialogue' && talkNode && <Talk year={streetYear} auto={discoverCity} narration={!!talk!.script.narration} portrait={talkNode.who} face={talkNode.speaker ? speakerFace(talkNode.speaker) : talk!.script.narration ? null : faceOf(talkNode.who)} key={`${talk!.script.who}-${talkNode.id}`} node={talkNode} name={talkNode.speaker ? speakerName(talkNode.speaker) : talk!.script.narration ? w('story.complication') : names[talkNode.who] ?? ''} w={talkNode.speaker ? wd : w} reduced={reducedEff} onGo={onGo} onChoose={onChoose} onLeave={endTalk} onTyping={v => { typingRef.current = v }}
        onSaid={s => { saidNow.current = s }} at={q => stageRef.current?.voiceAt(SPEAKER_ALIAS[q] ?? q) ?? null} nameOf={voiceName} faceOf={voiceFace} sideOf={ourSide} />}
      {screen === 'playing' && !playAct && caps.length > 0 && <div className={css.lgCaps} role="log" aria-label={w('hood.amb.label')}>{caps.map(c => <Remark key={c.id} id={c.id} text={unquote(w(c.key))} ink={ourSide(c.spot) ? 'side' : 'other'} dir={langDir(langEff)} at={capAt} />)}</div>}
      {screen === 'pause' && <Pause welcome={backRef.current} captions={settings.captions !== false} onCaptions={() => changeSettings({...settings, captions: settings.captions === false})} onPeople={() => setPeopleOpen(true)} onShops={() => setHub(true)} onPhoto={() => { setShot(null); setPhotoMode(true); go({t: 'resume'}) }} unsaved={unsaved} thought={thoughtText(play)} onCupboard={() => go({t: 'open', to: 'cupboard'})} w={w} mark={mark} crest={club.things?.crest ?? null} club={clubShown(club.skin.name)} name={shell.name} onResume={() => go({t: 'resume'})} onMap={() => { setMapKey(k => k + 1); go({t: 'open', to: 'map'}) }} onBag={() => go({t: 'open', to: 'bag'})} onSettings={() => go({t: 'open', to: 'settings'})} onHelp={() => go({t: 'open', to: 'help'})} onQuit={() => { persist(true); setSavedName(shell.name); if (launchChoice) window.location.replace('/life'); else go({t: 'quit'}) }} cloud={cloud} onCloud={() => setCloudOpen(true)} />}
      {screen === 'settings' && <Settings w={w} s={settings} quality={wantQuality} onChange={changeSettings} onBack={() => go({t: 'back'})} hud={part => <HudSettings w={w} p={hudPrefs} onReplay={() => { replayTips(storeRef.current as never); hintLater.current = false; if (hudPrefs.tips === 'off') changeHud({...hudPrefs, tips: 'on'}) }} onChange={changeHud} part={part} />} keys={<><FullscreenRow w={w} /><KeyBindsRow w={w} binds={settings.keys ?? {}} onChange={b => changeSettings({...settings, keys: b})} /></>} />}
      {screen === 'help' && <HelpGuide w={w} onBack={() => go({t: 'back'})} />}
      {screen === 'map' && cityOpen && <CityMap w={w} club={club.id} year={streetYear ?? CITY_TODAY} canTravel={tripNow({age: play.state.age, matchday: play.state.day === 6, busy: !!play.plan, flags: play.state.flags})}
        onDistrict={() => setCityOpen(false)} onClose={() => { setCityOpen(false); go({t: 'back'}) }}
        busy={!!play.plan || play.state.day === 6} onMetro={(to, from) => { if (!persist(true)) return; leaving.current = true; markUp(storeRef.current, null, tabRef.current); window.location.assign(`/clubs/${encodeURIComponent(club.id)}/life/athens?to=${to}&from=${from}`) }}
        onTravel={() => { setCityOpen(false); go({t: 'back'}); window.setTimeout(() => { setBeats([{k: 'gesture', id: 'trip', mission: 'way'}]); go({t: 'story'}) }, 0) }} />}
      {screen === 'map' && <MapScreen lang={langEff} tonight={!groundEra(club.id, streetYear)?.closed && groundFull({matchday: play.state.day === 6, clock: clockRef.current})} club={club.id} beat={cityPoint} year={streetYear} keeps={play.state.keeps} target={aimAt(run, waypoint, tracked ? focus!.giver : null)} objective={objective} clock={clockLabel(clockRef.current)} w={w} run={run} waypoint={waypoint} wayLabel={wayName} accent={hot} onAccent={onHot} mapKey={mapKey} reduced={reducedEff} givers={giverMarks} aerial={aerial} onWaypoint={id => { setWaypoint(id); waypointRef.current = id; persist() }} onClose={() => go({t: 'back'})} onTab={() => go({t: 'open', to: 'bag'})} onCity={cityOf(club.id) ? () => setCityOpen(true) : undefined} travel={discoverCity ? {known,fresh:id=>!play.state.flags[BEEN+id] && id!=='home' && id!=='ground',mode:rideMode.current,change:m=>{rideMode.current=m;refreshRide(n=>n+1)},
        price:id=>cab(id)?.cost??null,cash:play.state.money,
        taxi:id=>{
          const trip=cab(id), pl=playRef.current
          if (!trip || trip.cost>pl.state.money || shellRef.current.screen!=='map') return
          setPlay({...pl,state:{...pl.state,money:pl.state.money-trip.cost}})
          Object.assign(run.sim,{x:trip.x,z:trip.z,vx:0,vz:0,speed:0,ride:undefined})
          waypointRef.current=null; setWaypoint(null); cue('click'); go({t:'back'}); persist()
        },
        race:id=>{
          const p=level.hood?.places.find(q=>q.id===id)
          if(!p || play.state.flags[BEEN+id] || busRef.current || carRef.current?.driving) return
          const left=deadline(Math.hypot(p.x-run.sim.x,p.z-run.sim.z))
          race.current={id,left,half:left/2,close:false,band:0,x:p.x,z:p.z}; waypointRef.current=id; setWaypoint(id)
          go({t:'back'}); cue('objective'); showBanner('minor',w(`hood.place.${id}`),hoodWord('hood.race.optional', {n: String(left)}))
        }} : undefined} />}
      <div ref={aimEl} className={css.lgAim} hidden role="img" aria-label={w(pgView?.skill === 'tune' ? 'hood.tune.label' : pgView?.skill === 'count' ? 'hood.display.label' : chanting ? 'hood.chant.label' : lifting ? 'hood.display.label' : shooting ? 'hood.frame.label' : tuning ? 'hood.tune.label' : 'hood.aim.label')} style={{'--zone': String(AIM.zone)} as React.CSSProperties}>{kick && <AimPath className={css.lgAimPath} />}<PowerArc className={css.lgAimArc} /></div>
      {pgView && screen === 'playing' && (pgView.skill === 'eye' && pgView.eye
        ? <ShirtEyeCard w={w} eye={{...pgView.eye, kit: {...pgView.eye.kit, src: kitCard(club.things, pgView.eye.kit.year) ?? pgView.eye.kit.src}, options: pgView.eye.options.map(o => ({...o, src: kitCard(club.things, o.year) ?? o.src}))}} label={seasonLabel} onPick={right => { const g = pgRef.current; if (g?.skill === 'eye' && g.eye) pgApply.current(glassPick(g, right ? g.eye.right : (g.eye.right + 1) % g.eye.options.length)) }} />
        : <PlayGlass ref={pgEl} w={w} view={pgView} onPress={() => { act.current = true }} onHold={d => { pgHold.current = d }} onPick={i => { const g = pgRef.current; if (g) pgApply.current(glassPick(g, i)) }} onLeave={() => { const g = pgRef.current; if (g) pgApply.current({g, ev: [{k: 'end', result: glassLeave(g)}]}) }} />)}
      {screen === 'notebook' && tableShare && <PrideShare w={w} me={myLife} rows={table} year={streetYear} club={club.skin.name} ink={displayBench.ink} him={() => stageRef.current?.heroPhoto(true, undefined, true) ?? null} link={linkOf(codeOf(myId(storeRef.current), myLife))} cue={cue} reduced={reducedEff} onClose={() => setTableShare(false)} />}
      {screen === 'notebook' && <NotebookScreen table={<PrideTable w={w} rows={table} me={myLife} who={rowName} face={r => r.who ? faceOf(r.who) : null} clubName={id => CLUB_SPELLINGS[id]?.[0] ?? id} onSend={() => { cue('page'); setTableShare(true) }} onPart={r => { part(storeRef.current, r.id.slice(2)); setMates(friendsOf(storeRef.current)); cue('click') }} />} onTab={toKit} without={noKit} face={speakerFace} w={w} book={book} promises={peopleWorkOf(play.state).promises} who={whoIs} place={id => w(`hood.place.${id}`)} looking={looking} waypoint={waypoint}
        dream={{can: canDream(play.state.age), view: dreamOf(play.state.flags) ? dreamView(dreamOf(play.state.flags)!, play.state as DreamLife) : null}}
        onDream={id => { const st = playRef.current.state, fl = {...st.flags}; if (id) fl[DREAM_FLAG] = id; else delete fl[DREAM_FLAG]; setPlay({...playRef.current, state: {...st, flags: fl}}); cue('click'); window.setTimeout(persist, 0) }}
        onLook={id => { lookingRef.current = id; setLooking(id) }} onWay={id => { setWaypoint(id as PlaceId | null); waypointRef.current = id as PlaceId | null; persist() }} onClose={() => go({t: 'back'})}>
        <LifeSoFar w={w} stubs={lifeSoFar(play.state, missionById)} yearAt={a => yearOf(club.born, a)} /></NotebookScreen>}
      {guide && <FirstGuide id={guide} screen={screen} w={w} onTick={() => cue('click')} onEnd={() => { setGuide(null); if (['album', 'bag', 'cupboard'].includes(shellRef.current.screen)) { for (let i = 0; i < 3 && shellRef.current.screen !== 'playing'; i++) go({t: 'back'}) } }} />}
      {screen === 'album' && <AlbumScreen w={w} pages={album} wing={club.things?.wing} crest={club.things?.crest ?? null} hand={albumHand} where={albumWhere} onKiosk={!active && packsLeft(play.state.flags, play.state.week) > 0 && level.hood!.places.some(q => q.id === 'kiosk') ? () => { waypointRef.current = 'kiosk'; setWaypoint('kiosk'); cue('click'); go({t: 'back'}); persist() } : undefined} reduced={reduced} onTab={toKit} onStick={id => { const p = playRef.current; setPlay({...p, state: {...p.state, flags: outOfHand(p.state.flags, id)}}); window.setTimeout(persist, 0) }} onClose={() => go({t: 'back'})} />}
      {screen === 'bag' && <BagScreen onAlbum={club.things?.cards.length && albumOn ? () => go({t: 'open', to: 'album'}) : undefined} w={w} items={bagOf({batteries: 0, dadsScarf: false}, wear, {keeps: play.state.keeps, carried: carried(run, sl, play)}).map(i => ({...i, art: i.id === 'keep:shirt' ? wornCard : null, ...(i.id === 'keep:shirt' && wornKit ? {note: w('hood.bag.shirt', {season: wornKit.season})} : {})}))} hand={ticketHand(play.state)} year={streetYear} keepIs={keepIs} wing={club.things?.wing} cards={cardsHeld(club.things, cards)} cardsAll={club.things?.cards.length ?? 0} accent={accent} second={accentFor({...club.skin, p: club.skin.s, s: club.skin.p}, club.id).accent} onWear={v => { setWear(v); wearRef.current = v; persist() }} onClose={() => go({t: 'back'})} onTab={toKit} without={noKit} photo={mePhoto} />}
      {beat?.k === 'watch' && (watchAns
        ? <div className={css.lgWatch} data-life="hood-watch"><WatchCard highlights={watchAns.highlights} more={watchAns.moreHighlights} ourFilm={watchAns.ourFilm} ourFilmFit={watchAns.ourFilmFit} slate={view(beat.night, 'result').slate} accent={accent} onContinue={nextBeat} /></div>
        : <StoryCard view={cardOf({k: 'aftermath', mission: beat.mission, night: beat.night, delta: {bonds: [], money: 0, rep: 0, kept: []}, approach: ''})!} onGo={nextBeat} />)}
      {/* a gesture (gesture.ts): the long way home at the barrier; the way home when the last stage closes */}
      {beat?.k === 'gesture' && beat.id === 'long-way' && <GestureCard w={w} view={LONG_WAY_VIEW} onPick={id => { const st = playRef.current.state, af = longWayAfter(id as LongWay), m = beat.mission
        setPlay({...playRef.current, state: {...st, flags: {...st.flags, [LONG_WAY]: id, ...(!af.seesGoal && m ? {[goalFlag(m)]: 'heard'} : {})}, bonds: {...st.bonds, mate: (st.bonds.mate ?? 0) + af.mate}}})
        if (!af.seesGoal) { const Lg = liveM.current; if (Lg) { Lg.filmed = true; Lg.sent = Math.max(Lg.sent, Lg.tl.events.findIndex(e => e.kind === 'goal') + 1) } window.setTimeout(() => { cue('roar'); showBanner('major', hoodWord('hood.gesture.long-way.heard'), hoodWord('hood.gesture.long-way.heard.sub')) }, 2200) }
        window.setTimeout(() => showBanner('minor', hoodWord(`hood.gesture.long-way.${id}`), hoodWord(af.lineKey), undefined, shownOnce(af.lineKey)), 600); cue('pickup'); nextBeat() }} />}
      {beat?.k === 'gesture' && beat.id === 'scene' && beat.mission && sceneById(beat.mission) && <GestureCard w={w} view={beat.mission.startsWith('cb-') ? {...sceneView(sceneById(beat.mission)!), sayArgs: {name: castNameOf(beat.mission.slice(3))}} : sceneView(sceneById(beat.mission)!)} onPick={id => { const st0 = playRef.current.state, sc = sceneById(beat.mission!)!, fx = sc.picks.find(q => q.id === id)?.fx ?? {}, st = sc.id.startsWith('cb-') ? {...st0, flags: afterPick(st0.flags, sc.id.slice(3), id)} : st0
        // (the three-way swap moves the double: pasted now, or given away and owed)
        const tw3 = sc.id === 'three-way' && id !== 'keep', fl3 = tw3 ? {...afterSwapDouble(st.flags), ...(id === 'him-first' ? {[OWED_FLAG]: true} : {})} : st.flags, now3 = sc.id === 'three-way' && id === 'now' ? cardFound(club.things, yearOf(club.born, st.age), cardsRef.current) : null
        if (now3) window.setTimeout(() => paste(now3), 900)
        // the street's people leave something that stays: a thing on the shelf, a mend that shows (streetPeople.ts)
        setPlay({...playRef.current, state: {...st, flags: {...fl3, [sceneFlag(sc.id)]: id, ...(fx.flag ? {[fx.flag[0]]: fx.flag[1]} : {})}, keeps: fx.keep && !st.keeps.includes(fx.keep) ? [...st.keeps, fx.keep] : st.keeps, rep: st.rep + (fx.rep ?? 0), money: Math.max(0, st.money + (fx.money ?? 0)), ...(fx.bond && (fx.bond[0] !== 'child' || (st.bonds.child ?? 0) > 0) ? {bonds: {...st.bonds, [fx.bond[0]]: (st.bonds[fx.bond[0]] ?? 0) + fx.bond[1]}} : {})}}) // (a life with no child of its own gains none from a gesture)
        // the old man's night played back: only an archive row of a night he lived, as recorded (oldManNight)
        const back = sc.id === 'old-man-3' ? oldManNight(st.done, nights) : null
        sceneRef.current = null; setSceneNow(null); window.setTimeout(() => showBanner('minor', hoodWord(`hood.scene.${sc.id}.${id}`), back ? `${hoodWord(`hood.scene.${sc.id}.${id}.after`)} ${back}` : hoodWord(`hood.scene.${sc.id}.${id}.after`), undefined, shownOnce(`hood.scene.${sc.id}.${id}.after`)), 600); cue('pickup'); window.setTimeout(persist, 0); nextBeat() }} />}
      {beat?.k === 'gesture' && beat.id === 'caption' && beat.mission && (() => { const cp = captionFor({age: play.state.age, done: play.state.done, nights, flags: play.state.flags}); if (!cp || cp.of !== beat.mission) return null
        return <CaptionCard w={w} cap={cp} date={cp.night.on ? slateDate(cp.night.on) : String(cp.night.year)} onDone={first => { const st = playRef.current.state
          setPlay({...playRef.current, state: {...st, flags: {...st.flags, [captionFlag(cp.of)]: first ? 'first' : true}, rep: st.rep + (first ? 1 : 0)}}); cue('stamp-new')
          window.setTimeout(() => showBanner('major', cp.lines[cp.right]!, hoodWord(first ? 'hood.caption.right.first' : 'hood.caption.right')), 600); window.setTimeout(persist, 0); nextBeat() }} /> })()}
      {beat?.k === 'gesture' && beat.id === 'eye' && (() => { const ey = shirtEye({things: club.things, born: club.born, age: play.state.age, week: play.state.week, flags: play.state.flags}); if (!ey) return null
        return <ShirtEyeCard w={w} eye={{...ey, kit: {...ey.kit, src: kitCard(club.things, ey.kit.year) ?? ey.kit.src}, options: ey.options.map(o => ({...o, src: kitCard(club.things, o.year) ?? o.src}))}} label={seasonLabel} onPick={right => { const st = playRef.current.state
          setPlay({...playRef.current, state: {...st, flags: {...st.flags, [eyeFlag(st.week)]: right ? 'right' : true, ...(right ? {[EYE_RIGHT]: (Number(st.flags[EYE_RIGHT]) || 0) + 1} : {})}, ...(right && (Number(st.flags[EYE_RIGHT]) || 0) < 3 ? {bonds: {...st.bonds, kiosk: (st.bonds.kiosk ?? 0) + 1}} : {})}}); cue(right ? 'stamp-new' : 'click'); sceneRef.current = null; setSceneNow(null) // (the man's regard is earned three times, not every week for ever)
          window.setTimeout(() => showBanner(right ? 'major' : 'minor', hoodWord(right ? 'hood.eye.right' : 'hood.eye.wrong', {season: seasonLabel(ey.kit.year)}), hoodWord(right ? 'hood.eye.right.sub' : 'hood.eye.wrong.sub', {season: seasonLabel(ey.kit.year)})), 600); window.setTimeout(persist, 0); nextBeat() }} /> })()}
      {/* the away list (trip.ts): the way, with his own money; then one place short, and the mate he promised to wait for */}
      {beat?.k === 'gesture' && beat.id === 'trip' && beat.mission === 'way' && <GestureCard w={w} view={{id: 'trip', kickerKey: 'hood.trip.kicker', titleKey: 'hood.trip.title', sayKey: 'hood.trip.say', sayArgs: {money: String(play.state.money)},
        picks: waysOpen(play.state.bonds).map(x => ({id: x, key: `hood.trip.way.${x}`, args: {fare: String(TRIP.fare[x])}, icon: x === 'coach' ? 'sit' as const : x === 'train' ? 'rail' as const : 'coat' as const}))}} onPick={id => { cue('click'); setBeats([{k: 'gesture', id: 'trip', mission: `seat:${id}`}]) }} />}
      {beat?.k === 'gesture' && beat.id === 'trip' && beat.mission?.startsWith('seat:') && (() => { const way = beat.mission.slice(5) as TripWay
        return <TravelSheet w={w} way={way} money={play.state.money} mate={names.mate ?? w('hood.who.mate')} onCancel={() => { cue('click'); nextBeat() }} onBoard={id => { const st = playRef.current.state, e = tripEnd(way, id as Seat, st.money)
          setPlay({...playRef.current, state: {...st, money: e.moneyAfter, rep: st.rep + e.rep, ...(e.bond ? {bonds: {...st.bonds, mate: (st.bonds.mate ?? 0) + e.bond}} : {}), flags: {...st.flags, [tripFlag(st.age)]: tripKept(way, id as Seat), [TRIP_ARRIVED]: e.arrives, ...(e.owes ? {[TRIP_OWED]: true} : {})}}})
          window.setTimeout(() => showBanner('major', hoodWord(`hood.trip.after.${way}.${id}`), hoodWord(`hood.trip.${e.arrives}`)), 600); if (e.owes) window.setTimeout(() => showBanner('minor', hoodWord('hood.trip.owes')), 6400)
          cue('stamp-new'); window.setTimeout(persist, 0); nextBeat() }} /> })()}
      {/* the contact strip (shutter.ts): of the frames he took, one is printed and kept, with where he stood */}
      {beat?.k === 'gesture' && beat.id === 'print' && beat.mission && (() => { const [fs, ang] = beat.mission.split('|'), frames = (fs ?? '').split(',').filter(Boolean) as FrameKind[], angle = (ang === 'stand' ? 'stand' : 'barrier') as Angle
        return <GestureCard w={w} view={{id: 'print', kickerKey: 'hood.frame.kicker', titleKey: 'hood.frame.title', sayKey: 'hood.frame.say', picks: frames.map((k, i) => ({id: String(i), key: `hood.frame.${k}`, icon: 'paper' as const}))}} onPick={id => { const st = playRef.current.state, kind = frames[Number(id)] ?? 'early', key = `w${st.week}d${st.day}`
          setPlay({...playRef.current, state: {...st, flags: {...st.flags, [frameFlag(key)]: printed(kind, angle), ...(kind === 'moment' ? {[FRAMES_KEPT]: (Number(st.flags[FRAMES_KEPT]) || 0) + 1} : {})}, ...(kind === 'moment' ? {rep: st.rep + 1} : {})}})
          window.setTimeout(() => showBanner('major', hoodWord(`hood.frame.kept.${kind}`, {from: hoodWord(`hood.frame.from.${angle}`)})), 600); cue('stamp-new'); window.setTimeout(persist, 0); nextBeat() }} /> })()}
      {beat?.k === 'gesture' && beat.id === 'after-loss' && beat.mission && <GestureCard w={w} view={AFTER_LOSS_VIEW} onPick={id => { const st = playRef.current.state, af = comfortAfter(id as Comfort), m = beat.mission!
        setPlay({...playRef.current, state: {...st, flags: {...st.flags, [comfortFlag(m)]: id, ...(id === 'paper' ? {'paper-to-mate': 'yes'} : {})}, ...(af.who ? {bonds: {...st.bonds, [af.who]: (st.bonds[af.who] ?? 0) + 1}} : {})}})
        window.setTimeout(() => showBanner('minor', hoodWord(`hood.gesture.after-loss.${id}`), hoodWord(af.lineKey), undefined, shownOnce(af.lineKey)), 600); cue('click'); nextBeat() }} />}
      {beat?.k === 'stage-end' && beat.stage === 'adult' && wayHomeNow(play.state.flags) && <GestureCard w={w} view={wayHomeView(atTheDoor(play.state.bonds), hasThing(play.state, 'scarf'))} plate={plateFor('their-first', 1)} onPick={id => { const st = playRef.current.state
        setPlay({...playRef.current, state: {...st, flags: {...st.flags, [ENDING]: id}}}); cue('pickup'); window.setTimeout(persist, 0)
        // the last life's door answered: the last shot (the cupboard, a second hand), then the end card, and only then the share
        // (the closing card gives the street back first: a film is played from the street, never over a card)
        if (st.done.includes(LAST)) { nextBeat(); window.setTimeout(() => playFilm('last-shot', () => { const s2 = playRef.current.state; setPlay({...playRef.current, state: {...s2, flags: {...s2.flags, [LAST_SHOT]: true}}}); window.setTimeout(persist, 0); setEndOpen(true) }), 60) } }} />}
      {tableOn && screen === 'playing' && !play.plan && (v => v ? <TableCard w={w} view={v} onClose={() => setTableOn(false)} onPick={effect => {
        // a way picked at the table opens that prep in the street, as any accepted mission does
        const run = runRef.current!, out = applyEffect(run, sl, playRef.current, effect)
        if (out.play !== playRef.current) setPlay(out.play)
        if (out.act?.k === 'accepted') { cue('stamp-new'); if (!cinemaAccept(out.act.mission.id)) showBanner('major', w('story.banner.accepted'), w(`story.m.${out.act.mission.id}.title`), OPEN.bannerMs); setJobState(run.job); setObjIx(openStep(run)); offRef.current = setsOff(run.sim.t, run.sim); openAt.current = performance.now(); setOpening(true) }
        setTableOn(false); window.setTimeout(persist, 0) }} /> : null)(tableView(play.state, aheadOf(play.state), offersOf(play.state)))}
      {endOpen && (c => c ? <EndCard w={w} card={c} rival={rivalAtTheEnd(play.state.flags)} club={clubShown(club.skin.name)} page={club.id === 'hapoel-tel-aviv' ? '/life/share/share-square.png' : null} onClose={() => setEndOpen(false)} onAlbum={() => { setEndOpen(false); go({t: 'open', to: 'cupboard'}) }} onNew={() => { setEndOpen(false); persist(true); setSavedName(shell.name); go({t: 'open', to: 'pause'}); if (launchChoice) window.location.replace('/life'); else go({t: 'quit'}) }} /> : null)(endCard(play.state, {club: clubShown(club.skin.name), nights, ending: play.state.flags[ENDING]}))}
      {/* the note (note.ts): before the card of a chapter whose night was a second leg, he holds the note and turns it over */}
      {beat && beat.k === 'aftermath' && noteNow && <NoteCard w={w} note={noteNow} date={slateDate} onDone={how => { const st = playRef.current.state, who = how === 'written' ? 'dad' : 'mate'
        setPlay({...playRef.current, state: {...st, flags: {...st.flags, [noteFlag(beat.mission)]: how}, bonds: {...st.bonds, [who]: (st.bonds[who] ?? 0) + 1}}}); cue('pickup'); window.setTimeout(persist, 0) }} />}
      {beat && beat.k !== 'watch' && !(beat.k === 'aftermath' && noteNow) && !(beat.k === 'stage-end' && beat.stage === 'adult' && wayHomeNow(play.state.flags)) && cardOf(beat) && <StoryCard key={`${beat.k}-${beats.length}`} extra={beat.k==='aftermath'?<>{archiveBreak(beat.mission,(beat.night??nights[beat.mission])?.on??null)}{foldNext && <aside className={css.lgStoryNext} data-life="hood-story-next"><small>{foldNext.kicker}</small><b>{foldNext.title}</b>{foldNext.lines[0] && <p>{foldNext.lines[0]}</p>}</aside>}</>:null} view={cardOf(beat)!} onGo={foldNext ? () => { setBeats(b => b.slice(1)); nextBeat() } : nextBeat} onRemember={beat.k === 'aftermath' ? () => { const st = playRef.current.state; setPlay({...playRef.current, state: {...st, flags: {...st.flags, [`memory:${beat.mission}`]: true}}}); cue('stamp-new'); window.setTimeout(persist, 0) } : undefined} reduced={reducedEff} />}
      {standZone === 'tunnel' && screen === 'playing' && !playAct && (() => {
        const comp = companionNow(), view = concourseOf({minute: matchMin, over: !!matchEnd.current, companion: comp?.who ?? null, companionNear: !!comp?.near, metAlready: !!play.state.flags[metFlag(liveM.current?.of ?? `w${play.state.week}d${play.state.day}`)]})
        const name = comp ? names[comp.who as PersonId] ?? w(`hood.who.${comp.who}`) : null
        return <ConcourseBar w={w} view={view} companion={name} looked={concLooked} onLook={() => setConcLooked(v => !v)}
          onMeet={() => { if (!comp) return; const st = playRef.current.state, night = liveM.current?.of ?? `w${st.week}d${st.day}`; setPlay({...playRef.current, state: {...st, flags: {...st.flags, [metFlag(night)]: comp.who}}}); showBanner('minor', w(view.meet.key, {who: name ?? ''})); cue('objective'); window.setTimeout(persist, 0) }}
          onEnter={() => { const sp = level.hood?.stand; if (!sp) return; walkInRef.current = walkwaySpot(sp); showBanner('minor', w(view.enter.key)) }} />
      })()}
      {/* the stand he came in by (standRoute.ts): its gate and where it is round the pitch, the first thing on the glass inside */}
      {routeNow && inGround && !playAct && screen === 'playing' && <div className={css.lgGlass + ' ' + css.lgStandRoute} role="status" data-life="hood-stand-route" data-stand={routeNow.stand} data-zone={routeNow.zone}>{w(routeNow.label, {gate: routeNow.gate ?? '', end: endName ?? ''})}</div>}
      {matchMin !== null && screen === 'playing' && <div className={css.lgGlass + ' ' + css.lgMatchClock} role="status" data-life="hood-match-clock" data-staged={liveM.current?.tl.order !== 'recorded'}>{w('hood.md.clock', {minute: String(matchMin)})}{liveM.current && liveM.current.tl.order !== 'recorded' && <small title={w('hood.md.clock.staged.label')} aria-label={w('hood.md.clock.staged.label')}>{w('hood.md.clock.staged')}</small>}</div>}
      {screen === 'film' && glass && filmTitle?.paper && <Paper key={filmTitle.paper.id} id={filmTitle.paper.id} clock={() => filmRef.current?.t ?? 0} still={reducedEff} from={filmTitle.paper.from} to={filmTitle.paper.to} title={filmTitle.title} year={filmTitle.paper.year} w={w} canvas={() => canvasRef.current}
        has={what => { const ps = playRef.current.state; return what === 'scarf' ? hasThing(ps, 'scarf') : what === 'love' ? !!ps.flags['love:with'] || ps.flags['love:status'] === 'married' || ps.flags['love:status'] === 'together' : ps.done.includes('the-news') }} />}
      {clip && <ClipFilm id={clip.id} src={clip.src} sound={settings.sound} say={k => w(k)} skip={w('hood.film.skip')} onEnd={() => clipOver.current()} onSkip={skipFilm} />}
      {screen === 'film' && filmRef.current?.id === 'opening' && <OpeningFilm w={w} lang={langEff} dir={langDir(langEff)} skip={w('hood.film.skip')} clock={() => filmRef.current?.t ?? 0} onSkip={skipFilm}
        words={birthWords({club: club.id, clubName: clubShown(club.skin.name), town: club.town ? clubShown(club.town) : '', hero: shell.name || heroDefault, dad: dadName ?? w('hood.who.dad'), mum: castName(club.id, 'mum', packNamesOf(club), hoodWord) ?? w('hood.who.mum'), born: club.born ?? null, w: (k, v) => w(k, v)})} />}
      {screen === 'film' && glass && filmRef.current?.id !== 'opening' && <Film live={filmRef.current?.id.startsWith('turn-') ? turnVoice(glass.caption) : filmRef.current?.world?.won && filmRef.current.world.by ? (g => ({who: g, name: voiceName(g) || null, face: voiceFace(g), ink: ourSide(g) ? 'side' as const : 'other' as const}))(filmRef.current.world.by) : filmRef.current?.id === 'got-packet' ? {who: '', name: null, face: null, ink: 'side' as const} : null} paper={!!filmTitle?.paper} oneLine={!!filmRef.current && isBridge(filmRef.current.id) && filmRef.current.id !== 'act-child'} w={w} still={filmStill} glass={glass} shirt={(k => k ? {src: k.src, season: k.season} : null)(filmRef.current?.id === 'last-shot' ? nowKit : shirt)} crest={club.things?.crest ?? null} night={filmNight} goal={filmGoal} title={filmTitle?.title ?? null} narr={narr?.text ?? null} narrKey={narr?.key ?? null} narrThing={narr?.thing} onSkip={skipFilm} />}
      {screen === 'cupboard' && <Cupboard dressing={<Dressing w={w} photo={mePhoto} rails={railsOf(false)} money={play.state.money} onWear={wearTile} onMix={surprise} />} shop={ownedPrints(play.state.flags)} onShop={ref => wardDo(st => togglePrint(st.flags, ref))} rounds={archiveBreak('cupboard',null)} w={w} c={cup} memories={Object.keys(play.state.flags).filter(k => k.startsWith('memory:') && play.state.flags[k]).map(k => ({id: k.slice(7), title: w(`story.m.${k.slice(7)}.title`)}))} given={Object.entries(play.state.flags).flatMap(([k, v]) => k.startsWith('gift:') && typeof v === 'string' ? [{thing: k.slice(5), ...keepIs(k.slice(5)), to: names[v as PersonId] ?? w(`hood.who.${v}`)}] : [])} crest={club.things?.crest ?? null} links={{album: '/album', kits: `${clubHref}/kit-archive`, archive: `${clubHref}/history`}} onBuy={onBuy} onFilm={id => playFilm(id, null)} onClose={() => { setAtKiosk(false); go({t: 'back'}) }} onTab={to => { setAtKiosk(false); toKit(to) }} without={noKit} ward={ward} kiosk={atKiosk ? kioskWindow(club.things, wardState, play.state.money, play.state.week) : null} onWear={y => wardDo(st => chooseShirt(club.things, st, y))} onLucky={y => wardDo(st => setLucky(club.things, st, y))} onRetire={y => wardDo(st => retireShirt(club.things, st, y))} onAgain={y => wardDo(st => wearAgain(st, y))} realShop={realShopOf(club.id, play.state.age)} onRealShop={() => { const href = realShopOf(club.id, play.state.age); if (href) setLeave({href, saved: persist(true)}) }} canGive={id => canGive(play.state, id)} onGive={id => setGiving({thing: id, to: null})} />}
      {screen === 'store' && shopNow?.mode.m === 'rail' && <section className={css.lgScreen + ' ' + css.lgCup} dir={langDir(langEff)} data-solid="true" aria-label={w('hood.wear.rail')} data-life="hood-rail">
        <ScreenHead w={w} title={w('hood.wear.rail')} kicker={w('hood.store.fanlife')} onClose={closeShop}><p className={css.lgCupPride}><em>{w('hood.cup.money', {n: String(play.state.money)})}</em></p></ScreenHead>
        <Dressing sale w={w} photo={mePhoto} rails={railsOf(true)} money={play.state.money} trying={tryOn ? `w:${tryOn}` : null} onWear={wearTile} onTry={t => { cue('pickup'); setTryOn(t?.ref ?? null) }} onBuy={buyWear} /></section>}
      {screen === 'store' && shopNow && shopNow.mode.m !== 'rail' && (() => { const sid = shopNow.shop, store = storeOf(sid, shopCtx()), wornK = ward.worn !== null ? store.wall.find(x => x.kit.year === ward.worn) ?? null : null
        return <ShopModal w={w} store={store} mode={shopNow.mode} held={null} wearing={wornK ? {...wornK, owned: true} as ShirtItem : null} basket={[]}
          onMode={m => { if (m.m === 'inspect' || m.m === 'bag' || m.m === 'confirm' || m.m === 'fitting') closeShop(); else setShopNow({shop: sid, mode: m}) }} onAdd={() => undefined} onRemove={() => undefined} onHold={() => undefined} onHeld={() => undefined}
          onEquip={y => { wardDo(stt => chooseShirt(club.things, stt, y)); closeShop() }} onConfirm={() => undefined} onArchive={() => setLeave({href: `${clubHref}/history`, saved: persist(true), kind: 'archive'})}
          onReal={() => undefined} onClose={closeShop} printOf={y => readPrint(play.state.flags, y)} onPrint={(y, p) => wardDo(stt => applyPrint(stt.flags, y, p))} myName={shell.name} onPhoto={sid === 'club' ? openPhoto : undefined}
          swap={swapItems ? {s: swapItems.s, view: swapRail(club.things, swapItems.items, wardState)} : null} onWearReal={y => { wardDo(stt => wearReal(club.things, stt, y)); cue('stamp-new') }}
          onSwapLink={swapHref(play.state.age) ? () => { const href = swapHref(play.state.age); if (href) setLeave({href, saved: persist(true), kind: 'shop'}) } : undefined} /> })()}
      {ready && level.hood?.shops && floorLives(screen, shell.back) && <ShopFloor onRail={() => openShop('fanlife', {m: 'rail'})} wearing={wearPrinted} flags={play.state.flags} onPrintWear={ref => wardDo(st => togglePrint(st.flags, ref))} w={w} lang={langEff} plans={level.hood.shops} things={club.things} skin={club.skin} age={play.state.age} born={wardState?.born ?? club.born ?? 1986} playing={screen === 'playing'} covered={!floorOwns(screen, !!shopNow) || !!leave || !!archiveP || !!world} reduced={reducedEff}
        stage={() => stageRef.current} at={() => runRef.current?.sim ?? null} store={id => storeOf(id, shopCtx())} api={floorApi}
        onHold={v => { floorBusy.current = v; if (v) { act.current = false; if (shellRef.current.screen === 'playing') go({t: 'open', to: 'store'}) } else if (shellRef.current.screen === 'store' && !shopNow) go({t: 'back'}) }}
        onWalk={to => { walkInRef.current = to && {...to, floor: true} }} onPay={payShop}
        onReserve={y => wardDo(stt => { const h = reserveShirt(club.things, stt, playRef.current.state.money, playRef.current.state.week, playRef.current.state.day, y); return h ? {...stt.flags, ...h} : stt.flags })}
        onWear={y => wardDo(stt => chooseShirt(club.things, stt, y))} onArchive={() => setLeave({href: `${clubHref}/history`, saved: persist(true), kind: 'archive'})} onPrint={(shop, key) => openShop(shop, {m: 'print', key})}
        onLeave={href => setLeave({href, saved: persist(true), kind: 'shop'})} cue={cue} />}
      {screen === 'store' && archiveP && !leave && <ArchivePreview w={w} preview={archiveP} onChange={setArchiveP} onClose={() => setArchiveP(null)} onFull={leaveForArchive} onShown={() => { try { localStorage.removeItem(TICKET_KEY(club.id)) } catch { /* spent anyway */ } }} />}
      {photoMode && screen === 'playing' && <div className="z-[60]" data-life="hood-photo" style={{position: 'fixed', insetInline: 0, insetBlockEnd: 'calc(16px + env(safe-area-inset-bottom))', display: 'flex', justifyContent: 'center', gap: 12}}>
        {shot ? <a className="min-h-tap" href={shot} download={`life-${club.id}.jpg`} data-life="hood-photo-save" style={{display: 'grid', placeItems: 'center', minBlockSize: 48, paddingInline: 18, borderRadius: 24, background: 'var(--lg-accent)', color: 'var(--lg-on-accent)', fontWeight: 800}}>{w('hood.photo.save')}</a> : null}
        <CardBtn primary onClick={() => setShot(stageRef.current?.photo() ?? null)} life="hood-photo-capture">{w('hood.photo.capture')}</CardBtn>
        <CardBtn quiet onClick={() => { setPhotoMode(false); setShot(null) }} life="hood-photo-exit">{w('hood.photo.exit')}</CardBtn>
      </div>}
      {packAt && screen === 'playing' && <section className={css.lgScreen} dir={langDir(langEff)} data-solid="true" aria-label={w('hood.pack.title')} data-life="hood-packets">
        <ScreenHead w={w} title={w('hood.pack.title')} kicker={w(packAt === 'packs' ? 'hood.pack.at' : 'hood.pack.wall')} onClose={() => { cue('click'); setPackAt(null) }}><p className={css.lgCupPride}><em>{w('hood.pack.money', {n: String(play.state.money)})}</em></p></ScreenHead>
        <PacketCounter w={w} at={packAt} crest={club.things?.crest ?? null} wing={club.things?.wing} pages={album} packs={packAt === 'packs' ? packsAt({...stickerLife(), money: play.state.money}) : []} left={packsLeft(play.state.flags, play.state.week)} money={play.state.money} doubles={doublesOf(play.state.flags)}
          swaps={packAt === 'swaps' || play.state.age >= COLLECTOR_FROM_AGE ? swapsAt({...stickerLife(), doubles: doublesOf(play.state.flags)}) : null} canPlay={packAt === 'swaps' && swapState({age: play.state.age, week: play.state.week, flags: play.state.flags}) === 'open'} reduced={reducedEff} cue={cue}
          onOpen={kind => { const st = playRef.current.state, r = openPack({...stickerLife(), money: st.money, flags: st.flags}, kind); if (!r) return null
            const twice = r.pulled.filter(q => q.double).length; setPlay({...playRef.current, state: {...st, money: r.money, flags: {...r.flags, [DOUBLES_FLAG]: doublesOf(st.flags) + twice}}})
            for (const q of r.pulled) if (!q.double) paste(q.card, true); window.setTimeout(persist, 0); return r.pulled }}
          onSwap={id => { const st = playRef.current.state, s = swapsAt({...stickerLife(), doubles: doublesOf(st.flags)}).find(q => q.card.id === id); if (!s?.can) return null
            setPlay({...playRef.current, state: {...st, flags: {...st.flags, [DOUBLES_FLAG]: doublesOf(st.flags) - s.price}}}); paste(s.card, true); window.setTimeout(persist, 0); return {card: s.card, double: false, scarce: s.scarce} }}
          onPlay={() => { setPackAt(null); openScript(ultraTalk('swap')) }} onStick={() => { setPackAt(null); go({t: 'open', to: 'album'}) }} /></section>}
      {inkAt && screen === 'playing' && <section className={css.lgScreen + ' ' + css.lgCup} dir={langDir(langEff)} data-solid="true" aria-label={w('hood.ink.title')} data-life="hood-tattoo">
        <ScreenHead w={w} title={w('hood.ink.title')} kicker={w('hood.place.tattoo')} onClose={closeInk}><p className={css.lgCupPride}><em>{w('hood.cup.money', {n: String(play.state.money)})}</em></p></ScreenHead>
        <TattooRoom w={w} photo={inkPhoto} at={inkAt} wall={inkWall(inkAt, play.state, inkFacts)} facts={inkFacts} trying={inkTry?.art ?? null} still={reducedEff} onPart={p => { cue('click'); setInkTry(null); setInkAt(p) }} onTry={a => { cue('pickup'); setInkTry(a ? {at: inkAt, art: a} : null) }} onNeedle={() => cue('needle')} onInk={a => buyInk(inkAt, a)} /></section>}
      {desk && screen === 'playing' && <CareerDesk w={w} kind={desk} onClose={() => setDesk(null)} onSettle={r => { const st = playRef.current.state; setPlay({...playRef.current, state: {...st, flags: settleDesk(st.flags, desk, r)}}); setDesk(null); showBanner('minor', w(`hood.desk.done.${r}`), w(`hood.desk.${desk}.title`)); cue('pickup'); window.setTimeout(persist, 0) }} />}
      {peopleOpen && screen === 'pause' && <PeopleWork w={w} view={peopleWorkOf(play.state)} who={id => names[id as PersonId] ?? hoodWord(`hood.who.${id}`)} met={castNameOf} onClose={() => setPeopleOpen(false)} />}
      {hub && <LgCard kind="sheet" className="z-[60]" label={w('hood.hub.title')} kicker={w('hood.brand')} title={w('hood.hub.title')} onClose={() => setHub(false)} closeLabel={w('hood.hub.close')} life="hood-hub"
        actions={<>
          <CardBtn primary onClick={() => { setHub(false); setWaypoint('fanlife-store'); waypointRef.current = 'fanlife-store'; go({t: 'resume'}) }} life="hood-hub-virtual">{w('hood.hub.virtual')}</CardBtn>
          <CardBtn quiet onClick={() => { setHub(false); setWaypoint('club-store'); waypointRef.current = 'club-store'; go({t: 'resume'}) }} life="hood-hub-club">{w('hood.hub.club')}</CardBtn>
          {realShopOf(club.id, play.state.age) && <CardBtn quiet onClick={() => { const href = realShopOf(club.id, play.state.age); setHub(false); if (href) setLeave({href, saved: persist(true), kind: 'shop'}) }} life="hood-hub-real">{w('hood.hub.real')}</CardBtn>}
        </>}><p>{w('hood.hub.sub')}</p></LgCard>}
      {giving && <LgCard kind="dialog" className="z-[60]" label={w('hood.give.title')} kicker={w('hood.brand')} title={w('hood.give.title')} onClose={() => setGiving(null)} closeLabel={w('hood.give.cancel')} life="hood-give-card"
        actions={<><CardBtn quiet onClick={() => setGiving(null)} life="hood-give-cancel">{w('hood.give.cancel')}</CardBtn><CardBtn primary disabled={!giving.to} onClick={() => { const g = giving.to ? give(playRef.current.state, giving.thing, giving.to) : null; if (g) { setPlay({...playRef.current, state: g}); cue('reveal'); showBanner('major', w('hood.give.done'), w(`hood.who.${giving.to}`)); window.setTimeout(persist, 0) } setGiving(null) }} life="hood-give-confirm">{w('hood.give.confirm')}</CardBtn></>}>
        <p>{w('hood.give.sub', {thing: w(keepIs(giving.thing).nameKey)})}</p>
        <div role="radiogroup" aria-label={w('hood.give.to')} style={{display: 'flex', flexWrap: 'wrap', gap: 8}}>{GIVE_TO.map(who => <CardBtn key={who} quiet={giving.to !== who} primary={giving.to === who} onClick={() => setGiving({...giving, to: who})} life={`hood-give-${who}`}>{w(`hood.who.${who}`)}</CardBtn>)}</div>
      </LgCard>}
      {saveFail && <LgCard kind="dialog" className="z-[60]" label={w('hood.savefail.title')} kicker={w('hood.brand')} title={w('hood.savefail.title')} onClose={() => setSaveFail(false)} closeLabel={w('hood.savefail.stay')} life="hood-savefail"
        actions={<><CardBtn quiet onClick={() => setSaveFail(false)} life="hood-savefail-stay">{w('hood.savefail.stay')}</CardBtn><CardBtn quiet onClick={() => { offline.current = true; setSaveFail(false) }} life="hood-savefail-offline">{w('hood.savefail.offline')}</CardBtn><CardBtn primary onClick={() => { failSeen.current = false; if (persist(true)) setSaveFail(false) }} life="hood-savefail-retry">{w('hood.savefail.retry')}</CardBtn></>}><p>{w('hood.savefail.sub')}</p></LgCard>}
      {cloudFork && <LgCard kind="dialog" className="z-[60]" label={w('hood.fork.title')} kicker={w('hood.brand')} title={w('hood.fork.title')} onClose={() => { setCloudFork(null); cloudHold.current = false }} closeLabel={w('hood.fork.later')} life="hood-cloud-fork"
        actions={<><CardBtn quiet onClick={() => { const f = cloudFork; setCloudFork(null); cloudRev.current = f.rev; cloudHold.current = false; persist(true) }} life="hood-fork-here">{w('hood.fork.here')}</CardBtn><CardBtn primary onClick={() => { const f = cloudFork; setCloudFork(null); if (writeSave(storeRef.current, club.id, {...f.save, rev: f.rev})) window.location.reload() }} life="hood-fork-there">{w('hood.fork.there')}</CardBtn></>}>
        <p>{w('hood.fork.sub', {here: String(play.state.age), there: String(cloudFork.save.story?.state.age ?? '?')})}</p></LgCard>}
      {leave && <LeaveCard w={w} leave={leave} onStay={() => setLeave(null)} />}
      {settings.captions !== false && cap && capShowing(cap, performance.now() / 1000) && !clip && <SoundCap film={screen === 'film'} low={screen === 'film' && !!filmTitle?.paper} key={cap.key + cap.at} text={w(cap.key as HoodKey)} onGone={() => setCap(null)} />}
      {settings.perf && ready && screen !== 'pause' && screen !== 'settings' && screen !== 'help' && <PerfMeter w={w} stats={() => stageRef.current?.stats()} bootMs={warmRep.current?.boot ?? null} />}
      <Indicators w={w} items={rebuilding || screen === 'boot' ? [] : inds} thing={keepIs} stamp={stamp} name={who => isMother(who) ? hoodWord('hood.who.mum') : namesRef.current[who as PersonId] ?? ((CAST_WHO as readonly string[]).includes(who) ? castName(club.id, who as CastWho, packNamesOf(club), hoodWord) : null) ?? hoodWord(`hood.who.${who}`)} />
      {playAct && screen === 'playing' && !world && <ActCard key={playAct} photos={(asks, fine) => stageRef.current?.stills(asks, fine) ?? []} w={w} act={playAct} seed={(club.id.length * 7919 + play.state.week * 31 + play.state.age) >>> 0} mode={play.plan?.endsWith('/shoot') ? 'shoot' : 'pass'} v={qaV.current ?? actVariant(play.plan?.split('/')[0], playAct) ?? wayActVariant(missionById(play.plan?.split('/')[0] ?? ''), play.plan?.split('/')[1], playAct)} level={actLevel(play.state.flags)} reduced={reducedEff} stage={wayStage(missionById(play.plan?.split('/')[0] ?? ''), play.plan?.split('/')[1], playAct, club.id, streetYear)} onDone={actDone} />}
      {playAct && screen === 'playing' && world && <ActWorld key={playAct} w={w} coast={seaClose(club.id)} tall={heroBody(play.state.age).height} act={playAct} seed={(club.id.length * 7919 + play.state.week * 31 + play.state.age) >>> 0} mode={play.plan?.endsWith('/shoot') ? 'shoot' : 'pass'} v={qaV.current ?? (twoRef.current ? 'two' : (playAct as string) === AERIAL_ID ? radio?.v ?? 'any' : ultraRef.current ? ultraRef.current.v : playAct === 'terrace-echo' ? (leadsIt({plan: play.plan, drama: dramaActRef.current?.id ?? null, tonight: tonightRef.current, flags: play.state.flags}) ? 'lead' : 'row') : actVariant(play.plan?.split('/')[0], playAct) ?? wayActVariant(missionById(play.plan?.split('/')[0] ?? ''), play.plan?.split('/')[1], playAct))} level={actLevel(play.state.flags)} reduced={reducedEff} times={/* a job done another way (behind the counter) is not a game he has played: its record says so */ plugAct(playAct)?.record && play.state.flags[plugAct(playAct)!.record!] === undefined ? 0 : play.state.times[play.plan?.split('/')[0] ?? ''] ?? 0} best={Number(play.state.flags[plugAct(playAct)?.record ?? ''] ?? 0) || 0} stage={wayStage(missionById(play.plan?.split('/')[0] ?? ''), play.plan?.split('/')[1], playAct, club.id, streetYear)} anchor={world.anchor} from={world.from} frameRef={arenaRef}
        onDone={(r, end) => { /* (a game on a set of its own stands nowhere in the town: he is back exactly where he was, beside whoever he was with. It left him 269 m away, 25.12.2026) */ const sm = runRef.current?.sim; if (end && sm && !setOf(def3d(playAct).kind)) { const q = handBack(level, end.x, end.z); sm.x = q.x; sm.z = q.z; sm.vx = 0; sm.vz = 0 }
          /* a ride: he gets out where his way goes on */ else if (sm && plugAct(playAct)?.rides) { const to = stepTarget(level, sm); if (to) { const q = handBack(level, to.x, to.z); sm.x = q.x; sm.z = q.z; sm.vx = 0; sm.vz = 0 } }
          arenaRef.current = null; actDone(r) }} />}
      {drawing && screen === 'playing' && <DisplayDesk w={w} bench={displayBench} flags={play.state.flags} cue={cue} reduced={reducedEff} onLeave={() => { cinemaAct.current = askedAct; actDone({grade: 'part', tier: 'missed', flags: {}, keep: null}) }}
        onReady={o => { const pl = playRef.current, a = askedAct!; if (o.made) { setPlay({...pl, state: {...pl.state, flags: {...pl.state.flags, ...o.flags}}}); window.setTimeout(persist, 0) } setDisp(o.roll ? {act: CLOTH_ROLL, then: a, made: true} : {act: a, made: o.made}); if (o.roll) setAct(CLOTH_ROLL) }} />}
      {shareUp && screen === 'playing' && <DisplayShare w={w} bench={displayBench} link={`https://fanlife.dubelteam.com/clubs/${club.id}`} cue={cue} reduced={reducedEff} onClose={() => { setShareUp(false); if (pendingDone.current) window.setTimeout(() => afterwardRef.current(), 0) }} />}
      {cafeTable && <CafeRoom things={club.things ?? undefined} dye={dye} club={club.id} year={yearOf(club.born,age)} age={age} seed={cafeDay} at={cafeTable} reduced={reducedEff} save={saveRound} paid={play.state.flags['club:win']===cafeDay} rival={names.mate ?? hoodWord('hood.who.mate')} record={recordOf(play.state.flags)} manager={managerOf(play.state.flags)} face={faceOf('mate')} cue={cue}
        vote={String(play.state.flags['club:vote']??'')} team={String(play.state.flags['club:team']??'')} tallies={{quiz: String(play.state.flags['club:quiz']??''), paper: String(play.state.flags['club:paper']??''), road: String(play.state.flags['club:road']??'')}} back={() => setCafeTable(null)}
        onAlbum={club.things?.cards.length ? () => { setCafeTable(null); if (age >= ULTRAS.bar.ages[0] && age <= ULTRAS.bar.ages[1]) openScript(ultraTalk('bar')); else go({t: 'open', to: 'album'}) } : null} />}
      {screen === 'spray' && <SprayWall w={w} palette={sprayPal} design={designOf(playRef.current.plan?.split('/')[0])} cue={cue} onDone={sprayDone} world={sprayWorld ? {...sprayWorld, frameRef: arenaRef} : null} />}
      {firstLine && <div key={firstLine.id} className={css.lgFirst} role="status" data-life="hood-first" data-on={firstLine.key.slice(11)}><b>{w('hood.first.label')}</b><span>{w(firstLine.key)}</span><button type="button" className="min-h-tap" onClick={() => setFirstLine(null)}>{w('hood.first.close')}</button></div>}
      {screen === 'missed' && missFail && <MissedCard w={w} fail={missFail} onRetry={missRetry} onCarry={missCarry} />}
      {screen === 'slip' && slipFrozen.current.length > 0 && <Slip w={w} slip={slipFrozen.current} triviaHref={`${clubHref}/play`} onPaid={onSlipPaid} onClose={() => go({t: 'back'})} />}
      {cloudOpen && <CloudCard w={w} onClose={() => setCloudOpen(false)} />}
      <CinemaLayer ref={cinemaRef} w={w} year={streetYear} names={names} face={faceOf} cue={cue} soundOn={() => soundOn.current} voicesOn={() => voicesOnRef.current} onSpeak={() => voiceStop.current()} duck={on => soundRef.current?.duck(on)} reduced={reducedEff} />
      {/* THE WAY TO THE LIGHT: one picture from the first frame of the loading to the first of the film */}
      {(() => { const step = rebuilding || screen === 'boot' ? 'boot' as const : screen === 'title' && (!launchChoice || sorry) ? 'title' as const : screen === 'name' ? 'name' as const : null
        return <Walk on={!!step} dir={langDir(langEff)} step={step ?? 'boot'} era={screen === 'name' ? 'child' : walkEra(!shell.hasSave ? leftAge : bootGone ? play.state.age : leftAge ?? play.state.age)} k={bootK} still={reducedEff}>
          {step === 'boot' && !sorry && <Boot w={w} k={bootK} words={langGen > 0} stuck={stuck} onAgain={() => window.location.reload()} onLeave={() => window.location.replace('/life')} />}
          {step === 'title' && <Title w={w} mark={mark} crest={club.things?.crest ?? null} club={clubShown(club.skin.name)} clubHref={clubHref} hasSave={shell.hasSave} saveName={savedName} saveAge={shell.hasSave ? play.state.age : null} onContinue={doContinue} onNew={() => go({t: 'new'})} onSettings={() => go({t: 'open', to: 'settings'})} cloud={cloud} onCloud={() => setCloudOpen(true)} install={<InstallButton app="life" tone="life" className={css.lgBtn} labels={lifeInstall(w)} />} />}
          {step === 'name' && <NameEntry w={w} crest={club.things?.crest ?? null} clean={cleanName} onGo={startNew} onBack={() => go({t: 'esc'})} />}
        </Walk> })()}
      {(error || sorry) && <Sorry w={w} why={error ? 'err' : sorry!} name={savedName} k={screen === 'boot' ? bootK : 1} going={goingBack} onGo={comeBack} onLeave={() => window.location.replace('/life')} />}
    </div></ThingYear.Provider>
  )
}
