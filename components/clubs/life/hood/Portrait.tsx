/** LIFE · the hood — a person's picture, with his clothes in the club's own colour (lib/life/hood/portraits.ts). Any other picture as it is */
import type {SyntheticEvent} from 'react'
import {clothOf, ours} from '@/lib/life/hood/portraits'
import css from './portrait.module.css'

/** a picture that does not arrive leaves its place empty, never a broken frame beside his words */
const gone = (e: SyntheticEvent<HTMLImageElement>) => { e.currentTarget.style.visibility = 'hidden' }
export function Portrait({src, lazy, onError}: {src: string; lazy?: boolean; onError?: () => void}) {
  const cloth = clothOf(src), mask = cloth ? `url(${cloth})` : undefined, img = <img src={src} alt="" loading={lazy ? 'lazy' : undefined} decoding="async" onError={onError ?? gone} />
  return ours(src) ? <span className={css.pic}>{img}{mask && <i style={{maskImage: mask, WebkitMaskImage: mask}} aria-hidden="true" />}</span> : img
}
