## life-walk-stays-a-walk · LIFE: holding the move control stays a walk; no hold-to-jog (22.12.2026)

Owner decision, 22.12.2026, answering "should holding the control switch to an easy jog after half a second, or stay a slow walk the whole time?": "להישאר בהליכה רגילה" (stay at a normal walk).

- The player's stick, held however far and however long, is his own human walk for his body (`lib/life/hood/strut.ts → strollShare`: the casual walk's own pace, about 1.1 m/s for a man, 0.7 for a boy of seven). The 0.45 s hold that rolled him up into an easy jog is gone (`STRUT` holds only `stroll` and `cruise`).
- The explicit sprint control is unchanged: it passes whole while his legs can sprint; held with the legs gone it is the easy jog (`cruise`); letting go of it is the walk again at once.
- The walk is not shortened to save time. A crossing takes what a human walk takes; rule life-pace-chain cuts walks by cutting the walk out of the route, never by speeding the walk up.
- Held by `tests/life-hero-walk.test.ts` (the stick held 3 s and a minute at ages 7, 15 and 30 stays at walking speed and in the walk clip).

*Why:* the owner asked for a human, slow, confident walk (21.12.2026); an automatic jog after half a second undid it on every long way.
