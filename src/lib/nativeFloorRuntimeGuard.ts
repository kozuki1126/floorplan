import type {AssetModel,Fixture,FixtureTypeDefinition} from '../types';
import {NATIVE_REFERENCE_CATALOG} from './nativeCatalogData';
import {isNativeFloorReferenceId,nativeFloorAssetMetadata,nativeFloorFixtureIdentity,sameNativeFloorAsset} from './nativeFloorQualification';
export type NativeFloorState = Pick<import('../types').FloorplanDocument,'fixtures'|'fixtureTypes'|'assets'>;
export const reservedNativeFloorAsset=(id:unknown)=>typeof id==='string'&&id.startsWith('native-floor-v1:');
export const isNativeFloorFixture=(f:Fixture)=>isNativeFloorReferenceId(f.assetPresetId);
export const nativeFloorCatalogEntryForAsset=(asset:AssetModel)=>NATIVE_REFERENCE_CATALOG.find(e=>nativeFloorAssetMetadata(e)?.id===asset.id);
function hasNativeState(s:NativeFloorState){return s.fixtures.some(isNativeFloorFixture)||s.fixtureTypes.some(t=>reservedNativeFloorAsset(t.assetModelId))||s.assets.some(a=>reservedNativeFloorAsset(a.id)||reservedNativeFloorAsset(a.storageKey));}
export function validateNativeFloorBindings(s:NativeFloorState):boolean{
 if(!hasNativeState(s))return true;
 for(const f of s.fixtures){
  const t=s.fixtureTypes.find(t=>t.id===f.fixtureTypeId),a=s.assets.find(a=>a.id===t?.assetModelId);
  if(!isNativeFloorFixture(f)&&!reservedNativeFloorAsset(t?.assetModelId))continue;
  const e=NATIVE_REFERENCE_CATALOG.find(e=>e.id===f.assetPresetId);
  if(!e||!t||!a||s.fixtureTypes.filter(x=>x.id===t.id).length!==1||s.assets.filter(x=>x.id===a.id).length!==1||!nativeFloorFixtureIdentity(e,f,t,a))return false;
  if(s.fixtures.some(x=>x.supportFixtureId===f.id))return false;
 }
 for(const a of s.assets.filter(a=>reservedNativeFloorAsset(a.id)||reservedNativeFloorAsset(a.storageKey))){
  const e=nativeFloorCatalogEntryForAsset(a),m=e&&nativeFloorAssetMetadata(e);
  if(!m||!sameNativeFloorAsset(a,m))return false;
 }
 return true;
}
/** Ordinary mutations cannot add or modify this fixed-size reference kind. Deletion remains possible. */
export function legacyNativeFloorMutationAllowed(before:NativeFloorState,after:NativeFloorState):boolean{
 if(!hasNativeState(before)&&!hasNativeState(after))return true;
 if(!validateNativeFloorBindings(after))return false;
 for(const f of after.fixtures.filter(isNativeFloorFixture)){
  const old=before.fixtures.find(x=>x.id===f.id);
  if(!old||JSON.stringify(old)!==JSON.stringify(f))return false;
 }
 for(const t of after.fixtureTypes.filter(t=>reservedNativeFloorAsset(t.assetModelId))){
  const old=before.fixtureTypes.find(x=>x.id===t.id);
  if(!old||JSON.stringify(old)!==JSON.stringify(t))return false;
 }
 for(const a of after.assets.filter(a=>reservedNativeFloorAsset(a.id))){
  const old=before.assets.find(x=>x.id===a.id);
  if(!old||JSON.stringify(old)!==JSON.stringify(a))return false;
 }
 return true;
}
export function nativeFloorBindingForImport(f:Fixture,t:FixtureTypeDefinition,a:AssetModel){
 if(!isNativeFloorFixture(f)&&!reservedNativeFloorAsset(a.id))return undefined;
 const e=NATIVE_REFERENCE_CATALOG.find(e=>e.id===f.assetPresetId);
 if(!e||!nativeFloorFixtureIdentity(e,f,t,a))throw Error('床置参考の原寸・モデル識別不一致');
 return e;
}
