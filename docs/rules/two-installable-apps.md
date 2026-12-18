# Two installable apps: FAN LIFE and LIFE

Owner, 17.12.2026: "a smart PWA, one for FAN LIFE and a separate one for LIFE, with simple, convenient install buttons".

- FAN LIFE: `app/manifest.ts`, id and scope `/`, maskable roundel, shortcuts to Clubs, Our games, Market. A club page keeps its own club app (its own manifest).
- LIFE: `app/life/manifest.webmanifest`, id and scope `/life`, its own icon, full screen. The game is reached inside that scope at `/life/<club>` (a rewrite of `/clubs/<club>/life`); `/life` opens the house club. The LIFE page links LIFE's manifest, so installing there installs LIFE. The lock (rule life-closed) is unchanged.
- One install component, `components/pwa/Install.tsx`: the browser's own prompt where it exists (Chromium), the two Share-sheet steps on iOS, nothing once installed or running as the app. FAN LIFE has the button in the footer and a banner from the second visit, quiet for 14 days after "Not now". LIFE has the button on its title screen.
- Icons are cut from the owner's marks by `scripts/brand/pwa-icons.py`; a maskable icon keeps the mark inside the safe circle.
