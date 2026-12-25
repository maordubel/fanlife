# The control file is parsed once for the whole server, and what `readState()` returns is never changed (25.12.2026)

Measured on 25.12.2026: `control.json` had grown to 1.6 MB (the clubs' findings and the log), and every `readState()` parsed it again. One render of the front page asks about thirty times (the layout, every feature switch, LIFE's door once per club), so a warm render cost 2–5 s on Cloud Run's one CPU. The old store kept a copy in memory; the move to Supabase lost it without anyone noticing, and the file grew behind it.

- `lib/master/store.ts → readState` keeps one parsed state on `globalThis` for `PAGE_READ_MS` (10 s) and joins readers who ask together. A save (`mutate`) always reads the store itself and drops the shared copy.
- The state is shared, so a reader copies before it sorts, pushes or edits. Outside production it is frozen, and a test that changes it fails.
- A memo's key holds only the fields the answer depends on (`lib/home/hub-model.ts`), never `JSON.stringify` of whole clubs: that key alone was 1.4 MB.
- A file that a public page reads and that grows with the desk's work is measured by its size and by how often one render reads it, not by whether the read is "cached".
