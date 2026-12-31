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
    dad: 'dads-pace concourse-walk', mate: 'find-my-people platform-run phone-call four-journeys', neighbour: 'keepsake-give lost-scarf',
  },
  // saying sorry is a hand held out, or three people asked; making it up is a sandwich in the bag
  monday: {'own-it': 'keepsake-give three-yeses phone-call', 'make-it-up': 'pocket-check three-yeses coin-count'},
  thing: {radio: 'radio-dial coin-count', confetti: 'tifo-mosaic', flag: 'banner-crew print-room tifo-mosaic'},
}

const HAND: Readonly<Record<string, string>> = {
  // the terrace and the seat
  'pao-dads-seat/early': 'four-sightlines find-my-people', 'pao-dads-seat/his-card': 'ticket-desk find-my-people', 'stand-through-it/to-the-end': 'four-sightlines banner-crew', 'stand-through-it/sing-through': 'terrace-echo', 'ul01-wrong-song/club-song': 'terrace-echo encore-beat',
  'ul01-wrong-song/quiet': 'four-sightlines find-my-people', 'f09-place/leader': 'dads-pace concourse-walk',
  'pao-first-look/front-place': 'four-sightlines spot-the-shirt', 'hpt-final/low-kid': 'four-sightlines find-my-people', 'ata-first-page/shoulders': 'four-sightlines spot-the-shirt',
  // the rush at the counter: his shift beside the counter's man
  'local-oly/tray': 'late-shift crate-shift',
  'm20-barrys-step/front': 'four-sightlines', 'local-hta/near': 'four-sightlines find-my-people', 'm23-eye-level/rail': 'four-sightlines find-my-people',
  'cel-folding-chair/stand-here': 'terrace-echo encore-beat find-my-people', 'local-hta/radio': 'radio-dial touchline-mic', 
  'ata-dont-throw/sit': 'four-sightlines find-my-people', 'raj-empty-bench/stay': 'four-sightlines spot-the-shirt',
  'zri-the-coat/stay': 'four-sightlines find-my-people', 'lead-the-way/the-pitch': 'four-sightlines spot-the-shirt',
  'kit-practice-shirt/the-gate': 'spot-the-shirt find-my-people', 'local-hpt/arms': 'dads-pace four-sightlines',
  'aek-leaves-early/leave-with-him': 'dads-pace terrace-echo', 'par-you-explain/give-chalk': 'four-sightlines find-my-people', 'm16-twenty-seconds/pass': 'touchline-mic four-sightlines',
  'player-no-bench/the-reporter': 'touchline-mic spot-the-shirt', 'arc-b-commentary/stand': 'touchline-mic four-sightlines', 
  'fen-agreed-ring/describe': 'touchline-mic terrace-echo', 'fen-agreed-ring/three-sounds': 'terrace-echo touchline-mic', 'coach-step-back/the-touchline': 'touchline-mic four-sightlines',
  'life-the-song/the-pause': 'encore-beat terrace-echo', 'r-dist-s4/the-board': 'programme-hunt touchline-mic', 'r-create-s2/listen-first': 'terrace-echo encore-beat', 'r-create-s4/the-pitch-side': 'terrace-echo encore-beat',
  'cup-static/next-door': 'radio-dial terrace-echo', 'ata-the-window/whistle': 'terrace-echo radio-dial',
  'par-when-to-cheer/aloud': 'terrace-echo radio-dial', 'zri-six-marks/sync': 'terrace-echo radio-dial', 'cel-postcard/record': 'phone-call', 'their-first/early-for-the-song': 'terrace-echo encore-beat',
  'gang-after-loss/the-joke': 'terrace-echo three-yeses', 'the-new-gate-monday/own-it': 'three-yeses', 'the-end-monday/own-it': 'three-yeses keepsake-give', 'the-promise/both-halves': 'keepsake-give',
  // the cloth and the paper
  'stp-low-window/far-holder': 'banner-crew', 'stp-low-window/grips': 'banner-crew', 'r-abroad-s4/the-banner': 'tifo-mosaic cuff-roll',
  // (what is played with the thing that was sent for: the cloth goes up)
  'r-ter-s1/the-cloth': 'banner-crew', 'r-ter-s3/roll-it': 'banner-crew',
  // (a meeting is won by the people in it; the cans are paid for: three scenes of one terrace, not three times one game)
  'r-ter-s1/the-meeting': 'three-yeses', 'r-ter-s2/the-cans': 'coin-count',
  'r-ter-s2/ask-the-team': 'tifo-mosaic banner-crew', 'stp-ink-runs/skip-letter': 'tifo-mosaic chalk-goal', 'stp-black-card/fold': 'tifo-mosaic chalk-goal',
  'stp-black-card/cut': 'tifo-mosaic print-room', 'stp-next-hands/let-him': 'banner-crew ticket-desk', 
  'kit-dry-top/the-hamper': 'shirt-rescue drawer-pull', 'fanzine-letter/the-page': 'fanzine-deadline print-room', 'the-room/the-letter': 'fanzine-deadline print-room',
  'home-the-word/read-it': 'fanzine-deadline chalk-goal', 'the-bucket/the-meeting': 'fanzine-deadline three-yeses', 
  'f16-bigger/mine': 'fanzine-deadline drawer-pull', 'ul10-interview/correct': 'print-room', 'ul10-interview/accurate': 'fanzine-deadline', 'dads-hero/read-both': 'programme-hunt spot-the-shirt', 'the-far-job/tell-the-kiosk': 'programme-hunt coin-count',
  'draw-jackets-cup/the-bracket': 'programme-hunt kit-detective', 'aek-empty-side/mate': 'programme-hunt spot-the-shirt', 'hpt-clippings/ask-dad': 'programme-hunt tifo-mosaic', 'no-reserved-place/coming-home': 'programme-hunt keepsake-give',
  'dads-stories/write-them': 'programme-hunt ticket-desk', 'the-calendar/the-big-ones': 'programme-hunt drawer-pull', 'local-par/slip': 'programme-hunt ticket-desk', 'par-when-to-cheer/board': 'programme-hunt spot-the-shirt',
  'zri-through-the-window/map': 'programme-hunt chalk-goal', 'zri-through-the-window/ask': 'programme-hunt drawer-pull', 'raj-after-a-loss/pick-a-moment': 'programme-hunt drawer-pull',
  // chalk, and what is proved
  'par-after-the-lead/rub-out': 'chalk-goal', 'par-chalk/stones': 'chalk-goal tile-flick', 'par-empty-side/leave-room': 'chalk-goal ticket-desk', 'ata-first-page/draw': 'chalk-goal', 'raj-after-a-loss/let-dad': 'chalk-goal radio-dial',
  'drive-the-theory/quiz-me': 'ticket-desk three-yeses', 'midweek-game/ref-it': 'chalk-goal kit-detective', 'f21-place/both': 'chalk-goal ticket-desk', 'gang-results/test-him': 'kit-detective spot-the-shirt chalk-goal',
  'the-coupon/guess': 'programme-hunt kit-detective', 'crowd-the-work/two-volunteers': 'kit-detective three-yeses', 'the-road/the-list': 'ticket-desk find-my-people', 'away-abroad/the-organised-trip': 'ticket-desk find-my-people',
  'r-story-s1/the-sources': 'ticket-desk programme-hunt', 'ul06-gate/in': 'pocket-check ticket-desk', 'ul06-gate/review': 'ticket-desk drawer-pull', 'r-abroad-s4/a-match-there': 'ticket-desk coin-count', 'intl-names/ask-the-hosts': 'ticket-desk three-yeses', 
  'hpt-final/tickets': 'ticket-desk pocket-check', 'hpt-rotterdam/promise': 'ticket-desk drawer-pull', 'hpt-but-we-won/with-friend': 'ticket-desk find-my-people', 'aek-return-it/tear': 'ticket-desk find-my-people', 'raj-stamp/by-hand': 'ticket-desk find-my-people',
  'raj-stamp/stamp': 'ticket-desk coin-count', 'raj-changed-hand/her-choice': 'ticket-desk keepsake-give', 'zri-two-witnesses/two-sided': 'ticket-desk drawer-pull', 'zri-two-witnesses/a-line-each': 'ticket-desk keepsake-give', 'oly-hands-up/stand': 'ticket-desk pocket-check',
  'local-aek/small-pen': 'ticket-desk programme-hunt', 'found-whistle/the-team-sheet': 'ticket-desk programme-hunt', 
  'agent-last-chair/declare': 'ticket-desk three-yeses', 'street-two-witnesses/two-calendars': 'kit-detective ticket-desk', 'm24-two-tickets/knock': 'ticket-desk pocket-check', 
  // the telephone, and the radio
  'dads-last-away/call-the-old-crew': 'phone-call', 'the-key/call-them-in': 'phone-call', 'nobody-went-home/ring-them': 'phone-call', 'f23-not-kept/call': 'phone-call',
  'r-way-s3/the-phone': 'phone-call coin-count', 'pao-call-me/wait-call': 'phone-call radio-dial', 'fen-unsent/call-now': 'phone-call', 'street-taxi/call-home': 'phone-call coin-count', 'raj-two-sides/relay': 'phone-call',
  'fen-breaths/hand-the-line': 'phone-call keepsake-give', 'sponsor-second/step-outside': 'concourse-walk', 'hall-on-air/walking': 'phone-call four-journeys', 'away-the-list/both-riders': 'phone-call three-yeses',
  'ul08-loud-one/repair': 'three-yeses phone-call', 'ul08-loud-one/own': 'keepsake-give phone-call', 'r-abroad-s3/the-old-crowd': 'cup-table', 
  'life-three-chairs/the-lift': 'phone-call find-my-people', 'r-abroad-s2/the-laptop': 'radio-dial phone-call', 'radio-aerial/fix': 'radio-dial drawer-pull', 'player-recording/the-deck': 'radio-dial drawer-pull', 'radio-clean-channel/the-cable': 'radio-dial',
  'aek-other-room/now': 'radio-dial phone-call', 'aek-other-room/verify': 'radio-dial keepsake-give', 'press-shorter/the-waveform': 'radio-dial fanzine-deadline', 'fen-side-a/cut': 'radio-dial one-exposure', 'fen-side-a/leave-room': 'radio-dial terrace-echo',
  'raj-changed-hand/record': 'radio-dial drawer-pull', 'fen-dads-side/neighbours': 'radio-dial keepsake-give', 'fen-dads-side/record': 'radio-dial programme-hunt', 'zri-six-marks/voice': 'radio-dial phone-call', 'local-par/turn-over': 'radio-dial drawer-pull', 'r-story-s4/the-tape': 'radio-dial drawer-pull',
  'ul06-gate/radio': 'radio-dial', 'zri-the-coat/radio-outside': 'radio-dial phone-call', 'hpt-rotterdam/wait': 'radio-dial spot-the-shirt', 
  // the ball, only where a ball is
  'half-a-loaf/the-road': 'penalty-wall street-football',
  'hall-the-door/bounce': 'penalty-wall street-football', 'm01-frequency/yard': 'street-football first-touch', 'm02-left-foot/wall': 'penalty-wall tile-flick', 'coach-rotate/the-shy-one': 'street-football penalty-wall',
  'pitch-with-them/the-long-ball': 'first-touch penalty-wall', 'f14-evening/stay': 'street-football first-touch dust-trials',
  // the walk, the road
  'the-far-job/walk-the-streets': 'dads-pace one-exposure chalk-goal lost-scarf', 'r-reg-s3/walk-with-him': 'dads-pace four-journeys', 'the-older-lot/walk-them': 'dads-pace four-journeys', 'the-older-lot/tell-them': 'three-yeses find-my-people', 'school-run/the-long-way': 'dads-pace four-journeys',
  'r-dist-s1/a-short-walk': 'dads-pace four-journeys', 'r-comm-s4/walk-past': 'concourse-walk dads-pace', 'the-new-gate/the-old-way': 'concourse-walk ticket-desk', 'loyal-waited/the-long-way': 'dads-pace four-journeys', 'no-reserved-place/the-old-wall': 'dads-pace find-my-people',
  'coach-step-back/say-nothing': 'dads-pace find-my-people', 'hpt-but-we-won/lead': 'dads-pace concourse-walk', 'cup-the-final/the-short-cut': 'four-journeys', 'cup-school-bag/with-dad': 'dads-pace dads-hand concourse-walk', 'grounded/the-window': 'four-journeys cuff-roll',
  'travel-last-rider/the-last-stop': 'bus-fare platform-run dads-pace', 'raj-empty-bench/early-bus': 'bus-fare last-bus', 'away-exits/the-spot': 'concourse-walk find-my-people', 'steward-escort/the-gate': 'concourse-walk find-my-people', 'badge-duty/the-queue': 'concourse-walk find-my-people',
  'drive-the-lights/to-the-ground': 'drive-dad radio-dial', 'ul02-marker/went': 'four-journeys platform-run', 'loyal-paint/the-route': 'programme-hunt fanzine-deadline', 'away-abroad/drive-all-night': 'programme-hunt radio-dial',
  'f14-evening/go': 'find-my-people spot-the-shirt', 'f22-left/group': 'find-my-people one-exposure', 'f23-not-kept/here': 'find-my-people', 'the-end/lookout': 'find-my-people four-sightlines', 
  // the picture
  'the-photo/ask-for-it': 'who-was-there one-exposure', 'rubber-band/kick': 'first-touch street-football', 'other-half/beside-it': 'keepsake-give', 'good-tickets/warn-them': 'ticket-desk three-yeses',
  // the smaller evening of each night of the twelve lives (lives-nights.ts)
  'a-third-short/on-you': 'coin-count', 'two-minutes/at-the-stop': 'find-my-people', 'one-phone-box/the-numbers': 'ticket-desk pocket-check', 'the-back-seat/up-front': 'last-bus four-journeys', 'this-ones-on-me/through-them': 'lost-child',
  'bag-under-the-bed/down-to-the-stop': 'last-bus platform-run', 'forty-seconds/the-old-tape': 'radio-dial drawer-pull', 'seventeen-keys/once-more': 'four-journeys late-shift',
  // the smaller evening of each grown night (grown-nights.ts)
  'happy-city/the-kiosk': 'find-my-people', 'lent-drum/ring-round': 'phone-call', 'forty-people/the-tickets': 'ticket-desk', 'our-own-wall/the-lines': 'chalk-goal', 'wet-socks/the-yard': 'crate-shift',
  'until-morning/the-press': 'print-room', 'the-small-lamp/down-to-the-stop': 'last-bus find-my-people dads-pace', 'one-more-seat/hold-the-row': 'lost-scarf', 'count-them-back/his-arm': 'dads-pace',
  'photo-refusal/the-wide-one': 'one-exposure', 'photo-reunion/step-back': 'one-exposure find-my-people', 'f20-picture/wait': 'one-exposure find-my-people', 'f20-picture/pose': 'one-exposure spot-the-shirt', 'ata-third-drawing/three-views': 'one-exposure four-sightlines',
  // the counter, the crates, the coins
  'pay-back/work': 'crate-shift late-shift', 'kiosk-shift/stock': 'crate-shift late-shift', 'f13-wage/full': 'crate-shift late-shift', 'f13-wage/refuse': 'three-yeses coin-count', 'the-week/the-shift': 'late-shift crate-shift', 'papers/counter': 'late-shift coin-count',
  'kiosk-reserved/the-shelf': 'late-shift crate-shift', 'the-shutters/help-clear': 'crate-shift late-shift', 'the-shop/the-list': 'late-shift pocket-check', 'bus-saturday/deliver': 'crate-shift late-shift', 'six-short/bottles': 'crate-shift', 'r-comm-s2/more-chairs': 'shirt-rescue pocket-check',
  'doc-screening/the-chairs': 'shirt-rescue pocket-check', 'civic-leaflet/the-chairs': 'shirt-rescue pocket-check', 'r-owner-s2/the-tools': 'shirt-rescue kit-detective',
  'move-down/the-mates-sofa': 'shirt-rescue cuff-roll pocket-check', 'r-way-s1/the-fund': 'coin-count drawer-pull', 'r-comm-s1/the-tin': 'coin-count drawer-pull',
  'travel-last-rider/the-fund': 'coin-count drawer-pull', 'the-bucket/the-books': 'coin-count ticket-desk late-shift', 'bio-away/the-fare': 'coin-count pocket-check',  
  // the bag, the shirt, the hand held out
  'f04-round/help': 'pocket-check crate-shift', 'hall-last-hands/the-key': 'pocket-check drawer-pull', 'display-lift-home/the-door': 'pocket-check drawer-pull', 
  'r-abroad-s1/the-box': 'pocket-check drawer-pull', 'kiosk-till/lock-up': 'pocket-check phone-call', 'm22-dads-pace/the-cab': 'pocket-check lost-scarf', 'return-quiet/the-sandwich': 'pocket-check three-yeses', 'oly-dont-throw/let-him': 'pocket-check keepsake-give', 'move-out/the-flat-by-the-square': 'drawer-pull coin-count',
  'shirt-swap/swap': 'shirt-memory drawer-pull', 'shirt-swap/buy': 'spot-the-shirt shirt-memory', 'arms-up/dad-has-one': 'shirt-memory cuff-roll', 'r-owner-s4/the-wardrobe': 'shirt-memory drawer-pull', 'hall-sixteen/the-week': 'shirt-memory pocket-check', 'sponsor-patch/across-the-room': 'spot-the-shirt shirt-memory',
  'badge-after-shift/the-coat': 'cuff-roll spot-the-shirt', 'r-dist-s2/the-old-box': 'drawer-pull shirt-memory', 'hpt-scarf/mum': 'lost-scarf drawer-pull', 'f02-colour/leave': 'sticker-triangle chalk-goal', 'arc-a-raid/refuse': 'lost-scarf radio-dial', 
  'sunday-call/visit': 'shirt-memory keepsake-give', 'the-news/at-home': 'shirt-memory keepsake-give', 'r-abroad-s3/the-table': 'keepsake-give cuff-roll',
  // a word that asks for a yes
  'f12-face/defend': 'three-yeses phone-call', 'f12-face/ask': 'three-yeses sticker-triangle', 'f14-evening/swap': 'three-yeses fanzine-deadline', 'street-two-homes/ask-them': 'three-yeses ticket-desk', 'f24-elsewhere/meet': 'three-yeses spot-the-shirt',
  'scout-report/ask-consent': 'three-yeses ticket-desk', 'the-calendar/ask-first': 'three-yeses drawer-pull', 'oly-may-slot/swap-evening': 'three-yeses phone-call', 'local-cel/invite': 'three-yeses coin-count', 'the-news/kiosk-first': 'late-shift programme-hunt', 
  'street-two-witnesses/a-quiet-meal': 'cup-table',
  // read again line by line beside its game (24.12.2026): what he is asked to do is what his hand does
  'agent-big-number/the-coaches': 'chalk-goal find-my-people three-yeses', 'away-abroad/the-cheap-way': 'bus-fare platform-run four-journeys', 'away-exits/walk-by': 'dads-pace four-journeys',
  'away-somewhere/the-key': 'pocket-check drawer-pull', 'badge-after-shift/the-cup': 'cup-table keepsake-give',
  'badge-yellow-lid/the-vendor': 'programme-hunt spot-the-shirt', 'bio-away/manifest': 'ticket-desk three-yeses kit-detective', 'bio-crew/hold-back': 'dads-pace concourse-walk', 'bio-family/the-step': 'terrace-echo four-sightlines',
  'bio-kiosk/ledger': 'ticket-desk sticker-triangle', 'bio-kiosk/the-tin': 'packet-open sticker-triangle', 'bio-maker/drum': 'encore-beat terrace-echo',
  'bio-maker/paint': 'tifo-mosaic print-room banner-crew', 'bio-music/teardown': 'shirt-rescue pocket-check', 'bus-below-the-line/on-time': 'programme-hunt kit-detective', 'bus-below-the-line/the-hands': 'drawer-pull',
  'bus-envelope/weigh-the-drawer': 'ticket-desk late-shift', 'bus-minimum-order/two-proofs': 'programme-hunt kit-detective', 'bus-one-vote/the-ledger': 'ticket-desk programme-hunt',
  'bus-one-vote/the-objection': 'three-yeses', 'bus-the-offer/the-deposit': 'coin-count drawer-pull', 'civic-their-money/ask-the-lead': 'three-yeses find-my-people', 'coach-cones/eye-level': 'dust-trials four-sightlines',
  'coach-cones/kneel': 'four-sightlines first-touch', 'crowd-the-ticket/sketch-it': 'chalk-goal kit-detective', 'curator-hanger/the-donor-note': 'print-room',
  'dads-cupboard/his-night': 'lost-scarf drawer-pull', 'dads-hero/old-hand': 'keepsake-give drawer-pull', 'dads-stories/tape-them': 'drawer-pull', 'display-one-letter/swap-places': 'banner-crew',
  'display-whose-idea/the-youngest': 'lost-scarf chalk-goal', 'display-wrong-end/the-edge': 'four-sightlines find-my-people', 'display-wrong-end/two-sketches': 'kit-detective chalk-goal',
  'doc-rebuild/room-tone': 'touchline-mic radio-dial', 'doc-rebuild/shoes-and-ticket': 'kit-detective', 'doc-screening/the-screening': 'one-exposure find-my-people', 'draw-the-window/the-holder': 'keepsake-give three-yeses',
  'drive-own-car/the-cousins-old-one': 'pocket-check three-yeses', 'f03-window/crates': 'crate-shift', 'f05-after/exact': 'chalk-goal ticket-desk', 'f06-envelope/page': 'sticker-triangle kit-detective',
  'f07-holder/ask': 'sticker-triangle three-yeses', 'f10-way/add': 'find-my-people four-journeys', /* never a game about a bus: whether he boards theirs is what is about to be asked */ 'm10-rival-bus/rival': 'find-my-people', 'f10-way/keep-seat': 'last-bus platform-run four-journeys',
  'f11-last/wait': 'find-my-people cup-table', 'f15-trusted/small': 'three-yeses kit-detective', 'f16-bigger/home': 'three-yeses crate-shift', 'f17-almost/small': 'radio-dial cuff-roll',
  'f18-diary/game': 'lost-scarf phone-call', 'f18-diary/move': 'three-yeses keepsake-give', 'f22-left/home': 'keepsake-give cuff-roll', 'f24-elsewhere/project': 'fanzine-deadline programme-hunt',
  'f26-one-evening/not': 'three-yeses', 'f27-favour/him': 'crate-shift pocket-check', 'f27-favour/later': 'cup-table phone-call', 'f27-favour/pass': 'late-shift',
  'f31-chosen/change': 'three-yeses pocket-check', 'fanzine-proof/show-the-proof': 'programme-hunt one-exposure', 'fanzine-proof/the-press': 'print-room', 'first-away-people/dad': 'dads-pace concourse-walk',
  'first-noise/next-door': 'radio-dial terrace-echo', 'five-a-side/bring-the-yard': 'find-my-people street-football', 'five-a-side/play': 'street-football dust-trials first-touch',
  'found-morning/chairs': 'shirt-rescue', 'found-morning/shutters': 'crate-shift kit-detective',
  'found-whistle/turn-the-key': 'pocket-check kit-detective', 'gang-gate/run-with-him': 'platform-run four-journeys concourse-walk', 'hall-guarantor/beside': 'keepsake-give ticket-desk',
  'hall-guarantor/the-line': 'programme-hunt ticket-desk', 'hall-small-to-sew/step-back': 'tifo-mosaic one-exposure',
  'hall-the-door/the-door': 'four-journeys platform-run dads-pace', 'home-a-sentence/phone-down': 'keepsake-give cup-table', 'home-a-sentence/say-it-now': 'three-yeses keepsake-give',
  'home-encore/before-the-doors': 'platform-run concourse-walk terrace-echo', 'home-second-lid/the-box': 'pocket-check', 'home-small-boots/the-laces': 'lost-scarf', 'home-small-boots/the-table': 'three-yeses keepsake-give',
  'home-the-seat/the-tray': 'concourse-walk pocket-check', 'home-the-word/the-window': 'penalty-wall street-football', 'home-two-keys/the-tokens': 'keepsake-give three-yeses', 'hta-how-many/board': 'programme-hunt',
  'hta-how-many/dads-radio': 'touchline-mic four-sightlines', 'hta-how-many/radio': 'find-my-people four-sightlines', 'intl-scarf/the-shift-lead': 'find-my-people concourse-walk', 'intl-two-languages/read-it-back': 'phone-call',
  'intl-two-languages/the-desk': 'late-shift', 'kiosk-shift/the-round': 'four-journeys platform-run', 'kiosk-till/the-till': 'coin-count late-shift', 'kit-albums/flip': 'sticker-triangle packet-open',
  'kit-bag/ask': 'spot-the-shirt', 'kit-bag/saucer': 'coin-count', 'kit-close-the-bag/the-log': 'ticket-desk pocket-check', 'kit-wear-it/kit-room': 'kit-detective ticket-desk',
  'last-knock/knock': 'ticket-desk keepsake-give', 'last-knock/second-knock': 'keepsake-give pocket-check', 'lead-the-way/main-street': 'dads-pace four-journeys', 'lead-the-way/sweets': 'coin-count spot-the-shirt',
  'liaison-explain/both-gates': 'concourse-walk four-sightlines', 'liaison-verify/by-phone': 'phone-call', 'liaison-verify/in-person': 'concourse-walk find-my-people',
  'life-adaptor/leave-one': 'keepsake-give drawer-pull', 'life-three-chairs/the-chairs': 'keepsake-give lost-scarf', 'local-pao/align': 'kit-detective ticket-desk', 'local-pao/phone': 'phone-call',
  'loyal-paint/the-stop': 'platform-run find-my-people', 'loyal-taxi/the-cafe': 'radio-dial coin-count', 'loyal-waited/put-the-bag-down': 'pocket-check keepsake-give', 'm03-rafis-bank/count': 'kit-detective',
  'm03-rafis-bank/reserve': 'kit-detective', 'm04-last-square/first-in-line': 'find-my-people sticker-triangle', 'm05-gold/ask-first': 'drawer-pull', 'm05-gold/pocket': 'pocket-check',
  'm07-chalk/yard': 'penalty-wall street-football', 'm09-wind/run': 'concourse-walk platform-run', 'm15-espresso/pass-by': 'concourse-walk dads-pace',
  'm20-barrys-step/tub': 'keepsake-give three-yeses', 'm21-alexs-shift/swap': 'three-yeses phone-call', 'm23-eye-level/boots': 'four-sightlines find-my-people', 'm23-eye-level/kneel': 'four-sightlines',
  'musician-paid-set/the-credit': 'fanzine-deadline ticket-desk', 'night-four-ways/at-work': 'late-shift crate-shift', 'no-ticket-thing/flag': 'print-room tifo-mosaic', 'no-ticket-thing/radio': 'radio-dial',
  'no-ticket/ask-dad': 'ticket-desk keepsake-give', 'old-photo/look': 'who-was-there', 'organiser-shift/ask-her': 'ticket-desk three-yeses', 'organiser-shift/the-rota': 'three-yeses',
  'pao-other-side/alone-early': 'pocket-check four-journeys', 'pao-same-coat/by-train': 'platform-run four-journeys', 'pao-same-coat/strangers': 'spot-the-shirt find-my-people', 'pao-call-me/broadcast': 'radio-dial', 'pao-first-look/steady': 'concourse-walk dads-pace find-my-people', 'pao-first-to-see/rail': 'four-sightlines find-my-people', 'pao-first-to-see/rows': 'find-my-people concourse-walk',
  'pao-the-chair/turn': 'radio-dial spot-the-shirt', 'paying-back/the-crew-tin': 'coin-count keepsake-give', 'paying-back/the-next-kid': 'bus-fare coin-count',
  'player-no-bench/the-rail': 'spot-the-shirt four-sightlines', 'press-cropped/the-ticket': 'ticket-desk programme-hunt',
  'print-cutoff/the-drying-rack': 'kit-detective shirt-memory', 'print-line/the-fabric': 'shirt-memory kit-detective', 'r-create-s1/the-desk': 'drawer-pull', 'r-create-s2/the-wall': 'fanzine-deadline terrace-echo',
  'r-dist-s1/the-stop': 'keepsake-give three-yeses', 'r-dist-s2/the-crates': 'crate-shift', 'r-dist-s3/bring-something': 'pocket-check three-yeses', 'r-dist-s3/his-table': 'cup-table keepsake-give',
  'r-owner-s1/the-ledger': 'ticket-desk drawer-pull', 'r-owner-s1/the-window': 'kit-detective programme-hunt', 'r-owner-s2/the-partner': 'three-yeses ticket-desk',
  'r-owner-s3/the-shutter': 'coin-count late-shift', 'r-owner-s4/the-office': 'ticket-desk drawer-pull', 'r-reg-s1/the-flask': 'pocket-check coin-count', 'r-reg-s2/the-thing': 'ticket-desk', 'r-reg-s4/the-flag': 'banner-crew',
  'r-story-s2/the-anchor': 'programme-hunt ticket-desk', 'r-story-s3/ask-someone': 'find-my-people one-exposure', 'r-story-s4/the-kitchen': 'cup-table keepsake-give',
  'r-ter-s5/the-long-way': 'dads-pace concourse-walk four-journeys', 'r-way-s2/count-again': 'find-my-people', 'r-way-s2/the-stop': 'keepsake-give four-journeys', 'r-way-s4/sit-down': 'radio-dial cup-table',
  'radio-aerial/swap': 'drawer-pull', 'radio-check/listen': 'radio-dial', 'radio-clean-channel/the-mic': 'radio-dial', 'radio-late-sub/the-board': 'touchline-mic',
  'radio-late-sub/the-clock': 'radio-dial four-sightlines', 'return-empty-corner/the-call': 'phone-call', 'return-quiet/the-step': 'four-sightlines terrace-echo',
  'six-short/car': 'cuff-roll', 'sponsor-second/on-the-date': 'coin-count', 'stand-through-it/the-picture': 'one-exposure', 'steward-spots/the-sign': 'concourse-walk banner-crew',
  'street-five-marks/five-papers': 'programme-hunt ticket-desk', 'street-kiosk-quiz/the-hint': 'spot-the-shirt programme-hunt', 'street-kiosk-quiz/three-cards': 'kit-detective programme-hunt',
  'street-shutters/last-customer': 'late-shift coin-count', 'street-the-name/the-margin': 'fanzine-deadline ticket-desk', 'sunday-call/ring': 'phone-call',
  'sunday-table/dads-pace': 'dads-pace concourse-walk', 'sunday-table/three-seats': 'ticket-desk coin-count', 'the-banner/old-sheets': 'tifo-mosaic banner-crew', 'the-coupon/ask-dad': 'kit-detective coin-count',
  'the-drift/ask-around': 'find-my-people ticket-desk', 'the-end/count-them-in': 'terrace-echo encore-beat', 'the-key/sweep-it-out': 'crate-shift shirt-rescue', 'the-new-gate/a-piece-of-the-old': 'keepsake-give pocket-check',
  'the-news/at-the-ground': 'dads-pace keepsake-give', 'the-same-step/bring-her': 'dads-pace concourse-walk', 'the-same-step/the-flask': 'pocket-check', 'the-shutters/the-last-paper': 'late-shift coin-count',
  'the-way-home/slowly': 'dads-pace find-my-people', 'the-way-home/the-old-route': 'four-journeys dads-pace', 'the-way-in-thing/flag': 'print-room tifo-mosaic', 'the-way-in/old-hand': 'terrace-echo dads-pace',
  'the-way-in/short-cut': 'platform-run four-journeys', 'the-week/the-delivery': 'crate-shift four-journeys', 'the-window/pay': 'drawer-pull coin-count',
  'the-window/work-it-off': 'shirt-rescue crate-shift', 'their-banner/the-decoy': 'terrace-echo platform-run', 'their-banner/the-long-way': 'alley-run',
  'their-first/the-short-cut': 'four-journeys dads-pace four-sightlines', 'too-dear/dads-overtime': 'drawer-pull keepsake-give', 'too-dear/sell-the-album': 'sticker-triangle packet-open',
  'too-dear/the-pot': 'coin-count three-yeses', 'train-third-run/two-bags': 'street-football penalty-wall',
  'train-two-names/dads-fence': 'four-sightlines find-my-people', 'turn-boardroom/the-old-crew': 'find-my-people', 'turn-to-duty/face-him': 'cuff-roll keepsake-give',
  'turn-to-duty/two-shifts': 'late-shift crate-shift', 'ul02-marker/home': 'radio-dial drawer-pull phone-call', 'ul03-torn-scarf/return': 'lost-scarf keepsake-give', 'ul04-shove/beside': 'dads-pace concourse-walk',
  'ul04-shove/distance': 'phone-call cuff-roll', 'ul04-shove/steward': 'find-my-people touchline-mic', 'ul05-banner/refuse': 'four-journeys', 'ul05-banner/took-part': 'ticket-desk three-yeses',
  'ul06-gate/accept': 'drawer-pull dads-pace', 'ul07-dads-car/own-it': 'keepsake-give',
  'ul08-loud-one/not-mine': 'ticket-desk three-yeses', 'ul09-split/match': 'terrace-echo four-sightlines', /* alone between the two halves, he sees who stands where */ 'ul09-split/neutral': 'who-was-there', 'ul10-interview/read': 'ticket-desk drawer-pull',

  'handed-on/let-them-choose': 'drawer-pull shirt-memory pocket-check',
  'no-ticket/radio': 'crate-shift',
  'the-key/the-old-radio': 'radio-dial',
  'street-the-name/the-album': 'shirt-memory',
  'agent-rank/his-partner': 'coin-count',
  'pao-the-chair/front': 'cup-table',
  'no-ticket-money/loan': 'coin-count',
  'away-abroad-money/loan': 'coin-count',
  'first-away-money/buy': 'ticket-desk',
  'the-road/the-map': 'programme-hunt fanzine-deadline',
  'away-the-list/the-list': 'programme-hunt ticket-desk',
  'r-way-s1/the-board': 'programme-hunt fanzine-deadline',
  'street-taxi/the-signs': 'kit-detective programme-hunt',
  'stp-ink-runs/stencil': 'banner-crew',
  'cel-two-names/promised-seat': 'find-my-people lost-scarf',
  'r-ter-s4/the-sign': 'spot-the-shirt four-sightlines',
  'zri-which-cup/unpick': 'cuff-roll',
  'f03-window/without': 'shirt-memory drawer-pull',
  'agent-last-chair/away-from-the-pen': 'shirt-rescue crate-shift',
  // from the review of the mini-games' own chat (24.12.2026), each read beside its line; the coupon is filled in one chapter and checked in the next
  'md03-warmup/keeper': 'four-sightlines', 'hta-cup-stall/hand-it-over': 'late-shift concourse-walk', 'the-road/the-fare': 'coin-count drawer-pull', 'drive-the-retest/on-your-own': 'coin-count bus-fare phone-call', 'drive-the-street/the-long-way': 'drive-dad', 'drive-the-test/dad-drives-you-there': 'dads-pace radio-dial', 'f21-place/listen': 'chalk-goal cup-table', 'local-zri/street': 'three-yeses find-my-people', 'the-box/walk-it': 'dads-pace concourse-walk', 'life-tuesday/the-meal': 'cup-table keepsake-give', 'display-second-half/teach-the-signal': 'encore-beat', 'cel-postcard/mix': 'touchline-mic terrace-echo', 'par-you-explain/two-columns': 'fanzine-deadline',
  // the trial of the script (24.12.2026): the hand does what the line says
  'radio-check/batteries': 'coin-count', 'bio-hall/chairs': 'shirt-rescue pocket-check', 'm05-gold/stash': 'pocket-check drawer-pull', 'f07-holder/skip': 'platform-run concourse-walk coin-count', 'm06-double-knot/bolt': 'platform-run four-journeys', 'drive-the-lights/three-junctions': 'drive-dad four-journeys kit-detective', 'drive-the-retest/one-more-lesson': 'drive-dad pocket-check', 'drive-the-theory/the-book': 'kit-detective chalk-goal', 'display-lift-home/the-car': 'pocket-check lost-scarf', 'home-encore/the-teardown': 'shirt-rescue cuff-roll', 'hall-last-hands/the-row': 'shirt-rescue pocket-check', 'the-drift/his-door': 'keepsake-give dads-pace', 'player-live/the-gap': 'four-sightlines', 'away-abroad-monday/make-it-up': 'cup-table', 'player-live/the-runner': 'chalk-goal', 'scout-bad-day/the-second-look': 'four-sightlines one-exposure', 'home-return-shift/the-old-ticket': 'pocket-check ticket-desk drawer-pull', 'r-ter-s5/the-lane': 'alley-run', 'home-two-bars/the-phrase': 'terrace-echo encore-beat', 'home-two-bars/the-hand': 'encore-beat radio-dial terrace-echo', 'train-last-sub/find-dad': 'find-my-people four-sightlines', /* the looking for the little one is this night's own turn: no way plays it first */ 'nobody-went-home/the-fence': 'four-sightlines', 'handed-on/walk-it-with-them': 'dads-pace concourse-walk', 'the-empty-seat/the-little-one': 'four-sightlines encore-beat', 'f25-ordinary/join': 'cup-table tile-flick', 'street-two-homes/pin-the-date': 'kit-detective programme-hunt', 'found-morning/trained-hand': 'keepsake-give', 'r-dist-s4/the-gate': 'concourse-walk platform-run', 'hall-on-air/stop': 'fanzine-deadline', 'liaison-explain/the-notice': 'programme-hunt', 'the-only-bus/refuse': 'platform-run', 'school-run/walk': 'dads-pace concourse-walk',
  'away-other-table/the-draughty-chair': 'lost-scarf', 'm12-paycheck/dad': 'pocket-check', 'move-up-square/take-it-with-a-mate': 'keepsake-give', 'm16-twenty-seconds/cassette': 'phone-call', 'm19-ghost-hall/walk': 'concourse-walk',
  'no-ticket-money/coupon': 'kit-detective', 'the-end-money/coupon': 'kit-detective', 'nobody-went-home-money/coupon': 'kit-detective',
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
