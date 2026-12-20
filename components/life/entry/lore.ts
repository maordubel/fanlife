'use client'
import {useEffect, useState} from 'react'

/** the line under a loading bar (owner, 19.12.2026: "lines that put the player in the story while it loads"): one of LORE_N, turning */
export const LORE_N = 12
export function useLore(stop = false, ms = 3600): number {
  const [n, setN] = useState(1)
  useEffect(() => { setN(1 + Math.floor(Math.random() * LORE_N)) }, [])
  useEffect(() => { if (stop) return; const t = window.setInterval(() => setN(v => (v % LORE_N) + 1), ms); return () => window.clearInterval(t) }, [stop, ms])
  return n
}
