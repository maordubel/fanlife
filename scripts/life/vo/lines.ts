/**
 * LIFE · CINEMA — every line the narrator and the documentary can say, per club, as the game will show it (the same
 * names, the same words): the list the voice build makes files for. Writes scripts/life/vo/lines.json:
 * [{id, role, voice, speed, text}], one row per distinct (role, text). Run: node --import tsx scripts/life/vo/lines.ts
 */
import {writeFileSync} from 'node:fs'
import {LIFE_MISSIONS} from '../../../lib/life/hood/story/stages'
import {storyWord} from '../../../lib/life/hood/story/words'
import {hoodWord} from '../../../lib/life/hood/words'
import {castName} from '../../../lib/life/hood/cast'
import {missionVoiceLines, VOICE_OF, VOICE_SPEED, voiceId, voiceable, type VoiceRole} from '../../../lib/life/hood/cinema'
import {TRACKS} from '../../../lib/life/hood/story/tracks'
import {gatedKey} from '../../../lib/life/hood/story/tracks/scenes'
import {gateNumber} from '../../../lib/life/hood/cinema/gate'

const CLUBS = TRACKS.map(t => t.club)
const rows = new Map<string, {id: string; role: VoiceRole; voice: string; speed: number; text: string}>()
const add = (role: VoiceRole, text: string) => { if (!voiceable(text)) return; const id = voiceId(role, text); if (!rows.has(id)) rows.set(id, {id, role, voice: VOICE_OF[role], speed: VOICE_SPEED[role], text}) }
const own = (club: string, who: 'mate' | 'kiosk' | 'neighbour' | 'ilan') => castName(club, who, null, hoodWord) ?? hoodWord(`hood.who.${who === 'ilan' ? 'neighbour' : who}`).toLowerCase()

for (const club of CLUBS) {
  for (const nb of ['neighbour', 'ilan'] as const) {
    // as HoodHost gives them: the club's own elder for THE WORKER's Efi, and the ultras' gate from the club's gate table
    const ultras = gateNumber(club, 'friends-side') ?? ''
    const vars = {mate: own(club, 'mate'), kiosk: own(club, 'kiosk'), neighbour: own(club, nb), efi: castName(club, 'efi', null, hoodWord) ?? hoodWord('hood.who.elder').toLowerCase(), ultras, name: ''}
    const word = (k: string) => storyWord(gatedKey(k, ultras), vars)
    for (const m of LIFE_MISSIONS) for (const l of missionVoiceLines(m.id, word)) add(l.role, l.text)
  }
}
// the acts of the life and the documentary (the same for every club)
for (const st of ['child', 'teen', 'young', 'adult']) add('hero', hoodWord(`cinema.stage.${st}.vo`))
add('hero', hoodWord('cinema.flash.vo')); add('hero', hoodWord('cinema.flash.back'))
const N: Record<string, number> = {dad: 5, mum: 3, mate: 4, kiosk: 4, neighbour: 4, elder: 2}
for (const [who, n] of Object.entries(N)) for (let i = 0; i < n; i++) add(who as VoiceRole, hoodWord(`cinema.head.${who}.${i}`))
for (let i = 0; i < 4; i++) for (const who of ['dad', 'mate', 'kiosk', 'neighbour', 'mum', 'elder'] as VoiceRole[]) add(who, hoodWord(`cinema.loss.${i}`))
const out = [...rows.values()]
writeFileSync(new URL('./lines.json', import.meta.url), JSON.stringify(out))
console.log(out.length, 'lines', out.reduce((s, r) => s + r.text.split(' ').length, 0), 'words')
