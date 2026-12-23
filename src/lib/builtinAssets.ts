import showcaseUrl from '../assets/builtin/hoshizaki-ssb48dt-v0.1.0-near.glb?inline';
import refrigeratorUrl from '../assets/builtin/hoshizaki-hr75bt3-v0.1.0-near.glb?inline';
import stoveUrl from '../assets/builtin/maruzen-m822e-v0.1.1-near.glb?inline';
import stoveFarUrl from '../assets/builtin/maruzen-m822e-v0.1.1-far.glb?inline';
import type { AssetModel } from '../types';
import { authenticateVerifiedNativeAsset, verifiedNativeManifestForPreset, type VerifiedNativeAsset } from './verifiedImportRegistry';

/** Independent, illustrative models bundled in the offline app. Metadata is
 * generated from its immutable registry; document metadata cannot supply a URL.
 * Models are decoded only on request, not during 2D placement or app startup.
 */
interface BuiltinRecord { manifest: VerifiedNativeAsset; asset: AssetModel; url: string; }
function record(presetId:string,lod:VerifiedNativeAsset['lod'],name:string,url:string): BuiltinRecord {
  const manifest=verifiedNativeManifestForPreset(presetId,lod);
  if(!manifest)throw new Error('組込モデルの実寸台帳が見つかりません');
  const token=`${presetId}-${manifest.revision}-${lod}-${manifest.sha256.slice(0,12)}`;
  return {
    manifest,url,asset:Object.freeze({
      id:`builtin-${token}`,name,mimeType:'model/gltf-binary',storageKey:`builtin:${token}`,byteLength:manifest.byteLength,updatedAt:'2026-12-23T00:00:00.000Z',
    }),
  };
}
const records=Object.freeze([
  record('hoshizaki-hr75bt3','near','HR-75BT3（組込・実寸独自モデル）',refrigeratorUrl),
  record('maruzen-m822e','near','M-822E（組込・実寸独自モデル）',stoveUrl),
  record('maruzen-m822e','far','M-822E（組込・軽量独自モデル）',stoveFarUrl),
  // Transparent showcase is a native export candidate; no far viewport LOD is bundled yet.
  record('hoshizaki-ssb48dt','near','SSB-48DT（組込・実寸独自モデル）',showcaseUrl),
]);
export function builtinAssetForPreset(presetId:string, lod:VerifiedNativeAsset['lod']='near'):AssetModel|null {
  return records.find(r=>r.manifest.presetId===presetId&&r.manifest.lod===lod)?.asset??null;
}
export function builtinManifestForPreset(presetId:string,lod:VerifiedNativeAsset['lod']='near'):VerifiedNativeAsset|null {
  return records.find(r=>r.manifest.presetId===presetId&&r.manifest.lod===lod)?.manifest??null;
}
export function isBuiltinAssetStorageKey(key:string):boolean {
  return records.some(r=>r.asset.storageKey===key);
}
export function isReservedBuiltinStorageKey(key:string):boolean {return key.startsWith('builtin:');}

export async function getBuiltinAssetBlob(key:string):Promise<Blob|null> {
  const entry=records.find(r=>r.asset.storageKey===key);
  if(!entry)return null;
  // Vite must produce a data URL; do not allow an arbitrary network source here.
  if(!entry.url.startsWith('data:'))throw new Error('組込GLBがオフライン形式ではありません');
  const response=await fetch(entry.url);
  const buffer=await response.arrayBuffer();
  const verified=await authenticateVerifiedNativeAsset(buffer);
  if(!verified||verified.sha256!==entry.manifest.sha256||verified.byteLength!==entry.manifest.byteLength)throw new Error('組込GLBのSHA256照合に失敗しました');
  return new Blob([buffer],{type:'model/gltf-binary'});
}
