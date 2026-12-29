import type {Server} from 'node:http'
export type Site = {root: string; spa: boolean; cleanUrls: boolean; notFound: string | null; scheduled: RegExp[]; dir: string}
export function load(dir: string): Site
export function resolveFile(site: Site, pathname: string): string | null
export function makeServer(site: Site): Server
export function releaseFeed(xml: string, now?: number): string
export function byteRange(header: string | undefined, size: number): [number, number] | null | false
