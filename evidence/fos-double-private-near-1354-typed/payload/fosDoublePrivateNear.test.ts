/** Private candidate-only tests. Root execution required; no ordinary admission. */
import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {FOS_DOUBLE_PRIVATE_TRIAL as C,FOS_DOUBLE_PRIVATE_PRICE_INCL_TAX_YEN,FOS_DOUBLE_PRIVATE_PRICE_EX_TAX_YEN,FOS_DOUBLE_PRIVATE_PRICE_BUDGET_EFFECT_YEN} from './fosDoublePrivateTrialDescriptor';
import {FOS_DOUBLE_PRIVATE_ASSET_ID,FOS_DOUBLE_PRIVATE_STORAGE_KEY,verifyFosDoublePrivateNear,validFosDoublePrivateDraft,rejectFosDoublePrivateSupport,type FosDoublePrivateDraft} from './fosDoublePrivateNear';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {builtinAssetForPreset,builtinManifestForPreset} from './builtinAssets';
import {findAssetPreset} from '../data/fixtureAssets';
import {exactTrialAdmission} from './rcs612nTrialContract';
import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
const original=()=>Uint8Array.from(readFileSync(new URL('./__fixtures__/fos-double-9999-8181rk1512-unadopted-near.glb',import.meta.url)));
function make(patch:Partial<FosDoublePrivateDraft['fixture']>={}):FosDoublePrivateDraft{
 const f:FosDoublePrivateDraft['fixture']={id:'fos-private-reference',fixtureTypeId:'fos-private-type',assetPresetId:C.presetId,shapeKey:C.shapeKey,manufacturer:C.maker,model:C.model,sourceUrl:C.sourceUrl,kind:'shelf',levelId:'ground',placementMode:'floor',phase:'new',width:1.2,depth:.88,height:1.5,x:3,y:4,rotation:90,locked:false,color:'#e5e5e2',name:'FOS 両面 未採用参考',...patch};
 const t:FixtureTypeDefinition={id:'fos-private-type',name:'isolated reference',manufacturer:C.maker,model:C.model,width:1.2,depth:.88,height:1.5,assetModelId:FOS_DOUBLE_PRIVATE_ASSET_ID,frontClearance:0,sideClearance:0,utilities:[]};
 const a:AssetModel={id:FOS_DOUBLE_PRIVATE_ASSET_ID,name:'unadopted near',storageKey:FOS_DOUBLE_PRIVATE_STORAGE_KEY,mimeType:'model/gltf-binary',byteLength:C.lods.near.bytes,updatedAt:'2026-12-29T00:00:00.000Z'};
 return {fixture:f,fixtureType:t,asset:a,ownedLevels:['ground'],fixtures:[f]};
}
describe('FOS double isolated private existing Near-only reference',()=>{
 it('actual archived Near source; exact measured roles and bounds; no normal registry or output admission',async()=>{
  const d=make(),bytes=original(),r=await verifyFosDoublePrivateNear(bytes,d);
  expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
  expect(r.receipt).toMatchObject({scope:'private-unadopted-near-reference-measurement-only',sha256:C.lods.near.sha256,byteLength:32204,sourceSKU:'9999-8181rk1512',nominalMm:[1200,880,1500],actualGlbBoundsM:[[-.6000000238418579,0,-.4399999976158142],[.6000000238418579,1.5,.4399999976158142]],meshes:5,triangles:492,visual:'HOLD',adoption:'not-registered',installation:'unverified',support:null,placement:null,normalRegistryAdmission:false,ordinaryExportAdmission:false,fastAdmission:false,automaticPlacement:false,physicalAdmission:false,budgetEffectYen:0,fulfillsDemand:false});
  expect(new Uint8Array(r.copyVerifiedBytes())).toEqual(bytes);expect(r).not.toHaveProperty('scene');expect(r).not.toHaveProperty('verifiedNativeAsset');
  expect(await authenticateVerifiedNativeAsset(bytes.buffer)).toBeNull();
  expect(exactTrialAdmission(C,d.fixture as unknown as Fixture,d.fixtureType,d.asset,undefined,d.ownedLevels,d.fixtures as unknown as Fixture[])).toBe(false);
 });
 it('all normal catalog/verified/builtin routes stay absent; no price adoption; existing single remains',()=>{
  expect(findAssetPreset(C.presetId)).toBeUndefined();
  for(const lod of ['near','mid','far']as const){expect(builtinAssetForPreset(C.presetId,lod)).toBeNull();expect(builtinManifestForPreset(C.presetId,lod)).toBeNull();expect(verifiedNativeManifestForPreset(C.presetId,lod)).toBeNull();}
  expect(findAssetPreset('rakudana-fos-900-470-1500-single-2shelf')).toBeDefined();
  expect(builtinAssetForPreset('rakudana-fos-900-470-1500-single-2shelf','near')).not.toBeNull();
  expect(FOS_DOUBLE_PRIVATE_PRICE_INCL_TAX_YEN).toBe(26900);expect(FOS_DOUBLE_PRIVATE_PRICE_EX_TAX_YEN).toBeNull();expect(FOS_DOUBLE_PRIVATE_PRICE_BUDGET_EFFECT_YEN).toBe(0);
 });
 it('source/shape/model/kind/nominal mismatch and non-finite, host/support/adjustment/phase/level fail closed',()=>{
  for(const patch of [{id:''},{id:' '},{assetPresetId:'other'},{shapeKey:'other'},{manufacturer:'other'},{model:'other'},{sourceUrl:'https://example.invalid'},{sourceUrl:undefined},{kind:'chair'},{width:1.200000001},{depth:.880000001},{height:1.500000001},{height:undefined},{x:NaN},{rotation:Infinity},{phase:'demolish'},{placementMode:'surface'},{levelId:'other'},{supportFixtureId:'parent'},{hostWallId:'wall'},{hostWallSide:1},{wallMountBaseElevation:0},{adjustment:{kind:'custom-dimension',reason:'wrong'}}]){
   expect(validFosDoublePrivateDraft(make(patch as Partial<FosDoublePrivateDraft['fixture']>))).toBe(false);
  }
 });
 it('same private ID required, type exact, MIME/bytes/owner and children rejected, support both directions',()=>{
  const d=make();
  for(const patch of [{id:'wrong'},{manufacturer:'wrong'},{model:'wrong'},{width:1.199},{assetModelId:'another'}])expect(validFosDoublePrivateDraft({...d,fixtureType:{...d.fixtureType,...patch}})).toBe(false);
  for(const patch of [{id:'wrong'},{storageKey:'builtin:'+FOS_DOUBLE_PRIVATE_STORAGE_KEY},{mimeType:'image/png' as const},{byteLength:32205}])expect(validFosDoublePrivateDraft({...d,asset:{...d.asset,...patch}})).toBe(false);
  expect(validFosDoublePrivateDraft({...d,fixtures:[]})).toBe(false);
  expect(validFosDoublePrivateDraft({...d,fixtures:[d.fixture,d.fixture]})).toBe(false);
  expect(validFosDoublePrivateDraft({...d,fixtures:[d.fixture,{...d.fixture,id:'child',supportFixtureId:d.fixture.id}]})).toBe(false);
  const other={...d.fixture,assetPresetId:'other',shapeKey:'other'};
  expect(rejectFosDoublePrivateSupport(d.fixture,other)).toBe(true);expect(rejectFosDoublePrivateSupport(other,d.fixture)).toBe(true);
 });
 it('tampered binary/header/wrong size and missing cryptographic capability never produce a preview',async()=>{
  const d=make();const bad=original();bad[bad.length-1]^=1;
  expect(await verifyFosDoublePrivateNear(bad,d)).toEqual({ok:false,reason:'source-sha256'});
  const hdr=original();hdr[0]^=1;expect(await verifyFosDoublePrivateNear(hdr,d)).toEqual({ok:false,reason:'invalid-header'});
  expect(await verifyFosDoublePrivateNear(original().slice(1),d)).toEqual({ok:false,reason:'wrong-length'});
  expect(await verifyFosDoublePrivateNear(null as unknown as Uint8Array,d)).toEqual({ok:false,reason:'invalid-input'});
  vi.stubGlobal('crypto',undefined);try{expect(await verifyFosDoublePrivateNear(original(),d)).toEqual({ok:false,reason:'crypto-unavailable'});}finally{vi.unstubAllGlobals();}
 });
 it('input snapshot and returned copies remain independent; asynchronous draft mutation fails',async()=>{
  const d=make(),b=original(),p=verifyFosDoublePrivateNear(b,d);b.fill(0);
  const r=await p;if(!r.ok)throw Error(r.reason);const copy=new Uint8Array(r.copyVerifiedBytes());copy.fill(0);expect(new Uint8Array(r.copyVerifiedBytes())).toEqual(original());
  const e=make(),pending=verifyFosDoublePrivateNear(original(),e);e.fixture.x+=1;expect(await pending).toEqual({ok:false,reason:'invalid-draft'});
 });
});
