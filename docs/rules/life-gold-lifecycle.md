# LIFE · lifecycle, screen wake lock and durable save (GOLD P0)

`lib/life/hood/lifecycle.ts` names the state (BOOT, ACTIVE, PAUSED, OVERLAY, EXTERNAL, HIDDEN, RECOVERY). The host obeys it:

- Hidden (`visibilitychange`) or closed (`pagehide`): keys clear, a checkpoint is written, and a street he was playing opens on Pause. Coming back never runs the time he was away; blur clears keys.
- `lib/life/hood/wake.ts` keeps the screen awake only while ACTIVE, visible and the setting "Keep screen awake while playing" is on (default on). One sentinel at most, an epoch guard, release on pause/hide; the status is truthful (unsupported, unavailable, released). Never a hidden looping video; the settings note says a device may still dim or lock.
- `lib/life/hood/save.ts`: each copy is sealed with a checksum; the last good copy is kept as `<key>.prev` and read when the newest is damaged. `writeSave` answers true only after reading the copy back: never a false "saved". Plain saves from before the seal still load.
- Checkpoint cadence while playing: every 8 s (`CHECKPOINT_MS`), plus on pause, quit and hide.
