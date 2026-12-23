import { describe, expect, it } from 'vitest';
import { FIXTURE_ASSET_PRESETS, resolveAssetRenderProfile } from './fixtureAssets';

describe('manufacturer worktable variants', () => {
  it('distinguishes the standard backguard model from the explicit NB with the same tabletop height', () => {
    const standard = FIXTURE_ASSET_PRESETS.find(p => p.id === 'tanico-tre-wt180')!;
    const nb = FIXTURE_ASSET_PRESETS.find(p => p.id === 'tanico-tre-wt180nb')!;
    expect(standard.model).toBe('TRE-WT-180');
    expect(nb.model).toBe('TRE-WT-180NB');
    expect([nb.widthMm, nb.depthMm, nb.heightMm]).toEqual([1800, 600, 850]);
    expect(standard.heightMm).toBe(850); // Existing support plane; not a certified complete envelope.
    expect(standard.sourceNote).toContain('全高未認証');
    expect(nb.sourceNote).toContain('バックガードなし');
    expect(resolveAssetRenderProfile(nb.id)).toEqual({ shapeKey: 'worktable-open', placementMode: 'floor' });
    expect(new Set(FIXTURE_ASSET_PRESETS.map(p => p.id)).size).toBe(FIXTURE_ASSET_PRESETS.length);
  });
});
