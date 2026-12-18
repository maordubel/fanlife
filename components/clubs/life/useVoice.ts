'use client'
/** LIFE · the hood — the voice player (lib/life/hood/voice.ts): recorded file first, device speech second, one at a time. */
import {useCallback, useEffect, useRef} from 'react'
import {speakable, VOICES, voiceUrl, type Who} from '@/lib/life/hood/voice'

let manifest: Set<string> | null = null, loading: Promise<void> | null = null
const loadManifest = () => loading ??= fetch('/life/voice/voice-manifest.json').then(r => (r.ok ? r.json() : [])).then((a: string[]) => { manifest = new Set(a) }, () => { manifest = new Set() })

export function useVoice(on: boolean, onSpeaking?: (speaking: boolean) => void) {
  const audio = useRef<HTMLAudioElement | null>(null), live = useRef(on); live.current = on
  useEffect(() => { void loadManifest() }, [])
  const stop = useCallback(() => {
    try { audio.current?.pause() } catch { /* nothing playing */ }
    audio.current = null
    try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel() } catch { /* no speech here */ }
    onSpeaking?.(false)
  }, [onSpeaking])
  useEffect(() => () => stop(), [stop])
  const say = useCallback((who: Who, key: string, text: string) => {
    stop(); if (!live.current) return
    const id = `${who}/${key}`
    if (manifest?.has(id)) {
      const a = new Audio(voiceUrl(who, key)); a.volume = 0.95; audio.current = a; onSpeaking?.(true)
      a.onended = () => { if (audio.current === a) { audio.current = null; onSpeaking?.(false) } }
      void a.play().catch(() => { onSpeaking?.(false) })
      return
    }
    try {
      if (typeof speechSynthesis === 'undefined') return
      const u = new SpeechSynthesisUtterance(speakable(text)), v = VOICES[who], list = speechSynthesis.getVoices().filter(x => x.lang.startsWith('en'))
      const pick = list.find(x => (v.female ? /female|woman|samantha|karen|victoria|moira|tessa|fiona|serena|zira|susan|hazel/i : /male|daniel|alex|fred|oliver|arthur|george|david|mark|rishi/i).test(x.name)) ?? list[0]
      if (pick) u.voice = pick
      u.pitch = v.pitch; u.rate = v.rate; u.volume = 0.95
      u.onend = () => onSpeaking?.(false); onSpeaking?.(true)
      speechSynthesis.speak(u)
    } catch { /* the line stays on the glass */ }
  }, [stop, onSpeaking])
  return {say, stop}
}
