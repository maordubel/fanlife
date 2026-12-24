---
name: fanlife-human-motion
description: >
  Human character animation, locomotion, rhythm-synced state machines,
  secondary cloth/prop motion, and crowd LOD for FanLife in Three.js.
  Use whenever implementing or debugging character rigs, animations,
  mini-game actions, or supporter crowds.
---

# FanLife Human Motion (Three.js)

## Core Rules
1. **Clips over pure procedural rigs:** Never animate full bodies with sine/spring math alone. Use glTF/Mixamo/Mocap clips for locomotion and poses; use code only for cross-fades, beat sync, look-at/head-aim, and secondary motion.
2. **Real-velocity locomotion:** Drive walk/run/march blend weights and playback speed from *actual* grounded displacement after collision resolution—never from raw WASD input.
3. **Single source of truth for states:** Route all character actions through the `SupporterMotionState` enum below. Enforce minimum transition durations (`0.12s–0.25s`) to prevent snapping.
4. **Faction & palette lock:** Keep supporter kits and props consistent with the active match/scene context; never introduce unauthorized rival colors or off-palette accents on UI/props.

## State Machine (`SupporterMotionState`)
- `idle` — street/terrace idle with subtle weight shift
- `walk` / `sprint` — neighborhood & alleyway movement
- `crouch_stealth` — alleyway cover & low-profile movement
- `march_step` — beat-locked supporter march (`timeScale` tied to BPM)
- `drum_hit` / `megaphone_call` / `capo_wave` — terrace & capo actions
- `moto_ride` — lean/counter-steer + horn/throttle micro-poses
- `spray_trace` — arm IK/aim target along wall outline + can shake
- `kneel_paint` — floor banner rolling, knot tying, confetti cutting/bagging
- `kick_pen` / `throw_ball` — windup, release event, follow-through
- `shelter_care` — kneeling brush/pet/feed loops with trust-reactive head/tail cues

## AnimationMixer & Blending Conventions
- Share one normalized skeleton & `AnimationClip` bank per character archetype (kids/protagonists, adult ultras, NPCs).
- Use `THREE.AnimationUtils.subclip` for loop trims and explicit `loopOnce` / `clampWhenFinished` for one-shots (`kick_pen`, `throw_ball`).
- Sync rhythm mini-games (`march_step`, `drum_hit`, `moto_ride`) via a shared `beatPhase` clock rather than per-clip drift.
- Expose animation events (`onRelease`, `onStrike`, `onTie`) as timestamps/callbacks so gameplay hit-windows stay deterministic.

## Secondary Motion (Scarves, Flags, Bags, Hair)
- Attach handheld/worn props (`drum`, `megaphone`, `spray_can`, `roller`, `ball`, `sticker_pack`) to named bone sockets (`Socket_Hand_R`, `Socket_Hand_L`, `Socket_Back`).
- Keep scarves, flags, and sling bags on lightweight verlet/spring chains or baked wind clips—skip per-frame physics on background NPCs.

## Crowd & Terrace LOD Tiers
- **Tier 0 (Hero: Ofir, Amit, active NPC):** Full `Skeleton` + `AnimationMixer` + look-at head bone + secondary cloth.
- **Tier 1 (Midground Terrace / March Front):** `SkeletonUtils.clone` with staggered `mixer.setTime(offset)` and throttled updates when off-beat.
- **Tier 2 (Far Stands / Background Street):** `InstancedMesh` with vertex-baked clip frames / VAT or phase-offset `uBeatPhase` shaders.

## Verification Checklist
- [ ] Zero foot sliding on flat & sloped street/terrace meshes.
- [ ] Cross-fades between `march_step` and `drum_hit` keep hands/feet aligned to the beat grid.
- [ ] Kneeling/crouching states (`kneel_paint`, `crouch_stealth`) respect ground/wall clearance.
- [ ] Draw calls and mixer updates stay within frame budget with full terrace + flare/smoke particles active.
