/** LIFE · the game — the icons, drawn inline (no icon library). All 24×24, stroke or fill from currentColor. */
import type {ReactNode} from 'react'

export type IconName = 'talk' | 'sprint' | 'pause' | 'bag' | 'map' | 'pin' | 'walk' | 'coin' | 'eye' | 'close' | 'check' | 'chevron' | 'scarf' | 'ticket' | 'pass' | 'battery' | 'back' | 'lock' | 'album' | 'shirt' | 'note' | 'people' | 'heart' | 'bike' | 'play' | 'cog' | 'help' | 'photo' | 'captions' | 'cart' | 'trophy' | 'leave' | 'touch' | 'sound' | 'access' | 'sun'

const S = {fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round'} as const
const PATH: Record<IconName, ReactNode> = {
  touch: <g {...S}><path d="M9 12.5V5.6a1.6 1.6 0 0 1 3.2 0V11l5 1.1a2 2 0 0 1 1.6 2.2l-.6 4.2a2.5 2.5 0 0 1-2.5 2.2h-3.4a3 3 0 0 1-2.3-1.1L5.6 14.900a1.5 1.5 0 0 1 2.2-2L9 14" /></g>,
  sound: <path {...S} d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.500a8 8 0 0 1 0 11" />,
  access: <g {...S}><circle cx="12" cy="4.6" r="1.8" /><path d="M5 8.500l7 1.5 7-1.500M12 10v4M12 14l-3 7M12 14l3 7" /></g>,
  sun: <g {...S}><rect x="6.5" y="2.5" width="11" height="19" rx="2.2" /><circle cx="12" cy="11.5" r="2" /><path d="M12 7.200v.4M12 15.400v.4M7.9 11.500h.4M15.7 11.500h.4" /></g>,
  talk: <path {...S} d="M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />,
  bike: <g {...S}><circle cx="5.5" cy="16.5" r="3.5" /><circle cx="18.5" cy="16.5" r="3.5" /><path d="M5.5 16.5L9 9h6l3.5 7.5M9 9l3 7.5 3-7.5M8 6h3" /></g>,
  walk: <g {...S}><circle cx="13" cy="4.4" r="1.8" /><path d="M12.5 8.5l-1 6 3 3 1 4.5M11.5 14.5L9.5 18 7.5 22M12.5 8.5L9 10.5 8 14M12.5 8.5l2.5 3.2 2.8 1" /></g>,
  sprint: <g {...S}><circle cx="14.5" cy="4.5" r="1.8" /><path d="M7 21l3-6 3 1.5 1.5-4-3-2-3 2.5M13 9l3.5 2.5 3-1M10.5 15.5L9 21" /></g>,
  pause: <g fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2" /><rect x="14" y="5" width="4" height="14" rx="1.2" /></g>,
  bag: <g {...S}><path d="M6 8h12l1.2 12H4.8L6 8z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></g>,
  map: <g {...S}><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" /><path d="M9 4v14M15 6v14" /></g>,
  people: <g {...S}><circle cx="9" cy="8" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><circle cx="16.5" cy="9" r="2.4" /><path d="M15 14.2a4.6 4.6 0 0 1 5.5 4.8" /></g>,
  heart: <path {...S} d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z" />,
  album: <g {...S}><rect x="4.5" y="3.5" width="15" height="17" rx="2" /><path d="M9 3.5v17" /><rect x="11.5" y="7" width="5" height="6" rx=".8" /></g>,
  shirt: <path {...S} d="M9 4l-6 3 2 5 2.5-1V20h9v-9L19 12l2-5-6-3a3 3 0 0 1-6 0z" />,
  note: <g {...S}><path d="M6 3.5h12a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6" /><path d="M6 3.5v17M3.8 7.5h4M3.8 12h4M3.8 16.5h4M11 8.5h5M11 12.5h5" /></g>,
  pin: <g {...S}><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15 12 21 12 21z" /><circle cx="12" cy="10" r="2.4" /></g>,
  coin: <g {...S}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5v9M9.5 9.5h4a1.6 1.6 0 0 1 0 3h-3a1.6 1.6 0 0 0 0 3h4" /></g>,
  eye: <g {...S}><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="2.8" /></g>,
  close: <path {...S} d="M6 6l12 12M18 6L6 18" />,
  check: <path {...S} strokeWidth={2.6} d="M5 12.5l4.5 4.5L19 7.5" />,
  chevron: <path {...S} d="M9 5l7 7-7 7" />,
  back: <path {...S} d="M15 5l-7 7 7 7" />,
  lock: <g {...S}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></g>,
  scarf: <g {...S}><path d="M5 6c3-2 11-2 14 0v3c-3 2-11 2-14 0V6z" /><path d="M9 10.5V20l3-1.5 3 1.5v-9.5" /><path d="M9 14h6M9 17h6" /></g>,
  ticket: <g {...S}><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4V7z" /><path d="M15 7v10" strokeDasharray="2 2.4" /></g>,
  pass: <g {...S}><rect x="5" y="3" width="14" height="18" rx="2.2" /><circle cx="12" cy="10" r="2.6" /><path d="M8.5 16.5h7M10 3v2h4V3" /></g>,
  battery: <g {...S}><rect x="3" y="8" width="16" height="9" rx="2" /><path d="M21 11v3M8 12.5h5M10.5 10v5" /></g>,
  play: <path fill="currentColor" d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z" />,
  cog: <g {...S}><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4L5.3 5.3" /><circle cx="12" cy="12" r="6.5" /></g>,
  help: <g {...S}><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6" /><circle cx="12" cy="17" r=".6" fill="currentColor" /></g>,
  photo: <g {...S}><path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13" r="3.4" /></g>,
  captions: <g {...S}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M10.5 10.2a2.2 2.2 0 1 0 0 3.6M17 10.2a2.2 2.2 0 1 0 0 3.6" /></g>,
  cart: <g {...S}><path d="M3 4h2.5l2.2 10.5h10.6L20.5 7H6.4" /><circle cx="9" cy="19" r="1.5" /><circle cx="17" cy="19" r="1.5" /></g>,
  trophy: <g {...S}><path d="M7 4h10v5a5 5 0 0 1-10 0V4z" /><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8" /></g>,
  leave: <g {...S}><path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5" /><path d="M14 8l4 4-4 4M18 12H9" /></g>,
}

export function Icon({n, label}: {n: IconName; label?: string}) {
  return <svg viewBox="0 0 24 24" data-arrow={n === 'chevron' || n === 'back' ? '' : undefined} aria-hidden={label ? undefined : true} role={label ? 'img' : undefined} aria-label={label} focusable="false">{PATH[n]}</svg>
}
