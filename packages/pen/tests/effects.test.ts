import { describe, expect, test } from 'bun:test'

import type { PenNode } from '@open-pencil/pen'
import { expectDefined, getNodeOrThrow } from '@open-pencil/test-support/assert'

import { parseDocument } from './helpers/document'

function effectsOf(effect: PenNode['effect']) {
  return getNodeOrThrow(
    parseDocument([{ id: 'shape', type: 'rectangle', width: 100, height: 80, effect }]),
    'shape'
  ).effects
}

describe('parsePenFile — effects', () => {
  test('reads layer and background blurs', () => {
    expect(
      effectsOf([
        { type: 'blur', radius: 8 },
        { type: 'background_blur', radius: 4 }
      ]).map((effect) => [effect.type, effect.radius])
    ).toEqual([
      ['LAYER_BLUR', 8],
      ['BACKGROUND_BLUR', 4]
    ])
  })

  test('reads inner and outer shadows', () => {
    const [outer, inner] = effectsOf([
      { type: 'shadow', offset: { x: 6, y: 8 }, blur: 10, color: '#00000080' },
      { type: 'shadow', shadowType: 'inner', offset: { x: 4, y: 4 }, blur: 6, enabled: false }
    ])
    expect(outer).toMatchObject({
      type: 'DROP_SHADOW',
      offset: { x: 6, y: 8 },
      radius: 10,
      visible: true
    })
    expect(expectDefined(outer).color.a).toBeCloseTo(128 / 255)
    expect(inner).toMatchObject({ type: 'INNER_SHADOW', radius: 6, visible: false })
  })

  test('reads glass effects with refraction, depth, and blur', () => {
    const [glass, clamped, disabled] = effectsOf([
      { type: 'glass', tint: '#111110b8', refraction: 12, depth: 5, blur: 5 },
      { type: 'glass', refraction: 40, depth: 0, blur: 8 },
      { type: 'glass', enabled: false }
    ])
    expect(glass).toMatchObject({
      type: 'GLASS',
      visible: true,
      radius: 5,
      glass: {
        refraction: 0.6,
        depth: 5
      }
    })
    expect(clamped).toMatchObject({
      type: 'GLASS',
      visible: true,
      radius: 8,
      glass: {
        refraction: 1,
        depth: 1
      }
    })
    expect(disabled).toMatchObject({
      type: 'GLASS',
      visible: false,
      radius: 0,
      glass: {
        refraction: 0.5,
        depth: 20
      }
    })
  })

  test('skips shader effects', () => {
    expect(effectsOf({ type: 'shader', url: './fx.glsl' })).toEqual([])
  })
})
