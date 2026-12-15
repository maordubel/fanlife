import {createHash} from 'node:crypto'
/** eBay marketplace account deletion: the verification token registered at eBay and the exact endpoint (see the route) */
export const EBAY_DELETION_TOKEN='fanlife-ebay-deletion-2026-12-15-terrace-is-forever'
export const EBAY_DELETION_ENDPOINT='https://fanlife.dubelteam.com/api/shop/ebay/deletion'
export const challengeAnswer=(code:string)=>createHash('sha256').update(code).update(EBAY_DELETION_TOKEN).update(EBAY_DELETION_ENDPOINT).digest('hex')

