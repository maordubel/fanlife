/** LIFE · a computer gets the street its card can draw (owner, 27.12.2026: "on a computer it is terribly slow"; look/card.ts) */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {cardOf} from '@/lib/life/rush-render/look/card'
import {deskCityLadder} from '@/lib/life/rush-render/look/sharp'

describe('LIFE · the computer\'s own card', () => {
  it('a card inside the processor, or an old one, is small', () => {
    for (const n of ['ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x000046A8) Direct3D11)', 'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11)', 'ANGLE (AMD, AMD Radeon(TM) Vega 8 Graphics Direct3D11)', 'ANGLE (Intel, Intel(R) Arc(TM) Graphics Direct3D11)', 'ANGLE (NVIDIA, NVIDIA GeForce MX150 Direct3D11)', 'ANGLE (NVIDIA, NVIDIA GeForce GTX 750 Ti Direct3D11)', 'Intel(R) HD Graphics, or similar']) expect(cardOf(n), n).toBe('small')
  })
  it('a card of its own, and an Apple chip, is strong', () => {
    for (const n of ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU Direct3D11)', 'ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 Ti Direct3D11)', 'ANGLE (AMD, AMD Radeon RX 6600 XT Direct3D11)', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', 'Apple GPU', 'ANGLE (Intel, Intel(R) Arc(TM) A750 Graphics Direct3D11)']) expect(cardOf(n), n).toBe('strong')
  })
  it('a browser that draws with the processor is told apart, and a name that says nothing is not guessed', () => {
    for (const n of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 'llvmpipe (LLVM 15.0.7, 256 bits)', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)']) expect(cardOf(n), n).toBe('soft')
    expect(cardOf(null)).toBeNull(); expect(cardOf('WebKit WebGL')).toBeNull()
  })
  it('its ladder starts at its own sharpness and goes under one pixel per pixel only at the end', () => {
    const l = deskCityLadder(1); expect(l.scales.map(s => +(s * l.max).toFixed(2))).toEqual([1, 0.85, 0.7]); expect(l.start).toBe(0)
    expect(deskCityLadder(2).max).toBe(1.25); expect(deskCityLadder(1, true).max).toBe(0.7)
  })
  it('a street that ran slow all the same is given up for the light one, on a page opened anew', () => {
    const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8'), h = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(s).toMatch(/if \(noteSlowCard\(\)\) o\.onSlow\?\.\(\)/); expect(h).toMatch(/onSlow: \(\) => \{ box\('slow card'\); freshPage\.current\(\) \}/)
  })
})
