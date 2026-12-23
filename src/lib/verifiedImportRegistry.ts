import type { VerifiedImportManifest } from './verifiedImportScale';

/** Only independently authored, round-trip measured asset bytes with known provenance.
 * This does not establish manufacturer endorsement, appearance, installation or safety.
 * No GLB extras, imported document metadata or filename are admission credentials.
 */
export interface VerifiedNativeAsset extends VerifiedImportManifest {
  presetId: string;
  revision: string;
  lod: 'near' | 'mid' | 'far';
  sha256: string;
  byteLength: number;
  placementMode: 'floor' | 'surface';
}
const refrigerator = { presetId: 'hoshizaki-hr75bt3', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 750, depth: 650, height: 1910 }), placementMode: 'floor' as const };
const stove = { presetId: 'maruzen-m822e', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 600, depth: 320, height: 164 }), placementMode: 'surface' as const };
const showcase = { presetId: 'hoshizaki-ssb48dt', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 485, depth: 450, height: 1410 }), placementMode: 'floor' as const };
const common = { fidelity: Object.freeze({ dimensions: 'manufacturer-listing-verified' }), coordinateSystem: Object.freeze({ anchor: 'support-plane-centered' }) };
const VERIFIED_NATIVE_ASSETS: readonly VerifiedNativeAsset[] = Object.freeze([
  Object.freeze({ ...common, ...refrigerator, lod: 'near' as const, byteLength: 268784, sha256: '705859afede9bd4b42c32b9048cc81c8ebddc19dcbd5c41d8772f8fe9fc181ff' }),
  Object.freeze({ ...common, ...stove, lod: 'near' as const, byteLength: 247904, sha256: 'b20ac86e93711d9b4f05482e83f007770b82209912afe699adfd6037ad17579f' }),
  Object.freeze({ ...common, ...stove, lod: 'mid' as const, byteLength: 77916, sha256: 'ec4772544d0e603cde75489416f6b53a8a07e9f39f40a6e1faf6b19a80861be0' }),
  Object.freeze({ ...common, ...stove, lod: 'far' as const, byteLength: 27844, sha256: 'bf5fdf32b509a2b9a3b7c1325dceb8e8161ad9c052fc4f074a6a491e6473637d' }),
  Object.freeze({ ...common, ...showcase, lod: 'near' as const, byteLength: 293728, sha256: 'b037ca42022340a29cb941a582c0b482fdbf49d8fd679fed89d4f1214079fb9d' }),
  Object.freeze({ ...common, ...showcase, lod: 'mid' as const, byteLength: 84944, sha256: '3740fa8c8fca130fa365f963e8b43ce274836dd6e35dbad4b0c685dcd523d5e6' }),
  Object.freeze({ ...common, ...showcase, lod: 'far' as const, byteLength: 37968, sha256: '9b1dc4afd65f14c62e1b513325bc3f16dc8cb5a33bdcf6a69c610bd0158b07c4' }),
]);
/** Only hash sizes that might be known. Until then arbitrary GLBs use legacy free-fit. */
export async function authenticateVerifiedNativeAsset(buffer: ArrayBuffer): Promise<VerifiedNativeAsset | null> {
  const candidates = VERIFIED_NATIVE_ASSETS.filter(asset => asset.byteLength === buffer.byteLength);
  if (!candidates.length) return null;
  if (!globalThis.crypto?.subtle) throw new Error('実寸GLB候補のSHA256照合に対応していない環境です');
  const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', buffer));
  const sha256 = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
  return candidates.find(asset => asset.sha256 === sha256) ?? null;
}

/** Avoid reading arbitrary large files twice in the authored import UI. Actual bytes are still verified. */
export function hasVerifiedNativeAssetByteLength(byteLength:number):boolean {
  return VERIFIED_NATIVE_ASSETS.some(asset=>asset.byteLength===byteLength);
}

/** Exact source registry metadata, not a credential for a supplied file. */
export function verifiedNativeManifestForPreset(presetId: string, lod: VerifiedNativeAsset['lod'] = 'near'): VerifiedNativeAsset | null {
  return VERIFIED_NATIVE_ASSETS.find(asset=>asset.presetId===presetId&&asset.lod===lod)??null;
}
