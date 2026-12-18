# LIFE · the walk is smooth: no compile, no readback, no judder (owner, 16.12.2026)

The owner: "speed, the picture flowing while he walks, the walk itself, no catching while walking: smooth, smooth, smooth."

Measured on Hapoel at phone quality, 17:50, walking with a turn:
- Before:
  - a third of the walk's CPU was shader compiling (`getProgramInfoLog`, `shaderSource`, `replaceLightNums`);
  - the program count rose from about 200 to 408 during the walk;
  - the longest frame gap was 4.1 s in software GL;
  - 8% of the CPU was reading the picture back for the HUD's glass.
- After:
  - no compile while walking (programs 202 → 202);
  - no readback cost;
  - the longest gap was 0.77 s in software GL. Milliseconds are not a phone's; the counts are exact.

Lines that hold:
- **The light count never changes** (`rush-render/lightKeeper.ts`). In three.js the number of lights is part of every program, so hiding a lamp, a flat's lights or a flare with `visible`, or hiding its room's group, recompiled every lit material in the middle of the walk. Every point and spot light now stands at the scene's root. Its `visible` is a switch on its brightness, and a light whose old room is hidden is dark. Never add a light that comes and goes by `visible` or by being added and removed: keep it and set its brightness.
- **Shader logs are not read in play** (`renderer.debug.checkShaderErrors` is off in production). Reading them waits for each compile to finish.
- **The picture is read back rarely.** The HUD glass's brightness probe (`glassProbe.ts`) reads one corner every 40 frames and keeps the brightest of the last three. Before, it read three corners every 12 frames, and each read stalls the GPU's pipeline.
- **The picture is drawn between two street steps** (`HoodHost`, `prevSim`). The street steps at 60 Hz and the screen draws at its own rate, so the drawn position, heading and street clock are interpolated by the leftover step. A jump of over 2 m (getting out of the car, a door, the QA stand) is drawn as a jump.
- Not verified: frame rate on a real phone. The cloud browser draws in software.
