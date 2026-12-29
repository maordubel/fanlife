/** every take an act is played in, and whether a boy or a grown body plays it: the ages of the story (`docs/life/mini-games-design.md`) */
export const TAKES: Readonly<Record<string, readonly {v?: string; kid: boolean}[]>> = {
  'ball-back': [{kid: true}, {v: 'pitch', kid: false}, {v: 'gate', kid: true}], 'one-taxi': [{kid: false}, {v: 'pool', kid: false}], 'terrace-echo': [{kid: true}, {v: 'lead', kid: false}],
  'convoy-ride': [{kid: false}, {v: 'market', kid: false}], 'straight-face': [{kid: false}, {v: 'awake', kid: false}, {v: 'bus', kid: false}, {v: 'bluff', kid: false}],
  'run-for-it': ['yards', 'their-street', 'catch', 'market', 'bait', 'crowd', 'sound', 'retell'].map(v => ({v, kid: false})), 'dads-hand': [{kid: true}, {v: 'old', kid: false}],
  'hold-tongue': [{kid: true}, {v: 'board', kid: true}, {v: 'dad', kid: true}, {v: 'ofir', kid: true}, {v: 'scarf', kid: true}], 'eye-level': [{kid: false}, {v: 'third', kid: false}],
  'march-walk': [{kid: false}, {v: 'dad', kid: true}, {v: 'fire', kid: false}], 'three-windows': [{kid: false}, {v: 'four', kid: false}, {v: 'night', kid: false}, {v: 'week', kid: false}, {v: 'row', kid: false}],
  'last-bus': [{kid: false}, {v: 'leave', kid: false}, {v: 'street', kid: true}], 'shelter-shift': [{kid: false}, {v: 'first', kid: false}, {v: 'max', kid: false}], 'stall-shift': [{kid: false}, {v: 'cup', kid: false}, {v: 'kiosk', kid: false}],
  'swap-wall': [{kid: true}, {v: 'cafe', kid: false}], 'through-crowd': [{kid: true}, {v: 'rows', kid: true}, {v: 'against', kid: false}], 'turn-and-take': [{kid: false}, {v: 'up', kid: false}, {v: 'leak', kid: false}],
  'two-minutes': [{kid: false}, {v: 'quiet', kid: false}, {v: 'line', kid: false}], 'roof-run': [{kid: true}], 'first-touch': [{kid: true}, {kid: false}], 'street-football': [{kid: true}, {kid: false}], 'penalty-wall': [{kid: true}, {kid: false}],
  'four-journeys': [{kid: true}, {kid: false}], 'first-voice': [{kid: true}], 'longer-than-you': [{kid: true}], 'over-the-hats': [{kid: true}], 'before-the-street': [{kid: true}], 'no-radio-today': [{kid: true}, {kid: true, v: 'his'}], 'half-the-yard': [{kid: true}, {kid: true, v: 'under'}], 'till-the-glass': [{kid: true}], 'one-ear': [{kid: false}, {kid: false, v: 'side'}], 'shirt-rescue': [{kid: true}, {kid: false}], 'tile-flick': [{kid: true}, {kid: false}],
}
