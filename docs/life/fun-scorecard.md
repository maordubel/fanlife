# LIFE · the fun scorecard (round 3, 7.12.2026)

The owner asked that the mini-games and the missions be high level and very fun. Every act was opened on the QA stand at
390 (`window.__hoodShell.act(id)`, one dev server, one batch), played by touch and by its tap way, and read in code.
Scores are 1–5 on seven axes:

- **Feel**: every touch answers at once (sound, buzz, a visual pop).
- **Clarity**: the goal reads in one second.
- **Skill**: getting better is rewarded, and the grade is clean, scrappy or missed.
- **Tension**: a rising beat inside its 20–60 s.
- **Payoff**: a juicy success and a fail worth retrying, never a punishment.
- **Dead**: no dead time (5 means none).
- **Variety**: it does not feel like another act.

Each cell is written as before → after.

## What changed for every act at once (the juice, `lib/life/hood/acts/juice.ts`)

- **On touch.** The element under the finger squashes, and a ring opens where the finger landed.
- **Clean touches.** Each one gets a hit-stop of 60 ms, a burst of sparks drawn in the card's tokens, and adds to a
  streak (pips and a count in the corner).
- **The key moment.** It gets a 90 ms hit-stop, a flash and a big burst.
- **A slip.** It gives a micro-shake (none under reduced motion, the game setting or the system one) and ends the streak.
- **The last 5 seconds.** A border pulses, the count shows big and faint, and each second ticks.
- **The end.** A stamp lands: **clean**, **scrappy** or **missed** (`actTier`, written as `act-tier:<mission>`). Anything
  but clean offers **Again** twice, on the next seed of the life, never the same table.
- **A light curve across repeats.** `actLevel` reads the life's earlier grades (0, then 1 after three clean acts, 2 after
  nine). Each act tightens on its own terms: a narrower band, a washer in the tin, a struck-off bus, a faster keeper, more
  gusts.
- **A replayed act** writes under the mission that opened it (`script/act-owner.ts`). The scene that owns the act keeps
  its keys, so a card that replays the radio no longer overwrites OPEN's station.

## The scorecard

| Act | Feel | Clarity | Skill | Tension | Payoff | Dead | Variety | What changed (one line) |
|---|---|---|---|---|---|---|---|---|
| radio-dial | 3→4 | 4→4 | 3→4 | 2→4 | 2→4 | 4→4 | 4→4 | The station drifts further as the match goes on. A voice wave steadies as it clears, and a ring fills for the two beats. The band narrows on later lives. |
| first-touch | 2→4 | 4→4 | 3→4 | 2→4 | 2→4 | 3→4 | 3→4 | Each goal or assist makes the runner and the keeper quicker. The ball stretches in flight and leaves a trail. Two of three is clean. |
| drawer-pull | 2→4 | 3→4 | 3→4 | 1→4 | 2→4 | 3→4 | 3→4 | A ring closes onto the beat. Pulls in a row on the count pull harder (combo), and a drawer left alone settles back. The window narrows on later lives. |
| coin-count | 2→4 | 4→4 | 1→3 | 1→4 | 2→4 | 3→4 | 3→4 | Each coin pops its value as it lands. From the second level a washer sits in the tin; it goes back and the count is not done. |
| packet-open | 3→4 | 4→4 | 3→4 | 1→4 | 3→4 | 4→4 | 4→4 | Stickers flip edge-on, and a flap lifts with the seam. A wrong sort thuds at once. Later lives get five stickers and a touchier seam. |
| terrace-echo | 3→4 | 3→4 | 3→4 | 3→4 | 3→4 | 3→4 | 4→4 | Each clap is judged at once: on the beat it rings, off it it thuds. A playhead walks the gap. The end roars or murmurs. Later lives get a fourth, longer chant. The tap way is scrappy now. |
| last-bus | 2→4 | 3→4 | 1→4 | 1→4 | 1→4 | 4→4 | 4→4 | The station clock walks on while he reads. Rows light up under the finger, and the bus pulls in when he reads it right. Later lives find the last bus struck off. |
| spot-the-shirt | 2→4 | 4→4 | 3→4 | 1→4 | 2→4 | 3→4 | 2→4 | The seller shuffles the stall at 12 s (and again at 26 s on later lives), so his eye has to follow the real one. |
| shirt-rescue | 2→4 | 4→4 | 3→4 | 1→4 | 2→4 | 4→4 | 4→4 | Suds trail the cloth. The stain sets as the minutes pass, so each rub bites less. An arrow shows the next fold. The print is finer on later lives. |
| banner-crew | 3→4 | 4→4 | 3→4 | 2→4 | 3→4 | 3→4 | 4→4 | The gusts grow the longer the banner is up, and a flag on the pole shows the next gust a beat early. The crowd murmurs at a big one. |
| penalty-wall | 2→4 | 4→4 | 3→4 | 2→4 | 2→4 | 4→4 | 3→4 | The power swings up and back, so he has to let go in the band. Every square hit makes the next ones smaller. The ball flies to its mark. |
| find-my-people | 2→4 | 4→4 | 3→4 | 1→4 | 2→4 | 3→4 | 4→4 | The crowd sways more as kick-off nears. Fans in the colour wear hats, not his scarf. |
| kit-detective | 3→4 | 4→4 | 4→4 | 4→4 | 3→4 | 4→4 | 3→4 | The touched item squashes, and the stamp lands at the end. On later lives the counter queue starts pushing sooner. |
| sticker-triangle | 3→4 | 4→4 | 4→4 | 3→4 | 3→4 | 4→4 | 4→4 | Gets the juice and the stamp. The straight paste is tighter on later lives (and the tap way respects it). |
| tile-flick | 3→4 | 4→4 | 4→4 | 4→4 | 3→4 | 4→4 | 3→4 | The card stretches with its speed and squashes under the flick. The other boy starts nearer on later lives. |
| lost-scarf | 3→4 | 4→4 | 4→4 | 4→4 | 3→4 | 4→4 | 4→4 | The knot swells as the loop closes. Gets the juice and the stamp. |
| programme-hunt | 2→4 | 3→4 | 3→4 | 2→4 | 3→4 | 3→4 | 2→4 | A heartbeat ticks and a pulse rings the loupe, quickening as he gets warm (hot and cold by sound and sight). The spot is smaller on later lives. |
| phone-call | 3→4 | 4→4 | 4→4 | 4→4 | 3→4 | 4→4 | 4→4 | The turn sweeps round from the hole to the stop, and the hole squashes. Later lives dial a fifth digit. |
| four-journeys | 3→4 | 4→4 | 3→4 | 3→4 | 3→4 | 4→4 | 4→4 | Traffic: from 4 s a bus runs a lane, faster as the clock goes, and a line drawn into it is cut back. Later lives get two lanes and an extra stop. |
| late-shift | 3→4 | 4→4 | 3→4 | 2→4 | 3→4 | 4→4 | 2→4 | Merged with ticket-desk into one sort engine. A rush joins the pile at 18 s (also at 10 s on later lives), and clean drops build the streak. |
| ticket-desk | 3→4 | 4→4 | 3→4 | 2→4 | 3→4 | 4→4 | 2→4 | The same engine, as a swipe: the card tilts with the finger and flies to its tray. The rush comes too. |
| one-exposure | 2→4 | 4→4 | 2→4 | 1→4 | 3→4 | 3→4 | 4→4 | The one at the edge will not stand still, and somebody blinks now and then. Press between blinks with everyone in the frame. |
| who-was-there | 2→4 | 3→4 | 2→4 | 1→4 | 3→4 | 4→4 | 2→4 | Now a memory act. The marks show for 5 s, then the places go blank, and a slip flashes that place's mark. Two places no longer share a shape (bug fixed). |
| tifo-mosaic | 2→4 | 4→4 | 2→4 | 1→4 | 3→4 | 4→4 | 3→4 | A gust off the roof flips a right card wrong, more often as the clock runs. He races it to the plan. Later lives start further off. |
| fanzine-deadline | 2→4 | 4→4 | 3→4 | 1→4 | 3→4 | 4→4 | 4→4 | The editor phones in late lines (one more to cut each time). A cut line slides away. |
| four-sightlines | 2→4 | 4→4 | 3→4 | 1→4 | 3→4 | 4→4 | 4→4 | A latecomer pushes to the front just before kick-off (twice on later lives), blocking a column he had solved. |
| print-room | 3→4 | 4→4 | 3→4 | 2→4 | 3→4 | 4→4 | 4→4 | The screen clogs, so each stroke pushes less ink and the first pull matters most. The steady band is narrower on later lives. |
| pocket-check | 2→4 | 4→4 | 3→4 | 1→4 | 3→4 | 4→4 | 4→4 | The person at the door knocks again, sooner each time, and the door shakes on each knock. |
| three-yeses | 3→4 | 3→4 | 4→4 | 3→4 | 3→4 | 4→4 | 4→4 | Gets the clock pulse, the juice and the stamp. |
| the wall (spray) | 4→4 | 4→4 | 4→4 | 3→4 | 3→4 | 4→4 | 5→5 | When a layer's part is covered, it lands once: a stamp sound, a buzz and a ring of its colour sweeping out. The can running dry stays its tension. The bar, otherwise untouched. |

**Below 4 after the round: one cell.** Coin-count's skill on a first life is 3. It is a story-beat count: it reaches 4
from the second level, when the washer comes in. It is left so because its test holds a first life's count as clean.

**Merged:** late-shift and ticket-desk play the same verb (sort by what you see), so they now run one engine
(`sortRush`, `sortJudge`, `sortTier` in `acts/paths.ts`) as two tables: three trays by mark, and a swipe by the rule.
spot-the-shirt and programme-hunt shared a loupe. They are now told apart rather than merged: one is a shell game, the
other is hot and cold.

## The ten missions sharpened

These are the weakest by the lens (a way that was only a walk, a choice without a cost, an aftermath of one line).
Ids, the flags others read and the canon are unchanged. Every way now has somebody to talk to. Each mission:

- opens a real act on a way that used to be only a walk;
- makes every answer of its middle scene cost something;
- has an aftermath that reads the choice;
- is heard again in the next chapter's first line (`script/fun.ts → FUN_MEMORIES`).

| Mission | The walk that became an act | The dilemma (what it costs) | The surprise | Echoed in |
|---|---|---|---|---|
| f05-after | topic → penalty-wall | Win (the mate's nod), the left-out (the name), judge | — | f08's offer: the tall tale or the true one |
| f08-table | sit → a line; game → packet-open | Join the joke (the name), take it yourself (the table) | His face waits too | f09's offer: the boy from the other table |
| f12-face | quiet → shirt-rescue (the poster) | Keep it (Dad), box it, give it (Dad's look) | The loose pin is Dad's | f13's offer: Dad at the wall |
| f18-diary | keep → drawer-pull | A plan costs Saturdays; another life costs trust | — | f19's offer: the square in the diary |
| f21-place | follow → last-bus | Search (the child waits), show, start over (the kiosk) | The green bench, tagged for scrap | f22's offer: the bench outside the kiosk |
| f22-left | off → radio-dial | Sign the sheet (an evening with Mum), say no (the kiosk) | His name in the window | f23's offer |
| f23-not-kept | alone → find-my-people | The child in his place, or hold it empty | — | f24's offer |
| f26-one-evening | after → coin-count; not → a line | The crowd, help, or take it back (the mate) | The boy whose scarf he tied | f27's offer |
| f30-tickets | home → coin-count; self → last-bus | Direct (hard on Dad), easy (money), let the child lead | — | f31's offer |
| f32-road | lead → terrace-echo; linger → penalty-wall | Keep it whole (the child), hand it on, tell it | The chalk squares still on the wall | last-knock's offer |

## Proof

- `tests/life-story-fun.test.ts` covers:
  - the juice;
  - the three tiers at every level for every act;
  - every new mechanic;
  - the merged sort;
  - the owner of every replayed key;
  - "the same act from two missions leaves the first mission's flags intact";
  - the ten chapters.
- Screenshots at 390, mid-play and at the success stamp: `/tmp/qa/shots/fun/after-*`.
- **Not verified:** the feel on a real phone (the frame rate under software GL is about 5 fps), and the sound and the buzz
  by ear and in the hand.
