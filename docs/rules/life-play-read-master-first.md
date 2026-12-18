## LIFE: read the master script before you add play to a line or a way (18.12.2026)

A talk line or a mission way that looks like talk only in `childhood.ts`, `teen.ts` or `script/chapters.ts` often opens a mini-game somewhere else: the act registry's card and path tables (`cardActAfterSay`, `pathActAfterSay`) and the chapter's `acts` map all hang a play on a `say` key. `actAfterSay` reads the chapter's own `acts` map first, so a new entry there silently replaces a card or path act. A new `challenge/table.ts` row on a way that already opens an act replaces the act in the master script too.

On 18.12.2026 a read-only audit called f02/f03/f04/f07/f10 and five teen and child ways "talk only". Wiring them displaced the banner, the real shirt, the radio dial, chalk on the table and the coin count. Two rounds were reverted after `life-master-script` went red.

1. **The master script is the map of what plays.** Before you give a line or a way a play, find it in `docs/life/master/<club>-part-*.md`. If it already carries **Mini-game opens here** or a **Challenge**, it plays: leave it.
2. **Regenerate and read the diff.** After any change to acts or challenges, run `node --require ./scripts/master/server-only.cjs --import tsx scripts/life/master/build.ts`. A removed `Mini-game` line is a displaced act: undo it, never commit the regenerated file over it.
3. **A play way needs its words.** A `play` row in `CHALLENGES` needs `PLAY_PART` and `story.play.<mission>.<way>.clean|part` (`life-hood-play` test), as rule life-play-ways says.
