import type { AssetModel, Ceiling, Fixture, FixtureTypeDefinition, Opening, Wall } from '../types';
import {SAR_ES90_TRIAL} from './sarEs90TrialDescriptor';
import {referencesSarEs90Trial,nominalSarEs90Trial} from './sarEs90TrialContract';
import {RCS612N_TRIAL} from './rcs612nTrialDescriptor';
import {W900_TRIAL} from './w900TrialDescriptor';
import {referencesTrial,nominalTrial} from './rcs612nTrialContract';
import { builtinAssetForPreset, builtinManifestForPreset, isReservedBuiltinStorageKey } from './builtinAssets';
import { RTS90_PRESET_ID, HRF120_PRESET_ID, RT150_MNCJ_PRESET_ID, BW096_BG_PRESET_ID, BW156_BG_PRESET_ID, isBwWidthVariantReference, bwWidthVariantNominal, isStrictRefrigerationReference, strictRefrigerationNominal } from './fixturePlacement';
import {isKzBoardReference,kzBoardIdentity,kzBoardExplicitFloor,kzBoardNominal,KZ_BOARD_DOUBLE_PRESET_ID} from './fixturePlacement';
import {isTreWtNbReference,treWtNbIdentity,treWtNbExplicitFloor,treWtNbNominal,TRE_WT150NB_PRESET_ID} from './fixturePlacement';
import {isBs096BgReference,bs096BgIdentity,bs096BgExplicitFloor,bs096BgNominal,BS2096_BG_PRESET_ID} from './fixturePlacement';
import {isSar350tvcReference,sar350tvcIdentity,sar350tvcExplicitFloor,sar350tvcNominal} from './fixturePlacement';
import {isHr120btReference,hr120btIdentity,hr120btExplicitFloor,hr120btNominal} from './fixturePlacement';
import {isMrycl06Reference,mrycl06Identity,mrycl06ExplicitFloor,mrycl06Nominal} from './fixturePlacement';
import {isMbk4Reference,mbk4Identity,mbk4ExplicitFloor,mbk4Nominal} from './fixturePlacement';
import {isMihl10Reference,mihl10Identity,mihl10ExplicitFloor,mihl10Nominal} from './fixturePlacement';
import {isMrs060Reference,mrs060Identity,mrs060ExplicitFloor,mrs060Nominal} from './fixturePlacement';
import {isMpr3Reference,mpr3Identity,mpr3ExplicitFloor,mpr3Nominal} from './fixturePlacement';
import {isNkb120Reference,nkb120Identity,nkb120ExplicitFloor,nkb120Nominal} from './fixturePlacement';
import {isVtb20Reference,vtb20Identity,vtb20ExplicitFloor,vtb20Nominal} from './fixturePlacement';
import {isCheckoutCutawayReference,checkoutCutawayIdentity,checkoutCutawayExplicitFloor,checkoutCutawayNominal} from './fixturePlacement';
import {isCheckoutSmalltopReference,checkoutSmalltopIdentity,checkoutSmalltopExplicitFloor,checkoutSmalltopNominal} from './fixturePlacement';
import {isMgf18kReference,mgf18kIdentity,mgf18kExplicitFloor,mgf18kNominal} from './fixturePlacement';
import {isAs25cReference,as25cIdentity,as25cExplicitFloor,as25cNominal} from './fixturePlacement';
import {CHECKOUT_FLAT_PRESET_ID,MBKH4E_PRESET_ID,isStrictCheckoutProoferReference,strictCheckoutProoferNominal} from './fixturePlacement';
import {checkoutProoferDrawingReference,checkoutProoferReferenceNote} from './checkoutProoferDrawingReference';
import {bwWidthDrawingReference,bwWidthReferenceNote} from './bwWidthVariantDrawingReference';
import {strictRefrigerationDrawingReference,refrigerationReferenceNote} from './strictRefrigerationDrawingReference';
import type { VerifiedNativeAsset } from './verifiedImportRegistry';
import { findAssetPreset, resolveAssetRenderProfile } from '../data/fixtureAssets';
import { fixturePlacementMode, hasGroundedGeometricSupport, hasValidDirectCeilingReferenceHost, hasValidWallFixtureHost, isVisualOnlyQt300, hasGroundedQt300Reference, mgtxNominal, isVisualOnlyQt30h, hasGroundedQt30hReference, qt30hNominal, WIRE_WAGON_PRESET_ID, wireWagonNominal, JCMC310_PRESET_ID, jcmc310ClosedNominal, CL513_PRESET_ID, cl513ClosedNominal, BASKET_STAND_PRESET_ID, basketStandNominal, KALLAX_UPRIGHT_PRESET_ID, isKallaxUprightReference, kallaxUprightNominal, BILLY_PRESET_ID, isBillyKnownFamily, isBillyAnchoringReference, billyNominal, MEHX_CLOSED_PRESET_ID, mehxClosedNominal, YH650_PRESET_ID, yh650Nominal, JTSB116LH_PRESET_ID, jtsb116lhNominal, GK2509S3_PRESET_ID, gk2509s3Nominal, BKW62K_PRESET_ID, bkw62kOpenNominal, DAIKIN_CLOSED_PRESET_ID, daikinClosedNominal, MIH02C_PRESET_ID, isMih02cReference, mih02cNominal, hasGroundedMih02cReference, MOD2_PRESET_ID, isMod2Reference, mod2Nominal, hasGroundedMod2Reference, CIMBALI_M26_PRESET_ID, isCimbaliM26Reference, cimbaliM26Nominal, hasGroundedCimbaliM26Reference, SSC05MSD_PRESET_ID, isSsc05msdReference, ssc05msdNominal, hasGroundedSsc05msdReference, SSU1_PRESET_ID, isVisualOnlySsu1, ssu1Nominal, hasGroundedSsu1Reference, BSM126R_BG_PRESET_ID, bsm126rBgNominal, FRBC121EB_CLOSED_PRESET_ID, frbc121ebClosedNominal, AGV_G390X_PRESET_ID, agvG390xNominal, ZAP_A25706_PRESET_ID, zapA25706Nominal, KZ1200_PRESET_ID, KZ1650_PRESET_ID, isKzPresetId, kzDoubleNominal, FOS_SINGLE_PRESET_ID, fosSingleNominal, VEDBO_PRESET_ID, vedboWhiteNominal, TRE3S120_BG_PRESET_ID, tre3s120BgNominal, BW126_BG_PRESET_ID, bw126BgNominal, FT90_CLOSED_PRESET_ID, ft90ClosedNominal, H80_OPEN_DRAWER_PRESET_ID, isH80OpenDrawerReference, h80OpenDrawerNominal, OKAMURA_6H_SINGLE_PRESET_ID, okamura6hSingleNominal, EPD_CLOSED_PRESET_ID, epdClosedNominal, BYFP_VISIBLE_PRESET_ID, byfpVisibleNominal } from './fixturePlacement';

interface ModelState { fixtures:Fixture[];fixtureTypes:FixtureTypeDefinition[];assets:AssetModel[] }
interface PlacementContext {storeyHeight?:number;walls?:Wall[];ceilings?:Ceiling[];openings?:Opening[]}
export type ModelDimensionRow={axis:'幅'|'奥行'|'高さ';registeredMm:number;editedMm:number|null;deltaMm:number|null};
export type FixtureModelReferenceStatus={
  headline:string;registration:string;dimensions:string|null;rows:ModelDimensionRow[];
  /** A model can match the published nominal body without proving occupied extent. */
  dimensionScope?:'nominal-body-with-fixed-backguard-front-projection-unverified'|'derived-closed-body-with-handle-open-installation-clearance-unverified'|'derived-closed-body-with-front-reference-projection-unverified';
  /** Manufacturer requires wall attachment; actual installed fixing is unverified. */
  anchoringRequired?:true;
  wallBodyOnlyReference?:true;
  projectedSupportOnlyReference?:true;
  backguardHeightReference?:true;
  bwWidthVariantReference?:true;
  checkoutProoferReference?:true;
  closedFreezerHandleReference?:true;
  componentGeometryApproximate?:true;
  trialVisualHold?:true;
  adjustableShelfPoseReference?:true;
  tableOnlyReference?:true;
  placement:string;shape:string|null;reference:string|null;referenceNote:string|null;
  /** Only a nonmutating comparison of registered metadata and authored design geometry. */
  referenceConditionsMatch:boolean;
  dimensionStatus:'exact'|'within-tolerance'|'mismatch'|'unknown'|'none';
  registrationStatus:'matched'|'unassigned'|'external'|'invalid'|'none';
  placementStatus:'matched'|'unconfirmed';
  shapeStatus:'matched'|'legacy'|'mismatch'|'unknown'|'none';
};

const contract=(m:VerifiedNativeAsset|null):m is VerifiedNativeAsset=>Boolean(m&&m.fidelity.dimensions==='manufacturer-listing-verified'&&m.coordinateSystem.anchor==='support-plane-centered');
function exactBuiltinMetadata(asset:AssetModel):VerifiedNativeAsset|null {
  // Parse only to locate a record; the exact immutable registered fields must all agree.
  // A JSON token is not proof that bytes were decoded, authenticated or rendered.
  const match=/^builtin:(.+)-(\d+\.\d+\.\d+)-(near|mid|far)-[0-9a-f]{12}$/.exec(asset.storageKey);
  if(!match)return null;
  const [,presetId,revision,lod]=match;
  if(lod!=='near'&&lod!=='mid'&&lod!=='far')return null;
  const expected=builtinAssetForPreset(presetId,lod,revision);
  const manifest=builtinManifestForPreset(presetId,lod,revision);
  return expected&&contract(manifest)&&asset.id===expected.id&&asset.storageKey===expected.storageKey
    &&asset.mimeType===expected.mimeType&&asset.byteLength===expected.byteLength&&expected.byteLength===manifest.byteLength?manifest:null;
}
const mm=(value:number|undefined)=>typeof value==='number'&&Number.isFinite(value)?Number((value*1000).toFixed(6)):null;
const delta=(a:number|null,b:number)=>a===null?null:Number((a-b).toFixed(6));

/** W900 is only an isolated visual-HOLD trial, with exact identity not generic tolerance. */
function inspectW900TrialReference(f:Fixture,state:ModelState):FixtureModelReferenceStatus|null{
 const expected=builtinAssetForPreset(W900_TRIAL.presetId,'near',W900_TRIAL.revision);
 const candidates=(['near','mid','far'] as const).map(l=>builtinAssetForPreset(W900_TRIAL.presetId,l,W900_TRIAL.revision));
 const types=state.fixtureTypes.filter(t=>!!f.fixtureTypeId&&t.id===f.fixtureTypeId),t=types[0];
 const related=types.some(x=>!!x.assetModelId&&candidates.some(a=>!!a&&a.id===x.assetModelId));
 if(!referencesTrial(W900_TRIAL,f)&&!related)return null;
 const assets=state.assets.filter(a=>!!t?.assetModelId&&a.id===t.assetModelId),a=assets[0];
 const levelId=f.levelId;
 // Status lacks project-owned level list; real admission separately checks levels.
 const nominal=nominalTrial(W900_TRIAL,f,[levelId]);
 const dimExact=f.width===.9&&f.depth===.6&&f.height===.9;
 const rows:ModelDimensionRow[]=([['幅',900,mm(f.width)],['奥行',600,mm(f.depth)],['高さ',900,mm(f.height)]] as const).map(([axis,registeredMm,editedMm])=>({axis,registeredMm,editedMm,deltaMm:delta(editedMm,registeredMm)}));
 const unknown=rows.some(r=>r.editedMm===null||r.editedMm<=0);
 const typeOK=types.length===1&&t.manufacturer==='ストア・エキスプレス'&&t.model==='61-829-91-1'&&t.width===.9&&t.depth===.6&&t.height===.9;
 const assetOK=!!expected&&assets.length===1&&a.id===expected.id&&a.storageKey===expected.storageKey&&a.mimeType==='model/gltf-binary'&&a.byteLength===expected.byteLength&&!state.assets.some(z=>z!==a&&z.storageKey===a.storageKey);
 const instanceOK=typeof f.id==='string'&&f.id.trim().length>0&&state.fixtures.filter(x=>x.id===f.id).length===1;
 const matched=instanceOK&&nominal&&typeOK&&assetOK&&!state.fixtures.some(x=>x.supportFixtureId===f.id);
 const placementOK=instanceOK&&f.placementMode==='floor'&&!!f.levelId&&f.phase!=='demolish'&&f.supportFixtureId===undefined&&f.hostWallId===undefined&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
 return {headline:matched?'61-829-91-1 未採用試験・視覚HOLD':'61-829-91-1 試験原寸・識別要確認／視覚HOLD',
  registration:matched?'内蔵Near候補の登録情報一致・実描画/採用未確認':'内蔵Near候補の原寸・型番・割当条件不一致/未確認',
  dimensions:unknown?'寸法未確認':dimExact?'登録公称参考900×600×900一致（未採用）':'登録原寸不一致・試験モデル条件外',
  rows,componentGeometryApproximate:true,trialVisualHold:true,placement:placementOK?'床置参考・支持対象外（階所有は実描画で確認）':'床置/支持条件未確認',
  shape:f.assetPresetId===W900_TRIAL.presetId&&f.shapeKey===W900_TRIAL.shapeKey?'61-829-91-1 白平台・閉2引出・空開放静止参考':'試験専用型番・形状不一致',
  reference:'61-829-91-1 / v'+W900_TRIAL.revision+' Near raw v1',
  referenceNote:'視覚HOLD・隔離Nearのみ。公式W900 D600 H900／収納855×577×647、天板30、台輪894×556×70。閉2引出・右錠・可動棚0。公式税抜72,000円（掲載値、積算外）。支持・実運用・施錠・荷重・施工・動線未確認。元要求未充足。',
  referenceConditionsMatch:false,dimensionStatus:unknown?'unknown':dimExact?'exact':'mismatch',
  registrationStatus:matched?'matched':!instanceOK?'invalid':!t?.assetModelId?'unassigned':'invalid',
  placementStatus:placementOK?'matched':'unconfirmed',
  shapeStatus:f.assetPresetId===W900_TRIAL.presetId&&f.shapeKey===W900_TRIAL.shapeKey?'matched':'mismatch'};
}

/** RCS612N is only an isolated visual-HOLD trial, with exact identity not generic tolerance. */
function inspectRcs612nTrialReference(f:Fixture,state:ModelState):FixtureModelReferenceStatus|null{
 const expected=builtinAssetForPreset(RCS612N_TRIAL.presetId,'near',RCS612N_TRIAL.revision);
 const candidates=(['near','mid','far'] as const).map(l=>builtinAssetForPreset(RCS612N_TRIAL.presetId,l,RCS612N_TRIAL.revision));
 const types=state.fixtureTypes.filter(t=>!!f.fixtureTypeId&&t.id===f.fixtureTypeId),t=types[0];
 const related=types.some(x=>!!x.assetModelId&&candidates.some(a=>!!a&&a.id===x.assetModelId));
 if(!referencesTrial(RCS612N_TRIAL,f)&&!related)return null;
 const assets=state.assets.filter(a=>!!t?.assetModelId&&a.id===t.assetModelId),a=assets[0];
 const levelId=f.levelId;
 // Status lacks project-owned level list; real admission separately checks levels.
 const nominal=nominalTrial(RCS612N_TRIAL,f,[levelId]);
 const dimExact=f.width===1.825&&f.depth===.6&&f.height===1.2;
 const rows:ModelDimensionRow[]=([['幅',1825,mm(f.width)],['奥行',600,mm(f.depth)],['高さ',1200,mm(f.height)]] as const).map(([axis,registeredMm,editedMm])=>({axis,registeredMm,editedMm,deltaMm:delta(editedMm,registeredMm)}));
 const unknown=rows.some(r=>r.editedMm===null||r.editedMm<=0);
 const typeOK=types.length===1&&t.manufacturer==='三洋スーパースタンド株式会社'&&t.model==='RCS-612N'&&t.width===1.825&&t.depth===.6&&t.height===1.2;
 const assetOK=!!expected&&assets.length===1&&a.id===expected.id&&a.storageKey===expected.storageKey&&a.mimeType==='model/gltf-binary'&&a.byteLength===expected.byteLength&&!state.assets.some(z=>z!==a&&z.storageKey===a.storageKey);
 const instanceOK=typeof f.id==='string'&&f.id.trim().length>0&&state.fixtures.filter(x=>x.id===f.id).length===1;
 const matched=instanceOK&&nominal&&typeOK&&assetOK&&!state.fixtures.some(x=>x.supportFixtureId===f.id);
 const placementOK=instanceOK&&f.placementMode==='floor'&&!!f.levelId&&f.phase!=='demolish'&&f.supportFixtureId===undefined&&f.hostWallId===undefined&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
 return {headline:matched?'RCS-612N 未採用試験・視覚HOLD':'RCS-612N 試験原寸・識別要確認／視覚HOLD',
  registration:matched?'内蔵Near候補の登録情報一致・実描画/採用未確認':'内蔵Near候補の原寸・型番・割当条件不一致/未確認',
  dimensions:unknown?'寸法未確認':dimExact?'登録公称参考1825×600×1200一致（未採用）':'登録原寸不一致・試験モデル条件外',
  rows,componentGeometryApproximate:true,trialVisualHold:true,placement:placementOK?'床置参考・支持対象外（階所有は実描画で確認）':'床置/支持条件未確認',
  shape:f.assetPresetId===RCS612N_TRIAL.presetId&&f.shapeKey===RCS612N_TRIAL.shapeKey?'RCS-612N 2区画・天板下開放静止参考':'試験専用型番・形状不一致',
  reference:'RCS-612N / v'+RCS612N_TRIAL.revision+' Near raw v1',
  referenceNote:'視覚HOLD・隔離試験のみ。公称W1825 D600 H1200／開放静止参考モデル、実占有追加条件・カート通過・調整範囲・荷重・施工未確認。袋詰台の既存要求未充足。',
  referenceConditionsMatch:false,dimensionStatus:unknown?'unknown':dimExact?'exact':'mismatch',
  registrationStatus:matched?'matched':!instanceOK?'invalid':!t?.assetModelId?'unassigned':'invalid',
  placementStatus:placementOK?'matched':'unconfirmed',
  shapeStatus:f.assetPresetId===RCS612N_TRIAL.presetId&&f.shapeKey===RCS612N_TRIAL.shapeKey?'matched':'mismatch'};
}

/** SAR-ES90FU is only an isolated visual-HOLD trial, with exact identity not generic tolerance. */
function inspectSarEs90TrialReference(f:Fixture,state:ModelState):FixtureModelReferenceStatus|null{
 const expected=builtinAssetForPreset(SAR_ES90_TRIAL.presetId,'near',SAR_ES90_TRIAL.revision);
 const candidates=(['near','mid','far'] as const).map(l=>builtinAssetForPreset(SAR_ES90_TRIAL.presetId,l,SAR_ES90_TRIAL.revision));
 const types=state.fixtureTypes.filter(t=>!!f.fixtureTypeId&&t.id===f.fixtureTypeId),t=types[0];
 const related=types.some(x=>!!x.assetModelId&&candidates.some(a=>!!a&&a.id===x.assetModelId));
 if(!referencesSarEs90Trial(SAR_ES90_TRIAL,f)&&!related)return null;
 const assets=state.assets.filter(a=>!!t?.assetModelId&&a.id===t.assetModelId),a=assets[0];
 const levelId=f.levelId;
 // Status lacks project-owned level list; real admission separately checks levels.
 const nominal=nominalSarEs90Trial(SAR_ES90_TRIAL,f,[levelId]);
 const dimExact=f.width===.87&&f.depth===.87&&f.height===.83;
 const rows:ModelDimensionRow[]=([['幅',870,mm(f.width)],['奥行',870,mm(f.depth)],['高さ',830,mm(f.height)]] as const).map(([axis,registeredMm,editedMm])=>({axis,registeredMm,editedMm,deltaMm:delta(editedMm,registeredMm)}));
 const unknown=rows.some(r=>r.editedMm===null||r.editedMm<=0);
 const typeOK=types.length===1&&t.manufacturer==='パナソニック'&&t.model==='SAR-ES90FU'&&t.width===.87&&t.depth===.87&&t.height===.83;
 const assetOK=!!expected&&assets.length===1&&a.id===expected.id&&a.storageKey===expected.storageKey&&a.mimeType==='model/gltf-binary'&&a.byteLength===expected.byteLength&&!state.assets.some(z=>z!==a&&z.storageKey===a.storageKey);
 const instanceOK=typeof f.id==='string'&&f.id.trim().length>0&&state.fixtures.filter(x=>x.id===f.id).length===1;
 const matched=instanceOK&&nominal&&typeOK&&assetOK&&!state.fixtures.some(x=>x.supportFixtureId===f.id);
 const placementOK=instanceOK&&f.placementMode==='floor'&&!!f.levelId&&f.phase!=='demolish'&&f.supportFixtureId===undefined&&f.hostWallId===undefined&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
 return {headline:matched?'SAR-ES90FU 未採用試験・視覚HOLD':'SAR-ES90FU 試験原寸・識別要確認／視覚HOLD',
  registration:matched?'内蔵Near候補の登録情報一致・実描画/採用未確認':'内蔵Near候補の原寸・型番・割当条件不一致/未確認',
  dimensions:unknown?'寸法未確認':dimExact?'登録公称参考870×870×830一致（未採用）':'登録原寸不一致・試験モデル条件外',
  rows,componentGeometryApproximate:true,trialVisualHold:true,placement:placementOK?'床置参考・支持対象外（階所有は実描画で確認）':'床置/支持条件未確認',
  shape:f.assetPresetId===SAR_ES90_TRIAL.presetId&&f.shapeKey===SAR_ES90_TRIAL.shapeKey?'SAR-ES90FU 四面透明ガード・上開放静止参考':'試験専用型番・形状不一致',
  reference:'SAR-ES90FU / v'+SAR_ES90_TRIAL.revision+' Near raw v1',
  referenceNote:'視覚HOLD・隔離試験のみ。公称W870 D870 H830／開放静止参考モデル、冷却・温度・ガラス光学・追加占有・荷重・施工未確認。元惣菜予約の既存要求未充足。',
  referenceConditionsMatch:false,dimensionStatus:unknown?'unknown':dimExact?'exact':'mismatch',
  registrationStatus:matched?'matched':!instanceOK?'invalid':!t?.assetModelId?'unassigned':'invalid',
  placementStatus:placementOK?'matched':'unconfirmed',
  shapeStatus:f.assetPresetId===SAR_ES90_TRIAL.presetId&&f.shapeKey===SAR_ES90_TRIAL.shapeKey?'matched':'mismatch'};
}

export function inspectFixtureModelReference(fixture:Fixture,state:ModelState,context:PlacementContext={}):FixtureModelReferenceStatus|null {
  const w900=inspectW900TrialReference(fixture,state);if(w900)return w900;
  const sarEs90=inspectSarEs90TrialReference(fixture,state);if(sarEs90)return sarEs90;
  const rcs612n=inspectRcs612nTrialReference(fixture,state);if(rcs612n)return rcs612n;
  if(!fixture.assetPresetId&&!fixture.fixtureTypeId)return null;
  const typeMatches=fixture.fixtureTypeId?state.fixtureTypes.filter(t=>t.id===fixture.fixtureTypeId):[];
  const type=typeMatches[0];const intended=fixture.assetPresetId?builtinManifestForPreset(fixture.assetPresetId):null;
  const assetMatches=type?.assetModelId?state.assets.filter(a=>a.id===type.assetModelId):[];
  const asset=assetMatches[0];
  const linked=asset&&assetMatches.length===1&&!state.assets.some(a=>a!==asset&&a.storageKey===asset.storageKey)?exactBuiltinMetadata(asset):null;
  const reference=linked&&(!fixture.assetPresetId||linked.presetId===fixture.assetPresetId)?linked:contract(intended)?intended:linked;
  let registrationStatus:FixtureModelReferenceStatus['registrationStatus']='none';
  let registration='個別内蔵実寸モデルなし';
  if(fixture.fixtureTypeId&&typeMatches.length!==1) {
    registrationStatus='invalid';registration='什器型の参照が未確認';
  }else if(type?.assetModelId&&(!asset||assetMatches.length!==1)){
    registrationStatus='invalid';registration='3Dモデル登録参照が欠損・重複';
  }else if(asset){
    if(asset.mimeType!=='model/gltf-binary'){registrationStatus='invalid';registration='3Dモデルと登録形式が不一致';}
    else if(linked){
      if(fixture.assetPresetId&&linked.presetId!==fixture.assetPresetId){
        registrationStatus='invalid';registration='割当内蔵モデルとプリセットが不一致';
      }else{
        registrationStatus='matched';registration=fixture.assetPresetId?'内蔵GLBの登録参照一致':'内蔵GLB登録参照一致・対応プリセット未指定';
      }
    }else if(isReservedBuiltinStorageKey(asset.storageKey)){
      registrationStatus='invalid';registration='内蔵GLBの登録情報が不一致';
    }else{
      registrationStatus='external';registration='外部GLB登録・実寸照合未実施';
    }
  }else if(reference){
    registrationStatus='unassigned';registration='内蔵候補あり・GLB未割当';
  }else if(!fixture.assetPresetId&&!type?.assetModelId){
    // Do not add another card to every ordinary non-catalog fixture with a type.
    return null;
  }

  const rows:ModelDimensionRow[]=reference?([
    ['幅',reference.dimensionsMm.width,mm(fixture.width)],
    ['奥行',reference.dimensionsMm.depth,mm(fixture.depth)],
    ['高さ',reference.dimensionsMm.height,mm(fixture.height)],
  ] as const).map(([axis,registeredMm,editedMm])=>({axis,registeredMm,editedMm,deltaMm:delta(editedMm,registeredMm)})):[];
  let dimensionStatus:FixtureModelReferenceStatus['dimensionStatus']='none',dimensions:string|null=null;
  if(reference){
    if(rows.some(r=>r.editedMm===null||r.editedMm<=0)){dimensionStatus='unknown';dimensions='登録外形と編集寸法を照合できません';}
    else if(rows.every(r=>Math.abs(r.deltaMm!)<=1e-6)){dimensionStatus='exact';dimensions=fixture.assetPresetId===MEHX_CLOSED_PRESET_ID?'登録閉扉参考外形と編集寸法が一致':fixture.assetPresetId==='maruzen-mgtx126f-backguard1000'?'登録公称参考と編集寸法が一致':'登録外形と編集寸法が一致';}
    else if(fixture.assetPresetId===WIRE_WAGON_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・最深参考外形の厳密原寸条件外';}
    else if(fixture.assetPresetId===JCMC310_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・閉蓋参考外形の厳密原寸条件外';}
    else if(fixture.assetPresetId===CL513_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・閉扉清掃収納参考の厳密原寸条件外';}
    else if(fixture.assetPresetId===BASKET_STAND_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・3段固定参考外形の厳密原寸条件外';}
    else if(fixture.assetPresetId===KALLAX_UPRIGHT_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・KALLAX縦置きの厳密原寸条件外';}
    else if(fixture.assetPresetId===BILLY_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・白800×280×2020の厳密原寸条件外';}
    else if(fixture.assetPresetId===YH650_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・壁付空参考外形の厳密原寸条件外';}
    else if(fixture.assetPresetId===JTSB116LH_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・壁付停止参考外形の厳密原寸条件外';}
    else if(fixture.assetPresetId===GK2509S3_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・水平壁付参考外形の厳密原寸条件外';}
    else if(fixture.assetPresetId===BKW62K_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・開状態参考外形の厳密原寸条件外';}
    else if(fixture.assetPresetId===DAIKIN_CLOSED_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・閉状態本体の厳密原寸条件外';}
    else if(fixture.assetPresetId===VEDBO_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・VEDBOテーブル単体の厳密原寸条件外';}
    else if(fixture.assetPresetId===AGV_G390X_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・取手込D474.5の厳密原寸条件外';}
    else if(isKzPresetId(fixture.assetPresetId)){dimensionStatus='mismatch';dimensions='寸法不一致・KZ両面原寸SKU条件外';}
    else if(fixture.assetPresetId===ZAP_A25706_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・A25706単体外形の厳密原寸条件外';}
    else if(fixture.assetPresetId===FOS_SINGLE_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・FOS片面2段棚の厳密原寸条件外';}
    else if(fixture.assetPresetId===FRBC121EB_CLOSED_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・FRBC121EB閉扉の厳密原寸条件外';}
    else if(fixture.assetPresetId===BYFP_VISIBLE_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・室内露出8mmの厳密原寸条件外';}
    else if(fixture.assetPresetId===EPD_CLOSED_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・閉扉展示ケースの厳密原寸条件外';}
    else if(fixture.assetPresetId===OKAMURA_6H_SINGLE_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・単体W1240の厳密原寸条件外';}
    else if(fixture.assetPresetId===H80_OPEN_DRAWER_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・レール除外外形の厳密原寸条件外';}
    else if(isStrictRefrigerationReference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・閉時参考占有奥行の厳密原寸条件外';}
    else if(fixture.assetPresetId===FT90_CLOSED_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・取手込D626の厳密原寸条件外';}
    else if(isKzBoardReference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・KZボード専用SKU固定参考原寸条件外';}
    else if(isTreWtNbReference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・TRE-WT-NB専用SKU固定参考原寸条件外';}
    else if(isBs096BgReference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・BS096 BG込固定参考原寸条件外';}
    else if(isSar350tvcReference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・SAR-350TVC 固定参考原寸条件外';}
    else if(isHr120btReference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・HR-120BT 固定参考原寸条件外';}
    else if(isMrycl06Reference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・MRY-CL06 固定参考原寸条件外';}
    else if(isMbk4Reference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・MBK-4 固定参考原寸条件外';}
    else if(isMihl10Reference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・MIHL-10 固定参考原寸条件外';}
    else if(isMrs060Reference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・MRS-060FWSR2-15 固定参考原寸条件外';}
    else if(isMpr3Reference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・MPR-3 固定参考原寸条件外';}
    else if(isVtb20Reference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・VT-B20 固定参考原寸条件外';}
    else if(isCheckoutCutawayReference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・61-830-2-1 切欠き固定参考原寸条件外';}
    else if(isCheckoutSmalltopReference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・61-830-18-1 白小天板付固定参考原寸条件外';}
    else if(isMgf18kReference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・MGF-18K BG・煙突込固定参考原寸条件外';}
    else if(isAs25cReference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・AS25C閉時公称外形の厳密原寸条件外';}
    else if(isStrictCheckoutProoferReference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・専用固定参考外形の厳密原寸条件外';}
    else if(isBwWidthVariantReference(fixture)){dimensionStatus='mismatch';dimensions='寸法不一致・幅別SKU/BG込H950の厳密原寸条件外';}
    else if(fixture.assetPresetId===BW126_BG_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・BG込H950の厳密原寸条件外';}
    else if(fixture.assetPresetId===TRE3S120_BG_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・BG込H1000の厳密原寸条件外';}
    else if(fixture.assetPresetId===BSM126R_BG_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・背板込みH950の厳密原寸条件外';}
    else if(fixture.assetPresetId===MEHX_CLOSED_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・取手込み閉扉参考外形の厳密原寸条件外';}
    else if(fixture.assetPresetId==='maruzen-mgtx126f-backguard1000'){dimensionStatus='mismatch';dimensions='寸法不一致・公称本体寸法条件外（前面突出未確認）';}
    else if(fixture.assetPresetId==='panasonic-sar-es120fu-open-glass'){dimensionStatus='mismatch';dimensions='寸法不一致・上部開放ショーケースの厳密原寸条件外';}
    else if(fixture.assetPresetId==='hoshizaki-rft120mtcj-handle476'){dimensionStatus='mismatch';dimensions='寸法不一致・取手込み固定原寸条件外';}
    else if(fixture.assetPresetId===MIH02C_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・後部突出固定参考外形の厳密原寸条件外';}
    else if(fixture.assetPresetId===MOD2_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・空ホッパー固定参考外形の厳密原寸条件外';}
    else if(fixture.assetPresetId===CIMBALI_M26_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・固定取手込図面参考の厳密原寸条件外';}
    else if(fixture.assetPresetId===SSC05MSD_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・固定部品込図面参考の厳密原寸条件外';}
    else if(fixture.assetPresetId===SSU1_PRESET_ID){dimensionStatus='mismatch';dimensions='寸法不一致・20°固定15.6型の厳密原寸条件外';}
    else if(fixture.assetPresetId==='toshibatec-qt30h-12-black-18deg'){dimensionStatus='mismatch';dimensions='寸法不一致・18°固定POSの厳密原寸条件外';}
    else if(fixture.assetPresetId==='toshibatec-qt300-15-white-max419'){dimensionStatus='mismatch';dimensions='寸法不一致・最大高固定POSの厳密原寸条件外';}
    else if(fixture.assetPresetId==='panasonic-xfx450denle9'){dimensionStatus='mismatch';dimensions='寸法不一致・天井直付照明の厳密原寸条件外';}
    else if(fixture.assetPresetId==='maruzen-mshc30se-ramp-reference'){dimensionStatus='mismatch';dimensions='寸法不一致・図面スロープ参考の厳密原寸条件外';}
    else if(rows.every(r=>Math.abs(r.deltaMm!)<=1+1e-9)){dimensionStatus='within-tolerance';dimensions='差あり・原寸表示の寸法許容範囲内（各軸1mm）';}
    else{dimensionStatus='mismatch';dimensions='寸法不一致・原寸表示の寸法条件外';}
  }

  const mode=fixturePlacementMode(fixture);
  const modeLabel={floor:'床',surface:'卓上',wall:'壁',ceiling:'天井'} as const;
  let placement:string,placementMatch=false;
  const finitePose=[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth].every(Number.isFinite)&&fixture.width>0&&fixture.depth>0;
  if(fixture.phase==='demolish')placement='撤去フェーズ・表示参照条件外';
  else if(!finitePose)placement='位置または外形が未確認';
  else if(reference&&mode!==reference.placementMode)placement=`設置方式不一致（登録 ${modeLabel[reference.placementMode]}／編集 ${modeLabel[mode]}）`;
  else if(mode==='surface'){
    placementMatch=isMih02cReference(fixture)?hasGroundedMih02cReference(fixture,state.fixtures):isMod2Reference(fixture)?hasGroundedMod2Reference(fixture,state.fixtures):isCimbaliM26Reference(fixture)?hasGroundedCimbaliM26Reference(fixture,state.fixtures):isSsc05msdReference(fixture)?hasGroundedSsc05msdReference(fixture,state.fixtures):isVisualOnlySsu1(fixture)?hasGroundedSsu1Reference(fixture,state.fixtures):isVisualOnlyQt30h(fixture)?hasGroundedQt30hReference(fixture,state.fixtures):isVisualOnlyQt300(fixture)?hasGroundedQt300Reference(fixture,state.fixtures):hasGroundedGeometricSupport(fixture,state.fixtures);
    placement=placementMatch?'卓上支持面の図面上の幾何条件一致':'卓上支持面が未確認・原寸表示の支持条件外';
  }else if(mode==='wall'){
    placementMatch=context.storeyHeight!==undefined&&hasValidWallFixtureHost(fixture,context.walls??[],context.storeyHeight,context.ceilings,context.openings);
    placement=placementMatch?'壁支持面の図面上の幾何条件一致':'壁支持面未確認・原寸表示の支持条件外';
  }else if(mode==='ceiling'){
    placementMatch=context.storeyHeight!==undefined&&hasValidDirectCeilingReferenceHost(fixture,context.storeyHeight,context.ceilings);
    placement=placementMatch?'天井支持面の図面上の幾何条件一致':'天井支持面未確認・原寸表示の支持条件外';
  }else{
    placementMatch=isKzBoardReference(fixture)?kzBoardExplicitFloor(fixture):isTreWtNbReference(fixture)?treWtNbExplicitFloor(fixture):isBs096BgReference(fixture)?bs096BgExplicitFloor(fixture):isSar350tvcReference(fixture)?sar350tvcExplicitFloor(fixture):isHr120btReference(fixture)?hr120btExplicitFloor(fixture):isMrycl06Reference(fixture)?mrycl06ExplicitFloor(fixture):isMbk4Reference(fixture)?mbk4ExplicitFloor(fixture):isMihl10Reference(fixture)?mihl10ExplicitFloor(fixture):isMrs060Reference(fixture)?mrs060ExplicitFloor(fixture):isMpr3Reference(fixture)?mpr3ExplicitFloor(fixture):isNkb120Reference(fixture)?nkb120ExplicitFloor(fixture):isVtb20Reference(fixture)?vtb20ExplicitFloor(fixture):isCheckoutCutawayReference(fixture)?checkoutCutawayExplicitFloor(fixture):isCheckoutSmalltopReference(fixture)?checkoutSmalltopExplicitFloor(fixture):isMgf18kReference(fixture)?mgf18kExplicitFloor(fixture):isAs25cReference(fixture)?as25cExplicitFloor(fixture):!fixture.supportFixtureId&&!fixture.hostWallId&&(!['hoshizaki-rft120mtcj-handle476','panasonic-sar-es120fu-open-glass','maruzen-mgtx126f-backguard1000',MEHX_CLOSED_PRESET_ID,BSM126R_BG_PRESET_ID,FRBC121EB_CLOSED_PRESET_ID,FOS_SINGLE_PRESET_ID,ZAP_A25706_PRESET_ID,KZ1200_PRESET_ID,KZ1650_PRESET_ID,AGV_G390X_PRESET_ID,WIRE_WAGON_PRESET_ID,JCMC310_PRESET_ID,CL513_PRESET_ID,BASKET_STAND_PRESET_ID,KALLAX_UPRIGHT_PRESET_ID,VEDBO_PRESET_ID,TRE3S120_BG_PRESET_ID,BW126_BG_PRESET_ID,FT90_CLOSED_PRESET_ID,RTS90_PRESET_ID,HRF120_PRESET_ID,RT150_MNCJ_PRESET_ID,BW096_BG_PRESET_ID,BW156_BG_PRESET_ID,CHECKOUT_FLAT_PRESET_ID,MBKH4E_PRESET_ID,H80_OPEN_DRAWER_PRESET_ID,OKAMURA_6H_SINGLE_PRESET_ID,EPD_CLOSED_PRESET_ID].includes(fixture.assetPresetId??'')&&!isBillyAnchoringReference(fixture)||(fixture.placementMode==='floor'&&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined));
    placement=placementMatch?'床置き指定（現地設置は未確認）':'床置きと支持参照が不一致';
  }

  const expectedShape=fixture.assetPresetId?resolveAssetRenderProfile(fixture.assetPresetId)?.shapeKey:undefined;
  // The exact SANDSBERG chair is the reviewed profile-less native preset.
  // Its authored catalog default is kind=chair, no shapeKey, floor mode.
  // Do not generalize absent shapes to other native IDs (especially dedicated
  // legacy-upgrade presets); identity, dimensions and placement stay separate.
  const defaultChairPreset=fixture.assetPresetId==='ikea-sandsberg-chair-80605430-black'
    &&reference?.presetId===fixture.assetPresetId&&reference.placementMode==='floor'&&!expectedShape
    ?findAssetPreset(fixture.assetPresetId):undefined;
  const defaultChairShapeMatch=Boolean(defaultChairPreset&&defaultChairPreset.kind==='chair'
    &&fixture.kind===defaultChairPreset.kind&&fixture.manufacturer===defaultChairPreset.manufacturer
    &&fixture.model===defaultChairPreset.model&&fixture.shapeKey===undefined);
  const mshcIdentityMatch=fixture.assetPresetId!=='maruzen-mshc30se-ramp-reference'
    ||(fixture.kind==='custom'&&fixture.manufacturer==='マルゼン'&&fixture.model==='MSHC-30SE');
  const xfxIdentityMatch=fixture.assetPresetId!=='panasonic-xfx450denle9'
    ||(fixture.kind==='custom'&&fixture.manufacturer==='パナソニック エレクトリックワークス'&&fixture.model==='XFX450DEN LE9');
  const qt300IdentityMatch=fixture.assetPresetId!=='toshibatec-qt300-15-white-max419'
    ||(fixture.kind==='register'&&fixture.manufacturer==='東芝テック'&&fixture.model==='QT-300');
  const rftIdentityMatch=fixture.assetPresetId!=='hoshizaki-rft120mtcj-handle476'
    ||(fixture.kind==='freezer'&&fixture.manufacturer==='ホシザキ'&&fixture.model==='RFT-120MTCJ');
  const sarIdentityMatch=fixture.assetPresetId!=='panasonic-sar-es120fu-open-glass'
    ||(fixture.kind==='fridge'&&fixture.manufacturer==='パナソニック'&&fixture.model==='SAR-ES120FU');
  const mgtxIdentityMatch=fixture.assetPresetId!=='maruzen-mgtx126f-backguard1000'
    ||(fixture.kind==='stove'&&fixture.manufacturer==='マルゼン'&&fixture.model==='MGTX-126F');
  const qt30hIdentityMatch=fixture.assetPresetId!=='toshibatec-qt30h-12-black-18deg'||(fixture.kind==='register'&&fixture.manufacturer==='東芝テック'&&fixture.model==='WILLPOS-Touch QT-30H 12.1型');
  const wireWagonIdentityMatch=fixture.assetPresetId!==WIRE_WAGON_PRESET_ID||(fixture.kind==='shelf'&&fixture.manufacturer==='ストア・エキスプレス'&&fixture.model==='61-753-26-4');
  const jcmcIdentityMatch=fixture.assetPresetId!==JCMC310_PRESET_ID||(fixture.kind==='fridge'&&fixture.manufacturer==='JCM'&&fixture.model==='JCMC-310');
  const cl513IdentityMatch=fixture.assetPresetId!==CL513_PRESET_ID||(fixture.kind==='custom'&&fixture.manufacturer==='山崎産業'&&fixture.model==='CL513-000X-MB');
  const basketStandIdentityMatch=fixture.assetPresetId!==BASKET_STAND_PRESET_ID||(fixture.kind==='shelf'&&fixture.manufacturer==='ストア・エキスプレス'&&fixture.model==='61-778-61-2');
  const kallaxIdentityMatch=fixture.assetPresetId!==KALLAX_UPRIGHT_PRESET_ID||(fixture.kind==='shelf'&&fixture.manufacturer==='IKEA'&&fixture.model==='KALLAX 203.518.84');
  const billyIdentityMatch=fixture.assetPresetId!==BILLY_PRESET_ID||(fixture.kind==='shelf'&&fixture.manufacturer==='IKEA'&&fixture.model==='BILLY 005.220.47 / white');
  const mehxIdentityMatch=fixture.assetPresetId!==MEHX_CLOSED_PRESET_ID||(fixture.kind==='custom'&&fixture.manufacturer==='マルゼン'&&fixture.model==='MEHX-T126');
  const yhIdentityMatch=fixture.assetPresetId!==YH650_PRESET_ID||(fixture.kind==='custom'&&fixture.manufacturer==='TOTO'&&fixture.model==='YH650#NW1');
  const jtIdentityMatch=fixture.assetPresetId!==JTSB116LH_PRESET_ID||(fixture.kind==='custom'&&fixture.manufacturer==='三菱電機'&&fixture.model==='JT-SB116LH-W');
  const gkIdentityMatch=fixture.assetPresetId!==GK2509S3_PRESET_ID||(fixture.kind==='aircon'&&fixture.manufacturer==='三菱電機'&&fixture.model==='GK-2509S3');
  const bkwIdentityMatch=fixture.assetPresetId!==BKW62K_PRESET_ID||(fixture.kind==='custom'&&fixture.manufacturer==='コンビウィズ'&&fixture.model==='BK-W62K');
  const daikinIdentityMatch=fixture.assetPresetId!==DAIKIN_CLOSED_PRESET_ID||(fixture.kind==='aircon'&&fixture.manufacturer==='ダイキン工業'&&fixture.model==='F40ZTEP-W');
  const mihIdentityMatch=fixture.assetPresetId!==MIH02C_PRESET_ID||(fixture.kind==='custom'&&fixture.manufacturer==='マルゼン'&&fixture.model==='MIH-02C');
  const mod2IdentityMatch=fixture.assetPresetId!==MOD2_PRESET_ID||(fixture.kind==='custom'&&fixture.manufacturer==='ラ・チンバリ'&&fixture.model==='MOD-2 (MAGNUM ON DEMAND)');
  const cimbaliIdentityMatch=fixture.assetPresetId!==CIMBALI_M26_PRESET_ID||(fixture.kind==='custom'&&fixture.manufacturer==='ラ・チンバリ'&&fixture.model==='M26-DT/2CPT(TS)');
  const sscIdentityMatch=fixture.assetPresetId!==SSC05MSD_PRESET_ID||(fixture.kind==='custom'&&fixture.manufacturer==='マルゼン'&&fixture.model==='SSC-05MSD');
  const ssu1IdentityMatch=fixture.assetPresetId!==SSU1_PRESET_ID||(fixture.kind==='register'&&fixture.manufacturer==='東芝テック'&&fixture.model==='WILLPOS-One SS-U1 15.6型 対面POS/セルフレジタイプ');
  const bsm126rIdentityMatch=fixture.assetPresetId!==BSM126R_BG_PRESET_ID||(fixture.kind==='sink'&&fixture.manufacturer==='マルゼン'&&fixture.model==='BSM1-126R');
  const frbcIdentityMatch=fixture.assetPresetId!==FRBC121EB_CLOSED_PRESET_ID||(fixture.kind==='freezer'&&fixture.manufacturer==='フジマック'&&fixture.model==='FRBC121EB');
  const agvIdentityMatch=fixture.assetPresetId!==AGV_G390X_PRESET_ID||(fixture.kind==='fridge'&&fixture.manufacturer==='ＳＤＲＳ'&&fixture.model==='AGV-G390X');
  const kzIdentityMatch=!isKzPresetId(fixture.assetPresetId)||(fixture.kind==='shelf'&&fixture.manufacturer==='ストア・エキスプレス'&&fixture.model===(fixture.assetPresetId===KZ1200_PRESET_ID?'61-651-3-1':'61-651-3-4'));
  const zapIdentityMatch=fixture.assetPresetId!==ZAP_A25706_PRESET_ID||(fixture.kind==='shelf'&&fixture.manufacturer==='ZAP'&&fixture.model==='A25706 片面メッシュ スタート');
  const fosIdentityMatch=fixture.assetPresetId!==FOS_SINGLE_PRESET_ID||(fixture.kind==='shelf'&&fixture.manufacturer==='楽棚'&&fixture.model==='FOS片面・基本タイプ H1500×W900×D470 棚板2枚構成');
  const vedboIdentityMatch=fixture.assetPresetId!==VEDBO_PRESET_ID||(fixture.kind==='table4'&&fixture.manufacturer==='IKEA'&&fixture.model==='VEDBO 104.174.56 white');
  const byfpIdentityMatch=fixture.assetPresetId!==BYFP_VISIBLE_PRESET_ID||(fixture.kind==='aircon'&&fixture.manufacturer==='ダイキン工業'&&fixture.model==='BYFP56D フレッシュホワイト');
  const epdIdentityMatch=fixture.assetPresetId!==EPD_CLOSED_PRESET_ID||(fixture.kind==='shelf'&&fixture.manufacturer==='チヨダディステム'&&fixture.model==='EPD0945C-M');
  const sixhIdentityMatch=fixture.assetPresetId!==OKAMURA_6H_SINGLE_PRESET_ID||(fixture.kind==='shelf'&&fixture.manufacturer==='オカムラ'&&fixture.model==='6H75LG ZA75');
  const h80IdentityMatch=fixture.assetPresetId!==H80_OPEN_DRAWER_PRESET_ID||(fixture.kind==='shelf'&&fixture.manufacturer==='IKEA'&&fixture.model==='METOD H80-5 open storage combination');
  const ftIdentityMatch=fixture.assetPresetId!==FT90_CLOSED_PRESET_ID||(fixture.kind==='freezer'&&fixture.manufacturer==='ホシザキ'&&fixture.model==='FT-90SNJ');
  const bwIdentityMatch=fixture.assetPresetId!==BW126_BG_PRESET_ID||(fixture.kind==='counter'&&fixture.manufacturer==='マルゼン'&&fixture.model==='BW-126');
  const treIdentityMatch=fixture.assetPresetId!==TRE3S120_BG_PRESET_ID||(fixture.kind==='sink'&&fixture.manufacturer==='タニコー'&&fixture.model==='TRE-3S-120');
  const refrigerationIdentityMatch=!isStrictRefrigerationReference(fixture)||(fixture.manufacturer==='ホシザキ'&&(fixture.assetPresetId===RTS90_PRESET_ID&&fixture.shapeKey==='showcase-sliding-glass-left-unit-closed'&&fixture.kind==='fridge'&&fixture.model==='RTS-90STD'||fixture.assetPresetId===HRF120_PRESET_ID&&fixture.shapeKey==='fridge-four-door-split-freezer-closed'&&fixture.kind==='freezer'&&fixture.model==='HRF-120BT3'||fixture.assetPresetId===RT150_MNCJ_PRESET_ID&&fixture.shapeKey==='coldtable-double-right-doors-left-unit-closed'&&fixture.kind==='fridge'&&fixture.model==='RT-150MNCJ'));
  const bwWidthIdentityMatch=!isBwWidthVariantReference(fixture)||fixture.shapeKey==='worktable-backguard-shelf-open-width-variant'&&fixture.manufacturer==='マルゼン'&&fixture.kind==='counter'&&(fixture.assetPresetId===BW096_BG_PRESET_ID&&fixture.model==='BW-096'||fixture.assetPresetId===BW156_BG_PRESET_ID&&fixture.model==='BW-156');
  const checkoutProoferIdentity=!isStrictCheckoutProoferReference(fixture)||(fixture.assetPresetId===CHECKOUT_FLAT_PRESET_ID&&fixture.kind==='counter'&&fixture.shapeKey==='checkout-flat-open-storage-reference'&&fixture.manufacturer==='ストア・エキスプレス'&&fixture.model==='61-838-6-1'||fixture.assetPresetId===MBKH4E_PRESET_ID&&fixture.kind==='custom'&&fixture.shapeKey==='proofer-ten-rail-closed-reference'&&fixture.manufacturer==='マルゼン'&&fixture.model==='MBKH-4E');
  const shapeMatch=reference?Boolean((!isKzBoardReference(fixture)||kzBoardIdentity(fixture))&&(!isTreWtNbReference(fixture)||treWtNbIdentity(fixture))&&(!isBs096BgReference(fixture)||bs096BgIdentity(fixture))&&(!isSar350tvcReference(fixture)||sar350tvcIdentity(fixture))&&(!isHr120btReference(fixture)||hr120btIdentity(fixture))&&(!isMrycl06Reference(fixture)||mrycl06Identity(fixture))&&(!isMbk4Reference(fixture)||mbk4Identity(fixture))&&(!isMihl10Reference(fixture)||mihl10Identity(fixture))&&(!isMrs060Reference(fixture)||mrs060Identity(fixture))&&(!isMpr3Reference(fixture)||mpr3Identity(fixture))&&(!isNkb120Reference(fixture)||nkb120Identity(fixture))&&(!isVtb20Reference(fixture)||vtb20Identity(fixture))&&(!isCheckoutCutawayReference(fixture)||checkoutCutawayIdentity(fixture))&&(!isCheckoutSmalltopReference(fixture)||checkoutSmalltopIdentity(fixture))&&(!isMgf18kReference(fixture)||mgf18kIdentity(fixture))&&(!isAs25cReference(fixture)||as25cIdentity(fixture))&&checkoutProoferIdentity&&bwWidthIdentityMatch&&refrigerationIdentityMatch&&expectedShape&&fixture.shapeKey===expectedShape&&mshcIdentityMatch&&xfxIdentityMatch&&qt300IdentityMatch&&rftIdentityMatch&&sarIdentityMatch&&mgtxIdentityMatch&&qt30hIdentityMatch&&billyIdentityMatch&&kallaxIdentityMatch&&basketStandIdentityMatch&&cl513IdentityMatch&&jcmcIdentityMatch&&wireWagonIdentityMatch&&mehxIdentityMatch&&daikinIdentityMatch&&bkwIdentityMatch&&gkIdentityMatch&&jtIdentityMatch&&yhIdentityMatch&&ssu1IdentityMatch&&sscIdentityMatch&&cimbaliIdentityMatch&&mod2IdentityMatch&&mihIdentityMatch&&bsm126rIdentityMatch&&frbcIdentityMatch&&fosIdentityMatch&&zapIdentityMatch&&kzIdentityMatch&&agvIdentityMatch&&vedboIdentityMatch&&treIdentityMatch&&bwIdentityMatch&&ftIdentityMatch&&h80IdentityMatch&&sixhIdentityMatch&&epdIdentityMatch&&byfpIdentityMatch||defaultChairShapeMatch):true;
  let shape:string|null=null;
  let shapeStatus:FixtureModelReferenceStatus['shapeStatus']='none';
  if(fixture.assetPresetId===BILLY_PRESET_ID&&(fixture.shapeKey===undefined||fixture.shapeKey==='shelf-open')){
    shape='旧汎用棚形状・新専用モデルへ自動変更しません';shapeStatus='legacy';
  }else if(fixture.assetPresetId==='fujitsu-as-x404r2'&&fixture.shapeKey==='aircon-wall'){
    shape='旧汎用室内機形状・専用形状の参照は要確認';shapeStatus='legacy';
  }else if(fixture.assetPresetId==='storeexpress-lateral-showcase-90-180'&&fixture.shapeKey==='shelf-glass'){
    shape='旧汎用形状・専用形状への切替前';shapeStatus='legacy';
  } else if(expectedShape){
    shape=shapeMatch?'専用形状参照が一致':'専用形状参照が不一致';shapeStatus=shapeMatch?'matched':'mismatch';
  }else if(defaultChairPreset){
    shape=defaultChairShapeMatch?'既定の椅子形状参照が一致（専用形状指定なし）':'既定椅子の型番・種類・形状参照が不一致';
    shapeStatus=defaultChairShapeMatch?'matched':'mismatch';
  }else if(reference){
    shape='対応する専用形状参照が未確認';shapeStatus='unknown';
  }
  const referenceConditionsMatch=registrationStatus==='matched'&&Boolean(linked&&fixture.assetPresetId===linked.presetId)&&(dimensionStatus==='exact'||dimensionStatus==='within-tolerance')&&placementMatch&&shapeMatch&&(!isKzBoardReference(fixture)||kzBoardNominal(fixture))&&(!isTreWtNbReference(fixture)||treWtNbNominal(fixture))&&(!isBs096BgReference(fixture)||bs096BgNominal(fixture))&&(!isSar350tvcReference(fixture)||sar350tvcNominal(fixture))&&(!isHr120btReference(fixture)||hr120btNominal(fixture))&&(!isMrycl06Reference(fixture)||mrycl06Nominal(fixture))&&(!isMbk4Reference(fixture)||mbk4Nominal(fixture))&&(!isMihl10Reference(fixture)||mihl10Nominal(fixture))&&(!isMrs060Reference(fixture)||mrs060Nominal(fixture))&&(!isMpr3Reference(fixture)||mpr3Nominal(fixture))&&(!isNkb120Reference(fixture)||nkb120Nominal(fixture))&&(!isVtb20Reference(fixture)||vtb20Nominal(fixture))&&(!isCheckoutCutawayReference(fixture)||checkoutCutawayNominal(fixture))&&(!isCheckoutSmalltopReference(fixture)||checkoutSmalltopNominal(fixture))&&(!isMgf18kReference(fixture)||mgf18kNominal(fixture))&&(!isAs25cReference(fixture)||as25cNominal(fixture))&&(!isStrictCheckoutProoferReference(fixture)||strictCheckoutProoferNominal(fixture))&&(!isBwWidthVariantReference(fixture)||bwWidthVariantNominal(fixture))&&(!isStrictRefrigerationReference(fixture)||strictRefrigerationNominal(fixture))&&(fixture.assetPresetId!=='maruzen-mgtx126f-backguard1000'||mgtxNominal(fixture))&&(fixture.assetPresetId!=='toshibatec-qt30h-12-black-18deg'||qt30hNominal(fixture))&&(fixture.assetPresetId!==BILLY_PRESET_ID||billyNominal(fixture))&&(fixture.assetPresetId!==KALLAX_UPRIGHT_PRESET_ID||kallaxUprightNominal(fixture))&&(fixture.assetPresetId!==BASKET_STAND_PRESET_ID||basketStandNominal(fixture))&&(fixture.assetPresetId!==CL513_PRESET_ID||cl513ClosedNominal(fixture))&&(fixture.assetPresetId!==JCMC310_PRESET_ID||jcmc310ClosedNominal(fixture))&&(fixture.assetPresetId!==WIRE_WAGON_PRESET_ID||wireWagonNominal(fixture))&&(fixture.assetPresetId!==MEHX_CLOSED_PRESET_ID||mehxClosedNominal(fixture))&&(fixture.assetPresetId!==DAIKIN_CLOSED_PRESET_ID||daikinClosedNominal(fixture))&&(fixture.assetPresetId!==BKW62K_PRESET_ID||bkw62kOpenNominal(fixture))&&(fixture.assetPresetId!==GK2509S3_PRESET_ID||gk2509s3Nominal(fixture))&&(fixture.assetPresetId!==JTSB116LH_PRESET_ID||jtsb116lhNominal(fixture))&&(fixture.assetPresetId!==YH650_PRESET_ID||yh650Nominal(fixture))&&(fixture.assetPresetId!==SSU1_PRESET_ID||ssu1Nominal(fixture))&&(fixture.assetPresetId!==SSC05MSD_PRESET_ID||ssc05msdNominal(fixture))&&(fixture.assetPresetId!==CIMBALI_M26_PRESET_ID||cimbaliM26Nominal(fixture))&&(fixture.assetPresetId!==MOD2_PRESET_ID||mod2Nominal(fixture))&&(fixture.assetPresetId!==MIH02C_PRESET_ID||mih02cNominal(fixture))&&(fixture.assetPresetId!==BSM126R_BG_PRESET_ID||bsm126rBgNominal(fixture))&&(fixture.assetPresetId!==FRBC121EB_CLOSED_PRESET_ID||frbc121ebClosedNominal(fixture))&&(fixture.assetPresetId!==FOS_SINGLE_PRESET_ID||fosSingleNominal(fixture))&&(fixture.assetPresetId!==ZAP_A25706_PRESET_ID||zapA25706Nominal(fixture))&&(!isKzPresetId(fixture.assetPresetId)||kzDoubleNominal(fixture))&&(fixture.assetPresetId!==AGV_G390X_PRESET_ID||agvG390xNominal(fixture))&&(fixture.assetPresetId!==VEDBO_PRESET_ID||vedboWhiteNominal(fixture))&&(fixture.assetPresetId!==TRE3S120_BG_PRESET_ID||tre3s120BgNominal(fixture))&&(fixture.assetPresetId!==BW126_BG_PRESET_ID||bw126BgNominal(fixture))&&(fixture.assetPresetId!==FT90_CLOSED_PRESET_ID||ft90ClosedNominal(fixture))&&(fixture.assetPresetId!==H80_OPEN_DRAWER_PRESET_ID||h80OpenDrawerNominal(fixture))&&(fixture.assetPresetId!==OKAMURA_6H_SINGLE_PRESET_ID||okamura6hSingleNominal(fixture))&&(fixture.assetPresetId!==EPD_CLOSED_PRESET_ID||epdClosedNominal(fixture))&&(fixture.assetPresetId!==BYFP_VISIBLE_PRESET_ID||byfpVisibleNominal(fixture));
  const dimensionScope=isStrictRefrigerationReference(fixture)?'derived-closed-body-with-front-reference-projection-unverified' as const:(fixture.assetPresetId===MEHX_CLOSED_PRESET_ID||fixture.assetPresetId===FT90_CLOSED_PRESET_ID||fixture.assetPresetId===AGV_G390X_PRESET_ID)?'derived-closed-body-with-handle-open-installation-clearance-unverified' as const:fixture.assetPresetId==='maruzen-mgtx126f-backguard1000'?'nominal-body-with-fixed-backguard-front-projection-unverified' as const:undefined;
  const headline=isKzBoardReference(fixture)?(referenceConditionsMatch?'KZボード専用片面/両面SKUの登録参照条件一致（支持・固定・荷重・施工未認証）':'KZボードの固定参考原寸条件を確認してください'):isTreWtNbReference(fixture)?(referenceConditionsMatch?'TRE-WT-NB幅別背板なし着脱板の登録参照条件一致（支持・荷重・着脱・施工未認証）':'TRE-WT-NBの固定参考原寸条件を確認してください'):isBs096BgReference(fixture)?(referenceConditionsMatch?'BS096 BG込H950専用SKUの登録参照条件一致（支持・排水・施工未認証）':'BS096 一槽/二槽の専用SKUと固定参考原寸条件を確認してください'):isSar350tvcReference(fixture)?(referenceConditionsMatch?'SAR-350TVC 前面開放3棚の登録参照条件一致（冷却・光学・接続・施工未認証）':'SAR-350TVC 固定参考原寸条件を確認してください'):isHr120btReference(fixture)?(referenceConditionsMatch?'HR-120BT 全冷蔵4扉・閉取手込D683の登録参照条件一致（冷却・開閉・支持・施工未認証）':'HR-120BT 固定参考原寸条件を確認してください'):isMrycl06Reference(fixture)?(referenceConditionsMatch?'MRY-CL06 6閉シャッター・固定高リフトH1190の登録参照条件一致（加熱・リフト・支持・施工未認証）':'MRY-CL06 固定参考原寸条件を確認してください'):isMbk4Reference(fixture)?(referenceConditionsMatch?'MBK-4 単体専用架台の登録参照条件一致（上面支持・荷重・接合・施工未認証）':'MBK-4 固定参考原寸条件を確認してください'):isMihl10Reference(fixture)?(referenceConditionsMatch?'MIHL-10 D765推定モデル参照条件一致（公称D750・加熱・保温・施工未認証）':'MIHL-10 固定参考原寸条件を確認してください'):isMrs060Reference(fixture)?(referenceConditionsMatch?'MRS-060FWSR2-15 D743.5閉参考原寸条件一致（公称D650・冷却・光学・施工未認証）':'MRS-060FWSR2-15 固定参考原寸条件を確認してください'):isMpr3Reference(fixture)?(referenceConditionsMatch?'MPR-3 C型 857×656×1700固定参考原寸条件一致（公称850×650×1700・支持・荷重・移動未認証）':'MPR-3 固定参考原寸条件を確認してください'):isNkb120Reference(fixture)?(referenceConditionsMatch?'NKB-120 1200×600×1500固定参考原寸条件一致（支持・荷重・移動・施工未認証）':'NKB-120 固定参考原寸条件を確認してください'):isVtb20Reference(fixture)?(referenceConditionsMatch?'VT-B20 推定登録600×360×1600固定参考条件一致（公称600×300×1600・実機最大未確認）':'VT-B20 固定参考原寸条件を確認してください'):isCheckoutCutawayReference(fixture)?(referenceConditionsMatch?'61-830-2-1 高低段差固定参考原寸条件一致（支持・荷重・施工未認証）':'61-830-2-1 固定参考原寸条件を確認してください'):isCheckoutSmalltopReference(fixture)?(referenceConditionsMatch?'61-830-18-1 白小天板付H1100の登録参照条件一致（両天板支持・荷重・施工未認証）':'61-830-18-1 固定参考原寸条件を確認してください'):isMgf18kReference(fixture)?(referenceConditionsMatch?'MGF-18K BG・煙突込H1015の登録参照条件一致（燃焼・ガス・支持・安全・施工未認証）':'MGF-18K 固定参考原寸条件を確認してください'):isAs25cReference(fixture)?(referenceConditionsMatch?'AS25C閉時公称外形の登録参照条件一致（固定・ガード安全・施工・動作未認証）':'AS25C閉時厳密原寸参照条件を確認してください'):isStrictCheckoutProoferReference(fixture)?(referenceConditionsMatch?'専用固定参考外形の登録参照条件一致（上面支持・施工未認証）':'専用機器の厳密原寸参照条件を確認してください'):isBwWidthVariantReference(fixture)?(referenceConditionsMatch?'幅別SKU・BG込原寸外形の登録参照条件一致（上面支持未認証）':'作業台の厳密原寸参照条件を確認してください'):isStrictRefrigerationReference(fixture)?(referenceConditionsMatch?'閉時参考占有外形の登録参照条件一致（施工・上面支持未認証）':'冷蔵機器の厳密原寸参照条件を確認してください'):referenceConditionsMatch?(fixture.assetPresetId===YH650_PRESET_ID?'壁付空参考外形の登録参照条件一致（紙適合・固定・荷重未確認）':fixture.assetPresetId===JTSB116LH_PRESET_ID?'壁付停止参考外形の登録参照条件一致（手の適合・固定・気流未確認）':fixture.assetPresetId===GK2509S3_PRESET_ID?'水平壁付参考外形の登録参照条件一致（固定・気流・施工未確認）':fixture.assetPresetId===BKW62K_PRESET_ID?'開状態参考外形の登録参照条件一致（固定・安全・アクセス未確認）':fixture.assetPresetId===DAIKIN_CLOSED_PRESET_ID?'閉状態本体モデルの登録参照条件一致（据付条件未確認）':dimensionScope==='derived-closed-body-with-handle-open-installation-clearance-unverified'?'閉扉参考外形モデルの登録参照条件一致（開扉・設置占有未確認）':dimensionScope==='nominal-body-with-fixed-backguard-front-projection-unverified'?'公称寸法モデルの登録参照条件一致（全占有未確認）':'原寸モデルの登録参照条件一致')
    :registrationStatus==='unassigned'?'内蔵モデル未割当・寸法参照'
    :registrationStatus==='external'?'外部GLB参照・実寸未照合'
    :registrationStatus==='invalid'?'モデル登録参照の確認が必要'
    :registrationStatus==='matched'?(dimensionScope==='derived-closed-body-with-handle-open-installation-clearance-unverified'?'閉扉参考外形モデルの参照条件不一致':dimensionScope==='nominal-body-with-fixed-backguard-front-projection-unverified'?'公称寸法モデルの参照条件不一致':'原寸モデルの参照条件不一致')
    :'個別実寸モデルなし';
  const referenceName=reference?findAssetPreset(reference.presetId)?.model??reference.presetId:null;
  const referenceNote=isKzBoardReference(fixture)?(fixture.assetPresetId===KZ_BOARD_DOUBLE_PRESET_ID?'公式61-535-29-1 黒両面ボード1226×876×1200mm、内幅1174・内奥423×2、床板D400×2、FL110は片面別SKUからの参考姿勢（個別未確認）。':'公式61-26-5-1 白片面ボード926×478×1200mm、内幅874・内奥423、片面床板D400/FL110、後面床板なし。')+'柱26×80・スリット長16/ピッチ25は資料値、静止暗色意匠で実穴ではない。無孔樹脂板厚8mmは独自近似。標準床板のみ、上段棚・連結・キャスターなし。支持・荷重・固定・安定性・施工未認証。':isTreWtNbReference(fixture)?(fixture.assetPresetId===TRE_WT150NB_PRESET_ID?'公式TRE-WT-150NB 公称1500×600×850mm、背板なし、板状スノコ公称250×1＋350×3。':'公式TRE-WT-90NB 公称900×600×850mm、背板なし、板状スノコ公称350×2。')+'天板t1.2mm・床下清掃150mm（シリーズ資料）を区別。モデル横桟下面FL150、棚上FL175・脚φ38/ピッチ・棚奥・板間1.2mm開隙は独自推定。上面支持対象外、着脱・荷重・衛生・施工未認証。':isBs096BgReference(fixture)?(fixture.assetPresetId===BS2096_BG_PRESET_ID?'公式BS2-096 07263/2018.8、公称900×600×800mm・BG150×60込みH950。395×460×250mmの二槽と中仕切30mm、φ186排水×2。':'公式BS1-096 07186/2018.8、公称900×600×800mm・BG150×60込みH950。820×460×250mmの一槽、φ186排水×1。')+'脚ピッチ834×485mm・棚FL200。静止空、排水口と棚開口は実形状、喉部・配管外観等は独立近似。水栓・接続ホースなし、支持・荷重・配管・排水・衛生・施工・安全未認証。':isSar350tvcReference(fixture)?'公式SAR-350TVC 890×600×1500mm、庫内845×300×898mm、カタログ252L（図面冷蔵容積281Lは別値）。棚3枚・公称D300、図面出305/前厚25、棚高FL710/920/1130は固定参考、調整15mm×43段資料値。左右単面透過ガラス・前面開放空・ナイトカバー収納・LED消灯。側板取り外し・光学強度・冷却・温度・接続・上面支持・荷重・施工未認証。':isHr120btReference(fixture)?'公式D39032/2024.09.30 HR-120BT公称1200×650×1910mm、閉取手33mmを含む登録参考D683。開扉D1191と左右各58mm・調整高1910–1940は資料値のみ。四扉W563×H706、脚ピッチ1080×480、脚高90参考、右単OFF表示・単フィルタ・全冷蔵、HRF冷凍室なし。取手曲面・背面は独立近似。上面支持・荷重・冷却・開閉・接続・衛生・施工未認証。':isMrycl06Reference(fixture)?'公式承認図06797/2024.10 MRY-CL06公称600×700×800mm、BG150込み950・排気筒195高含1145・側棚850＋図示高リフト340の固定参考H1190。六閉シャッター・前右1高/残5低推定・空・籠未装着・左右OFF。槽340×475×220/有効168/48Lは資料値で内部未モデル。脚□32・ピッチ400×567。リフト可動・加熱・配管・支持・荷重・衛生・安全・施工未認証。':isMbk4Reference(fixture)?'公式承認図02710/2007.2 MBK-4公称770×645×850mm、脚125・胴685・天板40、右開口253mm、左7段レールピッチ88mm・SUS430天底板/レールt1.2、外装t1.0。2026年7月資料MBCO-4E(L)等適用は資料値のみ、組合せH1410と個別和1460差50未解決。単体空・トレイ/上置機器なし。上面支持・荷重・固定・接合・施工未認証。':isMihl10Reference(fixture)?'公式MIHL-10 公称本体600×750×450mm、BG750+上部125の公式総高1325mm。操作ノブ前突出15mmは独立推定、モデル参照600×765×1325mm（公称D750・設置占有保証ではない）。黒板500角、脚芯486×593、赤2輪、OFF空、鍋・コード・センサー・水栓なし。加熱・保温・電気・支持・施工・安全未認証。':isMrs060Reference(fixture)?'公式2025.03.28 MRS-060FWSR2-15 公称600（正面602）×650×1500mm、閉参照602×743.5×1500（胴D600+後2タブ50+前取手93.5）。開110°D1262/横227・調整H1510は資料値のみ。庫内500×525×1029、6棚490×400・ピッチ155/155/130/130/130、絶対FL推定。三重ガラスは資料値、モデル単一透過面。冷却・光学・扉動作・電気・排水・支持・荷重・施工未認証。':isMpr3Reference(fixture)?'公式MPR-3 C型呼称850×650×1700、図面最外857×656×1700（販売店別記859×654.5は未確認）。空格子底FL212、閉黄バーFL1255.8、φ150四輪自在・二輪ストッパ。移動・折畳・荷重・支持・安定・搬入動線・施工未認証。':isNkb120Reference(fixture)?'公式NKB-120 1200×600×1500、カウンターFL600、箱棚2 D320/深30、25mm間隔。棚FL1000/1400・枠・車輪・色は独自推定、閉引違扉2・上部背面開放空。メーカー棚30kg/段資料値のみ。価格不明、支持・荷重・移動・扉可動・安定・衛生・施工未認証。':isVtb20Reference(fixture)?'公式VT-B20 公称600×300×1600、前(50)含むD350資料参考、後10推定で閉静止登録D360。実機最大・扉開閉・決済・電気・支持・安定・施工未認証。':isCheckoutCutawayReference(fixture)?'公式61-830-2-1 W1200×D600×H900、スタッフ左FL900・右FL750、段差150、上部下面870、天板t30。収納各W568/D579/H648・498、引出2閉右錠、棚3枚t20、台輪1194×558×70。棚例FL310/550・310、配線孔・板厚/小天板奥行/脚推定。メーカー荷重値は資料のみ、支持・操作・鍵・安定・施工未認証。':isCheckoutSmalltopReference(fixture)?'公式61-830-18-1白小天板付オープンレジW1200×D600×H1100mm、スタッフ天板FL900、客側小天板D200/T30/下面FL1070（有効170mm）。閉引出し2、可動棚0、右鍵。内部形状・配線孔・部材は独立近似。両天板の載置支持対象外、荷重・固定・施錠・操作・施工・安定性未認証。':isMgf18kReference(fixture)?'公式承認図06803/2016.1の公称430×600×800mm、BG150＋煙突65の固定登録H1015。操作カバー開時前出125mmは資料値のみ、右油切り板・ラック・蓋・すくい網は未装着。空油槽・閉操作カバー・静止。丸いヒートパイプと暗色穴列表現は独立近似、穴やガス経路・燃焼・温度・支持・安全・施工・衛生未認証。':isAs25cReference(fixture)?'公式P-88093Fの閉時566×847×1055mm。ガード開時H1315mmは資料値のみ、開状態・動作・固定・ガード安全・荷重・電気・施工・衛生未認証。φ480／本体φ446／H300mmの空ボウル。個別部品は独立近似。':isStrictCheckoutProoferReference(fixture)?checkoutProoferReferenceNote(checkoutProoferDrawingReference(fixture,state.fixtureTypes,undefined,state.assets)):isBwWidthVariantReference(fixture)?bwWidthReferenceNote(bwWidthDrawingReference(fixture,state.fixtureTypes,undefined,state.assets)):isStrictRefrigerationReference(fixture)?refrigerationReferenceNote(strictRefrigerationDrawingReference(fixture,state.fixtureTypes,undefined,state.assets)):fixture.assetPresetId===YH650_PRESET_ID?'公式YH650#NW1空本体W325×D110×H97mm、棚厚15mm（局所高さ82〜97mm）。資料棚上面FL700mm・取付ピッチ200mmは自動設定なし。左右紙切板・空状態の独自静止参考。紙・フック・可動機構・紙適合・切断・実固定・衛生・荷重・施工未確認。上面支持対象外。':fixture.assetPresetId===JTSB116LH_PRESET_ID?'公式JT-SB116LH-W本体W300×D219×H755mm、背面2mmの固定図面参考D221mm。左右開いたU形静止参考、前縁FL722.5/後峰755、指定断面の77mmは資料値のみ。前面円縁・内側意匠は独自近似、手の通過・固定・気流・水・電気・衛生・作動・施工・安全・荷重未確認。上面支持対象外。':fixture.assetPresetId===MIH02C_PRESET_ID?'公式MIH-02C公称W300×D450×H120mm、後端排気口+15mmの固定参考H135mm。プレート275×300mm、脚ピッチ266×325mmは資料値。静止OFF、鋼板・リング・ノブ等は独自近似、コード・熱・作動・電気・送風・荷重・施工未確認。全固定参考外形の幾何支持が必要、上面支持対象外。':fixture.assetPresetId===GK2509S3_PRESET_ID?'公式GK-2509S3水平壁付参考外形900×215×153mm（本体D190＋後25mm参考）。上部吸込W870・5区画、下部130/中央80mmは資料値。浅い不透過スリット・背面板等は独自近似、静止非作動。固定・気流・電気・施工・安全・載置支持未確認。':fixture.assetPresetId===CL513_PRESET_ID?'公式CL513-000X-MB（JAN4903180604869）使用時455×400×1790mm、アイボリー粉体塗装鋼板の閉扉静止参考。前面浅い取手凹み、右蝶番3・通風意匠12は独自近似、通風孔機能なし。庫内棚・収納物・掃除道具・開扉・鍵未モデル。上面載置支持対象外、固定・転倒防止・荷重・衛生・通風・施工未認証。':fixture.assetPresetId===MOD2_PRESET_ID?'公式FMI図面RRL-117E 215×405×625mm、下部352・カラー73・透明ホッパーφ190×200mm（蓋閉・空）、トレーW160/FL50、前方参考180。受けフォーク125–140mm調整は資料値、125mm固定参考。脚φ22・ピッチ140×195mm資料値、部品輪郭独自近似。全投影外形の同階既知高支持面必須、上面載置支持対象外。電源OFF、豆・刃・機構・動作・調整・荷重・衛生・電気・施工未認証。':fixture.assetPresetId===BKW62K_PRESET_ID?'公式開状態286×280×676mm、閉状態D98mmとメーカー座面取付FL450mmは資料値のみ。空席・静止開状態の独自参考外観。壁固定・下地補強必須、実固定・取付高さ・安全性・乳幼児適合・荷重・利用動作・車いすアクセス・施工未確認。載置支持・客席数対象外。':fixture.assetPresetId===BASKET_STAND_PRESET_ID?'公式320×345×900mm、カゴ290×330×200mm×3、縁線φ4。黒粉体塗装・PE被覆、静止脚・キャスターなし。カゴ底FL90/350/610、線間隔・傾斜・前縁は独自参考。載置支持・荷重・安定・固定・商品保持・組立・施工未確認。':fixture.assetPresetId===JCMC310_PRESET_ID?'公式閉蓋1104×743×852mm、本体1100×690×716mm、FL75～791、後ヒンジ40mm・前余り13mm。庫内960×550×616と開蓋85°は資料値のみ、内部と開蓋未モデル。柔軟配線・排水・冷却・電気・部品・開閉・車輪・荷重・載置支持・施工未確認。':fixture.assetPresetId===WIRE_WAGON_PRESET_ID?'公式600×450×860mm、黒粉体塗装・線材φ2.5・枠φ8・キャスターφ50。1棚・5段階調整・最大カゴ深710mmは資料値。FL150mmの棚位置は独自固定参考（測定基点・レール位置未確認）。載置支持・荷重・車輪・ブレーキ・調整・組立・施工未確認。':fixture.assetPresetId===KALLAX_UPRIGHT_PRESET_ID?'公式765×390×1465mm、白縦置き2列4段・8背板なし区画。区画335×334.75mm、板厚や床パッドは独自近似。メーカー指定：壁固定必須。固定状態未確認、載置支持・耐荷重・安定・施工未認証。横置き・別売脚・インサートなし。':fixture.assetPresetId===CIMBALI_M26_PRESET_ID?'公式図面RRL-161C公称604×547×558mm、図示固定取手込D600mm参考。2連抽出部、脚φ50・340×315、トレーFL190、抽出口上121mm、筐体H548+レール10。全外形幾何支持必要、現占有・別姿勢・接続配管・保守空間未確認。停止外観、抽出・蒸気・圧力・電気・荷重・施工未確認。':fixture.assetPresetId===SSC05MSD_PRESET_ID?'2020.12公式図面09635本体680×560×685mm、固定部品左60・前65・上30込み740×625×715mm参考外形。庫内375×390×398、棚位置68mm×5・付属網3枚。柔軟ホース除外、後300/左500mm保守参考は別、現行占有未確認。全外形幾何支持必要、閉扉停止。加熱・蒸気・電気・荷重・施工未確認。':fixture.assetPresetId===AGV_G390X_PRESET_ID?'公式図面本体423×460×1378mm・閉扉取手込D474.5mm。庫内380×418.5×825、網棚317×367mm×4。可変棚高は独自参考。三面ガラス・後面不透明ステンレス鏡面参考、消灯・停止。冷却・光学・開扉・載置支持・施工未確認。':isKzPresetId(fixture.assetPresetId)?'公式KZ両面ネット本体W926×D876、2SKUのH1200／1650は別登録。標準床板D400×2、網目50mm資料値。上段棚・連結部品・固定・耐荷重・施工未確認。上面支持対象外。':fixture.assetPresetId===ZAP_A25706_PRESET_ID?'公式単体外形925×515×1200mm、呼称900×450mmは別条件。付属基台FL110mm、上段棚・フック別売・未モデル。35×42開口は独自モデルの参考形状（メーカー開口寸法ではない）。載置支持・耐荷重・固定・組立・施工未確認。':fixture.assetPresetId===BYFP_VISIBLE_PRESET_ID?'室内露出部620×620×8mm（天井仕上面から下面8mm）。組立46mm、隠蔽本体575mm、開口585–595mmは別資料値で未モデル。格子・吹出口は静止外観。全体を覆う同階天井面1つを確認、気流・電気・開口・吊り支持・施工未確認。':fixture.assetPresetId===EPD_CLOSED_PRESET_ID?'公式外形900×450×900mm、展示内高272mm。モデル展示床622／ガラス下面894mmは独自参考。後引戸閉・消灯、木調・フェルト・ガラス厚等は独自近似。載置支持・開閉・施錠・照明・耐荷重・施工未確認。':fixture.assetPresetId===OKAMURA_6H_SINGLE_PRESET_ID?'公式呼称W1200mm、単体外形1240×450×2100mm、連結幅1200mmは別条件。天地5段、棚高105/605/1105/1605/2074mmは独自参考姿勢・可変。載置支持・耐荷重・固定・組立・施工未確認。':isH80OpenDrawerReference(fixture)?'公式H80-5 登録外形800×405×2080mm、レール除外（レール込みD415mmは別資料値）。固定棚1＋可動2、閉引出し中2＋高1。メーカー指定：壁固定必須。固定状態・荷重・組立・施工未確認。':fixture.assetPresetId===FT90_CLOSED_PRESET_ID?'公称本体900×600×800mm＋閉扉取手26mm＝登録参考D626mm。標準左機械室・右扉閉状態。開扉D1143mmおよび調整高790–830mmは別図面値。載置支持・冷却・接続・荷重・施工未確認。':fixture.assetPresetId===BW126_BG_PRESET_ID?'登録天板高800mm＋BG150mm＝全高950mm。公式公称天面D540mm、独立モデル平坦面D530mm（R5除外）。載置支持・耐荷重・組立・衛生・施工未確認。':fixture.assetPresetId===TRE3S120_BG_PRESET_ID?'標準天板高850mm＋BG150mm＝登録全高1000mm。三槽深さ280mm・下棚W250mm×2は公式値、槽W/D/位置・脚等は独自近似。H800特注は別。載置支持・配管・排水・衛生・荷重・施工未確認。':fixture.assetPresetId===VEDBO_PRESET_ID?'公式1600×950×750mm、テーブル単体（椅子なし・明示席0）。丸角・脚部は独自近似、載置支持・荷重・組立・施工未確認。':fixture.assetPresetId===FOS_SINGLE_PRESET_ID?'公式外形900×470×1500mm、台板880×410・上段875×360mm×2。棚高可変、100/650/1200mmは独自参考姿勢。載置支持対象外。耐荷重・固定・組立・施工未確認。':fixture.assetPresetId===FRBC121EB_CLOSED_PRESET_ID?'公式外形840×880×1950mm。12段型の閉扉・停止外観、庫内ラックなし。部品寸法図未取得、扉・背面等は独自近似。載置支持対象外、実開閉・冷却・荷重・施工未確認。':fixture.assetPresetId===BSM126R_BG_PRESET_ID?'天板高800mm・背板高さ150mm／全高950mm（背板込）。メーカー正面左槽・右水切、載置支持対象外。配管・排水・荷重・衛生・施工未確認。':fixture.assetPresetId===SSU1_PRESET_ID?'登録外形237×200×657.5mm、台座150×200mmは別の外観参考。全投影外形237×200mmを覆う支持面が必要です。20°固定消灯・読取・印刷・決済・荷重・施工は未確認。':fixture.assetPresetId===DAIKIN_CLOSED_PRESET_ID?'閉状態本体D233mm、据付板込みD235mm、前面パネル開時D414mmは別の図面値。2mm差や設置位置を自動補正しません。実取付・配管・電気・施工は未確認。':isBillyKnownFamily(fixture)?'メーカー指定：壁への固定必須。固定状態・壁材適合・ねじ/プラグ・耐荷重・施工安全は未確認。床置き外観のみ。':dimensionScope==='derived-closed-body-with-handle-open-installation-clearance-unverified'?'公称本体1200×600×800mm＋閉扉取手32mm＝登録参考D632mm。開扉411/392mmは別の図面参考、施工占有・動作・荷重は未確認。':dimensionScope==='nominal-body-with-fixed-backguard-front-projection-unverified'?'公称本体1200×600×800mm、固定背板込H1000mm。実つまみ突出・全奥行・施工離隔未確認。図面参考のみ。':fixture.assetPresetId==='fujitsu-as-x404r2'?'本体公称奥行396mmと据付図D401mmは別寸法。5mm差や壁取付位置を自動補正しません。'
    :fixture.assetPresetId==='maruzen-mshc30se-ramp-reference'?'本体D1000と前出300mmの図面スロープ設置例を合算した参考D1300です。標準付属・固定・上り実寸・施工安全は未確認。':null;
  return {headline,registration,dimensions,rows,...(isStrictCheckoutProoferReference(fixture)?{checkoutProoferReference:true as const}:{}),...(isBwWidthVariantReference(fixture)?{bwWidthVariantReference:true as const}:{}),...(dimensionScope?{dimensionScope}:{}),...((isBillyKnownFamily(fixture)||isH80OpenDrawerReference(fixture)||isKallaxUprightReference(fixture))?{anchoringRequired:true as const}:{}),...(fixture.assetPresetId===DAIKIN_CLOSED_PRESET_ID?{wallBodyOnlyReference:true as const}:{}),...((fixture.assetPresetId===SSU1_PRESET_ID||fixture.assetPresetId===SSC05MSD_PRESET_ID||fixture.assetPresetId===CIMBALI_M26_PRESET_ID||fixture.assetPresetId===MOD2_PRESET_ID||fixture.assetPresetId===MIH02C_PRESET_ID)?{projectedSupportOnlyReference:true as const}:{}),...((fixture.assetPresetId===BSM126R_BG_PRESET_ID||fixture.assetPresetId===TRE3S120_BG_PRESET_ID||isBwWidthVariantReference(fixture)||fixture.assetPresetId===BW126_BG_PRESET_ID)?{backguardHeightReference:true as const}:{}),...((fixture.assetPresetId===FRBC121EB_CLOSED_PRESET_ID||fixture.assetPresetId===EPD_CLOSED_PRESET_ID||fixture.assetPresetId===BYFP_VISIBLE_PRESET_ID||fixture.assetPresetId===ZAP_A25706_PRESET_ID||isKzPresetId(fixture.assetPresetId)||fixture.assetPresetId===AGV_G390X_PRESET_ID||fixture.assetPresetId===SSC05MSD_PRESET_ID||fixture.assetPresetId===CIMBALI_M26_PRESET_ID||fixture.assetPresetId===WIRE_WAGON_PRESET_ID||fixture.assetPresetId===JCMC310_PRESET_ID||fixture.assetPresetId===BASKET_STAND_PRESET_ID||fixture.assetPresetId===BKW62K_PRESET_ID||fixture.assetPresetId===GK2509S3_PRESET_ID||fixture.assetPresetId===JTSB116LH_PRESET_ID||fixture.assetPresetId===YH650_PRESET_ID||fixture.assetPresetId===MOD2_PRESET_ID||fixture.assetPresetId===MIH02C_PRESET_ID||fixture.assetPresetId===CL513_PRESET_ID)?{componentGeometryApproximate:true as const}:{}),...((isNkb120Reference(fixture)||fixture.assetPresetId===FOS_SINGLE_PRESET_ID||fixture.assetPresetId===OKAMURA_6H_SINGLE_PRESET_ID)?{adjustableShelfPoseReference:true as const}:{}),...(fixture.assetPresetId===VEDBO_PRESET_ID?{tableOnlyReference:true as const}:{}),...(fixture.assetPresetId===FT90_CLOSED_PRESET_ID?{closedFreezerHandleReference:true as const}:{}),placement,shape,referenceNote,reference:reference&&referenceName?`${referenceName} / v${reference.revision} ${reference.lod}`:null,referenceConditionsMatch,dimensionStatus,registrationStatus,placementStatus:placementMatch?'matched':'unconfirmed',shapeStatus};
}

/** Human-readable mm; signed deltas are separate from the editable stored dimensions. */
export function modelStatusMm(value:number|null,signed=false):string {
  if(value===null)return '—';
  const n=Number(value.toFixed(3));return signed&&n>0?`+${n}`:n<0?`−${Math.abs(n)}`:String(n);
}

/** Compact, noninteractive presentation. Important changes remain explicit even
 * when the optional dimensions/reference disclosure is closed. */
export function summarizeFixtureModelReference(status:FixtureModelReferenceStatus){
  const abnormalDimensions=status.dimensionStatus==='mismatch'||status.dimensionStatus==='within-tolerance'||status.dimensionStatus==='unknown';
  const activeShapeWarning=status.shapeStatus==='legacy'||status.shapeStatus==='mismatch'||status.shapeStatus==='unknown';
  const placementWarning=status.placementStatus==='unconfirmed';
  const registrationWarning=status.registrationStatus==='invalid'||status.registrationStatus==='unassigned'||status.registrationStatus==='external';
  const changes=status.rows.filter(row=>row.deltaMm!==null&&Math.abs(row.deltaMm)>1e-6)
    .map(row=>`${row.axis} ${modelStatusMm(row.deltaMm,true)} mm`);
  return {
    attention:status.trialVisualHold===true||abnormalDimensions||activeShapeWarning||placementWarning||registrationWarning||status.anchoringRequired===true||((status.checkoutProoferReference||status.bwWidthVariantReference||status.dimensionScope==='derived-closed-body-with-front-reference-projection-unverified')&&!status.referenceConditionsMatch),
    dimensionLine:status.dimensionStatus==='exact'&&status.rows.length===3
      ?`${status.dimensionScope==='derived-closed-body-with-handle-open-installation-clearance-unverified'?'登録閉扉参考一致':status.dimensionScope==='nominal-body-with-fixed-backguard-front-projection-unverified'?'登録公称参考一致':'登録外形一致'}：${status.rows.map(row=>modelStatusMm(row.registeredMm)).join('×')} mm`:status.dimensions,
    deltaLine:abnormalDimensions&&changes.length?`編集差：${changes.join(' / ')}`:null,
    showPlacement:placementWarning,showShape:activeShapeWarning,
    showRegistration:registrationWarning||status.registrationStatus==='matched',
    showReferenceNote:Boolean(status.referenceNote&&(status.trialVisualHold||status.checkoutProoferReference||status.anchoringRequired||status.wallBodyOnlyReference||status.projectedSupportOnlyReference||status.backguardHeightReference||status.componentGeometryApproximate||status.adjustableShelfPoseReference||status.tableOnlyReference||status.dimensionScope||abnormalDimensions||activeShapeWarning||placementWarning)),
  };
}
