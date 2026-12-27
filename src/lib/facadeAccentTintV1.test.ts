import { describe, expect, it } from 'vitest';
import { resolveFacadeMaterialProfiles } from './facadeMaterialProfiles';
import { FACADE_ACCENT_TINT_AUTHORITY_V1, resolveFacadeAccentRenderTintV1, validateFacadeAccentTintSourceV1 } from './facadeAccentTintV1';

const profiles = resolveFacadeMaterialProfiles('timber', 'clear-low-e');
describe('explicit facade accent tint only (legacy profile remains exact)', () => {
  it('ignores existing stored color in absent legacy mode and emits no override metadata', () => {
    const source = validateFacadeAccentTintSourceV1(undefined, '#b18455');
    expect(source).toEqual({ ok: true });
    if (!source.ok) throw new Error('source');
    for (const profile of Object.values(profiles)) {
      expect(resolveFacadeAccentRenderTintV1(profile, source)).toEqual({ effectiveTint: profile.baseTint });
    }
  });
  it('accepts only exact optional marker and canonical hex, preserving profile scalars and identity', () => {
    const source = validateFacadeAccentTintSourceV1(FACADE_ACCENT_TINT_AUTHORITY_V1, '#6B452B');
    expect(source).toEqual({ ok: true, authority: FACADE_ACCENT_TINT_AUTHORITY_V1, tint: '#6b452b' });
    if (!source.ok) throw new Error('source');
    const original = { ...profiles.accent };
    expect(resolveFacadeAccentRenderTintV1(profiles.accent, source)).toEqual({
      effectiveTint: '#6b452b',
      metadata: {
        facadeMaterialTintAuthority: 'authored-accent-v1',
        facadeMaterialAuthoredTint: '#6b452b',
        facadeMaterialEffectiveTint: '#6b452b',
      },
    });
    expect(profiles.accent).toEqual(original);
    expect(profiles.accent.baseTint).toBe('#c18b54');
    expect(profiles.accent.id).toBe('facade-pbr-v1:timber:accent');
    expect(profiles.accent.microstructureProfile).toBe('end-grain-timber');
    for (const [role, profile] of Object.entries(profiles)) if (role !== 'accent') {
      expect(resolveFacadeAccentRenderTintV1(profile, source)).toEqual({ effectiveTint: profile.baseTint });
    }
  });
  it.each([null, true, false, [], {}, { schemaVersion: 2, mode: 'authored-accent-color' },
    { schemaVersion: 1, mode: 'panel' }, { schemaVersion: 1, mode: 'authored-accent-color', extra: true }])('rejects malformed explicit authority %j', (authority) => {
    expect(validateFacadeAccentTintSourceV1(authority, '#6b452b')).toEqual({ ok: false, reason: 'invalid-accent-authority' });
  });
  it.each([undefined, '', '#123', '#xyzxyz', 'transparent', 123])('rejects invalid explicit tint without fallback %j', (tint) => {
    expect(validateFacadeAccentTintSourceV1(FACADE_ACCENT_TINT_AUTHORITY_V1, tint)).toEqual({ ok: false, reason: 'invalid-accent-color' });
  });
});
