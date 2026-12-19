# LIFE — the rooms bible (19.12.2026)

Owner's ask (19.12.2026): for every room, define exactly where you go in, how and from where, what coming in feels like, how
the room is revealed, what you can make your own there, what it holds and what it is for. Cover every room, from the first home through
the shops and the ticket office to the flats of his grown-up life. Add rooms if the experience needs them. Every room
must carry over to any club. The club shop follows the owner's references, and the FAN LIFE store must impress and invite.
Add a room that talks to the site's market, so a player wears and swaps his real shirts inside the game. Inspiration:
NBA 2K's open neighbourhood, where every building is a reason to walk in, your player is you, and the gear on him is
gear you own.

Sources: the room sweep of 19.12.2026 (file:line references in the PR), `lib/life/hood/level.ts`,
`lib/life/hood/district/build.ts`, `lib/life/hood/places/*`, `lib/life/hood/gold/interiors.json`, `lib/life/hood/stores.ts`.

## Shared rules (every room, every club)

| Rule | Now | Target |
|---|---|---|
| Entry | Walk through the doorway. The place's circle fires `place`, and `look/thresholds.ts` draws a swinging door, a mat, a lamp and light spilling out | Kept. The mouth of every room faces its street (`district/build.ts`) |
| First visit | A "Discovered" banner, on two clubs only, with an English string hard-coded in the component | **Done in this round.** Every club gets the door sound plus the place name plus one line in a supporter's voice on what the place is (`hood.reveal.<id>`) |
| Coming back | Silent, except home's front door | **Done in this round.** Every indoor place answers with its door |
| Camera | Eases to the close rig inside home, school, shops and venues | Kept. The hall gets the rig too, with its own tall frame (next) |
| Club portability | The geometry is generic everywhere. Club colour comes from the skin, kits from `club.things.kits`, the town look from `interior.ts` | Kept. Nothing club-named is written in a room. A club's own pictures come from its pack |
| Words | `hood.place.*`, `venue-words.ts` | Every room has a name, a reveal line and its uses in words. No string in a component |

## The rooms

| Room | Entrance (from where) | Entry experience | Revealed (script) | Holds | Make it yours | Purpose | Status → next |
|---|---|---|---|---|---|---|---|
| **Home** (the family flat) | Front door in the facade of his real street | Door, close rig, Mum's errand on the way out, the matchday bridge from the radio dial to the floodlights | From the first minute | Hall, living room, kitchen, his room growing with him, period objects, the family's things | His room: posters, scarf hook, shelf of keeps, the cupboard (wardrobe, keeps, gifts) | Base. Mornings, the radio, the wardrobe | Live. **DUBEL** (the family dog: pit bull and boxer mix, brown and white, cropped ears) gets up when he comes in, trots to him and sits at his feet. **TUL** (the cat) sleeps on the sofa. Stroke either one: a line that grows up with him (`hood/pets.ts`, `look/pets.ts`). Next: a pin wall for his stubs and stickers |
| **Kiosk** | The booth on the pavement. He stands at the counter | Counter scenes: the week's shirt, the street radio, bread | First minute | Papers, seeds, the shirt in the window | — | Errands. The first shirt, through the window and on to the cupboard | Live |
| **Corner** | The pavement by the mate (in the city, the nearest traffic light) | Sticker swap, away list, the spray wall | First minute | The sticker wall | The pieces he sprays | Friendship, stickers, away plans | Live |
| **School** | Gate, yard, front door, corridor, classroom | Close rig. The music changes. The yard empties after hours | Childhood | Desks, the bell, the yard | His desk (carved crest) | Childhood scenes, swaps | Live |
| **Pitch** (the court) | Through its mouth from the street | — | First minute | Goals and a ball | — | The court game | Live |
| **Ground** | Gate, tunnel, walkway, terrace | First-arrival film (once), the gate scene, the turnstile sounds | First match night | The bowl, the terrace, the crowd | His spot on the terrace, his chant, his card | The matchday core | Live |
| **Hall** (basketball, community) | Street door in the gable, the corridor under the stand | Thresholds | Always built. The story runs on basketball clubs | Bowl, court | — | The other half of the club | Next: the close rig, and a "community night" use for clubs without basketball |
| **Club shop** | Glass door on the side street nearest the ground | Close rig, shop light, the clerk and the elder | Always open | 5 rooms, 28 spots: this season's wall, the heritage case, scarves and caps, the fitting room | **Print**: name and number on a shirt. Fitting room. Three-day hold | Buy and wear the club's shirts | Live. Next: the owner's reference layout (the window table, the season wall facing the door, the scarves at the till, the case lit last) |
| **FAN LIFE store** | The mirror lot across the corridor | Close rig | Always open | Every season up to the story year, the FAN LIFE scarf and cap | Print | The collector's way to fill the years he missed | Live. Next: the **Swap Room** at the back (below) and a lit timeline wall of seasons as the first thing seen |
| **Ticket office** | Painted door off a side street | Close rig | Always built | Counter, window, queue rope | — | The window sells this week's match at the screenplay's one price (`TICKET_PRICE`), one a week. The first stub goes in the Box. The price board, the seat and the queue rail each answer (`places/ticketOffice.ts`) | **Done in this round**, and the gate greets a ticket-holder ("Ticket?": torn, the stub is his). Story tickets stay at home and the kiosk: the missions are bound to the six core places (`life-story-arc`) |
| **Supporters' café** | Side-street door | Close rig | Always | Chalkboard line-up, the old men's table | — | Atmosphere | Next: the line-up chalkboard reads the week's real fixture, and a table where match talk happens on matchday mornings |
| **Workshop** (banners) | Side-street door | Close rig | Always | Paint, cloth | — | Atmosphere | Next: the banner the stand raises (matchday tifo) is painted here |
| **Club office / press desk / shop floor** | Side-street doors | Close rig | Adult chapters | Meeting room, desks | — | The career desk opens from the office meeting room and the shop floor | Live (adult) |
| **Travel hub** | Side-street door | Close rig | Grown-up (driving test) | Platform, board | — | The driving test. Away days | Next: away days leave from here |
| **Training ground, square** | Open squares | — | Always | Fence, benches | From 21: adopt at the square (a dog from the volunteers' bench, a cat by the fountain), up to 3 dogs and 5 cats | Atmosphere, adoption | Next: through the fence, the first team on the day before the match |
| **Own flat** (cheap, average or luxury), **own place** | Venue doors | Close rig | Moving out at 21–25 | Props | **Gap**: the room is not his yet | His own home | Next: after moving out he wakes there. His scarf, shirt frame and stubs move with him |
| **Bus** | Stop and shelter | Ride prompt | Pilot route | — | — | Travel | Live (pilot clubs) |

## The new room: the Swap Room (FAN LIFE store, back room) — shipped 19.12.2026

Shipped: the FAN LIFE store's fitting-room curtain opens the Swap Room (`lib/life/hood/swapRoom.ts`, `ShopModal` mode `swap`). This club's seasons from his closet hang on the rail, and he can wear any whose season the story has reached (the wardrobe marks it "Your own, the real one"). Seasons still ahead are shown, not worn. Other clubs are counted on the visitors' rail. Swap status and the number of people who want a shirt show on each one. From 18, "Hang one up for swap" leaves for `/kits/closet` after a real save. The lit SWAP ROOM sign hangs over the curtain in 3D. Still to come: the game shirt offered to the closet (`haveGame`), and matches pinned to the rail.


- **Where:** at the back of the FAN LIFE store, through a curtain with a neon "SWAP" sign. It is open from his first visit, and the reveal line says what it is.
- **What it is:** his real closet from fanlife.site, hung on rails. These are the shirts he owns and has logged on the site.
- **Data:**
  - Closet: `worker_closet_mine`, through `components/fanlife/closet/api.ts` and `lib/collector/api.ts`.
  - Game-made shirts: `worker_game_items_mine`.
  - Listings: `worker_market_search` (`lib/fanlife/hub/api.ts`).
  - A player who is not signed in sees the rails empty, with a sign that says to sign in on the site.
- **What he does:**
  1. **Wear it.** Any shirt from his real closet that the club's kit pack has a picture of goes on his body in the game: the avatar is him.
  2. **Hang it for swap.** This opens his listing on the site's market (a link, with his save kept, like the real shop's `LeaveCard`).
  3. **See who wants it.** The site's matches for the shirt (`worker_market_matches`) show as notes pinned to the rail.
  4. **Bring a game shirt to the closet.** A shirt bought in the game is offered to his real closet as a "game" item (`haveGame`). It is marked as a game copy until he confirms he owns it, as the site already rules.
- **Portability:** the rails read the club's kits through the shared catalogue (`fanShirtMap`). Shirts of other clubs in his closet hang on a "visitors" rail but are not worn in this club's story.
- **Privacy:** the room reads only the signed-in player's own closet. Nothing is shown to other players.

## Order of work
1. **Shipped in this round:** the first-visit reveal and the door, for every room and every club.
2. ~~The Swap Room~~ (done: wear from the real closet, link out to swap).
3. ~~The ticket office sells the week's match~~ (done). The gate greets a ticket-holder.
4. ~~The move-out home is home~~ (done: a later chapter opens outside his own flat, via `homeVenue`). Next: his keeps (scarf, shirt frame, stubs) dress the flat.
5. The club shop in the owner's reference layout. The FAN LIFE store's season timeline wall.
6. The café chalkboard, the workshop tifo, the training fence, away days from the hub.
