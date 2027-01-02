import type {CatalogEntry,AxisTuple} from './nativeCatalogRelease';
import {floorNativeEnvelope} from './nativeCatalogRelease';
import type {AssetModel,Fixture,FixtureTypeDefinition} from '../types';
type QualifiedPin=Readonly<{id:string;revision:string;manufacturer:string;model:string;min:AxisTuple;max:AxisTuple;sha:string;bytes:number;warning?:string}>;
/** Isolated explicit first-three allowlist. Geometry-only reference, not real installation or load. */
const pins:readonly QualifiedPin[]=Object.freeze([
 {id:'native-168-bka-bcy103s',revision:'1',manufacturer:'三洋スーパースタンド',model:'BKA-BCY103S',min:[-450,0,-335],max:[450,1500,335],sha:'f006f248f13342e4faa463ad0242425086083d84ac61b194eae20071b17dda14',bytes:32620},
 {id:'native-170-bkh-ns103',revision:'1',manufacturer:'三洋スーパースタンド',model:'BKH-NS103',min:[-450,0,-550],max:[450,470,550],sha:'9c88505f8019e019e9255385be83f5706005eb3a5b49b6a4d5116466bc32e471',bytes:14200},
 {id:'native-173-61-834-90-1',revision:'1',manufacturer:'ストア・エキスプレス',model:'61-834-90-1',min:[-402,0,-209.5],max:[402,1350,209.5],sha:'6f5055212db1f04742fa69f7b64020de9e026f89f2cec20ce9480dc11f100902',bytes:38068},
 {id:'native-020-tsu-790-n1wcf2',revision:'1',manufacturer:'東芝テック',model:'TSU-790-N1WCF2',min:[-932.5,0,-225],max:[932.5,680,225],sha:'fa021e53529e56667ff7bb016a5c172cdf8a03a21feee3b21dbd7a8ebbf71134',bytes:44908,warning:'補助天板は左側の参考姿勢。奥行の内訳・接合部・引出し動作は未認証。'},
 {id:'native-132-bhd-126n',revision:'1',manufacturer:'マルゼン',model:'BHD-126N',min:[-600,0,-300],max:[600,800,300],sha:'e8913a9ffc9c42198fc8e5d48d7f817d0ffc6ea2b4ebe81dd05c4adeb9c029a4',bytes:151760,warning:'公称FL800・脚調整は未反映（−5〜+30mm）。階・天井の高さ検査は830mmを使用。閉状態のみ。台上支持・引出し動作・衛生は未認証。'},
]);
const same=(a:AxisTuple,b:AxisTuple)=>a.every((v,i)=>v===b[i]);
export const NATIVE_FLOOR_REFERENCE_WARNING='寸法計画用の静止床置参考。実据付・固定・耐荷重・転倒・作業・価格は未認証。';
export const nativeFloorPlanningHeight=(f:Fixture)=>f.assetPresetId==='native-132-bhd-126n'?Math.max(f.height??0,.83):f.height;
export const nativeFloorExtraWarning=(id:unknown)=>pins.find(p=>p.id===id)?.warning;
export const isNativeFloorReferenceId=(id:unknown)=>typeof id==='string'&&pins.some(p=>p.id===id);
export function resolveNativeFloorQualification(entry:CatalogEntry):CatalogEntry|null{
 const p=pins.find(q=>q.id===entry.id);
 if(!p||entry.frontAxis==='negative-z'||entry.revision!==p.revision||entry.manufacturer!==p.manufacturer||entry.model!==p.model||entry.physicalMode!=='floor'||!same(entry.modeledMinMm,p.min)||!same(entry.modeledMaxMm,p.max)||entry.lods.near.sha256!==p.sha||entry.lods.near.bytes!==p.bytes)return null;
 // Canonical authored +Z model-facing side; BKA is symmetric two-sided,
 // this selects a plan datum only, not a manufacturer's unique front.
 const out={...entry,admission:'floor-static-reference' as const,floorDatum:'center-xz-base-y0' as const,frontAxis:'positive-z' as const,warning:NATIVE_FLOOR_REFERENCE_WARNING+(p.warning??'')};
 return floorNativeEnvelope(out)?out:null;
}
export function nativeFloorAssetMetadata(entry:CatalogEntry):AssetModel|null{
 const e=resolveNativeFloorQualification(entry);if(!e)return null;
 // Deterministic, immutable IDB key; no per-instance blob copies or arbitrary overwrites.
 const id='native-floor-v1:'+e.id+':'+e.revision+':'+e.lods.near.sha256;
 return {id,name:e.label+'（床置参考）',mimeType:'model/gltf-binary',storageKey:id,byteLength:e.lods.near.bytes,updatedAt:'2027-01-02T00:00:00.000Z'};
}
export function sameNativeFloorAsset(a:AssetModel,b:AssetModel):boolean{
 return a.id===b.id&&a.storageKey===b.storageKey&&a.byteLength===b.byteLength&&a.mimeType===b.mimeType&&a.updatedAt===b.updatedAt&&a.name===b.name;
}
export function nativeFloorFixtureIdentity(entry:CatalogEntry,f:Fixture,type:FixtureTypeDefinition,asset:AssetModel):boolean{
 const e=resolveNativeFloorQualification(entry),a=nativeFloorAssetMetadata(entry);if(!e||!a)return false;const dims=floorNativeEnvelope(e);if(!dims)return false;
 return f.assetPresetId===e.id&&f.manufacturer===e.manufacturer&&f.model===e.model&&f.kind==='custom'&&f.shapeKey===undefined&&f.placementMode==='floor'&&f.supportFixtureId===undefined&&f.phase!=='demolish'&&f.width===dims.width&&f.depth===dims.depth&&f.height===dims.height&&Number.isFinite(f.x)&&Number.isFinite(f.y)&&Number.isFinite(f.rotation)&&f.unitCostYen===undefined&&f.fixtureTypeId===type.id&&type.manufacturer===f.manufacturer&&type.model===f.model&&type.width===f.width&&type.depth===f.depth&&type.height===f.height&&type.unitCostYen===undefined&&type.assetModelId===asset.id&&sameNativeFloorAsset(a,asset);
}
/** Main local plan forward is negative Y / world -Z. Source +Z requires half-turn,
 * never recenter or scale manufacturer envelope to a mismatched design box. */
export function nativeFloorFrontAlignmentRadians(entry:CatalogEntry):number|null{
 const e=resolveNativeFloorQualification(entry);return e?.frontAxis==='positive-z'?Math.PI:null;
}
