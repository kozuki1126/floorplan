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
  /** Optional identity from the authenticated registry, not caller-supplied GLB extras. */
  presetId?: string;
  revision?: string;
  dimensionsMm: ImportEnvelope;
  fidelity: { dimensions: string };
  coordinateSystem: { anchor: string };
}

/** Verifies meter geometry and placement against mm dimensions. No scaling remedy is returned.
 * Null requires rejecting the certified-model substitution; free custom imports have a different policy.
 */
export function verifiedImportedFixtureScale(manifest: VerifiedImportManifest, bounds: Box3, fixtureDimensionsM: ImportEnvelope): 1 | null {
  const d = manifest.dimensionsMm;
  // This manufacturer-listed fractional envelope is a reviewed exception;
  // arbitrary fractional metadata must not weaken existing integer admission.
  const ssu1 = manifest.presetId === 'toshibatec-ssu1-156-20deg';
  const agv = manifest.presetId === 'sdrs-agvg390x-handle4745';
  const mrs060 = manifest.presetId === 'galilei-mrs060fwsr2-15-closed-rear7435-reference';
  const declaredDimensionsValid = mrs060 ? manifest.revision === '0.1.0' && d.width === 602 && d.depth === 743.5 && d.height === 1500 : agv
    ? manifest.revision === '0.1.2' && d.width === 423 && d.depth === 474.5 && d.height === 1378
    : ssu1
    ? manifest.revision === '0.1.1' && d.width === 237 && d.depth === 200 && d.height === 657.5
    : [d.width, d.depth, d.height].every(v => Number.isInteger(v) && v > 0);
  if (manifest.fidelity.dimensions !== 'manufacturer-listing-verified'
      || manifest.coordinateSystem.anchor !== 'support-plane-centered'
      || !declaredDimensionsValid
      || bounds.isEmpty() || ![...bounds.min.toArray(), ...bounds.max.toArray()].every(Number.isFinite)) return null;
  const size = bounds.getSize(new Vector3()), center = bounds.getCenter(new Vector3());
  const near = (actual: number, expected: number) => Number.isFinite(actual) && Math.abs(actual - expected) <= (ssu1 || agv || mrs060 ? .05 : 1) + 1e-9;
  const fixtureNear = (actual: number, expected: number) => (ssu1 || agv || mrs060)
    ? Number.isFinite(actual) && Math.abs(actual - expected) <= 1e-6
    : near(actual, expected);
  return near(size.x * 1000, d.width) && near(size.y * 1000, d.height) && near(size.z * 1000, d.depth)
      && fixtureNear(fixtureDimensionsM.width * 1000, d.width)
      && fixtureNear(fixtureDimensionsM.height * 1000, d.height)
      && fixtureNear(fixtureDimensionsM.depth * 1000, d.depth)
      && near(center.x * 1000, 0) && near(bounds.min.y * 1000, 0) && near(center.z * 1000, 0) ? 1 : null;
}
