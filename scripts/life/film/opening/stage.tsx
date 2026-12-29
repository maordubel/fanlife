/** LIFE · the set the opening film is filmed on: one frame of `rush-render/birth.ts` at the second it is asked for, with the film's own light on it and no word. Opened by `render.mjs` only. */
import * as THREE from 'three'
import {flushSync} from 'react-dom'
import {createRoot} from 'react-dom/client'
import {BirthGrade} from '@/components/clubs/life/hood/BirthGlass'
import {createBirth} from '@/lib/life/rush-render/birth'
import type {BirthFacts} from '@/lib/life/hood/birthFilm'
import clubs from './clubs.json'

const q = new URLSearchParams(location.search), club = q.get('club')! as keyof typeof clubs, dpr = Number(q.get('dpr') ?? 1)
const facts = {club, ...clubs[club], place: '', dad: '', mum: '', hero: ''} as BirthFacts
const r = new THREE.WebGLRenderer({canvas: document.querySelector('canvas')!, antialias: true, preserveDrawingBuffer: true})
r.setPixelRatio(dpr); r.setSize(innerWidth, innerHeight, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap
const film = createBirth({facts}), glass = createRoot(document.getElementById('glass')!); let last = 0
Object.assign(window, {__draw: (t: number) => { film.frame(t, Math.max(0, Math.min(0.1, t - last)), innerWidth / innerHeight); last = t; r.toneMappingExposure = film.exposure(); r.render(film.scene, film.cam); flushSync(() => glass.render(<BirthGrade t={t} />)) }})
void film.whole.then(() => Object.assign(window, {__ready: true}))
