/** LIFE · the film kit: who and what is written out for each shot. Kits are the archive's own, by id. */
const HERO = {1994: {cast: 'teen', height: 1.68, look: 'look-hta-pogi-15', kit: 'hta-fka-24625'}, 2010: {cast: 'father', height: 1.78, look: 'look-hta-pogi-adult', kit: 'kit-kit-2009-10-home'}, 2026: {cast: 'father', height: 1.78, look: 'look-hta-pogi-adult', kit: 'hta-fka-496705'}}
const DAD = {cast: 'father', height: 1.76, look: 'look-hta-kobi', scarf: true}
/** an open, happy face: the brows up, the eyes open, the mouth of a shout */
const SHOUT = {browDown: 0, browInnerUp: .75, browOuterUp: .45, eyeSquint: .12, cheekSquint: .5, mouthSmile: .85, jawOpen: .5}, SMILE = {browDown: 0, browInnerUp: .5, browOuterUp: .2, eyeSquint: .25, cheekSquint: .5, mouthSmile: .8}
const joy = {celebrate: true, joy: 1, mood: 'laugh'}, sing = {mood: 'proud', talk: true, speak: 0.9}
const RED = {90: ['kit-kit-1993-94-home', 'hta-fka-70780', 'kit-kit-1992-93-home', 'hta-fka-24625'], 0: ['cof-k-06', 'hta-fka-24607', 'cof-k-04', 'kit-kit-2009-10-home', 'cof-k-01', 'cof-k-03'], 20: ['hta-fka-496705', 'cof-k-31', 'hta-fka-274751', 'photo-k-05', 'cof-k-28-v2', 'photo-k-02']}
/** sixteen supporters of a decade, each with his own body, shirt and way of celebrating */
function crowd(era, reds = RED[era], tops = ['#c8102e', '#8f0f22', '#f2efe8', '#2a2c33']) {
  const d = era === 90 ? '80s' : era === 0 ? '00s' : '20s', out = []
  const bodies = [['father', 1.8, `look-fan-man-${d}`], ['teen', 1.66, `look-fan-teen-${d}`], ['father', 1.74, `look-fan-older-${d}`], ['father_heavy', 1.79, null], ['mother', 1.66, null], ['father', 1.76, `look-father-${era === 90 ? '90s' : era === 0 ? '00s' : '20s'}`], ['girl', 1.5, null], ['teen', 1.7, `look-fan-teen-${d}`]]
  const poses = [joy, {scarfUp: true, mood: 'laugh', talk: true, speak: .8}, {wave: true, mood: 'laugh'}, {gesture: 'cheer', mood: 'laugh', talk: true, speak: 1}]
  for (let i = 0; i < 16; i++) { const [cast, height, look] = bodies[i % 8]; out.push({name: `c${i}`, cast, height: height * (1 + (i % 5 - 2) * .012), look: look ?? undefined, kit: i % 3 === 2 ? undefined : reds[i % reds.length], top: tops[i % 4], scarf: i % 4 !== 3, rank: 1, phase: i * .137 % 1, pose: poses[(i * 3 + (i >> 2)) % 4]}) }
  return out
}
const KID = {cast: 'boy', height: 1.16, child: true, look: 'look-hta-pogi-6', scarf: true, on: 'hero', sit: [0, -.37, -.07], face: SHOUT, sway: .1, aim: {thigh_l: [.36, -.3, .9], thigh_r: [-.36, -.3, .9], calf_l: [-.08, -1, .1], calf_r: [.08, -1, .1], upperarm_l: [.8, .75, .12], upperarm_r: [-.8, .75, .12], lowerarm_l: [.22, 1, .05], lowerarm_r: [-.22, 1, .05]}, pose: {ride: true, mood: 'laugh', joy: 1, talk: true, speak: .9}}
const PAO = 'panathinaikos', GREENS = ['#0b7a3b', '#0a4f30', '#f2efe8', '#24282a'], GREEN = {80: ['fka-k-140742', 'fka-k-140757', 'fka-k-140741', 'fka-k-459863'], 20: ['fka-k-495731', 'cof-k-56', 'cof-k-53', 'cof-k-47', 'cof-k-40', 'fka-k-495732']}
const PHERO = {cast: 'father', height: 1.78, look: 'look-hta-pogi-adult'}, PAD = {cast: 'father', height: 1.76, look: 'look-hta-kobi', scarf: true}
export const SCENES = {
  crowd90: {frames: 60, year: 1994, people: crowd(90)}, crowd00: {frames: 60, year: 2010, people: crowd(0)}, crowd20: {frames: 60, year: 2026, people: crowd(20)},
  h1994: {frames: 111, year: 1994, people: [{name: 'hero', ...HERO[1994], at: [.33, 0, 0], turn: -.14, pose: [{t: -9, p: {mood: 'worried'}}, {t: .5, p: joy}]}, {name: 'dad', ...DAD, at: [-.4, 0, -.05], turn: .16, phase: .3, pose: [{t: -9, p: {mood: 'worried'}}, {t: .35, p: joy}]}]},
  h2010: {frames: 141, year: 2010, people: [{name: 'hero', ...HERO[2010], at: [.4, 0, 0], turn: -.14, pose: [{t: -9, p: {mood: 'worried'}}, {t: .35, p: joy}, {t: 2.6, p: {mood: 'smile', lookY: 0}}]}, {name: 'dad', ...DAD, grey: true, height: 1.73, at: [-.44, 0, -.04], turn: .16, phase: .3, pose: [{t: -9, p: {mood: 'warm'}}, {t: .5, p: {gesture: 'cheer', mood: 'laugh'}}, {t: 2.4, p: {mood: 'proud'}}]}]},
  s2026: {frames: 81, year: 2026, people: [{name: 'solo', ...HERO[2026], at: [0, 0, 0], pose: [{t: -9, p: {mood: 'proud'}}, {t: .25, p: joy}]}]},
  h2026: {frames: 126, year: 2026, people: [{name: 'hero', ...HERO[2026], at: [0, 0, 0], face: SMILE, pose: {gesture: 'carryKid', mood: 'smile'}}, {name: 'kid', ...KID, kit: 'hta-fka-496705'}]},
  run: {frames: 90, year: 2000, people: [{name: 'hero', ...HERO[2010], kit: 'hta-fka-24616', at: [.25, 0, 0], pose: {speed: 5.2, effort: .7, mood: 'worried', carry: true}}, {name: 'mate', cast: 'father', height: 1.8, look: 'look-fan-man-00s', kit: 'kit-kit-1999-00-home', scarf: true, at: [-.75, 0, -1], phase: .4, pose: {speed: 5.2, effort: .8, mood: 'laugh'}}]},
  // Panathinaikos (13.1.2027): the measured Leoforos, its own shirts, and the two of them on the steps in the two finals and now
  leo: {club: PAO, set: 'leoforos', setYear: 2026}, leoold: {club: PAO, set: 'leoforos', setYear: 1984},
  pcrowd: {club: PAO, frames: 60, year: 2026, people: crowd(20, GREEN[20], GREENS)}, pcrowd80: {club: PAO, frames: 60, year: 1986, people: crowd(90, GREEN[80], GREENS)},
  p1986: {club: PAO, frames: 111, year: 1986, people: [{name: 'hero', cast: 'boy', child: true, height: 1.26, look: 'look-hta-pogi-6', kit: 'fka-k-459863', scarf: true, at: [.34, 0, .02], turn: -.14, pose: [{t: -9, p: {mood: 'worried'}}, {t: .5, p: joy}]}, {name: 'dad', ...PAD, at: [-.36, 0, -.05], turn: .16, phase: .3, pose: [{t: -9, p: {mood: 'warm'}}, {t: .35, p: joy}]}]},
  p2014: {club: PAO, frames: 111, year: 2014, people: [{name: 'hero', ...PHERO, kit: 'fka-k-22943', at: [.4, 0, 0], turn: -.14, pose: [{t: -9, p: {mood: 'worried'}}, {t: .4, p: joy}]}, {name: 'dad', ...PAD, grey: true, height: 1.73, at: [-.44, 0, -.04], turn: .16, phase: .3, pose: [{t: -9, p: {mood: 'warm'}}, {t: .5, p: {gesture: 'cheer', mood: 'laugh'}}]}]},
  p2022: {club: PAO, frames: 111, year: 2022, people: [{name: 'solo', ...PHERO, kit: 'cof-k-47', scarf: true, at: [0, 0, 0], pose: [{t: -9, p: {mood: 'proud'}}, {t: .3, p: joy}]}]},
  p2027: {club: PAO, frames: 126, year: 2026, people: [{name: 'hero', ...PHERO, kit: 'fka-k-495731', at: [0, 0, 0], face: SMILE, pose: {gesture: 'carryKid', mood: 'smile'}}, {name: 'kid', ...KID, kit: 'fka-k-140742'}]},
  hall: {set: 'hall', setYear: 2004}, old1994: {set: 'bloomfield-old', setYear: 1994}, old2010: {set: 'bloomfield-old', setYear: 2010},
}
