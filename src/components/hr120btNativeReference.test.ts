import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixture} from '../data/fixtures';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {HR120BT_PRESET_ID,HR120BT_SHAPE} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const revision='0.1.0',id=HR120BT_PRESET_ID,project=createDefaultProject('restaurant');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const near=builtinAssetForPreset(id,'near',revision)!;
const f:Fixture={...createFixture('fridge',2,2,'active'),id:'hr120bt',name:'HR-120BT',x:2,y:2,width:1.2,depth:.683,height:1.91,rotation:37.125,phase:'new',placementMode:'floor',assetPresetId:id,shapeKey:HR120BT_SHAPE,manufacturer:'ホシザキ',model:'HR-120BT',fixtureTypeId:'hr120bt-type'};
const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:f.name,width:f.width,depth:f.depth,height:f.height!,assetModelId:near?.id,frontClearance:0,sideClearance:0,utilities:[]};
const oldIds=['hoshizaki-hrf120bt3-handle683','hoshizaki-hr75bt3'];
const bad:Partial<Fixture>[]=[{width:1.2001},{height:1.9101},{depth:.6831},{depth:.65},{depth:1.191},{height:1.94},{assetPresetId:oldIds[0]},{assetPresetId:oldIds[1]},{assetPresetId:undefined},{shapeKey:'fridge-four-door-split-freezer-closed'},{shapeKey:undefined},{kind:'custom'},{manufacturer:'wrong'},{model:'HRF-120BT3'},{model:'HR-120BT-ML'},{model:'HR-120B'},{supportFixtureId:'other'},{supportFixtureId:''},{hostWallId:'x'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe('HR-120BT exact closed four-door all-refrigerator visual',()=>{
 it('native gate, wrong HRF/HR75/ML variant unaccepted; no cooling/support claim',()=>{
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active')).toHaveLength(0);
  for(const old of oldIds){
   const legacy=builtinAssetForPreset(old,'near')!;expect(legacy).not.toBeNull();
   expect(fastBuiltinFixtureImportRequests([f],[{...type,assetModelId:legacy.id}],[legacy],'active',context)).toHaveLength(0);
   const preset=findAssetPreset(old)!;
   const spoof:Fixture={...f,assetPresetId:old,model:preset.model,width:preset.widthMm/1000,depth:preset.depthMm/1000,height:preset.heightMm/1000,kind:preset.kind,manufacturer:preset.manufacturer};
   expect(fastBuiltinFixtureImportRequests([spoof],[{...type,assetModelId:legacy.id,width:spoof.width,depth:spoof.depth,height:spoof.height!}],[legacy],'active',context)).toHaveLength(0);
  }
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context),JSON.stringify(patch)).toHaveLength(0);
  const status=inspectFixtureModelReference(f,{fixtures:[f],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2});
  expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',registrationStatus:'matched',placementStatus:'matched',shapeStatus:'matched'});
  expect(status?.referenceNote).toContain('公称1200×650×1910mm');expect(status?.referenceNote).toContain('閉取手33mm');expect(status?.referenceNote).toContain('開扉D1191');expect(status?.referenceNote).toContain('右単OFF表示・単フィルタ・全冷蔵');
  const invalid={...f,depth:.65};
  expect(inspectFixtureModelReference(invalid,{fixtures:[invalid],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2})).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch',rows:[{axis:'幅',registeredMm:1200,editedMm:1200,deltaMm:0},{axis:'奥行',registeredMm:683,editedMm:650,deltaMm:-33},{axis:'高さ',registeredMm:1910,editedMm:1910,deltaMm:0}]});
 });
 it.each([
  ['near',118700,1824,[112,1564,24,112,12]],
  ['far',25896,392,[48,208,24,100,12]],
 ] as const)('%s exact immutable source, single inactive status / no freezer split',async(lod,bytes,triangles,roles)=>{
  const asset=builtinAssetForPreset(id,lod,revision)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const changed=buf.slice(0);new Uint8Array(changed)[changed.byteLength-1]^=1;expect(await authenticateVerifiedNativeAsset(changed)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow('HR-120BT');
  const hrfAsset=builtinAssetForPreset(oldIds[0],lod,'0.1.1')!;
  const hrfSource=await parseImportedGltfBuffer(await(await getBuiltinAssetBlob(hrfAsset.storageKey))!.arrayBuffer());
  expect(()=>createImportedFixtureRoot(hrfSource,f,{...type,assetModelId:hrfAsset.id},hrfAsset,project,levels,[f],[])).toThrow('HR-120BT');
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:1200,depth:683,height:1910},importedAssetManufacturerNominalBodyMm:{width:1200,depth:650,height:1910},importedAssetReferenceHandleProjectionMm:33,importedAssetReferenceDoorOpenDepthMm:1191,importedAssetReferenceDoorOpenLateralMm:{left:58,right:58},importedAssetReferenceDoorOpenStatus:'source-only-not-modeled-or-clearance-admission',importedAssetReferenceAdjustableHeightMm:[1910,1940],importedAssetReferenceDoorCount:4,importedAssetReferenceDoorMm:{width:563,height:706},importedAssetReferenceDoorLowerFlMm:[138,844],importedAssetReferenceDoorUpperFlMm:[864,1570],importedAssetReferenceHeadPanelFlMm:[1587,1910],importedAssetReferenceHandleCount:4,importedAssetReferenceFilterTabCount:1,importedAssetReferenceStatusPanelCount:1,importedAssetReferenceLegCount:4,importedAssetReferenceLegHeightMm:90,importedAssetReferenceLegPitchMm:{width:1080,depth:480},importedAssetReferenceLegAdjustableHeightMm:[90,120],importedAssetReferenceInteriorMm:{width:1096,depth:498,height:1398},importedAssetReferenceCapacityL:819,importedAssetRefrigerationScope:'all-refrigerator-no-freezer-split',importedAssetDoorState:'closed-static',importedAssetFilterState:'single-static-visual-tab',importedAssetStatusPanelState:'single-off',importedAssetHandleShapeStatus:'independent-estimate',importedAssetRearAppearanceStatus:'independent-unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetCoolingStatus:'unverified',importedAssetConnectionStatus:'unverified',importedAssetInstallationStatus:'unverified',importedAssetOperationStatus:'not-modeled'});
  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(5);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  for(const [i,name] of ['Clear coated stainless four closed doors','Graphite closed handles and resin feet','Matte zinc reference rear and bottom','Satin stainless body and single head panel','Single inactive status window'].entries()){
   const mesh=meshes.find(o=>(o.material as THREE.MeshStandardMaterial).name===name)!;expect(mesh).toBeDefined();expect((mesh.geometry.index?.count??mesh.geometry.getAttribute('position').count)/3).toBe(roles[i]);
  }
  expect(meshes.every(m=>m.material instanceof THREE.MeshStandardMaterial&&!m.material.transparent)).toBe(true);
  if(lod==='far'){
   const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('HR-120BT exact material');m.emissive.setRGB(0,0,0);
   prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:5,fastBuiltinRenderTriangles:392,fastBuiltinTransparentMeshes:0,fastBuiltinBytes:25896});
   expect(meshes.every(o=>o.material instanceof THREE.MeshLambertMaterial&&o.material.emissive.getHex()===0)).toBe(true);
  }
  dispose(model);dispose(source);dispose(hrfSource);
 });
 it('mid registry only; old HRF and HR75 exact immutable',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({revision,byteLength:45368,sha256:'5dcadd4cb94805723b9682f705e399a0fa264134b93ade1776e7fe641a052a4f',dimensionsMm:{width:1200,depth:683,height:1910},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
  expect(resolveAssetRenderProfile(oldIds[0])).toEqual({shapeKey:'fridge-four-door-split-freezer-closed',placementMode:'floor'});
  expect(builtinManifestForPreset(oldIds[0],'near','0.1.1')).toMatchObject({sha256:'eb7cb2f93b3378700347b9f0ed2eb4cc2008f400c1039caaa2a175e432f03e89'});
  expect(builtinManifestForPreset(oldIds[0],'far','0.1.1')).toMatchObject({sha256:'2ab6f82c0bce9b2354040422ab5f9f7444fd0b34b759739d0de7d54b4d425604'});
  expect(builtinManifestForPreset(oldIds[1],'near','0.1.0')).toMatchObject({sha256:'705859afede9bd4b42c32b9048cc81c8ebddc19dcbd5c41d8772f8fe9fc181ff'});
  expect(builtinManifestForPreset(oldIds[1],'far','0.1.1')).toMatchObject({sha256:'2c5518f1fd7fdb579bd5c69c69df6852b41cfbc248d5706be8d8937146665f97'});
  expect(resolveAssetRenderProfile(id)).toEqual({shapeKey:HR120BT_SHAPE,placementMode:'floor'});
 });
});
