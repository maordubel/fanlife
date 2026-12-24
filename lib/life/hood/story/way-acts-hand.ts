/**
 * THE GAME IS THE LINE (owner, 23.12.2026: "every game tied to the script, the plot and the whole story").
 *
 * The script was read way by way on the two pilots' lives. Where the person beside him said one thing and the game was
 * another (the phone book on a bench, a banner behind a ring at the door, a ball in the middle of a loan), the way got the
 * games its own line is about, in the order they fit. The spread (`way-acts-spread.ts`) takes the first that was not just
 * played. Read by `way-acts.ts → HAND_ACTS`; every act here is also held to the place it opens at (`acts/stage.ts`).
 */
import type {ActId} from './script/types'

/** the chapters' own errands (`<chapter>-money`, `-people`, `-monday`, `-thing`): the same few asks before every big night */
export const FAMILY_ACTS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  money: {
    // bought and kept dry; two bags carried at the counter on the big night; the coupon filled in right; the mate's coins
    buy: 'ticket-desk pocket-check drawer-pull coin-count', shift: 'late-shift crate-shift pocket-check coin-count',
    coupon: 'programme-hunt kit-detective spot-the-shirt', loan: 'coin-count pocket-check three-yeses',
  },
  people: {
    dad: 'dads-pace cuff-roll concourse-walk lost-scarf', mate: 'find-my-people platform-run phone-call four-journeys', neighbour: 'keepsake-give lost-scarf',
  },
  // saying sorry is a hand held out, or three people asked; making it up is a sandwich in the bag
  monday: {'own-it': 'keepsake-give three-yeses phone-call', 'make-it-up': 'pocket-check three-yeses coin-count'},
  thing: {radio: 'radio-dial phone-call spot-the-shirt', confetti: 'tifo-mosaic programme-hunt coin-count kit-detective', flag: 'shirt-rescue banner-crew'},
}

const HAND: Readonly<Record<string, string>> = {
  // the terrace and the seat
  'pao-dads-seat/his-card': 'ticket-desk find-my-people', 'stand-through-it/sing-through': 'terrace-echo encore-beat', 'ul01-wrong-song/club-song': 'terrace-echo encore-beat',
  'ul01-wrong-song/quiet': 'four-sightlines touchline-mic', 'f09-place/leader': 'dads-pace concourse-walk', 'the-empty-seat/the-little-one': 'four-sightlines encore-beat',
  'pao-first-look/front-place': 'four-sightlines spot-the-shirt', 'hpt-final/low-kid': 'four-sightlines find-my-people', 'ata-first-page/shoulders': 'four-sightlines spot-the-shirt',
  'm20-barrys-step/front': 'four-sightlines spot-the-shirt', 'local-hta/near': 'four-sightlines spot-the-shirt', 'm23-eye-level/rail': 'four-sightlines spot-the-shirt',
  'cel-folding-chair/stand-here': 'terrace-echo encore-beat find-my-people', 'local-hta/radio': 'radio-dial touchline-mic', 'display-wrong-end/the-edge': 'find-my-people touchline-mic spot-the-shirt',
  'nobody-went-home/the-fence': 'four-sightlines find-my-people touchline-mic', 'ata-dont-throw/sit': 'four-sightlines touchline-mic', 'raj-empty-bench/stay': 'four-sightlines spot-the-shirt',
  'zri-the-coat/stay': 'four-sightlines find-my-people', 'f25-ordinary/join': 'four-sightlines touchline-mic', 'lead-the-way/the-pitch': 'four-sightlines spot-the-shirt',
  'kit-practice-shirt/the-gate': 'spot-the-shirt find-my-people', 'player-live/the-gap': 'four-sightlines touchline-mic', 'local-hpt/arms': 'dads-pace four-sightlines',
  'aek-leaves-early/leave-with-him': 'dads-pace terrace-echo', 'par-you-explain/give-chalk': 'four-sightlines touchline-mic', 'm16-twenty-seconds/pass': 'touchline-mic four-sightlines',
  'player-no-bench/the-reporter': 'touchline-mic spot-the-shirt', 'arc-b-commentary/stand': 'touchline-mic four-sightlines', 'radio-late-sub/the-clock': 'touchline-mic radio-dial',
  'fen-agreed-ring/describe': 'touchline-mic terrace-echo', 'fen-agreed-ring/three-sounds': 'terrace-echo touchline-mic', 'coach-step-back/the-touchline': 'touchline-mic four-sightlines',
  'life-the-song/the-pause': 'encore-beat terrace-echo', 'r-dist-s4/the-board': 'spot-the-shirt touchline-mic', 'r-create-s2/listen-first': 'terrace-echo encore-beat', 'r-create-s4/the-pitch-side': 'terrace-echo encore-beat',
  'home-two-bars/the-phrase': 'banner-crew', 'home-two-bars/the-hand': 'terrace-echo radio-dial', 'cup-static/next-door': 'radio-dial terrace-echo', 'ata-the-window/whistle': 'terrace-echo radio-dial',
  'par-when-to-cheer/aloud': 'terrace-echo radio-dial', 'zri-six-marks/sync': 'terrace-echo radio-dial', 'cel-postcard/record': 'terrace-echo radio-dial', 'their-first/early-for-the-song': 'terrace-echo encore-beat',
  'gang-after-loss/the-joke': 'terrace-echo three-yeses', 'the-promise/both-halves': 'ticket-desk terrace-echo',
  // the cloth and the paper
  'stp-low-window/far-holder': 'banner-crew', 'stp-low-window/grips': 'banner-crew', 'the-banner/old-sheets': 'banner-crew shirt-rescue', 'bio-maker/paint': 'tifo-mosaic coin-count banner-crew', 'r-abroad-s4/the-banner': 'banner-crew tifo-mosaic',
  'r-ter-s2/ask-the-team': 'tifo-mosaic banner-crew', 'display-whose-idea/the-youngest': 'tifo-mosaic chalk-goal', 'stp-ink-runs/skip-letter': 'tifo-mosaic chalk-goal', 'stp-black-card/fold': 'tifo-mosaic chalk-goal',
  'stp-black-card/cut': 'tifo-mosaic print-room', 'display-one-letter/swap-places': 'tifo-mosaic one-exposure', 'stp-next-hands/let-him': 'banner-crew ticket-desk', 'print-line/the-fabric': 'shirt-rescue shirt-memory',
  'print-cutoff/the-drying-rack': 'shirt-rescue print-room', 'kit-dry-top/the-hamper': 'shirt-rescue drawer-pull', 'fanzine-letter/the-page': 'fanzine-deadline print-room', 'the-room/the-letter': 'fanzine-deadline print-room',
  'home-the-word/read-it': 'fanzine-deadline chalk-goal', 'the-bucket/the-meeting': 'fanzine-deadline three-yeses', 'bus-one-vote/the-objection': 'three-yeses fanzine-deadline chalk-goal', 'bus-below-the-line/the-hands': 'ticket-desk fanzine-deadline',
  'f16-bigger/mine': 'fanzine-deadline drawer-pull', 'ul10-interview/correct': 'fanzine-deadline print-room', 'ul10-interview/accurate': 'programme-hunt fanzine-deadline', 'dads-hero/read-both': 'programme-hunt spot-the-shirt', 'the-far-job/tell-the-kiosk': 'programme-hunt coin-count',
  'draw-jackets-cup/the-bracket': 'programme-hunt kit-detective', 'aek-empty-side/mate': 'programme-hunt spot-the-shirt', 'hpt-clippings/ask-dad': 'programme-hunt tifo-mosaic', 'no-reserved-place/coming-home': 'programme-hunt keepsake-give',
  'dads-stories/write-them': 'programme-hunt ticket-desk', 'the-calendar/the-big-ones': 'programme-hunt drawer-pull', 'local-par/slip': 'programme-hunt ticket-desk', 'par-when-to-cheer/board': 'programme-hunt spot-the-shirt',
  'zri-through-the-window/map': 'programme-hunt four-journeys', 'zri-through-the-window/ask': 'programme-hunt drawer-pull', 'raj-after-a-loss/pick-a-moment': 'programme-hunt drawer-pull',
  // chalk, and what is proved
  'par-after-the-lead/rub-out': 'chalk-goal', 'par-chalk/stones': 'chalk-goal tile-flick', 'par-empty-side/leave-room': 'chalk-goal ticket-desk', 'ata-first-page/draw': 'chalk-goal drawer-pull', 'raj-after-a-loss/let-dad': 'chalk-goal radio-dial',
  'drive-the-theory/quiz-me': 'ticket-desk three-yeses', 'midweek-game/ref-it': 'chalk-goal kit-detective', 'f21-place/both': 'chalk-goal ticket-desk', 'gang-results/test-him': 'kit-detective spot-the-shirt chalk-goal',
  'street-kiosk-quiz/the-hint': 'kit-detective spot-the-shirt', 'the-coupon/guess': 'programme-hunt kit-detective', 'crowd-the-work/two-volunteers': 'ticket-desk three-yeses', 'the-road/the-list': 'ticket-desk find-my-people', 'away-abroad/the-organised-trip': 'ticket-desk find-my-people',
  'r-story-s1/the-sources': 'ticket-desk programme-hunt', 'ul06-gate/review': 'ticket-desk drawer-pull', 'r-abroad-s4/a-match-there': 'ticket-desk coin-count', 'intl-names/ask-the-hosts': 'ticket-desk three-yeses', 'intl-two-languages/the-desk': 'ticket-desk three-yeses',
  'hpt-final/tickets': 'ticket-desk pocket-check', 'hpt-rotterdam/promise': 'ticket-desk drawer-pull', 'hpt-but-we-won/with-friend': 'ticket-desk find-my-people', 'aek-return-it/tear': 'ticket-desk find-my-people', 'raj-stamp/by-hand': 'ticket-desk find-my-people',
  'raj-stamp/stamp': 'ticket-desk coin-count', 'raj-changed-hand/her-choice': 'ticket-desk keepsake-give', 'zri-two-witnesses/two-sided': 'ticket-desk drawer-pull', 'zri-two-witnesses/a-line-each': 'ticket-desk keepsake-give', 'oly-hands-up/stand': 'ticket-desk pocket-check',
  'crowd-the-ticket/sketch-it': 'ticket-desk kit-detective', 'local-aek/small-pen': 'ticket-desk programme-hunt', 'found-whistle/the-team-sheet': 'ticket-desk programme-hunt', 'kit-close-the-bag/the-log': 'kit-detective pocket-check', 'bus-minimum-order/two-proofs': 'kit-detective spot-the-shirt',
  'agent-last-chair/declare': 'ticket-desk three-yeses', 'street-two-witnesses/two-calendars': 'ticket-desk three-yeses', 'm24-two-tickets/knock': 'ticket-desk pocket-check', 'press-cropped/the-ticket': 'programme-hunt ticket-desk',
  // the telephone, and the radio
  'dads-last-away/call-the-old-crew': 'phone-call three-yeses', 'the-key/call-them-in': 'phone-call three-yeses', 'nobody-went-home/ring-them': 'phone-call find-my-people', 'f23-not-kept/call': 'phone-call',
  'r-way-s3/the-phone': 'phone-call coin-count', 'pao-call-me/wait-call': 'phone-call radio-dial', 'fen-unsent/call-now': 'phone-call', 'street-taxi/call-home': 'phone-call coin-count', 'f27-favour/pass': 'phone-call terrace-echo', 'raj-two-sides/relay': 'phone-call',
  'fen-breaths/hand-the-line': 'phone-call keepsake-give', 'sponsor-second/step-outside': 'phone-call three-yeses', 'hall-on-air/walking': 'phone-call four-journeys', 'f18-diary/move': 'phone-call cuff-roll three-yeses', 'f18-diary/game': 'phone-call lost-scarf', 'away-the-list/both-riders': 'phone-call three-yeses',
  'm15-espresso/pass-by': 'concourse-walk dads-pace', 'the-drift/his-door': 'phone-call four-journeys', 'ul08-loud-one/repair': 'three-yeses phone-call', 'ul08-loud-one/own': 'keepsake-give phone-call', 'r-abroad-s3/the-old-crowd': 'phone-call pocket-check', 'f11-last/wait': 'phone-call find-my-people',
  'life-three-chairs/the-lift': 'phone-call find-my-people', 'r-abroad-s2/the-laptop': 'radio-dial phone-call', 'radio-aerial/fix': 'radio-dial drawer-pull', 'hall-on-air/stop': 'terrace-echo radio-dial', 'player-recording/the-deck': 'radio-dial drawer-pull', 'radio-clean-channel/the-cable': 'radio-dial phone-call',
  'm16-twenty-seconds/cassette': 'radio-dial touchline-mic', 'aek-other-room/now': 'radio-dial phone-call', 'aek-other-room/verify': 'radio-dial keepsake-give', 'press-shorter/the-waveform': 'radio-dial fanzine-deadline', 'fen-side-a/cut': 'radio-dial one-exposure', 'fen-side-a/leave-room': 'radio-dial terrace-echo',
  'raj-changed-hand/record': 'radio-dial drawer-pull', 'fen-dads-side/neighbours': 'radio-dial keepsake-give', 'fen-dads-side/record': 'radio-dial programme-hunt', 'zri-six-marks/voice': 'radio-dial phone-call', 'local-par/turn-over': 'radio-dial drawer-pull', 'r-story-s4/the-tape': 'radio-dial drawer-pull',
  'dads-stories/tape-them': 'radio-dial spot-the-shirt', 'ul06-gate/radio': 'radio-dial', 'zri-the-coat/radio-outside': 'radio-dial phone-call', 'hpt-rotterdam/wait': 'radio-dial spot-the-shirt', 'ul07-dads-car/sit': 'four-journeys',
  // the ball, only where a ball is
  'hall-the-door/bounce': 'penalty-wall street-football', 'five-a-side/bring-the-yard': 'street-football penalty-wall', 'm01-frequency/yard': 'street-football first-touch', 'm02-left-foot/wall': 'penalty-wall tile-flick', 'coach-rotate/the-shy-one': 'street-football penalty-wall',
  'pitch-with-them/the-long-ball': 'first-touch penalty-wall', 'f14-evening/stay': 'street-football first-touch dust-trials',
  // the walk, the road
  'the-far-job/walk-the-streets': 'dads-pace four-journeys', 'r-reg-s3/walk-with-him': 'dads-pace four-journeys', 'the-older-lot/walk-them': 'dads-pace four-journeys', 'the-older-lot/tell-them': 'three-yeses find-my-people', 'school-run/the-long-way': 'dads-pace four-journeys', 'school-run/walk': 'four-journeys platform-run',
  'r-dist-s1/a-short-walk': 'dads-pace four-journeys', 'r-comm-s4/walk-past': 'concourse-walk dads-pace', 'r-ter-s5/the-long-way': 'four-journeys three-yeses', 'the-new-gate/the-old-way': 'four-journeys concourse-walk', 'loyal-waited/the-long-way': 'dads-pace four-journeys', 'no-reserved-place/the-old-wall': 'dads-pace find-my-people',
  'coach-step-back/say-nothing': 'dads-pace find-my-people', 'ul04-shove/beside': 'concourse-walk dads-pace', 'hpt-but-we-won/lead': 'dads-pace concourse-walk', 'cup-the-final/the-short-cut': 'four-journeys', 'cup-school-bag/with-dad': 'four-journeys', 'grounded/the-window': 'four-journeys cuff-roll',
  'f10-way/keep-seat': 'spot-the-shirt platform-run last-bus', 'travel-last-rider/the-last-stop': 'bus-fare platform-run dads-pace', 'raj-empty-bench/early-bus': 'bus-fare last-bus', 'away-exits/the-spot': 'concourse-walk find-my-people', 'steward-escort/the-gate': 'concourse-walk find-my-people', 'badge-duty/the-queue': 'concourse-walk find-my-people',
  'drive-the-lights/to-the-ground': 'four-journeys concourse-walk', 'ul02-marker/went': 'four-journeys platform-run', 'loyal-paint/the-route': 'four-journeys programme-hunt', 'away-abroad/drive-all-night': 'four-journeys programme-hunt',
  'f14-evening/go': 'find-my-people spot-the-shirt', 'f22-left/group': 'find-my-people one-exposure', 'f23-not-kept/here': 'find-my-people', 'the-end/lookout': 'spot-the-shirt find-my-people', 'badge-yellow-lid/the-vendor': 'spot-the-shirt late-shift',
  // the picture
  'photo-refusal/the-wide-one': 'one-exposure', 'photo-reunion/step-back': 'one-exposure find-my-people', 'f20-picture/wait': 'one-exposure find-my-people', 'f20-picture/pose': 'one-exposure spot-the-shirt', 'local-pao/phone': 'phone-call dads-pace', 'ata-third-drawing/three-views': 'one-exposure four-sightlines',
  // the counter, the crates, the coins
  'f03-window/crates': 'crate-shift late-shift', 'pay-back/work': 'crate-shift late-shift', 'kiosk-shift/stock': 'crate-shift late-shift', 'f13-wage/full': 'crate-shift late-shift', 'f13-wage/refuse': 'three-yeses coin-count', 'the-week/the-shift': 'late-shift crate-shift', 'papers/counter': 'late-shift coin-count',
  'kiosk-reserved/the-shelf': 'late-shift crate-shift', 'the-shutters/help-clear': 'crate-shift late-shift', 'the-shop/the-list': 'late-shift pocket-check', 'bus-saturday/deliver': 'crate-shift late-shift', 'six-short/bottles': 'crate-shift', 'r-comm-s2/more-chairs': 'crate-shift pocket-check',
  'doc-screening/the-chairs': 'crate-shift pocket-check', 'found-morning/chairs': 'pocket-check crate-shift', 'found-morning/trained-hand': 'chalk-goal sticker-triangle', 'civic-leaflet/the-chairs': 'crate-shift pocket-check', 'bio-music/teardown': 'crate-shift pocket-check', 'r-owner-s2/the-tools': 'crate-shift kit-detective',
  'the-window/work-it-off': 'shirt-rescue crate-shift', 'move-down/the-mates-sofa': 'crate-shift cuff-roll pocket-check', 'move-up-square/take-it-with-a-mate': 'crate-shift coin-count', 'too-dear/the-pot': 'coin-count three-yeses', 'r-way-s1/the-fund': 'coin-count drawer-pull', 'r-comm-s1/the-tin': 'coin-count drawer-pull',
  'travel-last-rider/the-fund': 'coin-count drawer-pull', 'r-way-s2/count-again': 'coin-count ticket-desk', 'bus-envelope/weigh-the-drawer': 'coin-count pocket-check', 'the-bucket/the-books': 'coin-count ticket-desk late-shift', 'bio-away/the-fare': 'coin-count pocket-check', 'm12-paycheck/dad': 'coin-count three-yeses', 'home-two-keys/the-tokens': 'coin-count pocket-check',
  // the bag, the shirt, the hand held out
  'train-third-run/two-bags': 'pocket-check cuff-roll', 'f04-round/help': 'pocket-check crate-shift', 'hall-last-hands/the-key': 'pocket-check drawer-pull', 'display-lift-home/the-door': 'pocket-check drawer-pull', 'last-knock/knock': 'lost-scarf phone-call', 'last-knock/second-knock': 'cuff-roll lost-scarf', 'life-adaptor/leave-one': 'pocket-check drawer-pull',
  'r-abroad-s1/the-box': 'pocket-check drawer-pull', 'kiosk-till/lock-up': 'pocket-check phone-call', 'm22-dads-pace/the-cab': 'pocket-check lost-scarf', 'home-the-seat/the-tray': 'pocket-check three-yeses', 'return-quiet/the-sandwich': 'pocket-check three-yeses', 'oly-dont-throw/let-him': 'pocket-check keepsake-give', 'move-out/the-flat-by-the-square': 'drawer-pull coin-count',
  'shirt-swap/swap': 'shirt-memory drawer-pull', 'shirt-swap/buy': 'spot-the-shirt shirt-memory', 'arms-up/dad-has-one': 'shirt-memory cuff-roll', 'r-owner-s4/the-wardrobe': 'shirt-memory drawer-pull', 'turn-to-duty/face-him': 'shirt-memory keepsake-give', 'hall-sixteen/the-week': 'shirt-memory pocket-check', 'sponsor-patch/across-the-room': 'spot-the-shirt shirt-memory',
  'badge-after-shift/the-coat': 'cuff-roll spot-the-shirt', 'r-dist-s2/the-old-box': 'drawer-pull shirt-memory', 'hpt-scarf/mum': 'lost-scarf drawer-pull', 'f02-colour/leave': 'sticker-triangle chalk-goal', 'arc-a-raid/refuse': 'lost-scarf radio-dial', 'home-small-boots/the-table': 'lost-scarf cuff-roll',
  'sunday-call/visit': 'keepsake-give phone-call', 'the-news/at-home': 'keepsake-give phone-call', 'r-abroad-s3/the-table': 'keepsake-give cuff-roll',
  // a word that asks for a yes
  'radio-aerial/swap': 'drawer-pull radio-dial',
  'bus-the-offer/the-deposit': 'coin-count',
  'paying-back/the-crew-tin': 'coin-count',
  'ul07-dads-car/own-it': 'three-yeses keepsake-give',
  'ul07-dads-car/quiet': 'dads-pace concourse-walk',
  'hall-guarantor/beside': 'fanzine-deadline ticket-desk three-yeses',
  'the-drift/ask-around': 'programme-hunt keepsake-give',
  'the-end/count-them-in': 'tifo-mosaic',
  'local-pao/align': 'programme-hunt ticket-desk',
  'liaison-verify/by-phone': 'phone-call',
  'return-empty-corner/the-call': 'phone-call',
  'sunday-call/ring': 'phone-call',
  'found-morning/shutters': 'crate-shift chalk-goal',
  'f12-face/defend': 'three-yeses phone-call', 'f12-face/ask': 'three-yeses sticker-triangle', 'f14-evening/swap': 'three-yeses fanzine-deadline', 'f16-bigger/home': 'three-yeses drawer-pull', 'organiser-shift/ask-her': 'chalk-goal three-yeses', 'street-two-homes/ask-them': 'three-yeses ticket-desk', 'f24-elsewhere/meet': 'three-yeses spot-the-shirt',
  'scout-report/ask-consent': 'three-yeses ticket-desk', 'the-calendar/ask-first': 'three-yeses drawer-pull', 'oly-may-slot/swap-evening': 'three-yeses phone-call', 'ul05-banner/took-part': 'three-yeses phone-call', 'local-cel/invite': 'three-yeses coin-count', 'the-news/kiosk-first': 'three-yeses programme-hunt', 'home-a-sentence/phone-down': 'three-yeses programme-hunt',
  'street-two-witnesses/a-quiet-meal': 'three-yeses keepsake-give',
}

const list = (s: string): readonly ActId[] => s.split(' ') as ActId[]
/** the games read off the script's own line for one way, or null (the way keeps its thing's, its place's or its asker's game) */
export const lineActs = (mission: string, way: string): readonly ActId[] | null => {
  const own = HAND[`${mission}/${way}`]
  if (own) return list(own)
  const cut = mission.lastIndexOf('-'), fam = cut > 0 ? FAMILY_ACTS[mission.slice(cut + 1)]?.[way] : undefined
  return fam ? list(fam) : null
}
export const LINE_ACTS: Readonly<Record<string, string>> = HAND
