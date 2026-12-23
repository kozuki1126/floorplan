import { describe, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { verifiedImportedFixtureScale, type VerifiedImportManifest } from './verifiedImportScale';

const manifest: VerifiedImportManifest = {
  dimensionsMm: { width: 600, depth: 320, height: 164 },
  fidelity: { dimensions: 'manufacturer-listing-verified' },
  coordinateSystem: { anchor: 'support-plane-centered' },
};
const fixture = { width: 0.6, depth: 0.32, height: 0.164 };
const box = () => new Box3(new Vector3(-0.3, 0, -0.16), new Vector3(0.3, 0.164, 0.16));

describe('manufacturer verified import native scale admission', () => {
  it('accepts a native meter GLB and matches declared mm dimensions', () => {
    expect(verifiedImportedFixtureScale(manifest, box(), fixture)).toBe(1);
  });
  it('rejects fixture edits and undersized GLBs without offering fit scaling', () => {
    expect(verifiedImportedFixtureScale(manifest, box(), { ...fixture, width: 0.59 })).toBeNull();
    const narrow = box(); narrow.min.x += 0.005; narrow.max.x -= 0.005;
    expect(verifiedImportedFixtureScale(manifest, narrow, fixture)).toBeNull();
  });
  it('rejects displaced center and support plane', () => {
    expect(verifiedImportedFixtureScale(manifest, box().translate(new Vector3(.002, 0, 0)), fixture)).toBeNull();
    expect(verifiedImportedFixtureScale(manifest, box().translate(new Vector3(0, .002, 0)), fixture)).toBeNull();
  });
  it('does not round away an error over one millimetre', () => {
    expect(verifiedImportedFixtureScale(manifest, box(), { ...fixture, depth: .321 })).toBe(1);
    expect(verifiedImportedFixtureScale(manifest, box(), { ...fixture, depth: .321001 })).toBeNull();
  });
  it('rejects manifest uncertainty and invalid data', () => {
    expect(verifiedImportedFixtureScale({ ...manifest, fidelity: {dimensions: 'unverified'} }, box(), fixture)).toBeNull();
    expect(verifiedImportedFixtureScale({ ...manifest, coordinateSystem: {anchor: 'unknown'} }, box(), fixture)).toBeNull();
    expect(verifiedImportedFixtureScale({ ...manifest, dimensionsMm: { ...manifest.dimensionsMm, width: 0 } }, box(), fixture)).toBeNull();
    expect(verifiedImportedFixtureScale(manifest, box(), { ...fixture, height: NaN })).toBeNull();
    expect(verifiedImportedFixtureScale(manifest, new Box3(), fixture)).toBeNull();
  });
});
