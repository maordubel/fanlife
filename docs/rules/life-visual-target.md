## life-visual-target · what LIFE has to look like: screens, rooms, characters (22.12.2026)

Owner, 22.12.2026: the graphics level is very low and not approved; raise realism and the UI by several levels. Fifteen target pictures were supplied the same day for the screens, the rooms and the characters. This file is what they ask for.

**The gate.** A change to LIFE's picture or screens is merged only after real in-game frames (phone and desktop, HUD and hero in the shot) were put beside the target picture of the same kind and read as the same game. "Better than before" is not enough. A render from Blender is not proof. A technical step that does not claim to reach the target (a sharper drawing scale, a cheaper light) may go in on its own before and after frames, and says so.

1. **Style.** A stylised person in a believable world: clean, slightly simplified people; real materials, real light and real wear around them.
2. **Characters.**
   - The child's head is a little large for the body; soft cheeks, modelled ears, nose and lips, clear eyes with a direction. Hair is one sculpted mass with cut locks, dark and matt, seated on the skull with no gap.
   - Clothes are cloth: sleeves and hems with thickness, folds at the elbow, waist and knee, denim with fading, socks, laced shoes with a sole. Shirt stripes follow the body.
   - Hands have fingers and hold the thing they hold. Bodies kneel, squat, sit, lean on a counter and point. Nobody stands with stiff arms.
   - Adults differ: age, build, hair, moustache, skin, clothes.
3. **Street.**
   - Low warm sun, a blue sky, long soft shadows across the pavement and up the walls, one side of the street in shade that still shows its detail.
   - Plaster that is stained, cracked and peeling to the layer under it; wooden shutters with slats, open and closed; balconies with a slab, railings, washing and plants; pipes, air conditioners, meters, aerials, sagging cables.
   - A kerb with thickness, paving with joints and broken edges, patched asphalt. Shop fronts and kiosks full of things: papers, snacks, scarves, a man leaning on the counter. A bicycle with real spokes.
4. **Rooms and shops.**
   - Every wall does something: hanging shirts, folded piles, scarves in a row, caps, balls, framed photographs, posters, a glass case with old things.
   - Real ceilings (tracks with spots, tubes, ducts), pools of warm light, contact shadows under everything, a floor with a soft reflection. The street is alive through the window, and the sun falls in on the floor.
   - Staff behind the till and customers doing something.
5. **The stand.** Hundreds of separate people in clear sections, with different clothes and poses: arms up, scarves stretched, clapping, a drummer, large flags with cloth folds, banners on the railing, floodlights in haze. The leader stands above them with their back to us.
6. **Screens.**
   - One family of panels: deep navy, slightly see-through, rounded corners, a thin light edge. Condensed capitals in cream for titles, a plain face for the text, one accent: the club's own colour (`accentFor`; red is Hapoel's).
   - Top start: the mission card (title, one line, up to three steps with counts, a thin status row). Top end: a round map with the pause button under it. Bottom end: one pill of round buttons with icon and label; the one in use has a ring in the accent. On a desk each button carries its key; on a phone it does not.
   - This arrangement replaces the one in [life-ui-placement-r4](life-ui-placement-r4.md). The rest of that rule stands: the middle 60% is the street's, nothing covers the hero, three layouts (portrait, landscape, desk), targets of 48px with 8px between, one card queue.
   - Speech is one line low in the middle, the speaker's name first, on a dark strip. Close talks use the portrait, the accent name tag and the cream card. Story moments use cinema bars.
   - A thing that can be used says so beside itself ("Browse scarves"), never in a list elsewhere.
   - Mini-games are played in the world: an aim path on the ground, a curved power meter by the hand, the score in the card. The stand game: a share for each section above it, a beat line with the timing zone, a ring for the crowd's unity.
7. **What is not taken from the pictures.** Their unreadable or invented lettering (signs are real Hebrew or Greek), words that LIFE has not written, platform claims and counts, round balloon trees, black empty walls, film grain, and yellow or amber anywhere on a Hapoel surface (names and meters there are cream and red). Other clubs' badges appear only where the game already has them.
8. The phone frame budget stands. Detail comes from baked maps, instancing and levels of detail, not from dropping the phone back to flat.
9. **A phone's edges are smoothed and its picture stands still.** The light picture (every phone that did not ask for High, and a desktop in a real city) draws one edge pass (`rush-render/look/edges.ts`), never shed. On any touch screen the film grain does not move: at a phone's drawing scale a moving grain is a whole pixel and reads as flicker (22.12.2026). The same holds for the grain on panels, cards and the documentary prologue, on every screen; only the slow drift over graded films stays (owner, 16.12.2026).
