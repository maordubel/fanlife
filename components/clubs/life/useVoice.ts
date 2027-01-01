'use client'
/** LIFE · the hood — the voice player (lib/life/hood/voice.ts): recorded file first, device speech second, one at a time
 *  through the one voice pipeline (voicePipe.ts), on the voice bus, the music ducking under it. */
import {useCallback, useEffect, useRef} from 'react'
import {speakable, VOICES, voiceUrl, type Who} from '@/lib/life/hood/voice'
import {VOICE_LEVEL} from '@/lib/life/hood/soundMix'
import {voicePlay, voiceStop} from './voicePipe'

let manifest: Set<string> | null = null, loading: Promise<void> | null = null
const loadManifest = () => loading ??= fetch('/life/voice/voice-manifest.json').then(r => (r.ok ? r.json() : [])).then((a: string[]) => { manifest = new Set(a) }, () => { manifest = new Set() })

export function useVoice(on: boolean, onSpeaking?: (speaking: boolean) => void) {
  const live = useRef(on); live.current = on
  useEffect(() => { void loadManifest() }, [])
  const stop = useCallback(() => { voiceStop('narrator'); onSpeaking?.(false) }, [onSpeaking])
  useEffect(() => () => stop(), [stop])
  const say = useCallback((who: Who, key: string, text: string) => {
    if (!live.current) { stop(); return }
    const id = `${who}/${key}`
    const speech = () => {
      if (typeof speechSynthesis === 'undefined') return null
      const u = new SpeechSynthesisUtterance(speakable(text)), v = VOICES[who], list = speechSynthesis.getVoices().filter(x => x.lang.startsWith('en'))
      const pick = list.find(x => (v.female ? /female|woman|samantha|karen|victoria|moira|tessa|fiona|serena|zira|susan|hazel/i : /male|daniel|alex|fred|oliver|arthur|george|david|mark|rishi/i).test(x.name)) ?? list[0]
      if (pick) u.voice = pick
      u.pitch = v.pitch; u.rate = v.rate; u.volume = VOICE_LEVEL
      return u
    }
    // the line stays on the glass whatever the pipeline decides
    voicePlay({id, kind: 'narrator', url: manifest?.has(id) ? voiceUrl(who, key) : null, speech, volume: 0.95, onStart: () => onSpeaking?.(true), onEnd: () => onSpeaking?.(false)})
  }, [stop, onSpeaking])
  return {say, stop}
}
