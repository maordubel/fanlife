/**
 * LIFE · the hood — the things made of paper: the ticket and its stub, the programme, the photo, post, notes, the album, print.
 * A ticket carries no price, seat, gate or date of its own: where a number stood there is a number's shape, and the archive's
 * date and result only when the caller hands the row over. THE WORKER's drawn ticket (a red band, a perforation) is the seed.
 */
import {tearOf} from '@/lib/life/hood/keepArt'
import {Creases, Fan, Fold, Grain, Hand, K, Mark, Print, Sheet, tear, tearUp, url, type Ctx, type Draw} from './parts'

/* ───────────── the ticket ───────────── */
const X = 8, Y = 26, W = 144, H = 68, PERF = 106
/** the small picture printed on it: what kind of night it was for */
function Motif({v, x, y}: {v?: string; x: number; y: number}) {
  const s = {fill: 'none', stroke: K.club, strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round'} as const
  return <g transform={`translate(${x} ${y})`} {...s}>{
    v === 'cup' ? <path d="M-7 -11H7V-3a7 7 0 0 1 -14 0ZM-7 -8h-4q0 7 5 8M7 -8h4q0 7 -5 8M0 4v5M-6 11H6" />
    : v === 'away' ? <><path d="M0 11q-9 -11 -9 -14a9 9 0 0 1 18 0q0 3 -9 14z" /><circle cy="-3" r="2.6" /></>
    : v === 'europe' ? <><circle r="11" /><path d="M-11 0H11M0 -11q-9 11 0 22q9 -11 0 -22M-9 -6H9M-9 6H9" /></>
    : v === 'one-way' ? <path d="M-11 0H11M4 -7l7 7l-7 7M-11 -7v14" />
    : v === 'film' ? <path d="M-11 -9H11V9H-11ZM-11 -4H11M-11 4H11M-5 -9v5M1 -9v5M7 -9v5M-5 4v5M1 4v5M7 4v5" />
    : v === 'gate' ? <path d="M-11 11V-2a11 11 0 0 1 22 0V11M-4 11V-9M4 11V-9M-11 2H-4M4 2H11" />
    : <><circle r="10" /><path d="M0 -5L5 -1.5L3 4.5H-3L-5 -1.5ZM0 -5V-10M5 -1.5L9.5 -3M3 4.5L6 8M-3 4.5L-6 8M-5 -1.5L-9.5 -3" /></>}</g>
}
/** the result as he wrote it on his half after the whistle: a printed ticket never knew it */
const Score = ({c, x, y}: {c: Ctx; x: number; y: number}) => c.row?.result && !c.small ? <text x={x} y={y} fontSize="11" fontWeight="700" textAnchor="middle" fill={K.pen} transform={`rotate(-7 ${x} ${y})`} direction="ltr">{c.row.result}</text> : null
/** the printed face, from the band to the stub's end; whoever draws it clips it to what is left of the ticket */
function Face({c}: {c: Ctx}) {
  const {v} = c.art, card = c.era !== 'paper', row = c.small ? null : c.row
  return card ? <>
    <rect x={X} y={Y} width={W} height={H} fill={url(c, 'p')} />
    <rect x={X} y={Y} width={W} height="17" fill={url(c, 'c')} /><path d={`M${X + 60} ${Y}h12l-9 17h-12zM${X + 78} ${Y}h5l-9 17h-5z`} fill={K.two} opacity=".9" />
    <Print x={X + 9} y={Y + 9} w={38} rows={[1]} h={4.5} c={K.two} />
    <Print x={X + 9} y={Y + 27} w={60} rows={[1, .7]} gap={9} h={4} c={K.ink} />
    <Print x={X + 9} y={Y + 47} w={56} rows={c.small ? [.8] : [.9, .6]} gap={7} />
    <Motif v={v} x={X + 84} y={Y + 41} />
    {/* the strip that shines when it is turned to the lamp */}
    {!c.small && <path d={`M${X + 9} ${Y + 58}h26v5h-26z`} fill={url(c, 'm')} />}
    <path d={[0, 3, 5, 9, 11, 14, 18, 20, 23, 27, 29, 31, 35].map(d => `M${PERF + 9} ${Y + (row?.date ? 29 : 24) + d * (row?.date ? .85 : 1)}h28`).join('')} stroke={K.ink} strokeWidth="1.7" />{row?.date && <text x={PERF + 9} y={Y + 25} fontSize="5.6" textLength="28" lengthAdjust="spacingAndGlyphs" fill={K.ink}>{row.date}</text>}
  </> : <>
    <rect x={X} y={Y} width={W} height={H} fill={url(c, 'o')} />
    <rect x={X + 4} y={Y + 4} width={W - 8} height={H - 8} fill="none" stroke={K.club} strokeWidth="1.4" /><rect x={X + 6.5} y={Y + 6.5} width={W - 13} height={H - 13} fill="none" stroke={K.club} strokeWidth=".6" />
    <rect x={X} y={Y} width="25" height={H} fill={url(c, 'c')} />
    {/* the steps of a stand, one over the other */}
    <path d={[0, 1, 2, 3, 4].map(i => `M${X + 5} ${Y + 58 - i * 11}h${15 - i * 1.5}`).join('')} stroke={K.two} strokeWidth="3.4" />
    <Print x={X + 33} y={Y + 16} w={42} rows={[1]} h={6} c={K.ink} />
    <Print x={X + 33} y={Y + 27} w={36} rows={[1, .8, .55]} gap={7} />
    {/* the printed number: a number's shape, no number */}
    <path d={`M${X + 33} ${Y + 57}h32`} stroke={K.club} strokeWidth="6" strokeDasharray="3.6 1.8" opacity=".85" />
    <Motif v={v} x={X + 84} y={Y + 35} />
    <path d={`M${PERF + 12} ${Y + 17}h25`} stroke={K.ink} strokeWidth="5" />{row?.date ? <text x={PERF + 12} y={Y + 29} fontSize="6" textLength="25" lengthAdjust="spacingAndGlyphs" fill={K.ink}>{row.date}</text> : <Print x={PERF + 12} y={Y + 28} w={25} rows={[1, .7, .9]} gap={6} />}<path d={`M${PERF + 12} ${Y + 54}h25`} stroke={K.club} strokeWidth="6" strokeDasharray="3.6 1.8" opacity=".85" />
  </>
}
const NOTCH = 4.5
const whole = `M${X + 2} ${Y}H${PERF - NOTCH}a${NOTCH} ${NOTCH} 0 0 0 ${NOTCH * 2} 0H${X + W - 2}q2 0 2 2V${Y + H - 2}q0 2 -2 2H${PERF + NOTCH}a${NOTCH} ${NOTCH} 0 0 0 ${-NOTCH * 2} 0H${X + 2}q-2 0 -2 -2V${Y + 2}q0 -2 2 -2Z`

function OneTicket({c, k}: {c: Ctx; k: number}) {
  const {wear} = c.art, cp = `${c.u}tk${k}`
  return <g>
    <clipPath id={cp}><path d={whole} /></clipPath>
    <path d={whole} fill={K.shade} transform="translate(1.2 2)" />
    <g clipPath={`url(#${cp})`}><Grain c={c}><Face c={c} /></Grain>
      <path d={`M${PERF} ${Y + 5}V${Y + H - 4}`} stroke={K.shade} strokeWidth="2" strokeDasharray="1.6 3.2" strokeLinecap="round" />
      {wear === 'crease' && <Creases x={X} y={Y} w={W} h={H} id={c.id} />}
      {wear === 'crack' && <><path d={`M${X + 62} ${Y - 1}l5 13l-9 9l12 12l-6 11l9 11l-4 14`} fill="none" stroke={K.shade} strokeWidth="3" /><path d={`M${X + 63.5} ${Y - 1}l5 13l-9 9l12 12l-6 11l9 11l-4 14M${X + 70} ${Y + 35}l22 5l15 -7M${X + 58} ${Y + 22}l-21 -6`} fill="none" stroke={K.white} strokeWidth="1.3" /></>}
      {wear === 'fold' && <Fold x={X + 70} y0={Y} y1={Y + H} w={W} />}
    </g>
    {wear === 'fold' && <path d={`M${X + W - 20} ${Y}L${X + W} ${Y + 18}L${X + W - 17} ${Y + 16}Z`} fill={K.paper2} stroke={K.faint} strokeWidth=".6" />}
    <path d={whole} fill="none" stroke={K.faint} strokeWidth=".9" />
    <Mark c={c} x={X + 60} y={Y + H - 9} w={36} />
  </g>
}
/** the ticket on a phone: the light of the glass, a code nobody can read off a picture */
function PhoneTicket({c}: {c: Ctx}) {
  const j = tearOf('code', 81, 1)
  return <g>
    <rect x="47" y="3" width="66" height="114" rx="10" fill={url(c, 'd')} /><rect x="51" y="8" width="58" height="104" rx="6" fill={url(c, 'p')} />
    <path d="M51 14a6 6 0 0 1 6 -6h46a6 6 0 0 1 6 6V34H51Z" fill={url(c, 'c')} /><path d="M88 8h8l-14 26h-8zM102 8h4l-14 26h-4z" fill={K.two} opacity=".85" />
    <Print x={57} y={20} w={26} rows={[1, .6]} gap={7} h={3.5} c={K.two} />
    <path d={[...j].map((q, i) => { const cx = i % 9, cy = Math.floor(i / 9), eye = (cx < 3 && cy < 3) || (cx > 5 && cy < 3) || (cx < 3 && cy > 5); return !eye && q > -.1 ? `M${62 + cx * 4} ${42 + cy * 4}h4v4h-4z` : '' }).join('')} fill={K.ink} />
    <path d="M62 42h12v12h-12zM86 42h12v12h-12zM62 66h12v12h-12z" fill={K.ink} /><path d="M64.5 44.5h7v7h-7zM88.5 44.5h7v7h-7zM64.5 68.5h7v7h-7z" fill={K.paper} /><path d="M66.5 46.5h3v3h-3zM90.5 46.5h3v3h-3zM66.5 70.5h3v3h-3z" fill={K.ink} />
    <path d="M51 86h58" stroke={K.faint} strokeWidth="1.4" strokeDasharray="3 3" /><Print x={60} y={94} w={40} rows={[1, .6]} gap={7} h={3} />
    <path d="M55 8h20L55 60z" fill={K.light} opacity=".5" />
  </g>
}
export const ticket: Draw = c => c.era === 'phone' ? <PhoneTicket c={c} /> : <Fan n={c.art.n ?? 1} dx={9} dy={13} rot={-7}>{i => <OneTicket c={c} k={i} />}</Fan>

/* the half that came home: the printed face, a torn side with the paper's own fibre showing */
function Half({c, k, side = 'end', w = 58}: {c: Ctx; k: number | string; side?: 'end' | 'start'; w?: number}) {
  const cp = `${c.u}st${k}`, x0 = X + W - w, id = c.id + (side === 'end' && k === 'b' ? 'a' : k)
  const edge = side === 'end' ? `M${x0} ${Y}${tear(id, x0, Y, Y + H, 5)}H${X + W - 2}q2 0 2 -2V${Y + 2}q0 -2 -2 -2Z` : `M${X + 2} ${Y}H${x0}${tear(id, x0, Y, Y + H, 5)}H${X + 2}q-2 0 -2 -2V${Y + 2}q0 -2 2 -2Z`
  const off = side === 'end' ? 3.4 : -3.4, print = side === 'end' ? `M${x0 + off} ${Y - 1}${tear(id + 'f', x0 + off, Y, Y + H, 4.2)}H${X + W + 2}V${Y - 1}Z` : `M${X - 2} ${Y - 1}H${x0 + off}${tear(id + 'f', x0 + off, Y, Y + H, 4.2)}H${X - 2}Z`
  return <g>
    <clipPath id={cp}><path d={edge} /></clipPath><clipPath id={cp + 'p'}><path d={print} /></clipPath>
    <path d={edge} fill={K.shade} transform="translate(1.4 2.4)" /><path d={edge} fill={K.fibre} />
    <g clipPath={`url(#${cp})`}><g clipPath={`url(#${cp}p)`}><Grain c={c}><Face c={c} /></Grain></g>
      {c.art.wear === 'crease' && <Creases x={side === 'end' ? x0 : X} y={Y} w={side === 'end' ? w : W - w} h={H} id={c.id + k} />}
      {!c.art.wear && side === 'end' && <path d={`M${X + W - 13} ${Y}L${X + W} ${Y + 14}`} stroke={K.shade} strokeWidth="1.4" />}
    </g>
    <path d={edge} fill="none" stroke={K.faint} strokeWidth=".9" />
  </g>
}
/** a stub fills its picture: the small half is held closer to the eye than a whole ticket is */
export const stub: Draw = c => {
  const {v} = c.art
  if (v === 'halves') return <><g data-half="start"><g transform="translate(-4 3) rotate(-3 50 60)"><Half c={c} k="a" side="start" /></g></g><g data-half="end"><g transform="translate(5 -4) rotate(6 120 60)"><Half c={c} k="b" /></g></g></>
  if (v === 'pile') return <g transform="translate(-79 -29) scale(1.42)">{[0, 1, 2, 3].map(i => <g key={i} transform={`translate(${[-7, 8, -3, 1][i]} ${8 - i * 4}) rotate(${[-13, 9, -5, 3][i]} 120 60)`}><Half c={c} k={i} w={64} /></g>)}</g>
  if (v === 'row') return <g>{[0, 1, 2].map(i => { const k = i === 2 ? .8 : .98; return <g key={i} transform={`translate(${[25, 78, 130][i]} ${[62, 56, 68][i]}) rotate(${[-6, 3, 8][i]}) scale(${k}) translate(-127 -60)`}><Half c={c} k={i} w={50} /></g> })}</g>
  if (v === 'pair') return <g transform="translate(-67 -21) scale(1.3)"><g transform="translate(-28 -5) rotate(-9 120 60)"><Half c={c} k={0} w={60} /></g><g transform="translate(16 5) rotate(7 120 60)"><Half c={c} k={1} w={60} /></g></g>
  return <g transform="translate(-121 -43) scale(1.72)"><g transform="rotate(-4 118 60)"><Half c={c} k={0} w={68} /><Score c={c} x={132} y={Y + 46} />{c.art.mark && <Mark c={c} x={96} y={Y + H - 9} w={46} />}</g></g>
}

/* ───────────── cards ───────────── */
const face = (x: number, y: number, s: number) => <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-11" y="-14" width="22" height="28" fill={K.glass} /><circle cy="-3" r="5.5" fill={K.skin} /><path d="M-10 14q1 -11 10 -11t10 11z" fill={K.dark2} /><path d="M-5.5 -4q0 -6 5.5 -6t5.5 6q-5 -3 -11 0z" fill={K.dark} /></g>
export const card: Draw = c => {
  const {v} = c.art, plastic = v === 'season' || v === 'member' || v === 'licence' || v === 'phone'
  if (plastic) return <g transform="rotate(-5 80 60)">
    <rect x="15" y="21" width="132" height="82" rx="8" fill={K.shade} /><rect x="13" y="18" width="132" height="82" rx="8" fill={v === 'licence' ? url(c, 'p') : url(c, 'c')} />
    {v === 'licence' ? <><rect x="13" y="18" width="132" height="16" rx="8" fill={K.other} /><rect x="13" y="27" width="132" height="7" fill={K.other} />{face(37, 63, 1.5)}<Print x={64} y={46} w={66} rows={[.9, .6, .75, .5]} gap={10} h={3.4} /><Hand x={64} y={91} w={52} id={c.id} c={K.ink} /></>
      : v === 'phone' ? <><path d="M13 70L70 18h34L36 100H21a8 8 0 0 1 -8 -8z" fill={K.two} opacity=".85" /><rect x="100" y="46" width="24" height="19" rx="4" fill={url(c, 'm')} /><path d="M100 55.5h24M108 46v19M116 46v19" stroke={K.metalD} strokeWidth="1" /></>
        : <><path d="M13 74q40 -20 132 -6V92a8 8 0 0 1 -8 8H21a8 8 0 0 1 -8 -8z" fill={K.two} opacity=".95" /><path d="M13 68q42 -20 132 -6" stroke={K.two} strokeWidth="2" fill="none" />
          <rect x="22" y="30" width="28" height="36" fill={K.white} />{face(36, 48, 1.15)}<Print x={60} y={36} w={56} rows={v === 'season' ? [1, .6] : [.7, .9]} gap={11} h={6} c={K.two} />
          {v === 'season' ? <path d={Array.from({length: 11}, (_, i) => `M${26 + i * 10} 87h5`).join('')} stroke={K.club} strokeWidth="6" /> : <Print x={24} y={86} w={70} rows={[.8, .5]} gap={7} h={3} c={K.club} />}</>}
    <path d="M21 18h50L30 100H21a8 8 0 0 1 -8 -8V26a8 8 0 0 1 8 -8z" fill={K.light} opacity=".28" />
    {c.art.wear === 'crease' && <><path d="M13 88l20 12M145 40l-15 -22M90 18l8 26" stroke={K.white} strokeWidth="1.5" opacity=".8" fill="none" /><path d="M50 100q3 -12 12 -16" stroke={K.white} strokeWidth="1" opacity=".6" fill="none" /></>}
    <Mark c={c} x={60} y={62} w={54} />
  </g>
  const pass = v === 'passport'
  if (pass) return <g transform="rotate(-6 80 60)"><rect x="43" y="10" width="78" height="104" rx="5" fill={K.shade} /><rect x="41" y="7" width="78" height="104" rx="5" fill={K.other} /><rect x="41" y="7" width="8" height="104" rx="4" fill={K.otherD} /><circle cx="82" cy="50" r="19" fill="none" stroke={K.metalL} strokeWidth="2" /><path d="M63 50h38M82 31q-14 19 0 38q14 -19 0 -38M66 40h32M66 60h32" stroke={K.metalL} strokeWidth="1.4" fill="none" /><Print x={64} y={86} w={36} rows={[1, .6]} gap={8} h={3.4} c={K.metalL} /></g>
  const black = v === 'black'
  return <Fan n={v === 'swap' ? 2 : 1} dx={16} dy={9} rot={13}>{i => <g transform="rotate(-4 80 60)">
    <rect x="19" y="23" width="126" height="80" rx="3" fill={K.shade} /><Grain c={c}><rect x="16" y="19" width="126" height="80" rx="3" fill={black ? url(c, 'd') : url(c, 'p')} /></Grain>
    {v === 'quiz' ? <><rect x="16" y="19" width="126" height="18" rx="3" fill={url(c, 'c')} /><path d="M72 52q0 -9 8 -9t8 8q0 6 -8 10v5M80 73.5h.1" stroke={K.ink} strokeWidth="5" fill="none" strokeLinecap="round" /><Print x={26} y={88} w={106} rows={[1]} /></>
      : v === 'recipe' ? <><path d="M16 39h126" stroke={K.red} strokeWidth="1.5" /><path d="M16 53h126M16 66h126M16 79h126M16 91h126" stroke={K.pen} strokeWidth=".7" opacity=".5" /><Hand x={26} y={33} w={58} id="r1" sw={2.2} a={6} />{[50, 63, 76, 89].map((y, k) => <Hand key={y} x={26} y={y} w={[92, 78, 100, 46][k]!} id={'r' + y} a={4.5} />)}<circle cx="119" cy="80" r="13" fill={K.wood} opacity=".22" /><circle cx="119" cy="80" r="13" fill="none" stroke={K.wood} strokeWidth="1.6" opacity=".5" /></>
        : v === 'zeros' ? <><path d="M62 38q-16 0 -16 21t16 21q16 0 16 -21t-16 -21zM102 38q-16 0 -16 21t16 21q16 0 16 -21t-16 -21z" fill="none" stroke={K.pen} strokeWidth="5.5" strokeLinecap="round" /><path d="M79 59h6" stroke={K.pen} strokeWidth="4" /></>
          : v === 'swap' ? <><rect x="22" y="25" width="114" height="68" rx="2" fill={i ? url(c, 'c') : K.other} />{[0, 1, 2].map(q => <path key={q} d={`M${50 + q * 20} 25l-20 68`} stroke={K.two} strokeWidth="5" opacity=".6" />)}<circle cx="79" cy="59" r="17" fill={K.paper} /><path d="M70 59a9 9 0 0 1 16 -5M88 59a9 9 0 0 1 -16 5M87 48v6h-6M71 70v-6h6" stroke={K.ink} strokeWidth="2.6" fill="none" /></>
            : v === 'exhibit' ? <><path d="M16 19h126M16 99h126" stroke={K.club} strokeWidth="4" /><Print x={30} y={40} w={98} rows={[.5]} h={6} c={K.ink} /><Print x={30} y={55} w={98} rows={[1, .92, .97, .4]} gap={9} /></>
              : v === 'evening' ? <><path d="M16 73q30 -14 60 -4t66 -8V96a3 3 0 0 1 -3 3H19a3 3 0 0 1 -3 -3z" fill={K.dark2} /><circle cx="110" cy="42" r="9" fill={K.orange} /><Print x={28} y={38} w={54} rows={[1, .6]} gap={11} h={4} c={K.ink} /><path d="M30 86h22M62 88h14M90 84h26" stroke={K.orange} strokeWidth="3" strokeDasharray="3 5" /></>
                : v === 'cut' ? <><path d="M16 62L70 19h38L16 94z" fill={K.club} /><path d="M112 19h30v14L62 99H28z" fill={K.ink} /><path d="M118 99l24 -21v21z" fill={K.club} /></>
                  : v === 'fold' ? <><path d="M79 19v80" stroke={K.shade} strokeWidth="2" /><path d="M110 46q-12 -12 -16 0t16 24q20 -12 16 -24t-16 0z" fill={K.club} /></>
                    : black ? <Print x={28} y={40} w={60} rows={[1]} h={5} c={K.paper} /> : v === 'name' ? <><path d="M26 71h84" stroke={K.faint} strokeWidth="1.5" /><rect x="26" y="29" width="40" height="7" fill={K.club} /><Hand x={30} y={68} w={92} id={c.id} sw={3} a={13} /></>
                      : <><rect x="26" y="30" width="34" height="8" fill={K.club} /><Print x={26} y={56} w={92} rows={[.7, .5, .8]} gap={11} h={3.2} c={K.ink} /><circle cx="122" cy="42" r="10" fill="none" stroke={K.club} strokeWidth="3" /></>}
    {black && <><Hand x={30} y={70} w={54} id="b1" c={K.paper} sw={2.4} a={9} /><Hand x={74} y={86} w={50} id="b2" c={K.two} sw={2} a={7} /></>}
    <rect x="16.4" y="19.4" width="125.2" height="79.2" rx="3" fill="none" stroke={K.faint} strokeWidth=".9" />
  </g>}</Fan>
}

/* ───────────── the match on paper ───────────── */
function Cover({c, v}: {c: Ctx; v?: string}) {
  return <>
    <Grain c={c}><rect x="44" y="6" width="74" height="106" fill={url(c, 'o')} /><rect x="44" y="6" width="74" height="24" fill={url(c, 'c')} /></Grain>
    <Print x={50} y={16} w={50} rows={[1, .5]} gap={8} h={5} c={K.two} />
    {/* the picture on the front: the ground by its lights, and a man going up for the ball */}
    <rect x="50" y="36" width="62" height="52" fill={K.dark2} /><path d="M50 74q31 -9 62 0v14H50z" fill={K.green} /><path d="M56 40l-4 34M106 40l5 34" stroke={K.metalL} strokeWidth="1.3" /><path d="M52 38h9v5h-9zM101 38h9v5h-9z" fill={K.light} /><path d="M50 70q31 -12 62 0" stroke={K.soft} strokeWidth="5" fill="none" />
    <circle cx="86" cy="45" r="4" fill={K.paper} /><circle cx="78" cy="53" r="3.8" fill={K.skin} /><path d="M73 58h9l5 -8M82 58l2 13l6 9M74 58l-1 13l-7 8" stroke={K.club} strokeWidth="4.6" fill="none" strokeLinejoin="round" strokeLinecap="round" />
    {v === 'cup' ? <path d="M104 92h12v4a6 6 0 0 1 -12 0zM110 102v5M106 108h8" stroke={K.club} strokeWidth="2.2" fill="none" /> : null}
    <Print x={50} y={96} w={48} rows={[.9, .6]} gap={7} h={2.6} c={K.ink} />
  </>
}
export const programme: Draw = c => {
  const {v} = c.art
  if (v === 'half') return <g transform="rotate(-5 80 60)"><clipPath id={c.u + 'ph'}><path d={`M44 6H118V58${tearUp(c.id, 58, 0, 0, 0, 1).slice(0, 0)}${[118, 109, 101, 92, 84, 76, 67, 58, 50, 44].map((x, i) => `L${x} ${58 + tearOf(c.id, 10, 6)[i]!}`).join('')}Z`} /></clipPath><g transform="translate(-52 6) scale(1.6)"><g clipPath={`url(#${c.u}ph)`}><Cover c={c} v={v} /><path d={[118, 109, 101, 92, 84, 76, 67, 58, 50, 44].map((x, i) => `${i ? 'L' : 'M'}${x} ${56.5 + tearOf(c.id, 10, 6)[i]!}`).join('')} stroke={K.fibre} strokeWidth="4" fill="none" /></g></g></g>
  if (v === 'white') return <g transform="rotate(-3 80 60)"><path d="M12 14l66 -5v101l-66 -5z" fill={K.white} /><path d="M78 9l70 5v91l-70 5z" fill={url(c, 'o')} /><Print x={88} y={24} w={50} rows={[1, .8, .9, .6, .95, .7, .85, .5]} gap={9} /><g opacity=".28" transform="translate(156 0) scale(-1 1)"><Print x={88} y={24} w={50} rows={[1, .8, .9, .6, .95]} gap={9} c={K.pen} /></g><path d="M78 9v101" stroke={K.shade} strokeWidth="2.4" /><path d="M12 14l66 -5l70 5v91l-70 5l-66 -5z" fill="none" stroke={K.faint} /></g>
  return <g transform="rotate(4 80 60)"><path d="M50 9h73v106h-73z" fill={K.shade} /><path d="M47 8l74 1v105l-74 -2z" fill={K.paper2} /><Cover c={c} v={v} /><path d="M46.5 6v106" stroke={K.shade} strokeWidth="2.4" />
    {v === 'grass' && <><path d="M118 112L104 112Q92 70 124 26" fill="none" stroke={K.green} strokeWidth="5.5" strokeLinecap="round" /><path d="M105 110Q94 70 123 28" fill="none" stroke={K.light} strokeWidth="1.3" /></>}
    {c.art.wear === 'crease' && <><Creases x={44} y={6} w={74} h={106} id={c.id} /><path d="M44 96q20 -10 34 16h-34z" fill={K.pen} opacity=".18" /><path d="M118 6l-13 0l13 13z" fill={K.fibre} stroke={K.faint} strokeWidth=".7" /></>}
    <Mark c={c} x={52} y={84} w={60} />
  </g>
}

/* ───────────── photos ───────────── */
/** somebody seen from the chest up; nobody in particular */
const man = (x: number, y: number, s: number, top: string, hair: string = K.dark) => <g key={`${x}/${y}`} transform={`translate(${x} ${y}) scale(${s})`}><path d="M-9 20q0 -14 9 -14t9 14z" fill={top} /><circle r="5.4" fill={K.skin} /><path d="M-5.6 -.5q-.4 -6.5 5.6 -6.5t5.6 6.5q-5 -3.4 -11.2 0z" fill={hair} /></g>
function Scene({v, c}: {v?: string; c: Ctx}) {
  const sky = <rect width="96" height="66" fill={K.glass} />
  if (v === 'door') return <><rect width="96" height="66" fill={K.wood} /><path d="M0 14h96M0 28h96M0 42h96M12 0v14M44 0v14M76 0v14M28 14v14M62 14v14M10 28v14M80 28v14" stroke={K.woodD} strokeWidth="1" /><rect x="27" y="12" width="42" height="54" fill={K.dark2} /><path d="M48 12v54M31 18h13v16h-13zM52 18h13v16h-13zM31 40h13v22h-13zM52 40h13v22h-13z" stroke={K.metalD} strokeWidth="1.6" fill="none" /><path d="M39 37q9 9 18 0" stroke={K.metalL} strokeWidth="2.4" fill="none" /><rect x="45" y="39" width="6.5" height="7" rx="1" fill={K.metalL} /></>
  if (v === 'pitch') return <>{sky}<path d="M0 30h96v36h-96z" fill={K.green} /><path d="M0 40h96M0 54h96" stroke={K.light} strokeWidth="5" opacity=".25" /><path d="M12 32V14h34v18" stroke={K.white} strokeWidth="2" fill="none" /><path d="M0 60L96 48" stroke={K.white} strokeWidth="2" /><g transform="translate(62 40)"><circle cy="-13" r="4.6" fill={K.skin} /><path d="M-4 -8h8l1 11h-10z" fill={K.club} /><path d="M-3 3l-3 13M3 3l5 11" stroke={K.dark} strokeWidth="3" /><circle cx="15" cy="13" r="4" fill={K.white} stroke={K.ink} strokeWidth=".8" /></g></>
  if (v === 'crowd' || v === 'lights') return <><rect width="96" height="66" fill={K.dark} />{v === 'lights' && <path d="M6 4h16v7h-16zM74 4h16v7h-16z" fill={K.white} />}<path d={v === 'lights' ? 'M14 11L-10 50H50zM82 11L46 50H106z' : 'M48 -6L4 40H92z'} fill={K.light} opacity=".22" />{[...Array(18)].map((_, i) => man(5 + (i % 7) * 15 + (i > 6 ? 6 : 0), 32 + Math.floor(i / 7) * 13, 1, i % 3 === 0 ? K.two : K.club, i % 4 ? K.dark2 : K.woodD))}<path d="M20 34l-6 -15M50 33l3 -17M76 34l7 -14M35 45l-5 -13" stroke={K.skin} strokeWidth="2.8" strokeLinecap="round" /><path d="M8 17h30l-2 6h-27z" fill={K.club} stroke={K.two} strokeWidth="1.4" /></>
  if (v === 'hall') return <><rect width="96" height="66" fill={K.dark2} /><path d="M0 8h96M0 14h96" stroke={K.metalD} strokeWidth="1.2" /><path d="M0 44h96v22h-96z" fill={K.wood} /><path d="M48 44v22M34 66q0 -12 14 -12t14 12" stroke={K.white} strokeWidth="1.6" fill="none" /><rect x="36" y="14" width="24" height="17" fill={K.white} stroke={K.ink} strokeWidth="1.2" /><path d="M43 20h10v8h-10z" stroke={K.orange} strokeWidth="1.6" fill="none" /><path d="M42 31h12l-2 9h-8z" stroke={K.white} strokeWidth="1.3" fill="none" />{[6, 18, 78, 90].map(x => man(x, 36, .9, K.club))}</>
  if (v === 'view') return <>{sky}<circle cx="73" cy="17" r="8" fill={K.orange} /><path d="M0 48l14 -16h12v-10h12v14h12v-20h10v24h14l10 -10h12v36h-96z" fill={K.otherD} /><path d="M0 52h96v14h-96z" fill={K.dark2} /><path d="M18 38h4M30 28h4M53 24h4M53 32h4M66 44h4M82 42h4" stroke={K.orange} strokeWidth="2.6" /></>
  if (v === 'board') return <><rect width="96" height="66" fill={K.wood} /><rect x="10" y="7" width="76" height="50" fill={K.dark2} stroke={K.woodD} strokeWidth="3" /><path d="M22 20h22M22 30h16M22 40h24M58 20h8M58 30h8M58 40h8" stroke={K.white} strokeWidth="3" strokeLinecap="round" opacity=".85" /><path d="M30 60h16" stroke={K.white} strokeWidth="3" /></>
  if (v === 'coat') return <><rect width="96" height="66" fill={K.paper2} />{man(34, 25, 2.1, K.dark2, K.metal)}<path d="M20 42h28l3 24h-35z" fill={K.dark2} />{man(64, 32, 1.7, K.club)}<path d="M34 42v24M29 50h.1M29 58h.1" stroke={K.metalD} strokeWidth="1.6" strokeLinecap="round" /></>
  if (v === 'team') return <>{sky}<path d="M0 42h96v24h-96z" fill={K.green} />{[14, 31, 48, 65, 82].map(x => man(x, 23, 1.2, K.club))}{[22, 39, 57, 74].map(x => man(x, 40, 1.25, K.club))}<circle cx="48" cy="60" r="4.5" fill={K.white} stroke={K.ink} strokeWidth=".8" /></>
  if (v === 'two') return <>{sky}<path d="M0 30h96v36h-96z" fill={K.metal} /><path d="M0 38h96M0 48h96" stroke={K.metalD} strokeWidth="1.5" />{man(35, 29, 2.15, K.club)}{man(63, 31, 2.05, K.dark2, K.woodD)}<path d="M21 46q14 6 28 0l2 7q-16 6 -32 0z" fill={K.two} /></>
  return <>{sky}<path d="M0 36h96v30h-96z" fill={K.paper2} />{[18, 38, 59, 79].map((x, i) => man(x, 23 + (i % 2) * 3, 1.4, [K.dark2, K.club, K.otherD, K.club][i]!, [K.dark, K.woodD, K.dark, K.metal][i]))}{[28, 49, 69].map((x, i) => man(x, 41, 1.4, [K.club, K.two, K.dark2][i]!, [K.woodD, K.dark, K.dark][i]))}</>
}
export const photo: Draw = c => {
  const {v, mark} = c.art
  if (v === 'panorama') return <g><g transform="translate(6 30) rotate(-3)"><Sheet c={c} x={0} y={0} w={76} h={62} /><svg x="4" y="4" width="72" height="46" viewBox="0 0 96 66" preserveAspectRatio="xMidYMid slice"><Scene v="view" c={c} /></svg></g><g transform="translate(79 27) rotate(3)"><Sheet c={c} x={0} y={0} w={76} h={62} /><svg x="0" y="4" width="72" height="46" viewBox="0 0 96 66" preserveAspectRatio="xMidYMid slice"><Scene v="crowd" c={c} /></svg></g><path d="M74 26l14 4l-3 9l-14 -4zM75 83l14 -3l2 9l-14 3z" fill={K.paper2} opacity=".85" stroke={K.faint} strokeWidth=".6" /></g>
  return <Fan n={c.art.n ?? 1} dx={20} dy={12} rot={11}>{() => <g>
    <rect x="25" y="13" width="116" height="100" fill={K.shade} /><Grain c={c}><rect x="22" y="9" width="116" height="100" rx="1.5" fill={url(c, 'p')} /><svg x="30" y="17" width="100" height="69" viewBox="0 0 96 66" preserveAspectRatio="xMidYMid slice"><Scene v={v} c={c} /></svg></Grain>
    <path d="M30 17h46L52 86H30z" fill={K.light} opacity=".2" />
    {mark ? <Hand x={38} y={101} w={82} id={c.id} sw={2.2} a={7} /> : null}
    {c.art.wear === 'crease' && <Creases x={22} y={9} w={116} h={100} id={c.id} />}
    <rect x="22.4" y="9.4" width="115.2" height="99.2" rx="1.5" fill="none" stroke={K.faint} strokeWidth=".9" />
  </g>}</Fan>
}

/* ───────────── the post ───────────── */
const Stamp = ({x, y}: {x: number; y: number}) => <g><rect x={x} y={y} width="21" height="25" fill={K.white} stroke={K.faint} strokeDasharray="2 1.5" strokeWidth="1.6" /><rect x={x + 3} y={y + 3} width="15" height="19" fill={K.club} /><path d={`M${x + 3} ${y + 17}l5 -6l4 4l3 -3l3 3v7h-15z`} fill={K.two} /><path d={`M${x - 14} ${y + 9}q4 -3 8 0t8 0t8 0M${x - 14} ${y + 15}q4 -3 8 0t8 0t8 0`} stroke={K.ink} strokeWidth="1.3" fill="none" opacity=".65" /><circle cx={x - 13} cy={y + 13} r="9.5" stroke={K.ink} strokeWidth="1.3" fill="none" opacity=".65" /></g>
const CardBack = ({c}: {c: Ctx}) => <><Grain c={c}><Sheet c={c} x={14} y={20} w={132} h={84} old /></Grain><path d="M82 30v64" stroke={K.soft} strokeWidth="1.3" /><Stamp x={117} y={26} /><path d="M90 66h46M90 78h46M90 90h34" stroke={K.faint} strokeWidth="1.3" /><Hand x={91} y={64} w={40} id={c.id + 'to'} /><Hand x={91} y={76} w={34} id={c.id + 'tw'} />
  {c.art.mark === 'signed-twice' ? <><Hand x={21} y={42} w={52} id="one" sw={1.8} a={5} /><Hand x={21} y={54} w={44} id="two" sw={1.8} a={5} /><Hand x={21} y={74} w={54} id="son" sw={2.6} a={8} c={K.red} /><Hand x={21} y={92} w={36} id="so2" sw={2.6} a={8} c={K.red} /></> : <>{[38, 50, 62, 74].map((y, i) => <Hand key={y} x={21} y={y} w={[54, 48, 55, 30][i]!} id={c.id + y} sw={1.7} a={4.6} />)}{c.art.mark === 'signed' ? <Hand x={32} y={94} w={42} id="sgn" sw={2.6} a={10} /> : null}</>}</>
const CardFront = ({c, v}: {c: Ctx; v?: string}) => <><Grain c={c}><Sheet c={c} x={14} y={20} w={132} h={84} /><svg x="19" y="25" width="122" height="74" viewBox="0 0 122 74">{v === 'stand' ? <><rect width="122" height="74" fill={K.glass} /><path d="M0 40L122 18V74H0z" fill={K.metal} />{[0, 1, 2, 3].map(i => <path key={i} d={`M0 ${48 + i * 8}L122 ${26 + i * 11}`} stroke={K.metalD} strokeWidth="1.6" />)}<path d="M18 44l6 -1M42 47l6 -1M70 34l6 -1M94 44l6 -2M30 60l6 -1M82 58l6 -1" stroke={K.club} strokeWidth="6" strokeLinecap="round" /><path d="M10 0v42M110 0v20" stroke={K.metalD} strokeWidth="3" /></>
  : <><rect width="122" height="74" fill={K.glass} /><circle cx="92" cy="19" r="10" fill={K.orange} /><path d="M0 46q24 -16 44 -6t40 -7t38 6v35H0z" fill={K.otherD} /><path d="M0 53h122v21H0z" fill={K.other} /><path d="M6 60h26M46 64h30M88 59h24M20 68h20M70 70h22" stroke={K.light} strokeWidth="2" strokeLinecap="round" /><path d="M54 53l5 -17l8 17z" fill={K.white} /><path d="M60 34v19" stroke={K.dark} strokeWidth="1.4" /><path d="M47 54h26l-5 7h-16z" fill={K.club} /></>}</svg></Grain></>
export const postcard: Draw = c => {
  const {v} = c.art
  if (v === 'both') return <><g transform="translate(-9 -9) rotate(-9 80 60) scale(.88)"><CardFront c={c} /></g><g transform="translate(29 23) rotate(6 80 60) scale(.84)"><CardBack c={c} /></g></>
  if (v === 'album') return <g transform="rotate(-2 80 60)"><rect x="3" y="7" width="154" height="108" fill={url(c, 'o')} stroke={K.faint} /><g transform="translate(9 7) scale(.89)"><CardFront c={c} /></g><path d="M20 38l0 -14l14 0zM126 24l14 0l0 14zM140 85l0 14l-14 0zM34 99l-14 0l0 -14z" fill={K.ink} /></g>
  return <g transform="rotate(-4 80 60)"><rect x="17" y="24" width="132" height="84" fill={K.shade} />{v === 'back' ? <CardBack c={c} /> : <CardFront c={c} v={v} />}</g>
}
export const envelope: Draw = c => <g transform="rotate(-4 80 60)"><rect x="17" y="24" width="132" height="84" fill={K.shade} /><Grain c={c}><rect x="14" y="20" width="132" height="84" rx="2" fill={url(c, 'o')} /></Grain><path d="M14 22l66 46l66 -46" fill={K.paper} stroke={K.shade} strokeWidth="2" /><path d="M14 103l50 -46M146 103l-50 -46" stroke={K.faint} strokeWidth="1.4" /><path d="M14.5 20.5h131v83h-131z" fill="none" stroke={K.faint} /></g>
export const letter: Draw = c => <g transform="rotate(3 80 60)"><path d="M37 8h92v108h-92z" fill={K.shade} /><Grain c={c}><rect x="34" y="4" width="92" height="110" fill={url(c, 'p')} /></Grain><path d="M34 41h92v37h-92z" fill={K.shade} opacity=".22" /><path d="M34 41h92M34 78h92" stroke={K.shade} strokeWidth="1.3" />
  {c.art.v === 'official' ? <><rect x="42" y="12" width="26" height="9" fill={K.club} /><Print x={42} y={32} w={74} rows={[.5, 0, 1, .95, 1, .7, 0, 1, .6]} gap={7} /><g transform="translate(103 97)" fill="none" stroke={K.club} opacity=".8"><circle r="11" strokeWidth="2" /><circle r="7" /></g><Hand x={44} y={104} w={42} id={c.id} sw={2.2} a={8} /></> : <>{[18, 30, 42, 54, 66, 78, 90].map((y, i) => <Hand key={y} x={42} y={y} w={[34, 74, 70, 76, 66, 74, 40][i]!} id={'l' + y} sw={1.5} a={4} />)}<Hand x={84} y={106} w={32} id="ls" sw={2} a={7} /></>}<rect x="34.4" y="4.4" width="91.2" height="109.2" fill="none" stroke={K.faint} strokeWidth=".9" /></g>

/* ───────────── a sheet somebody wrote on ───────────── */
const hands = (id: string, x: number, y: number, ws: readonly number[], gap = 13, o: {c?: string; a?: number; sw?: number} = {}) => ws.map((w, i) => <Hand key={i} x={x} y={y + i * gap} w={w} id={`${id}${i}`} a={o.a ?? 4.5} sw={o.sw ?? 1.7} c={o.c} />)
const tickBox = (x: number, y: number, on: boolean, c: string = K.pen) => <g key={`${x}/${y}`}><rect x={x} y={y} width="9" height="9" fill="none" stroke={K.soft} strokeWidth="1.5" />{on && <path d={`M${x + 1.5} ${y + 4}l3 4l7 -10`} stroke={c} strokeWidth="2.4" fill="none" strokeLinecap="round" />}</g>
export const paper: Draw = c => {
  const {v, mark, wear} = c.art, pc = mark === 'pencil' ? K.pencil : K.pen
  // the small and the odd-shaped ones first
  if (v === 'napkin') return <g transform="rotate(-7 80 60)"><path d="M30 14h100v96h-100z" fill={K.shade} transform="translate(2 3)" /><Grain c={c}><path d="M30 14h100v96h-100z" fill={K.white} /></Grain><path d="M80 14v96M30 62h100" stroke={K.shade} strokeWidth="1.6" /><path d="M35 19h90v86h-90z" fill="none" stroke={K.faint} strokeWidth="1.6" strokeDasharray="1 4" strokeLinecap="round" /><Hand x={42} y={52} w={62} id="np" sw={2.6} a={9} /><circle cx="101" cy="84" r="15" fill="none" stroke={K.wood} strokeWidth="2.6" opacity=".5" /></g>
  if (v === 'scrap') { const t = tear(c.id, 32, 22, 98, 6, 9), b = tearUp(c.id + 'b', 128, 20, 96, 6, 9); const d = `M34 20${t}L70 101L98 94L126 99${b}L92 16L60 23Z`; return <g transform="rotate(-6 80 60)"><path d={d} fill={K.shade} transform="translate(2 3)" /><Grain c={c}><path d={d} fill={url(c, 'o')} /></Grain>{hands(c.id, 46, 48, [60, 66, 38], 17, {c: K.pen, a: 6, sw: 2.2})}<Creases x={36} y={20} w={88} h={77} id={c.id} /><path d={d} fill="none" stroke={K.faint} /></g> }
  if (v === 'raffle') return <g transform="rotate(8 80 60)"><path d="M38 26h84v68h-84z" fill={K.shade} transform="translate(2 3)" /><path d="M38 26h84v68h-84z" fill={url(c, 'c')} /><path d="M46 34h68v52h-68z" fill="none" stroke={K.two} strokeWidth="2" /><path d="M60 60h40" stroke={K.two} strokeWidth="15" strokeDasharray="7 3" /><path d={[0, 1, 2, 3, 4, 5, 6, 7].map(i => `M38 ${30 + i * 9}h.1M122 ${30 + i * 9}h.1`).join('')} stroke={K.dark2} strokeWidth="5" strokeLinecap="round" /></g>
  if (v === 'slip' || v === 'ballot' || v === 'late') return <Fan n={c.art.n ?? 1} dx={24} dy={12} rot={10}>{i => <g transform={(c.art.n ?? 1) > 1 ? 'translate(20 14) scale(.76)' : 'rotate(-4 80 60)'}><rect x="25" y="17" width="116" height="92" fill={K.shade} /><Grain c={c}><rect x="22" y="13" width="116" height="92" fill={url(c, v === 'late' ? 'o' : 'p')} /></Grain>
    {v === 'late' ? <><rect x="22" y="13" width="116" height="15" fill={K.other} /><circle cx="110" cy="62" r="20" fill={K.white} stroke={K.ink} strokeWidth="2.6" /><path d="M110 62V48M110 62l9 6" stroke={K.ink} strokeWidth="2.8" strokeLinecap="round" /><path d="M93 45l34 34" stroke={K.red} strokeWidth="3.6" /><Print x={32} y={42} w={48} rows={[1, .7]} gap={10} /><Hand x={32} y={75} w={48} id="lt" sw={2} a={6} /><path d="M32 78h50" stroke={K.faint} /></> : v === 'ballot' ? <>{[34, 58, 82].map((y, k) => <g key={y}><rect x="34" y={y - 9} width="17" height="17" fill="none" stroke={K.ink} strokeWidth="3.4" />{k === 1 && <path d="M34 48l17 19M51 48l-17 19" stroke={K.pen} strokeWidth="5.6" strokeLinecap="round" />}<Print x={62} y={y} w={62} rows={[[.9, .6, .75][k]!]} h={7} c={K.ink} /></g>)}</>
      : <>{[0, 1, 2, 3].map(k => <g key={k}><Print x={32} y={31 + k * 18} w={44} rows={[[.9, .7, 1, .6][k]!]} h={3} />{[88, 102, 116].map((x, q) => <g key={x}><rect x={x} y={26 + k * 18} width="10" height="10" fill="none" stroke={K.soft} strokeWidth="1.3" />{(k + i + 1) % 3 === q && <path d={`M${x + 1} ${27 + k * 18}l8 8m0 -8l-8 8`} stroke={K.pen} strokeWidth="2" />}</g>)}</g>)}</>}
    {wear === 'fold' && <Fold x={80} y0={13} y1={105} w={58} />}<rect x="22.4" y="13.4" width="115.2" height="91.2" fill="none" stroke={K.soft} strokeWidth={c.small ? 3 : 1.2} /></g>}</Fan>
  if (v === 'leaflet') return <g transform="rotate(5 80 60)"><path d="M46 8h72v106h-72z" fill={K.shade} /><Grain c={c}><rect x="43" y="5" width="72" height="106" fill={url(c, 'p')} /><rect x="43" y="5" width="72" height="30" fill={url(c, 'c')} /></Grain><path d="M52 24l12 -7v5l22 -7v18l-22 -7v5zM92 15q5 5 0 10M97 11q9 9 0 18" fill="none" stroke={K.two} strokeWidth="2.4" strokeLinejoin="round" /><Print x={50} y={46} w={58} rows={[1, .7]} gap={9} h={5} c={K.ink} /><Print x={50} y={66} w={58} rows={[1, .95, 1, .8]} gap={7} /><rect x="50" y="94" width="36" height="9" fill={K.club} /><Mark c={c} x={54} y={99} w={32} /><rect x="43.4" y="5.4" width="71.2" height="105.2" fill="none" stroke={K.faint} /></g>
  if (v === 'caption') return <Fan n={c.art.n ?? 1} dx={10} dy={34} rot={5}>{i => <g transform="translate(0 0)"><rect x="17" y="37" width="130" height="50" fill={K.shade} /><Grain c={c}><rect x="14" y="33" width="130" height="50" fill={url(c, 'p')} /></Grain><Print x={24} y={46} w={108} rows={[1, .8]} gap={10} h={3.4} c={K.ink} /><path d="M24 72h20M88 72h20" stroke={K.club} strokeWidth="3" /><Hand x={48} y={74} w={34} id={'c1' + i} /><Hand x={111} y={74} w={28} id={'c2' + i} c={K.red} /></g>}</Fan>
  // a page: what is on it is what it is
  const wide = v === 'fixtures' || v === 'table' || v === 'rota' || v === 'plan' || v === 'squares' || v === 'sheet'
  const [x, y, w, h] = wide ? [20, 8, 120, 104] : [36, 5, 88, 110]
  const inner = v === 'list' ? <>{[22, 37, 52, 67, 82, 97].map((q, i) => <g key={q}><path d={`M${x + 8} ${q + 4}h${w - 16}`} stroke={K.faint} strokeWidth=".9" /><Hand x={x + 13} y={q} w={[50, 42, 56, 38, 52, 30][i]!} id={c.id + i} c={mark === 'circled' ? (i === 0 ? K.pencil : K.ink) : pc} sw={1.9} a={5.5} /></g>)}{mark === 'circled' ? <path d="M74 9c34 -5 42 17 4 19s-46 -12 -14 -18s26 -1 34 1" stroke={K.red} strokeWidth="2.2" fill="none" strokeLinecap="round" /> : null}</>
    : v === 'set' ? <>{[20, 35, 50, 65, 80].map((q, i) => <g key={q}><circle cx={x + 11} cy={q - 2} r="1.8" fill={K.ink} /><Hand x={x + 18} y={q} w={[52, 40, 58, 46, 34][i]!} id={'sl' + i} c={K.ink} sw={3} a={7} /></g>)}<path d={`M${x + 4} 1h20v9h-20zM${x + w - 24} 1h20v9h-20z`} fill={K.dark2} opacity=".85" /><path d={`M${x + 12} 93h60`} stroke={K.ink} strokeWidth="2.6" /></>
      : v === 'yeses' ? <>{[26, 58, 90].map((q, i) => <g key={q}><Hand x={x + 8} y={q} w={34} id={'y' + i} c={[K.pen, K.ink, K.red][i]} sw={2.2} a={7} /><path d={`M${x + 52} ${q - 7}l8 11l18 -24`} stroke={[K.pen, K.ink, K.red][i]} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>)}</>
        : v === 'calendar' ? <><rect x={x} y={y} width={w} height="22" fill={url(c, 'c')} /><path d={[0, 1, 2, 3].map(i => `M${x + 12 + i * 21} ${y - 2}v9`).join('')} stroke={K.metalL} strokeWidth="3" strokeLinecap="round" />{[...Array(20)].map((_, i) => <rect key={i} x={x + 8 + (i % 5) * 15} y={36 + Math.floor(i / 5) * 18} width="11" height="13" fill={K.shade} opacity=".35" />)}<path d="M84 48c15 -5 22 14 5 17s-24 -10 -8 -16" stroke={K.red} strokeWidth="2.8" fill="none" /></>
          : v === 'fixtures' ? <><rect x={x} y={y} width={w} height="17" fill={url(c, 'c')} />{[0, 1, 2, 3, 4, 5].map(i => <g key={i}><Print x={x + 8} y={35 + i * 13} w={20} rows={[1]} h={3.4} c={K.ink} /><Print x={x + 36} y={35 + i * 13} w={52} rows={[[.8, .6, .95, .7, .5, .85][i]!]} h={3.4} /></g>)}<path d="M52 41c44 -7 72 2 60 8s-76 6 -62 -5" stroke={K.pen} strokeWidth="2.2" fill="none" /><path d="M54 78c40 -8 70 0 58 8s-74 5 -62 -5" stroke={K.red} strokeWidth="2.2" fill="none" /><circle cx={80} cy={9} r="7" fill={url(c, 'm')} /></>
            : v === 'table' ? <><rect x={x} y={y} width={w} height="14" fill={K.ink} />{[...Array(8)].map((_, i) => <g key={i}>{i === 0 && <rect x={x} y={25} width={w} height="11" fill={K.club} opacity=".9" />}<Print x={x + 14} y={30.5 + i * 11} w={50} rows={[[.8, .9, .6, .75, .95, .55, .7, .8][i]!]} h={3.6} c={i ? K.soft : K.two} /><path d={`M${x + 78} ${30.5 + i * 11}h34`} stroke={i ? K.soft : K.two} strokeWidth="4" strokeDasharray="4 6" /></g>)}</>
              : v === 'rota' ? <><path d={[0, 1, 2, 3, 4].map(i => `M${x + 6} ${22 + i * 20}h${w - 12}`).join('') + [0, 1, 2, 3].map(i => `M${x + 34 + i * 26} 14v88`).join('')} stroke={K.soft} strokeWidth="1.2" />{[0, 1, 2, 3].flatMap(r => [0, 1, 2].map(q => (r + q) % 3 !== 2 && <Hand key={`${r}${q}`} x={x + 37 + q * 26} y={35 + r * 20} w={18} id={`ro${r}${q}`} c={[K.pen, K.red, K.ink][(r * 2 + q) % 3]} sw={1.8} a={5} />))}<Print x={x + 8} y={33} w={20} rows={[1, .8, .9, .6]} gap={20} h={3} c={K.ink} /></>
                : v === 'plan' ? <><path d={`M${x + 12} 92V44h34v-18h36v28h24v38z`} fill="none" stroke={K.pen} strokeWidth="2.6" strokeLinejoin="round" /><circle cx={x + 12} cy="92" r="5" fill={K.club} /><path d={`M${x + 94} 84l12 12m0 -12l-12 12`} stroke={K.red} strokeWidth="4.4" strokeLinecap="round" /><path d={`M${x + 62} 104q-24 8 -44 -6M${x + 18} 104v-7h8`} stroke={K.pencil} strokeWidth="1.8" fill="none" /><Hand x={x + 14} y={24} w={26} id="pl" sw={2} a={6} /><Hand x={x + 86} y={36} w={26} id="pm" /></>
                  : v === 'squares' ? <>{[0, 1, 2, 3, 4, 5].map(i => { const sx = x + 6 + (i % 3) * 37, sy = 15 + Math.floor(i / 3) * 47, gap = c.id === 'last-square' ? i === 5 : i === 4; return <g key={i}><rect x={sx} y={sy} width="33" height="41" fill={gap ? 'none' : [K.club, K.two, K.glass, K.club, K.paper2, K.two][i]} stroke={K.soft} strokeWidth="1.4" strokeDasharray={gap ? '4 3' : undefined} opacity={gap ? 1 : .85} />{!gap && <Hand x={sx + 6} y={sy + 25} w={20} id={'sq' + i} c={i % 3 === 0 ? K.two : K.ink} sw={2} a={8} />}</g> })}</>
                    : v === 'scores' ? <>{[34, 80].map((q, i) => <g key={q}><rect x={x + 8} y={q - 15} width="26" height="28" fill={K.ink} /><rect x={x + 54} y={q - 15} width="26" height="28" fill={K.ink} /><path d={`M${x + 40} ${q}h8`} stroke={K.ink} strokeWidth="4" /><path d={`M${x + 16} ${q}h10M${x + 62} ${q}h10`} stroke={i ? K.club : K.two} strokeWidth="6" strokeLinecap="round" /></g>)}<path d={`M${x + 6} 57h${w - 12}`} stroke={K.faint} strokeWidth="1.4" strokeDasharray="3 3" /></>
                      : v === 'scorebox' ? <><Print x={x + 8} y={18} w={70} rows={[.8, .55]} gap={9} h={3.4} c={K.ink} /><rect x={x + 8} y="38" width="30" height="34" fill="none" stroke={K.ink} strokeWidth="2.8" /><rect x={x + 50} y="38" width="30" height="34" fill="none" stroke={K.ink} strokeWidth="2.8" /><path d={`M${x + 41} 55h6`} stroke={K.ink} strokeWidth="3.4" /><Print x={x + 8} y={86} w={70} rows={[1, .9, .6]} gap={8} /></>
                        : v === 'margin' ? <><path d={`M${x + 24} 5v110`} stroke={K.red} strokeWidth="1.3" /><Print x={x + 31} y={16} w={48} rows={[1, .9, 1, .8, .95, 1, .7, 1, .85, .6]} gap={9.5} /><path d={`M${x + 7} 42l5 -5v20M${x + 6} 57h12`} stroke={K.pencil} strokeWidth="2.6" fill="none" strokeLinecap="round" /><path d={`M${x + 20} 48h9`} stroke={K.pencil} strokeWidth="1.6" /></>
                          : v === 'page' ? <><path d={[...Array(8)].map((_, i) => `M${x + 6} ${20 + i * 12}h${w - 12}`).join('')} stroke={K.pen} strokeWidth=".7" opacity=".45" />{hands(c.id, x + 9, 18, [60, 68, 54, 70, 62, 66, 48, 30], 12)}</>
                            : v === 'sheet' ? <Print x={x + 10} y={22} w={100} rows={[.5, 0, 1, .9, .95, .8, 1, .4]} gap={11} h={2.6} />
                              : <>{hands(c.id, x + 10, 28, mark === 'signed-twice' ? [62, 48] : mark === 'circled' ? [60, 40] : [62, 54, 66, 40], 18, {c: pc, sw: 2.2, a: 7})}{mark === 'signed-twice' ? hands(c.id + 's', x + 14, 78, [56, 36], 18, {c: K.red, sw: 2.8, a: 9}) : null}{mark === 'circled' ? <><Hand x={x + 22} y={82} w={38} id="cir" sw={3} a={11} /><path d="M76 62c40 -4 44 32 4 33s-50 -25 -12 -32s28 -1 36 1" stroke={K.red} strokeWidth="2.8" fill="none" strokeLinecap="round" /></> : null}{mark === 'signed' ? <Hand x={x + 34} y={100} w={44} id="gn" sw={2.8} a={10} /> : null}</>
  return <g transform={`rotate(${wide ? -3 : 5} 80 60)`}><rect x={x + 3} y={y + 4} width={w} height={h} fill={K.shade} /><Grain c={c}><rect x={x} y={y} width={w} height={h} fill={url(c, v === 'page' || v === 'note' ? 'o' : 'p')} /></Grain>{inner}
    {wear === 'crease' && <Creases x={x} y={y} w={w} h={h} id={c.id} />}{wear === 'fold' && <><Fold x={x + w / 2} y0={y} y1={y + h} w={w / 2} /><path d={`M${x} ${y + h / 2}h${w}`} stroke={K.shade} strokeWidth="1.5" /></>}
    {mark === 'stamp' && <g transform={`translate(${x + w - 24} ${y + h - 22}) rotate(-14)`} fill="none" stroke={K.club}><circle r="15" strokeWidth="2.8" /><path d="M-7 0l5 6l10 -12" strokeWidth="3.4" /></g>}
    <rect x={x + .4} y={y + .4} width={w - .8} height={h - .8} fill="none" stroke={K.faint} strokeWidth=".9" /></g>
}
export const receipt: Draw = c => {
  const {v} = c.art, z = Array.from({length: 11}, (_, i) => `l3.2 ${i % 2 ? 4 : -4}l3.2 ${i % 2 ? -4 : 4}`).join(''), d = `M45 6H${45 + 70.4}V108${Array.from({length: 11}, () => 'l-3.2 4l-3.2 -4').join('')}Z`
  return <g transform="rotate(4 80 60)"><path d={d} fill={K.shade} transform="translate(2 3)" /><Grain c={c}><path d={d} fill={v === 'copy' ? K.glass : url(c, 'p')} /></Grain>
    {v === 'back' ? <g opacity=".22" transform="translate(160 0) scale(-1 1)"><Print x={52} y={20} w={56} rows={[1, .7, .9, .5]} gap={9} /></g> : <><path d={v === 'cab' ? 'M66 21l4 -7h20l4 7h6v8h-40v-8zM68 30h.1M92 30h.1' : 'M62 17h36'} stroke={v === 'deposit' ? K.club : K.ink} strokeWidth={v === 'cab' ? 3 : 6} fill="none" strokeLinecap="round" strokeLinejoin="round" />{[0, 1, 2, 3].map(i => <g key={i}><Print x={52} y={42 + i * 11} w={32} rows={[[.9, .7, 1, .6][i]!]} h={2.8} /><path d={`M96 ${42 + i * 11}h12`} stroke={K.soft} strokeWidth="3.4" strokeDasharray="3 1.5" /></g>)}<path d="M52 85h56" stroke={K.ink} strokeWidth="1.3" strokeDasharray="3 2" /><path d="M52 95h20M92 95h16" stroke={K.ink} strokeWidth="5" /></>}
    {c.art.mark === 'tally' && <Mark c={{...c}} x={50} y={36} w={50} />}{c.art.mark === 'tally' && <g transform="translate(0 26)"><Mark c={c} x={50} y={36} w={50} /></g>}{c.art.mark === 'stamp' && <Mark c={c} x={58} y={76} w={50} />}
    <path d={d} fill="none" stroke={K.faint} /></g>
}

/* ───────────── print ───────────── */
/** an irregular cut: scissors in a hurry */
const CUT = 'M40 9L122 6L124 62L120 113L77 110L38 114L36 60Z'
export const clipping: Draw = c => {
  const {v} = c.art
  const cut = <g transform="rotate(-4 80 60)"><path d={CUT} fill={K.shade} transform="translate(2.5 3.5)" /><Grain c={c}><path d={CUT} fill={url(c, 'o')} /></Grain><Print x={44} y={19} w={72} rows={[1, .62]} gap={10} h={6.5} c={K.ink} />
    <rect x="44" y="37" width="38" height="32" fill={K.dark2} />{man(63, 51, 1, K.metal)}<Print x={88} y={40} w={28} rows={[1, .9, 1, .8, 1]} gap={6.5} h={2} /><Print x={44} y={78} w={33} rows={[1, .95, 1, .9, .6]} gap={6.5} h={2} /><Print x={83} y={78} w={33} rows={[1, .9, 1, .5]} gap={6.5} h={2} />
    {c.art.wear === 'fold' && <><path d="M36 58h88" stroke={K.shade} strokeWidth="2" /><path d="M80 7v105" stroke={K.shade} strokeWidth="2" /><path d="M80 7l42 -1l2 54h-44z" fill={K.shade} opacity=".35" /></>}{v === 'profile' && <path d="M42 34h42v38h-42z" fill="none" stroke={K.club} strokeWidth="2.6" />}<path d={CUT} fill="none" stroke={K.faint} /></g>
  return v === 'letter' ? <><g transform="translate(-24 -4) scale(.92)">{cut}</g><g transform="translate(44 18) scale(.82)">{letter({...c, art: {look: 'letter'}})}</g></> : cut
}
export const newspaper: Draw = c => <g transform="rotate(-6 80 60)"><path d="M24 14h116v94h-116z" fill={K.shade} /><Grain c={c}><path d="M20 10h116v94h-116z" fill={url(c, 'o')} /><path d="M20 10h116v15h-116z" fill={c.art.v === 'back' ? url(c, 'c') : K.ink} /></Grain><Print x={27} y={17.5} w={56} rows={[1]} h={7} c={K.paper} /><Print x={27} y={35} w={102} rows={[1, .6]} gap={11} h={7} c={K.ink} />
  <rect x="27" y="55" width="50" height="33" fill={K.dark2} /><path d="M27 79q25 -8 50 0v9h-50z" fill={K.metalD} />{man(45, 68, 1, K.metal)}{man(60, 69, 1, K.metalL)}<Print x={84} y={57} w={20} rows={[1, .9, 1, .8, 1, .9]} gap={6.5} h={1.9} /><Print x={109} y={57} w={20} rows={[1, 1, .85, 1, .9, .5]} gap={6.5} h={1.9} /><Print x={27} y={95} w={50} rows={[1, .7]} gap={5} h={1.9} /><path d="M20 57h116" stroke={K.shade} strokeWidth="2.2" opacity=".7" /><path d="M20.5 10.5h115v93h-115z" fill="none" stroke={K.faint} /></g>
export const poster: Draw = c => {
  const {v, wear} = c.art
  if (v === 'rolled') return <g transform="rotate(-24 80 60)"><rect x="8" y="46" width="146" height="34" rx="6" fill={K.shade} /><rect x="6" y="42" width="142" height="34" rx="4" fill={url(c, 'o')} /><path d="M6 46h142M6 54h142" stroke={K.light} strokeWidth="3" opacity=".6" /><path d="M40 42h26v34h-26zM100 42h12v34h-12z" fill={url(c, 'c')} opacity=".85" /><ellipse cx="148" cy="59" rx="6.5" ry="17" fill={K.paper2} stroke={K.faint} /><path d="M148 46q5 13 0 25q-4 -10 0 -18q2 5 0 11" stroke={K.soft} strokeWidth="1.5" fill="none" /><path d="M82 41q5 18 0 36" stroke={K.red} strokeWidth="3.6" fill="none" /></g>
  const flip = v === 'down', crooked = v === 'crooked', bold = v === 'bold' || v === 'credit' || v === 'test'
  return <g transform={`rotate(${crooked ? 0 : 3} 80 60)`}><rect x="42" y="5" width="82" height="112" fill={K.shade} /><Grain c={c}><rect x="39" y="2" width="82" height="112" fill={url(c, 'p')} />
    <g transform={flip ? 'rotate(180 80 58)' : crooked ? 'translate(5 3) rotate(9 80 58) scale(.93)' : undefined}>
      {bold ? <><rect x="45" y="8" width="70" height="76" fill={url(c, 'c')} /><circle cx="80" cy="46" r="23" fill={K.two} /><path d="M80 30l14 10l-5 17h-18l-5 -17z" fill={K.club} /><path d="M45 74L115 20v14L45 88z" fill={K.ink} opacity=".85" /><Print x={47} y={94} w={66} rows={[1, .5]} gap={10} h={6} c={K.ink} /></>
        : <><rect x="45" y="8" width="70" height="74" fill={url(c, 'c')} /><path d="M45 60q35 -14 70 0v22h-70z" fill={K.dark2} /><circle cx="80" cy="30" r="9" fill={K.skin} /><path d="M71 28q0 -9 9 -9t9 9q-9 -5 -18 0z" fill={K.dark} /><path d="M80 40v20M80 42l-18 -14M80 42l19 -13M80 60l-9 20M80 60l12 18" stroke={K.two} strokeWidth="8" strokeLinecap="round" /><Print x={47} y={93} w={66} rows={[1, .6]} gap={11} h={7} c={K.ink} /></>}
    </g></Grain>
    {wear === 'smear' && <path d="M50 22q16 10 8 30t10 40M74 12q8 26 2 44t10 38M98 20q-8 22 4 40t-4 34" stroke={K.ink} strokeWidth="6.5" fill="none" opacity=".34" strokeLinecap="round" />}
    {wear === 'fold' && <><path d="M80 2v112M39 40h82M39 77h82" stroke={K.shade} strokeWidth="1.8" /><path d="M80 2h41v38h-41zM39 40h41v37h-41zM80 77h41v37h-41z" fill={K.shade} opacity=".35" /></>}
    {v === 'test' && <path d="M43 108h7m-3.5 -3.5v7M110 6h7m-3.5 -3.5v7M94 107h5v5h-5zM101 107h5v5h-5z" stroke={K.ink} strokeWidth="1.3" fill={K.club} />}
    {v === 'credit' && <Hand x={76} y={110} w={40} id={c.id} sw={2} a={6} />}
    {(v === undefined || v === 'down') && <path d="M39 2l8 0l-8 8zM121 2l-8 0l8 8zM121 114v-8l-8 8z" fill={K.fibre} stroke={K.faint} strokeWidth=".7" />}
    <rect x="39.4" y="2.4" width="81.2" height="111.2" fill="none" stroke={K.faint} /></g>
}
export const sketch: Draw = c => {
  const {v} = c.art, p = {fill: 'none', stroke: K.pencil, strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round'} as const
  const draw = v === 'goal' ? <g {...p}><path d="M34 74V34h58v40" stroke={K.pen} strokeWidth="3.4" /><path d="M44 34v36M54 34v36M64 34v36M74 34v36M84 34v36M34 46h58M34 58h58" strokeWidth="1" /><circle cx="78" cy="48" r="6" stroke={K.red} strokeWidth="2.6" /><path d="M118 92q-14 -34 -34 -41" stroke={K.red} strokeDasharray="4 4" /><circle cx="122" cy="80" r="5" /><path d="M122 85v12M122 88l-9 4M122 97l-6 9M122 97l8 7" /></g>
    : v === 'moves' ? <g {...p}><path d="M80 14v90" /><path d="M24 14h112v90h-112z" stroke={K.soft} /><path d="M32 88q12 -34 32 -40M56 44l9 4l-6 8" stroke={K.pen} strokeWidth="2.8" /><path d="M90 86q34 -6 32 -44M114 48l8 -8l6 9" stroke={K.red} strokeWidth="2.8" /><path d="M30 30l8 8m0 -8l-8 8M60 74l8 8m0 -8l-8 8M96 34l8 8m0 -8l-8 8" /><circle cx="46" cy="34" r="4.5" /><circle cx="70" cy="28" r="4.5" /><circle cx="110" cy="70" r="4.5" /><circle cx="98" cy="58" r="4.5" /></g>
      : v === 'shirt' ? <g {...p}><path d="M62 28L38 40l9 18l10 -4v44h46V54l10 4l9 -18l-24 -12q-18 13 -36 0z" strokeWidth="3" /><path d="M60 44l14 -10M58 58l36 -24M58 72l44 -30M58 86l44 -30M66 94l36 -24M82 97l20 -13" stroke={K.club} strokeWidth="4" opacity=".75" /><path d="M118 30l16 -10M118 94l14 8" strokeWidth="1.3" /></g>
        : v === 'mark' ? <g {...p}><circle cx="80" cy="58" r="33" /><circle cx="80" cy="58" r="25" strokeWidth="1.2" /><path d="M80 38l14 10v20l-14 12l-14 -12v-20zM80 38v42M66 48l28 20M94 48l-28 20" stroke={K.club} strokeWidth="3" /><path d="M24 22h16M32 14v16M118 100h16" strokeWidth="1.2" /></g>
          : v === 'thing' ? <g {...p}><rect x="46" y="46" width="60" height="42" rx="4" strokeWidth="3" /><path d="M56 46L98 24M54 58h26M54 66h26M54 74h26" /><circle cx="93" cy="66" r="8" stroke={K.pen} strokeWidth="2.6" /><path d="M40 96h74" strokeWidth="1.2" /></g>
            : <g {...p}><path d="M24 84h112M34 84V56q46 -26 92 0v28" strokeWidth="2.8" /><path d="M34 64q46 -22 92 0M34 74q46 -20 92 0" /><path d="M30 84V28M130 84V28M24 28h12v-8h-12zM124 28h12v-8h-12z" /><path d="M46 92v-8M80 92v-8M112 92v-8" stroke={K.red} strokeWidth="4" /><path d="M66 34l0 -16l18 5l-18 6" stroke={K.club} strokeWidth="3" /></g>
  if (v === 'envelope') return <><g opacity="1">{envelope(c)}</g><g transform="rotate(-4 80 60) translate(18 18) scale(.78)"><path d="M10 12h140v100h-140z" fill={K.paper} opacity=".0" />{sketch({...c, art: {look: 'sketch', v: 'goal'}}) && <g {...p} transform="translate(4 24)"><path d="M12 60V22h50v38" stroke={K.pen} strokeWidth="4" /><path d="M126 66q-24 -40 -76 -30" stroke={K.red} strokeWidth="3" strokeDasharray="5 5" /><circle cx="46" cy="38" r="7" stroke={K.red} strokeWidth="3" /><circle cx="130" cy="44" r="7" strokeWidth="3" /><path d="M130 51v17M130 56l-13 5M130 68l-8 13M130 68l11 11" strokeWidth="3" /></g>}</g></>
  return <Fan n={c.art.n ?? 1} dx={22} dy={12} rot={9}>{() => <g transform="rotate(-3 80 60)"><rect x="15" y="11" width="136" height="102" fill={K.shade} /><Grain c={c}><rect x="12" y="7" width="136" height="102" fill={url(c, 'p')} /></Grain>{draw}<rect x="12.4" y="7.4" width="135.2" height="101.2" fill="none" stroke={K.faint} /></g>}</Fan>
}

/* ───────────── the album ───────────── */
const oneSticker = (c: Ctx, x: number, y: number, w: number, k: number, empty = false) => { const h = w * 1.35, s = w / 40
  return empty ? <rect key={k} x={x} y={y} width={w} height={h} fill={K.shade} opacity=".55" stroke={K.soft} strokeWidth="1.2" strokeDasharray="3 2.5" />
    : <g key={k} transform={`translate(${x} ${y}) scale(${s})`}><rect width="40" height="54" rx="2" fill={K.white} /><rect x="2.5" y="2.5" width="35" height="49" fill={k % 2 ? url(c, 'c') : K.two} /><rect x="5.5" y="5.5" width="29" height="32" fill={K.glass} />{man(20, 18, 1.15, k % 2 ? K.two : K.club, [K.dark, K.woodD, K.dark2][k % 3])}<rect x="5.5" y="40" width="29" height="8" fill={K.paper} /><path d="M9 44h18" stroke={K.ink} strokeWidth="2.6" /><rect x=".4" y=".4" width="39.2" height="53.2" rx="2" fill="none" stroke={K.faint} strokeWidth=".8" /></g> }
export const sticker: Draw = c => {
  const {v} = c.art
  if (v === 'round') return <g><circle cx="82" cy="63" r="46" fill={K.shade} /><circle cx="80" cy="60" r="46" fill={K.white} /><circle cx="80" cy="60" r="41" fill={url(c, 'c')} /><path d="M58 52h44l-5 34h-34z" fill={K.two} /><path d="M58 52q22 -26 44 0" stroke={K.two} strokeWidth="4" fill="none" /><path d="M70 66h20M80 58v18" stroke={K.club} strokeWidth="5" /><path d="M112 27q16 14 14 34q-16 -4 -20 -14t6 -20z" fill={K.fibre} stroke={K.faint} strokeWidth=".9" /></g>
  if (v === 'square') return <g transform="rotate(-3 80 60)"><rect x="34" y="4" width="96" height="112" fill={url(c, 'o')} stroke={K.faint} />{oneSticker(c, 40, 10, 38, 1)}{oneSticker(c, 86, 10, 38, 2)}{oneSticker(c, 40, 64, 36, 5)}{oneSticker(c, 87, 63, 36, 9, true)}<path d="M98 88l7 8l13 -17" stroke={K.pen} strokeWidth="4" fill="none" strokeLinecap="round" /></g>
  if (v === 'back') return <g transform="rotate(-5 80 60)"><rect x="42" y="7" width="80" height="108" rx="4" fill={K.shade} /><Grain c={c}><rect x="39" y="4" width="80" height="108" rx="4" fill={url(c, 'o')} /></Grain><Print x={48} y={20} w={62} rows={[1, .8, .9, .6]} gap={9} /><circle cx="79" cy="92" r="11" fill="none" stroke={K.club} strokeWidth="3" /><Hand x={46} y={74} w={64} id={c.id} sw={3} a={13} /></g>
  return <Fan n={c.art.n ?? 1} dx={34} dy={8} rot={14}>{i => <g transform="rotate(-5 80 60)"><rect x="43" y="8" width="78" height="106" rx="4" fill={K.shade} /><Grain c={c}>{oneSticker(c, 40, 5, 78, c.art.n ? 1 : i + 1)}</Grain><path d="M46 11h22L52 60h-6z" fill={K.light} opacity=".4" /></g>}</Fan>
}
export const album: Draw = c => {
  const {v} = c.art
  const page = (x: number, k: number, gap: number) => [0, 1, 2, 3].map(i => oneSticker(c, x + (i % 2) * 32, 21 + Math.floor(i / 2) * 43, 28, k + i, i === gap))
  if (v === 'page' || v === 'first') return <g transform="rotate(-3 80 60)"><rect x="33" y="5" width="100" height="112" fill={K.shade} /><Grain c={c}><rect x="30" y="2" width="100" height="112" fill={url(c, 'o')} /><rect x="30" y="2" width="100" height="12" fill={url(c, 'c')} /></Grain>{[0, 1, 2, 3, 4, 5].map(i => oneSticker(c, 37 + (i % 3) * 30, 20 + Math.floor(i / 3) * 45, 26, i + 1, v === 'first' ? i > 1 : i === 4))}</g>
  if (v === 'halves') return <g transform="rotate(-2 80 60)"><Grain c={c}><rect x="10" y="7" width="140" height="106" fill={url(c, 'o')} stroke={K.faint} /></Grain><g transform="translate(20 -2) scale(.72) rotate(-5 80 60)"><g transform="translate(-14 6)"><Half c={{...c, art: {look: 'stub', v: 'match'}}} k="a" side="start" /></g></g><g transform="translate(28 34) scale(.72) rotate(4 80 60)"><Half c={{...c, art: {look: 'stub', v: 'match'}}} k="b" /></g><path d="M18 26l0 -10l10 0zM132 16l10 0l0 10zM18 94l0 10l10 0zM142 94l0 10l-10 0z" fill={K.ink} /></g>
  return <g transform="rotate(-3 80 60)"><path d="M6 18q38 -10 74 4q36 -14 74 -4v90q-38 -8 -74 4q-36 -12 -74 -4z" fill={url(c, 'c')} /><Grain c={c}><path d="M10 14q36 -9 70 5v86q-34 -12 -70 -4z" fill={url(c, 'o')} /><path d="M150 14q-36 -9 -70 5v86q34 -12 70 -4z" fill={url(c, 'p')} /></Grain>{page(17, 1, -1)}{page(86, 4, 3)}<path d="M80 19v86" stroke={K.shade} strokeWidth="4" /></g>
}
export const packet: Draw = c => c.art.v === 'sweets' ? <g transform="rotate(-9 80 60)"><path d="M44 14l72 0l4 96h-80z" fill={K.shade} transform="translate(3 3)" /><path d="M44 12h72l4 96h-80z" fill={url(c, 'c')} /><path d="M44 12h72l.5 9h-73zM40.5 99h79l.5 9h-80z" fill={url(c, 'm')} /><ellipse cx="80" cy="58" rx="28" ry="19" fill={K.two} /><path d="M62 58h36" stroke={K.club} strokeWidth="9" strokeLinecap="round" /><path d="M54 24l-6 70" stroke={K.light} strokeWidth="5" opacity=".5" /></g>
  : <g transform="rotate(-7 80 60)"><rect x="45" y="9" width="76" height="106" fill={K.shade} /><rect x="42" y="5" width="76" height="106" fill={url(c, 'c')} /><path d="M42 5h76v8h-76zM42 103h76v8h-76z" fill={url(c, 'm')} /><path d={[...Array(12)].map((_, i) => `M${45 + i * 6.4} 5v8M${45 + i * 6.4} 103v8`).join('')} stroke={K.metalD} strokeWidth="1" />{oneSticker(c, 62, 34, 36, 2)}<path d="M50 20l-3 78" stroke={K.light} strokeWidth="6" opacity=".4" /><Print x={56} y={23} w={48} rows={[1]} h={7} c={K.two} /></g>

/* ───────────── maps and books ───────────── */
export const map: Draw = c => <g transform="rotate(-4 80 60)"><path d="M10 20l34 -9l36 9l36 -9l34 9v86l-34 -9l-36 9l-36 -9l-34 9z" fill={K.shade} transform="translate(2 4)" /><Grain c={c}><path d="M10 20l34 -9v86l-34 9z" fill={url(c, 'p')} /><path d="M44 11l36 9v86l-36 -9z" fill={K.paper2} /><path d="M80 20l36 -9v86l-36 9z" fill={url(c, 'p')} /><path d="M116 11l34 9v86l-34 -9z" fill={K.paper2} /></Grain>
  <path d="M10 78q34 -26 62 -12t78 -22v18q-42 30 -78 20t-62 14z" fill={K.other} opacity=".45" /><path d="M22 16v88M10 50l140 -14M58 14l24 90M102 14l-8 86M132 14v88M10 34l70 8" stroke={K.metal} strokeWidth="2.2" fill="none" /><path d="M96 58h16v13h-16zM30 26h12v9h-12z" fill={K.green} opacity=".75" />
  <path d="M26 92q16 -46 46 -42t54 -24" stroke={c.art.v === 'road' ? K.red : K.club} strokeWidth="3.4" fill="none" strokeDasharray={c.art.v === 'mark' ? '0' : '7 4'} opacity={c.art.v === 'mark' ? 0 : 1} />{c.art.v === 'mark' ? <path d="M92 40l15 16m0 -16l-15 16" stroke={K.red} strokeWidth="6" strokeLinecap="round" /> : <><circle cx="26" cy="92" r="4.5" fill={K.ink} /><path d="M126 30q-9 -11 0 -17q9 6 0 17z" fill={K.red} /></>}{c.art.v === 'road' && [[46, 58], [74, 50], [102, 41]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.6" fill={K.white} stroke={K.red} strokeWidth="2" />)}</g>
export const book: Draw = c => {
  const {v} = c.art
  if (v === 'open' || v === 'ledger') { const led = v === 'ledger'
    return <g transform="rotate(-3 80 60)"><path d="M5 20q38 -9 75 4q37 -13 75 -4v89q-38 -7 -75 4q-37 -11 -75 -4z" fill={led ? K.green : url(c, 'c')} /><Grain c={c}><path d="M10 15q35 -8 70 5v86q-35 -11 -70 -4z" fill={url(c, 'o')} /><path d="M150 15q-35 -8 -70 5v86q35 -11 70 -4z" fill={url(c, 'p')} /></Grain>
      {led ? <><path d={[0, 1, 2, 3, 4, 5].map(i => `M14 ${31 + i * 12}q32 -4 62 4M84 ${35 + i * 12}q30 -8 62 -4`).join('') + 'M50 18v82M62 20v82M118 18v80M132 17v82'} stroke={K.pen} strokeWidth=".9" fill="none" opacity=".55" />{[0, 1, 2, 3, 4].map(i => <g key={i}><Hand x={15} y={29 + i * 12} w={[30, 24, 32, 20, 28][i]!} id={'le' + i} c={c.art.mark === 'pencil' ? K.pencil : K.ink} /><Hand x={86} y={32 + i * 12} w={[26, 30, 18, 28, 14][i]!} id={'lf' + i} c={c.art.mark === 'pencil' ? K.pencil : K.ink} /><path d={`M120 ${30 + i * 12}h9M136 ${29 + i * 12}h9`} stroke={i === 4 ? K.red : K.soft} strokeWidth="4" strokeDasharray="2.5 1.3" /></g>)}</> : <>{hands(c.id, 16, 32, [54, 46, 56, 50, 30], 13)}<rect x="90" y="28" width="50" height="36" fill={K.glass} stroke={K.faint} />{man(107, 44, 1.2, K.club)}{man(123, 45, 1.2, K.dark2)}{hands(c.id + 'r', 90, 78, [48, 36], 13)}</>}<path d="M80 20v86" stroke={K.shade} strokeWidth="4" /></g> }
  if (v === 'zine') return <g transform="rotate(-5 80 60)"><path d="M42 7h80v108h-80z" fill={K.shade} /><path d="M41 6h79v107h-79z" fill={K.paper2} /><Grain c={c}><rect x="38" y="3" width="80" height="108" fill={url(c, 'p')} /></Grain><path d="M44 10h34v13h-34z" fill={K.ink} transform="rotate(-3 60 16)" /><path d="M74 13h38v13h-38z" fill={K.club} transform="rotate(2 92 20)" /><path d="M49 16.5h24M80 19.5h26" stroke={K.paper} strokeWidth="5" strokeDasharray="6 2" /><rect x="46" y="34" width="44" height="42" fill={K.dark2} transform="rotate(-2 68 55)" />{man(68, 53, 1.7, K.metalL)}<Print x={96} y={38} w={16} rows={[1, .8, 1, .7, .9]} gap={7} h={2.4} c={K.ink} /><Hand x={48} y={92} w={58} id="zn" c={K.ink} sw={2.6} a={8} /><Print x={48} y={101} w={58} rows={[1]} h={2.4} /><path d="M39.5 30v8M39.5 78v8" stroke={K.metalD} strokeWidth="2.4" /></g>
  if (v === 'book') return <g transform="rotate(-7 80 60)"><path d="M40 12h78a4 4 0 0 1 4 4v94h-78a6 6 0 0 1 -6 -6v-86a6 6 0 0 1 2 -6z" fill={K.shade} transform="translate(3 3)" /><path d="M44 100h76v10h-76a5 5 0 0 1 0 -10z" fill={K.paper} /><path d="M46 104h74M46 107h74" stroke={K.faint} /><path d="M44 8h76v92h-76a6 6 0 0 0 -6 5v-91a6 6 0 0 1 6 -6z" fill={K.otherD} /><path d="M50 8v92" stroke={K.shade} strokeWidth="2" /><Print x={62} y={30} w={46} rows={[1, .6]} gap={11} h={6} c={K.paper} /></g>
  const diary = v === 'diary', spiral = v === 'spiral'
  return <g transform="rotate(5 80 60)"><rect x="42" y="7" width="82" height="108" rx="5" fill={K.shade} /><rect x="41" y="5" width="80" height="108" rx="4" fill={K.paper2} /><Grain c={c}><rect x="38" y="3" width="82" height="107" rx="5" fill={diary ? url(c, 'd') : spiral ? url(c, 'c') : K.other} /></Grain>
    {spiral ? <path d={[...Array(9)].map((_, i) => `M${43 + i * 9} 8v-7`).join('')} stroke={K.metalL} strokeWidth="3.2" strokeLinecap="round" /> : <rect x="38" y="3" width="9" height="107" rx="4" fill={K.shade} />}
    {diary ? <><path d="M107 3v107" stroke={K.club} strokeWidth="5" /><path d="M66 107l0 11l5 -4l5 4v-11z" fill={K.club} /><path d="M58 34h38v22h-38z" fill="none" stroke={K.metalL} strokeWidth="1.6" /><path d="M65 45h24" stroke={K.metalL} strokeWidth="4" /></> : <><rect x="56" y="28" width="50" height="28" fill={K.paper} /><Hand x={61} y={42} w={38} id={c.id} sw={2.2} a={7} /><Hand x={61} y={51} w={26} id={c.id + 2} />{v === 'log' && <path d="M58 72h9v9h-9zM58 88h9v9h-9zM60 76l2.5 3l6 -8M75 76h26M75 92h20" stroke={K.paper} strokeWidth="2.2" fill="none" />}</>}
  </g>
}
/** one sheet of six hundred: a square of colour, creased, and the corner of something bigger on it */
export const sheet: Draw = c => <g transform="rotate(-5 80 60)"><path d="M28 8h106v104h-106z" fill={K.shade} transform="translate(3 3)" /><Grain c={c}><path d="M28 8h106v104h-106z" fill={url(c, 'c')} /><path d="M28 112V62q52 4 62 50z" fill={K.two} /></Grain><Creases x={28} y={8} w={106} h={104} id={c.id} /><path d="M81 8v104M28 60h106" stroke={K.shade} strokeWidth="1.8" /></g>
export const bracket: Draw = c => <g transform="rotate(-2 80 60)"><path d="M8 10h144v100h-144z" fill={K.shade} transform="translate(2 3)" /><Grain c={c}><path d="M8 10h144v100h-144z" fill={K.wood} /></Grain><path d="M8 22h144M8 40h144M8 58h144M8 76h144M8 94h144" stroke={K.woodD} strokeWidth=".8" opacity=".5" />
  <path d="M40 24h12v20h-12M40 72h12v20h-12M52 34h14v48h-14M66 58h10M120 24h-12v20h12M120 72h-12v20h12M108 34h-14v48h14M94 58h-10" stroke={K.ink} strokeWidth="3" fill="none" />{[24, 44, 72, 92].flatMap((y, i) => [<rect key={'a' + y} x="14" y={y - 6} width="26" height="12" fill={i === 1 ? K.club : K.paper} />, <rect key={'b' + y} x="120" y={y - 6} width="26" height="12" fill={i === 2 ? K.two : K.paper} />])}<circle cx="80" cy="58" r="6.5" fill={K.club} stroke={K.ink} strokeWidth="2" /></g>
