/**
 * LIFE · the map's own drawing for each place (owner, 19.12.2026: "give the important points their own graphics"):
 * a small inked picture in the signpost's disc instead of a letter, so the home, the kiosk, the ground and the café are
 * told apart at a glance and from far out. One stroke weight, currentColor, a 24-unit box; no words.
 */
import type {ReactElement} from 'react'

const G: Record<string, ReactElement> = {
  home: <><path d="M4 11 12 4l8 7" /><path d="M6 10v9h12v-9" /><path d="M10 19v-5h4v5" /></>,
  adult_home: <><path d="M4 11 12 4l8 7" /><path d="M6 10v9h12v-9" /><path d="M10 19v-5h4v5" /><path d="M15 6V4h2v4" /></>,
  tattoo: <><path d="M20 4 9 15l-3 5 5-3L22 6z" /><path d="M14 6l4 4M4 22l2-2" /></>,
  flat_cheap: <><rect x="6" y="4" width="12" height="16" rx="1" /><path d="M9 8h2M13 8h2M9 12h2M13 12h2M11 20v-3h2v3" /></>,
  flat_average: <><rect x="5" y="3" width="14" height="17" rx="1" /><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2" /></>,
  flat_luxury: <><rect x="7" y="2" width="10" height="18" rx="1" /><path d="M4 20h16M10 6h4M10 10h4M10 14h4" /></>,
  kiosk: <><path d="M4 9h16l-1.5-4h-13z" /><path d="M5 9v10h14V9" /><path d="M8 13h8" /></>,
  corner: <><path d="M12 3v18" /><path d="M12 5h7l-2 2.5 2 2.5h-7" /><path d="M8 21h8" /></>,
  school: <><path d="M3 9 12 5l9 4-9 4z" /><path d="M7 11v5c0 1.5 2.5 3 5 3s5-1.5 5-3v-5" /></>,
  pitch: <><rect x="3" y="6" width="18" height="12" rx="1" /><path d="M12 6v12" /><circle cx="12" cy="12" r="2.5" /></>,
  ground: <><ellipse cx="12" cy="12" rx="9" ry="6" /><ellipse cx="12" cy="12" rx="5" ry="3" /><path d="M4 7V4M20 7V4" /></>,
  hall: <><path d="M3 10h18" /><path d="M5 10v8M9 10v8M15 10v8M19 10v8" /><path d="M3 18h18M12 4l8 5H4z" /></>,
  'club-store': <><path d="M8 4 4 7l2 3 2-1v10h8V9l2 1 2-3-4-3c-.5 1.5-2 2.5-4 2.5S8.5 5.5 8 4z" /></>,
  'fanlife-store': <><path d="M8 4 4 7l2 3 2-1v10h8V9l2 1 2-3-4-3c-.5 1.5-2 2.5-4 2.5S8.5 5.5 8 4z" /><path d="M10 13l2 2 2-2" /></>,
  cafe: <><path d="M5 9h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" /><path d="M16 10h1.5a2 2 0 0 1 0 4H16" /><path d="M8 3c0 2 2 2 2 4M12 3c0 2 2 2 2 4" /></>,
  workshop: <><path d="M14 4a4 4 0 0 0-4 5L4 15l3 3 6-6a4 4 0 0 0 5-4l-2.5 1L14 7z" /></>,
  ticket: <><path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z" /><path d="M14 7v10" strokeDasharray="1.5 2" /></>,
  office: <><rect x="4" y="8" width="16" height="11" rx="1.5" /><path d="M9 8V5h6v3M4 13h16" /></>,
  media: <><rect x="3" y="7" width="13" height="10" rx="1.5" /><path d="M16 11l5-3v8l-5-3" /></>,
  station: <><rect x="5" y="4" width="14" height="13" rx="3" /><path d="M5 11h14M8 20l2-3M16 20l-2-3" /><circle cx="9" cy="14" r=".8" /><circle cx="15" cy="14" r=".8" /></>,
  business: <><path d="M4 19V9l5 3V9l5 3V5h6v14z" /></>,
  training: <><path d="M6 20 10 4M14 4l4 16" /><path d="M7.5 14h9M9 9h6" /></>,
  park: <><circle cx="12" cy="9" r="5" /><path d="M12 14v6M8 20h8" /></>,
  'bus-0': <><rect x="5" y="4" width="14" height="14" rx="2.5" /><path d="M5 11h14M8 21v-3M16 21v-3" /></>,
  'bus-1': <><rect x="5" y="4" width="14" height="14" rx="2.5" /><path d="M5 11h14M8 21v-3M16 21v-3" /></>,
  phone: <><rect x="7" y="3" width="10" height="18" rx="1.5" /><path d="M10 7h4M10 17h4" /></>,
}

/** the place's own little picture; a place it does not know is a dot */
export function MapGlyph({id, size = 22}: {id: string; size?: number}) {
  const g = G[id] ?? G[id.replace(/-/g, '_')] ?? <circle cx="12" cy="12" r="3" />
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{g}</svg>
  )
}
export const hasGlyph = (id: string) => id in G || id.replace(/-/g, '_') in G
