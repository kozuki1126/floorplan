import type { AssetModel, Fixture, FixtureTypeDefinition, Level, ViewMode } from '../types';
import { builtinAssetForPreset, builtinManifestForPreset, getBuiltinAssetBlob } from './builtinAssets';
import { AS25C_PRESET_ID, BW096_BG_PRESET_ID, BW156_BG_PRESET_ID, RT150_MNCJ_PRESET_ID, as25cNominal, bwWidthVariantNominal, rt150MncjNominal } from './fixturePlacement';

export const GEOMETRY_REFERENCE_PILOT_IDS=Object.freeze([AS25C_PRESET_ID,BW096_BG_PRESET_ID,BW156_BG_PRESET_ID,RT150_MNCJ_PRESET_ID]);
export const GEOMETRY_REFERENCE_BYTE_CAP=384*1024;
export const GEOMETRY_REFERENCE_DEADLINE_MS=1500;
export interface GeometryReferenceState {
  fixtures:Fixture[];fixtureTypes:FixtureTypeDefinition[];assets:AssetModel[];levels:Level[];
}
export type GeometryReferenceRequest=Readonly<{
  key:string;fixture:Readonly<Fixture>;asset:Readonly<AssetModel>;sha256:string;revision:string;
  levelId:string;state:GeometryReferenceState;
}>;
export type GeometryReferenceAdmission=
  |{status:'unsupported'}
  |{status:'blocked';reason:string}
  |{status:'eligible';request:GeometryReferenceRequest};
export type GeometryReferenceReceipt=Readonly<{
  presetId:string;sha256:string;revision:string;lod:'near';byteLength:number;
  widthMm:number;depthMm:number;heightMm:number;minYMm:number;meshCount:number;triangleCount:number;elapsedMs:number;
}>;

/** A pure read-only pilot admission. The full project is necessary for duplicate detection.
 * This does NOT authorize renderer admission or inspect/update the viewport. */
export function admitGeometryReference(state:GeometryReferenceState,fixtureId:string,activeLevelId:string):GeometryReferenceAdmission{
  const candidates=state.fixtures.filter(f=>f.id===fixtureId);
  if(!candidates.some(f=>GEOMETRY_REFERENCE_PILOT_IDS.some(id=>id===f.assetPresetId)))return {status:'unsupported'};
  const block=(reason:string):GeometryReferenceAdmission=>({status:'blocked',reason});
  if(!fixtureId||candidates.length!==1)return block('什器IDが欠損・重複しています');
  const fixture=candidates[0],presetId=fixture.assetPresetId;
  if(!presetId||!GEOMETRY_REFERENCE_PILOT_IDS.some(id=>id===presetId))return block('対象型番が一致しません');
  if(fixture.levelId!==activeLevelId||state.levels.filter(l=>l.id===activeLevelId).length!==1)return block('選択階が一致しません');
  const level=state.levels.find(l=>l.id===activeLevelId)!;
  if(!Number.isFinite(level.elevation)||!Number.isFinite(level.height)||level.height<=0)return block('階の基準寸法が未確認です');
  if(!(as25cNominal(fixture)||bwWidthVariantNominal(fixture)||rt150MncjNominal(fixture)))return block('専用型番・原寸・床置条件が一致しません');
  const types=state.fixtureTypes.filter(t=>t.id===fixture.fixtureTypeId);
  if(!fixture.fixtureTypeId||types.length!==1||!types[0].assetModelId)return block('什器型またはGLB割当が欠損・重複しています');
  const type=types[0],assets=state.assets.filter(a=>a.id===type.assetModelId);
  if(assets.length!==1)return block('GLB割当IDが欠損・重複しています');
  const asset=assets[0],expected=builtinAssetForPreset(presetId,'near'),manifest=builtinManifestForPreset(presetId,'near');
  if(!expected||!manifest||manifest.placementMode!=='floor'||manifest.lod!=='near'||manifest.presetId!==presetId
    ||manifest.fidelity.dimensions!=='manufacturer-listing-verified'||manifest.coordinateSystem.anchor!=='support-plane-centered'
    ||asset.id!==expected.id||asset.storageKey!==expected.storageKey||asset.mimeType!==expected.mimeType
    ||asset.mimeType!=='model/gltf-binary'||asset.byteLength!==expected.byteLength||asset.byteLength!==manifest.byteLength
    ||asset.byteLength<=0||asset.byteLength>GEOMETRY_REFERENCE_BYTE_CAP||state.assets.filter(a=>a.storageKey===asset.storageKey).length!==1)
    return block('専用Near GLBの割当・識別情報・容量が一致しません');
  // State is only consulted again on explicit invocation. No GLB bytes are loaded during rendering.
  const key=JSON.stringify([fixture,level,type,asset,manifest.sha256]);
  return {status:'eligible',request:Object.freeze({key,fixture:Object.freeze({...fixture}),asset:Object.freeze({...asset}),
    sha256:manifest.sha256,revision:manifest.revision,levelId:activeLevelId,state})};
}

export function geometryReferenceContextBlock(input:{viewMode:ViewMode;selectedCount:number;topologyPending:boolean;pendingThreeExports:number;deviceMemoryGb?:number}):string|null{
  if(input.selectedCount!==1)return '選択1件のみ対応します';
  if(input.topologyPending||input.pendingThreeExports>0)return '処理中は確認できません';
  if(input.viewMode!=='plan')return '図面表示に戻ってから確認できます';
  if(input.deviceMemoryGb!==undefined&&(!Number.isFinite(input.deviceMemoryGb)||input.deviceMemoryGb<=4))return '低メモリ環境では確認できません';
  return null;
}

let geometryReferenceLease: symbol|null=null;
/** Lease is held until the actual asynchronous task settles, including on cancel.
 * The CPU deadline is a result deadline, not an assertion that synchronous JS can be preempted. */
export async function runGeometryReference(request:GeometryReferenceRequest,signal:AbortSignal,isCurrent:()=>boolean=()=>true):Promise<GeometryReferenceReceipt>{
  if(geometryReferenceLease!==null)throw Error('別の実形状確認を処理中です');
  const admission=admitGeometryReference(request.state,request.fixture.id,request.levelId);
  if(admission.status!=='eligible'||admission.request.key!==request.key)throw Error('確認対象が変更されました');
  const fresh=admission.request;
  const deviceMemoryGb=typeof navigator==='undefined'?undefined:(navigator as Navigator&{deviceMemory?:number}).deviceMemory;
  if(deviceMemoryGb!==undefined&&(!Number.isFinite(deviceMemoryGb)||deviceMemoryGb<=4))throw Error('低メモリ環境では確認できません');
  const started=performance.now(),lease=Symbol();
  const ensureCurrent=()=>{if(signal.aborted||!isCurrent())throw Error('確認を中止しました');if(performance.now()-started>GEOMETRY_REFERENCE_DEADLINE_MS)throw Error('実形状確認の時間上限を超えました');};
  geometryReferenceLease=lease;
  try{
    ensureCurrent();
    const blob=await getBuiltinAssetBlob(fresh.asset.storageKey);ensureCurrent();
    if(!blob||blob.type!=='model/gltf-binary'||blob.size!==fresh.asset.byteLength)throw Error('登録GLB本体が一致しません');
    const buffer=await blob.arrayBuffer();ensureCurrent();
    const {auditPilotRegisteredNearGeometry}=await import('../components/ThreePreview');ensureCurrent();
    const receipt=await auditPilotRegisteredNearGeometry(buffer,fresh.fixture,fresh.sha256,ensureCurrent);
    ensureCurrent();
    return Object.freeze({...receipt,elapsedMs:performance.now()-started});
  }finally{if(geometryReferenceLease===lease)geometryReferenceLease=null;}
}
