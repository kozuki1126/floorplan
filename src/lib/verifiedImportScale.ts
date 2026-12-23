import { Box3, Vector3 } from 'three';

export interface ImportEnvelope {
  width: number;
  depth: number;
  height: number;
}

/** Proposed opt-in contract for a manifest already authenticated against the asset bytes.
 * A manufacturer name alone is not an authenticated manifest. Not connected to the importer yet.
 */
export interface VerifiedImportManifest {
  dimensionsMm: ImportEnvelope;
  fidelity: { dimensions: string };
  coordinateSystem: { anchor: string };
}

/** Verifies meter geometry and placement against mm dimensions. No scaling remedy is returned.
 * Null requires rejecting the certified-model substitution; free custom imports have a different policy.
 */
export function verifiedImportedFixtureScale(manifest: VerifiedImportManifest, bounds: Box3, fixtureDimensionsM: ImportEnvelope): 1 | null {
  const d = manifest.dimensionsMm;
  if (manifest.fidelity.dimensions !== 'manufacturer-listing-verified'
      || manifest.coordinateSystem.anchor !== 'support-plane-centered'
      || ![d.width, d.depth, d.height].every(v => Number.isInteger(v) && v > 0)
      || bounds.isEmpty() || ![...bounds.min.toArray(), ...bounds.max.toArray()].every(Number.isFinite)) return null;
  const size = bounds.getSize(new Vector3()), center = bounds.getCenter(new Vector3());
  const near = (actual: number, expected: number) => Number.isFinite(actual) && Math.abs(actual - expected) <= 1 + 1e-9;
  return near(size.x * 1000, d.width) && near(size.y * 1000, d.height) && near(size.z * 1000, d.depth)
      && near(fixtureDimensionsM.width * 1000, d.width)
      && near(fixtureDimensionsM.height * 1000, d.height)
      && near(fixtureDimensionsM.depth * 1000, d.depth)
      && near(center.x * 1000, 0) && near(bounds.min.y * 1000, 0) && near(center.z * 1000, 0) ? 1 : null;
}
