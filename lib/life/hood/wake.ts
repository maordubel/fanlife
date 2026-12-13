/**
 * LIFE · the hood — keep the screen awake while he plays (GOLD bible §22, P0). One sentinel at most; an epoch guards
 * against a request that resolves after the wish has changed. The browser may still release it (low power, the OS):
 * the status says so truthfully. Never a looping hidden video, never a promise that the screen cannot sleep.
 */
export type WakeStatus = 'off' | 'active' | 'released' | 'unsupported' | 'unavailable'
type Sentinel = {released: boolean; release: () => Promise<void>; addEventListener: (t: 'release', f: () => void) => void}
export type WakeNav = {wakeLock?: {request: (t: 'screen') => Promise<Sentinel>}}

export function makeWake(nav: WakeNav | null, onStatus: (s: WakeStatus) => void) {
  let lock: Sentinel | null = null, epoch = 0
  async function sync(wanted: boolean): Promise<void> {
    const id = ++epoch
    if (!wanted) { const old = lock; lock = null; if (old && !old.released) await old.release().catch(() => {}); onStatus('off'); return }
    if (lock && !lock.released) return
    if (!nav?.wakeLock) { onStatus('unsupported'); return }
    try {
      const next = await nav.wakeLock.request('screen')
      if (id !== epoch) { await next.release().catch(() => {}); return }
      lock = next
      next.addEventListener('release', () => { if (lock === next) { lock = null; onStatus('released') } })
      onStatus('active')
    } catch { if (id === epoch) onStatus('unavailable') }
  }
  return {sync, held: () => !!lock && !lock.released}
}
