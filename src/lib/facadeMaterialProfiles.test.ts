import { describe, expect, it } from 'vitest';
import { FACADE_GLASS_TYPES, FACADE_MATERIAL_PRESETS } from './facadeSettings';
import {
  FACADE_MATERIAL_ROLES,
  facadeMaterialProfileId,
  resolveFacadeMaterialProfile,
  resolveFacadeMaterialProfiles,
} from './facadeMaterialProfiles';

describe('facade material profiles', () => {
  it.each(FACADE_MATERIAL_PRESETS)('provides a complete finite PBR role schedule for %s', (preset) => {
    const profiles = resolveFacadeMaterialProfiles(preset, 'neutral');
    expect(Object.keys(profiles)).toEqual(FACADE_MATERIAL_ROLES);
    FACADE_MATERIAL_ROLES.forEach((role) => {
      const profile = profiles[role];
      expect(profile.id).toBe(facadeMaterialProfileId(preset, role, 'neutral'));
      expect(profile).toMatchObject({ preset, role });
      expect(profile.baseTint).toMatch(/^#[0-9a-f]{6}$/);
      expect(profile.roughness).toBeGreaterThanOrEqual(0);
      expect(profile.roughness).toBeLessThanOrEqual(1);
      expect(profile.metalness).toBeGreaterThanOrEqual(0);
      expect(profile.metalness).toBeLessThanOrEqual(1);
      expect(profile.clearcoat).toBeGreaterThanOrEqual(0);
      expect(profile.clearcoat).toBeLessThanOrEqual(1);
      expect(profile.environmentIntensity).toBeGreaterThan(0);
      expect(profile.microstructureProfile).not.toBe('');
      expect(Number.isInteger(profile.microstructureSeed)).toBe(true);
    });
  });

  it.each(FACADE_GLASS_TYPES)('derives a distinct deterministic profile for %s glazing', (glassType) => {
    const first = resolveFacadeMaterialProfile('warm-stone', 'glass', glassType);
    const second = resolveFacadeMaterialProfile('warm-stone', 'glass', glassType);
    expect(second).toEqual(first);
    expect(first.glassType).toBe(glassType);
    expect(first.id).toContain(`:glass:${glassType}`);
  });

  it('keeps role IDs unique and independent of consumer enumeration order', () => {
    const forward = FACADE_MATERIAL_ROLES.map((role) => resolveFacadeMaterialProfile('timber', role, 'bronze'));
    const reverse = [...FACADE_MATERIAL_ROLES].reverse().map((role) => resolveFacadeMaterialProfile('timber', role, 'bronze')).reverse();
    expect(reverse).toEqual(forward);
    expect(new Set(forward.map((profile) => profile.id)).size).toBe(FACADE_MATERIAL_ROLES.length);
    expect(new Set(forward.map((profile) => profile.microstructureSeed)).size).toBe(FACADE_MATERIAL_ROLES.length);
  });
});
