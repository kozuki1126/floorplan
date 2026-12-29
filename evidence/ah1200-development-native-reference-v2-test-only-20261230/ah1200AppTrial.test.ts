/** Isolated AH1200 planning geometry candidate. No ordinary registration or appearance claims. */
import {describe,it,expect,vi} from 'vitest';
import * as THREE from 'three';
import {AH1200_TRIAL as C} from './ah1200TrialDescriptor';
import {RCS612N_TRIAL} from './rcs612nTrialDescriptor';
import {SAR_ES90_TRIAL} from './sarEs90TrialDescriptor';
import {createDefaultProject} from '../data/templates';
import {findAssetPreset,createFixtureFromPreset} from '../data/fixtureAssets';
import {fixtureTypeFromFixture} from '../data/architecture';
import {makeDocument,parseDocument} from './storage';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from './builtinAssets';
import {authenticateVerifiedNativeAsset} from './verifiedImportRegistry';
import {fixtureSupportPlane,isSurfacePlaceable,isValidFixtureSupport} from './fixturePlacement';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {catalogModelAvailability} from '../components/Inspector';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,createDetailedExportScene} from '../components/ThreePreview';
import {assertOpaqueTrialRoles} from './rcs612nTrialRoles';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {parseSvg} from './svgCanvasRenderer';
import {fixturesCsvBlob} from './exporters';
import {summarizeManufacturerReferenceBudget} from './manufacturerReferenceBudget';
import type {Fixture} from '../types';
import {decideBuiltinPresetAttachment,verifiedNativeFixtureMismatch} from '../App';
function trial(){
 const p=findAssetPreset(C.presetId)!;const asset=builtinAssetForPreset(C.presetId,'near',C.revision)!;
 const fixture:Fixture={...createFixtureFromPreset(p,3.45,3.75),id:'ah1200-isolated',phase:'new',fixtureTypeId:'ah1200-type'};
 const type={...fixtureTypeFromFixture(fixture),id:'ah1200-type',assetModelId:asset.id};
 const d=makeDocument(createDefaultProject('cafe'),[],[fixture],[],{fixtureTypes:[type],assets:[asset]});
 return {d,f:d.fixtures[0],t:d.fixtureTypes[0],a:d.assets[0]};
}
describe('AH1200 exact isolated near-only planning reference',()=>{
 it('real catalog add attachment path accepts exact source with no mutation of existing records',()=>{
  const {d,f,a}=trial();const old=JSON.stringify(d);const m=builtinManifestForPreset(C.presetId,'near',C.revision)!;
  expect(verifiedNativeFixtureMismatch(m,f)).toBeNull();
  expect(decideBuiltinPresetAttachment(a,f,[],[])).toEqual({status:'linked',assets:[a],assetModelId:a.id});
  expect(decideBuiltinPresetAttachment(a,f,[],[{...a,byteLength:a.byteLength+1}]).status).toBe('conflict');
  expect(JSON.stringify(d)).toBe(old);
 });
 it('source SKU distinct, no Mid/Far registration or ordinary priced total; old trials unchanged',()=>{
  const {d,f}=trial();
  expect(C.referencePriceExTaxYen).toBeNull();expect(C).not.toHaveProperty('retailerPriceTaxInc');
  expect(C.admissionScope).toBe('isolated-near-only');
  expect(C.evidenceStatus).toBe('candidate-visual-HOLD-not-adopted');
  expect([f.x,f.y,f.width,f.depth,f.height,f.rotation]).toEqual([2.85,3.45,1.2,.6,.8,0]);
  expect(f).toMatchObject({assetPresetId:C.presetId,shapeKey:C.shapeKey,manufacturer:C.maker,model:C.model,sourceUrl:C.sourceUrl,kind:'custom',placementMode:'floor'});
  expect(f.unitCostYen).toBeUndefined();
  expect(builtinAssetForPreset(C.presetId,'mid')).toBeNull();expect(builtinAssetForPreset(C.presetId,'far')).toBeNull();
  expect(RCS612N_TRIAL.retailerPriceTaxInc.offer).toBe(163918);
  expect(catalogModelAvailability(RCS612N_TRIAL.presetId).label).toBe('未採用・視覚HOLD／Near候補');
  expect(catalogModelAvailability(SAR_ES90_TRIAL.presetId).label).toBe('未採用・視覚HOLD／Near候補');
  const budget=summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id));
  expect(budget.subtotalExTaxYen).toBeNull();expect(budget.lines).toEqual([]);expect(budget.newFixtureRecordCount).toBe(1);expect(budget.pricedFixtureCount).toBe(0);expect(budget.unconfirmedPriceCount).toBe(1);
  const restored=parseDocument(JSON.stringify(d))!;
  expect(restored.fixtures[0].shapeKey).toBe(C.shapeKey);
  expect(JSON.parse(JSON.stringify(restored))).toEqual(JSON.parse(JSON.stringify(d)));
  expect(inspectFixtureModelReference(restored.fixtures[0],restored)!.registrationStatus).toBe('matched');
 });
 it('explicit visual HOLD for status and catalog; forbidden support; no Fast preview',()=>{
  const {d,f,t,a}=trial();const status=inspectFixtureModelReference(f,d)!;
  expect(status).toMatchObject({dimensionStatus:'exact',registrationStatus:'matched',trialVisualHold:true,referenceConditionsMatch:false});
  expect(status.referenceNote).toContain('価格未確認');expect(summarizeFixtureModelReference(status).attention).toBe(true);
  expect(catalogModelAvailability(C.presetId).label).toBe('開発配置参考・視覚HOLD／Near');
  expect(fixtureSupportPlane(f)).toBeNull();expect(isSurfacePlaceable({...f,placementMode:'surface'})).toBe(false);
  expect(isValidFixtureSupport([f,{...f,id:'child',placementMode:'surface'}],{...f,id:'child',placementMode:'surface'},f)).toBe(false);
  expect(fastBuiltinFixtureImportRequests([f],[t],[a],f.levelId)).toEqual([]);
  for(const bad of [{...f,height:.8000001},{...f,model:'61-830-18-1'},{...f,sourceUrl:'wrong'},{...f,supportFixtureId:'x'},{...f,hostWallSide:1 as const}]){
   expect(inspectFixtureModelReference(bad,{...d,fixtures:[bad]})!.registrationStatus).toBe('invalid');
   expect(inspectFixtureModelReference(bad,{...d,fixtures:[bad]})!.referenceConditionsMatch).toBe(false);
  }
 });
 it('rejects malformed raw AH1200 host/support/adjustment before normalization and preserves valid edited size or wrong source as unadmitted',()=>{
  const {d,f}=trial();const raw=JSON.parse(JSON.stringify(d));
  const variant=(patch:Record<string,unknown>)=>({...raw,fixtures:[{...raw.fixtures[0],...patch}]});
  for(const patch of [{supportFixtureId:'missing'},{supportFixtureId:null},{hostWallId:'missing'},{hostWallSide:1},{wallMountBaseElevation:0},{placementMode:'wall',hostWallId:'missing',hostWallSide:1,wallMountBaseElevation:.1},{adjustment:{kind:'custom-dimension',reason:'invalid'}},{adjustment:{}},{height:null},{height:'0.8'},{rotation:360},{phase:'invalid'}]){
   expect(parseDocument(JSON.stringify(variant(patch)))).toBeNull();
  }
  expect(parseDocument(JSON.stringify({...raw,fixtures:[raw.fixtures[0],{...raw.fixtures[0],id:'child',assetPresetId:undefined,shapeKey:undefined,kind:'custom',placementMode:'surface',supportFixtureId:f.id}]}))).toBeNull();
  expect(parseDocument(JSON.stringify({...raw,assets:[{...raw.assets[0],mimeType:['model/gltf-binary']}]}))).toBeNull();
  expect(parseDocument(JSON.stringify({...raw,version:3}))).toBeNull();
  for(const patch of [{width:1.201},{sourceUrl:'wrong'},{placementMode:'surface'}]){
   const candidate=variant(patch),restored=parseDocument(JSON.stringify(candidate))!;
   expect(restored.fixtures[0].shapeKey).toBe(C.shapeKey);
   expect(JSON.parse(JSON.stringify(restored.fixtures[0]))).toEqual(candidate.fixtures[0]);
   expect(inspectFixtureModelReference(restored.fixtures[0],restored)!.registrationStatus).toBe('invalid');
   expect(inspectFixtureModelReference(restored.fixtures[0],restored)!.referenceConditionsMatch).toBe(false);
  }
 });
 it('authenticated Near material/geometry contract and strict negative admission',async()=>{
  const {d,f,t,a}=trial();const man=builtinManifestForPreset(C.presetId,'near',C.revision)!;
  const blob=await getBuiltinAssetBlob(a.storageKey),buf=await blob!.arrayBuffer();expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(C.lods.near.sha256);expect(man.byteLength).toBe(46700);
  const source=await parseImportedGltfBuffer(buf);expect(()=>assertOpaqueTrialRoles(C,source,'near')).not.toThrow();
  const root=createImportedFixtureRoot(source,f,t,a,d.project,d.levels,d.fixtures,[],1);
  expect(root.userData).toMatchObject({importedAssetVerifiedSha256:C.lods.near.sha256,importedAssetScalePolicy:'manufacturer-envelope-native',importedAssetRenderedTriangleCount:844,importedAssetEvidenceStatus:'candidate-visual-HOLD-not-adopted',importedAssetAdmissionScope:'isolated-near-only',importedAssetSupportSurfaceStatus:'excluded-reference-only'});
  for(const bad of [{...f,width:1.20000001},{...f,assetPresetId:undefined},{...f,shapeKey:undefined},{...f,manufacturer:'wrong'},{...f,model:'wrong'},{...f,sourceUrl:'wrong'},{...f,supportFixtureId:'x'},{...f,hostWallSide:1 as const},{...f,levelId:'other'}]){
   expect(()=>createImportedFixtureRoot(source,bad as Fixture,t,a,d.project,d.levels,[bad as Fixture],[],1)).toThrow('AH1200');
  }
  expect(()=>createImportedFixtureRoot(source,f,t,{...a,byteLength:a.byteLength+1},d.project,d.levels,[f],[],1)).toThrow('AH1200');
  expect(()=>createImportedFixtureRoot(source,f,t,a,d.project,d.levels,[f,{...f,id:'child',supportFixtureId:f.id}],[],1)).toThrow('AH1200');
  expect(()=>createImportedFixtureRoot(source,f,t,a,d.project,d.levels,[f,f],[],1)).toThrow('AH1200');
 });
 it('detailed ordinary artifact cannot silently substitute AH1200 proxy; valid native and unrelated behavior retained',async()=>{
  // Existing ThreePreview.test.ts Golden100 detailed scene harness: structural
  // CanvasTexture creation only. Not a pixel/renderer/GLB serialization claim.
  const radialGradient = { addColorStop: vi.fn() };
  const context = {
    createRadialGradient: vi.fn(() => radialGradient),
    fillRect: vi.fn(),
    fillStyle: '' as string | CanvasGradient,
  };
  vi.stubGlobal('document', {
    createElement: vi.fn(() => ({ width: 0, height: 0, getContext: vi.fn(() => context) })),
  });
  try {
  const {d,f,t,a}=trial();
  const blob=await getBuiltinAssetBlob(a.storageKey),buf=await blob!.arrayBuffer();
  const load=()=>parseImportedGltfBuffer(buf.slice(0));
  const make=(fixtures:Fixture[]=[f],fixtureTypes=[t],assets=[a],viewSettings=d.viewSettings,cgOptions?:{ceilingPolicy:'include-registered'|'omit-cutaway'},loadGltfScene:typeof load=load)=>createDetailedExportScene({
   project:d.project,levels:d.levels,activeLevelId:d.levels[0].id,zones:d.zones,fixtures,fixtureTypes,assets,obstacles:d.obstacles,walls:d.walls,openings:d.openings,ceilings:d.ceilings,materials:d.materials,viewSettings,cgOptions,loadGltfScene,floorMaterialFactory:()=>new THREE.MeshStandardMaterial(),
  });
  const exact=await make();
  try{
   expect(exact.importedCount).toBe(1);expect(exact.failedImports).toBe(0);
   const original:THREE.Object3D[]=[];exact.root.traverse(o=>{if(o.userData.importedAssetVerifiedPresetId===C.presetId)original.push(o);});
   expect(original).toHaveLength(1);expect(original[0].userData).toMatchObject({importedAssetVerifiedSha256:C.lods.near.sha256,importedAssetVerifiedLod:'near',importedAssetUniformScaleMicrounits:1000000,importedAssetEvidenceStatus:'candidate-visual-HOLD-not-adopted'});
  }finally{exact.dispose();}
  const message='AH1200 未採用試験: 原寸・型番・床・実GLB識別不一致（代理形状でのGLB出力を停止）';
  for(const bad of [{...f,width:1.201},{...f,hostWallId:'missing',hostWallSide:1 as const},{...f,supportFixtureId:'missing'},{...f,assetPresetId:undefined,shapeKey:undefined}]){
   await expect(make([bad])).rejects.toThrow(message);
  }
  await expect(make([f,{...f,id:'child',assetPresetId:undefined,shapeKey:undefined,fixtureTypeId:undefined,supportFixtureId:f.id}])).rejects.toThrow(message);
  await expect(make([f],[{...t,assetModelId:undefined}],[])).rejects.toThrow(message);
  await expect(make([f],[t],[a],d.viewSettings,undefined,async()=>{throw new Error('decoder failed');})).rejects.toThrow(message);
  await expect(make([{...f,width:1.201}],[t],[a],d.viewSettings,{ceilingPolicy:'include-registered'})).rejects.toThrow('CG用GLBの原本モデル確認が完了していません');
  const hidden=await make([f],[t],[a],{...d.viewSettings,layers:{...d.viewSettings.layers,fixtures:false}});
  try{expect(hidden.importedCount).toBe(0);expect(hidden.failedImports).toBe(0);}finally{hidden.dispose();}
  // Existing unrelated ordinary failed-import fallback remains untouched.
  const other={...f,id:'other',assetPresetId:undefined,shapeKey:undefined,model:'other',manufacturer:'other',sourceUrl:undefined,fixtureTypeId:'other-type'};
  const otherType={...t,id:'other-type',assetModelId:'other-asset'};
  const otherAsset={...a,id:'other-asset',storageKey:'other-source'};
  const ordinary=await make([other],[otherType],[otherAsset],d.viewSettings,undefined,async()=>{throw new Error('other decoder failed');});
  try{expect(ordinary.importedCount).toBe(0);expect(ordinary.failedImports).toBe(1);}finally{ordinary.dispose();}
  } finally { vi.unstubAllGlobals(); }
 });
 it('ordinary A3 envelope and CSV retain exact size/source, read-only',async()=>{
  const {d,f}=trial();const before=JSON.stringify(d);const svg=parseSvg(buildEquipmentDrawingSvg(d,f.id));const meta=JSON.parse(svg.children.find(n=>n.name==='metadata')!.children[0]!.text);
  expect(meta.registeredDimensionsMm).toEqual({width:1200,depth:600,height:800});expect(svg.attributes['data-conformity']).toBe('not-certified');
  const dxf=buildEquipmentDrawingDxf(d,f.id);for(const text of ['REGISTERED_W_MM=1200','REGISTERED_D_MM=600','REGISTERED_H_MM=800','CONFORMITY=NOT_CERTIFIED'])expect(dxf).toContain(text);
  const csv=await fixturesCsvBlob(d).text();expect(csv).toContain('AH-1200 配膳台（開発配置参考・外観HOLD）,その他什器,アイオ産業,AH-1200,2.850,3.450,1200,600,800,0,'+C.sourceUrl+',floor,');expect(inspectFixtureModelReference(f,d)!.trialVisualHold).toBe(true);expect(JSON.stringify(d)).toBe(before);
 });
});
