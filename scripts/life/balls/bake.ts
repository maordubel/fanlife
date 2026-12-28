/**
 * LIFE · the balls as pictures (`lib/life/rush-render/look/balls.ts` draws them): a phone loads them instead of working them out.
 *   npx tsx scripts/life/balls/bake.ts        → public/life/balls/<kind>.webp and <kind>-relief.webp
 */
import sharp from 'sharp'
import {BALLS, BALL_W, ballPixels} from '../../../lib/life/rush-render/look/balls'

const main = async () => {
  for (const kind of BALLS) { const p = ballPixels(kind, BALL_W), raw = {raw: {width: BALL_W, height: BALL_W / 2, channels: 4 as const}}
    // (the picture's first row is the ball's top; a texture's is its foot)
    for (const [name, px] of [[kind, p.rgb], [`${kind}-relief`, p.slope]] as const) { const x = await sharp(Buffer.from(px), raw).flip().removeAlpha().webp({quality: name === kind ? 86 : 60, smartSubsample: true}).toFile(`public/life/balls/${name}.webp`); console.log(name, Math.round(x.size / 1024), 'KB') } }
}
void main()
