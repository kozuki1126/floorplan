import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FACADE_SPECIFICATION,
  FACADE_GLASS_TYPES,
  FACADE_MATERIAL_PRESETS,
  FACADE_SIGN_ILLUMINATIONS,
  MAX_FACADE_SIGN_CHARACTERS,
  normalizeFacadeSpecification,
} from './facadeSettings';

describe('facade settings', () => {
  it('returns deterministic defaults for legacy projects', () => {
    expect(normalizeFacadeSpecification()).toEqual(DEFAULT_FACADE_SPECIFICATION);
  });

  it('clamps and millimetre-quantizes authored design conditions', () => {
    expect(normalizeFacadeSpecification({
      preferredBayWidth: 1.23456,
      maximumBayWidth: 0.8,
      awningProjection: 9,
      targetGlazingRatio: 0.02,
      frameColor: 'invalid',
    })).toMatchObject({
      preferredBayWidth: 1.235,
      maximumBayWidth: 1.235,
      awningProjection: 3.5,
      targetGlazingRatio: 0.15,
      frameColor: DEFAULT_FACADE_SPECIFICATION.frameColor,
    });
  });

  it('normalizes new facade semantics without changing authored color overrides', () => {
    expect(normalizeFacadeSpecification({
      materialPreset: 'brushed-metal',
      glassType: 'bronze',
      signText: `  ${'景'.repeat(60)}  `,
      signIllumination: 'projected',
      signLetterHeight: 0.4236,
      frameColor: '#ABCDEF',
      panelColor: '#102030',
      accentColor: '#405060',
      glassTint: '#708090',
    })).toMatchObject({
      materialPreset: 'brushed-metal',
      glassType: 'bronze',
      signText: '景'.repeat(MAX_FACADE_SIGN_CHARACTERS),
      signIllumination: 'projected',
      signLetterHeight: 0.424,
      frameColor: '#abcdef',
      panelColor: '#102030',
      accentColor: '#405060',
      glassTint: '#708090',
    });
  });

  it('counts Unicode code points when applying the 48-character sign limit', () => {
    const normalized = normalizeFacadeSpecification({ signText: ` ${'🏬'.repeat(52)} ` });
    expect([...normalized.signText]).toHaveLength(48);
    expect(normalized.signText).toBe('🏬'.repeat(48));
  });

  it('keeps signage single-line and removes invalid XML control characters', () => {
    expect(normalizeFacadeSpecification({ signText: ' \tATELIER\nTOKYO\u0000 ' }).signText).toBe('ATELIER TOKYO');
  });

  it.each(FACADE_MATERIAL_PRESETS)('accepts material preset %s', (materialPreset) => {
    expect(normalizeFacadeSpecification({ materialPreset }).materialPreset).toBe(materialPreset);
  });

  it.each(FACADE_GLASS_TYPES)('accepts glass type %s', (glassType) => {
    expect(normalizeFacadeSpecification({ glassType }).glassType).toBe(glassType);
  });

  it.each(FACADE_SIGN_ILLUMINATIONS)('accepts sign illumination %s', (signIllumination) => {
    expect(normalizeFacadeSpecification({ signIllumination }).signIllumination).toBe(signIllumination);
  });

  it('falls back safely for unknown persisted enum values and clamps letter height', () => {
    expect(normalizeFacadeSpecification({
      materialPreset: 'paint' as never,
      glassType: 'mirror' as never,
      signIllumination: 'flashing' as never,
      signLetterHeight: 9,
    })).toMatchObject({
      materialPreset: DEFAULT_FACADE_SPECIFICATION.materialPreset,
      glassType: DEFAULT_FACADE_SPECIFICATION.glassType,
      signIllumination: DEFAULT_FACADE_SPECIFICATION.signIllumination,
      signLetterHeight: 1.2,
    });
  });
});
