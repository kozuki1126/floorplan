import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixture} from '../data/fixtures';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {MRYCL06_PRESET_ID,MRYCL06_SHAPE} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const revision='0.1.0',id=MRYCL06_PRESET_ID,project=createDefaultProject('restaurant');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const near=builtinAssetForPreset(id,'near',revision)!;
const f:Fixture={...createFixture('custom',2,2,'active'),id:'mrycl06',name:'MRY-CL06',x:2,y:2,width:.6,depth:.7,height:1.19,rotation:37.125,phase:'new',placementMode:'floor',assetPresetId:id,shapeKey:MRYCL06_SHAPE,manufacturer:'マルゼン',model:'MRY-CL06',fixtureTypeId:'mrycl06-type'};
const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:f.name,width:f.width,depth:f.depth,height:f.height!,assetModelId:near?.id,frontClearance:0,sideClearance:0,utilities:[]};
const oldIds=['maruzen-mgf18k-bg-chimney1015','maruzen-mef5tae'];
const bad:Partial<Fixture>[]=[{width:.6001},{height:1.1901},{depth:.7001},{height:.8},{height:.95},{height:1.145},{assetPresetId:oldIds[0]},{assetPresetId:oldIds[1]},{assetPresetId:'maruzen-mrey06-guard950-faucet1040-est'},{assetPresetId:undefined},{shapeKey:'fryer-counter'},{shapeKey:undefined},{kind:'counter'},{manufacturer:'wrong'},{model:'MREY-06'},{model:'MRY-CL06D'},{model:'MRY-CL04'},{supportFixtureId:'other'},{supportFixtureId:''},{hostWallId:'x'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe('MRY-CL06 six closed shutter empty fixed one high lift',()=>{
 it('native gate, manual MREY/alternate CL06D and other old equipment unaccepted; no lift operation/support claim',()=>{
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
  expect(status?.referenceNote).toContain('公称600×700×800mm');expect(status?.referenceNote).toContain('排気筒195高含1145');expect(status?.referenceNote).toContain('固定参考H1190');expect(status?.referenceNote).toContain('前右1高/残5低推定');
  const invalid={...f,height:.95};
  expect(inspectFixtureModelReference(invalid,{fixtures:[invalid],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2})).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch',rows:[{axis:'幅',registeredMm:600,editedMm:600,deltaMm:0},{axis:'奥行',registeredMm:700,editedMm:700,deltaMm:0},{axis:'高さ',registeredMm:1190,editedMm:950,deltaMm:-240}]});
 });
 it.each([
  ['near',171776,3202,[2430,648,4,120]],
  ['far',30524,492,[276,92,4,120]],
 ] as const)('%s exact immutable source, four material roles and fixed closed shutters',async(lod,bytes,triangles,roles)=>{
  const asset=builtinAssetForPreset(id,lod,revision)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const changed=buf.slice(0);new Uint8Array(changed)[changed.byteLength-1]^=1;expect(await authenticateVerifiedNativeAsset(changed)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow('MRY-CL06');
  const oldAsset=builtinAssetForPreset(oldIds[0],lod,'0.1.2')!;
  const oldSource=await parseImportedGltfBuffer(await(await getBuiltinAssetBlob(oldAsset.storageKey))!.arrayBuffer());
  expect(()=>createImportedFixtureRoot(oldSource,f,{...type,assetModelId:oldAsset.id},oldAsset,project,levels,[f],[])).toThrow('MRY-CL06');
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:600,depth:700,height:1190},importedAssetManufacturerNominalBodyMm:{width:600,depth:700,height:800},importedAssetCatalogBackHeightMm:150,importedAssetReferenceBackTopMm:950,importedAssetReferenceSideShelfElevationMm:850,importedAssetReferenceExhaustTopMm:1145,importedAssetReferenceExhaustAdditionalAboveBackMm:195,importedAssetReferenceLiftAdditionalAboveSideShelfMm:340,importedAssetReferenceFixedRaisedLiftTopMm:1190,importedAssetReferenceTankMm:{width:340,depth:475,height:220},importedAssetReferenceTankEffectiveDepthMm:168,importedAssetReferenceTankCapacityL:48,importedAssetReferenceTankInteriorStatus:'source-only-closed-not-modeled',importedAssetReferenceLiftCount:6,importedAssetReferenceHighLiftCount:1,importedAssetReferenceLowLiftCount:5,importedAssetReferenceLowerLiftHeightMm:1030,importedAssetLowerLiftHeightStatus:'independent-estimate',importedAssetLiftPoseStatus:'one-front-right-raised-five-lower-static-reference',importedAssetReferenceShutterCount:6,importedAssetShutterState:'closed-empty-static',importedAssetReferenceBasketCount:6,importedAssetModelBasketCount:0,importedAssetContentsState:'empty-dry',importedAssetReferenceLegSectionMm:32,importedAssetReferenceLegPitchMm:{width:400,depth:567},importedAssetReferenceBodyBaseElevationMm:150,importedAssetReferenceOffPanelCount:2,importedAssetOperationStatus:'not-modeled',importedAssetLiftMotionStatus:'not-modeled',importedAssetHeatingStatus:'unverified',importedAssetGasPathStatus:'not-modeled',importedAssetPlumbingStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified',importedAssetInstallationStatus:'unverified'});
  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(4);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  for(const [i,name] of ['Bright stainless closed shutters and lift arms','Dark inactive control and recess markers','Muted blue-grey OFF lift control strips','Satin stainless cabinet and exhaust'].entries()){
   const mesh=meshes.find(o=>(o.material as THREE.MeshStandardMaterial).name===name)!;expect(mesh).toBeDefined();expect((mesh.geometry.index?.count??mesh.geometry.getAttribute('position').count)/3).toBe(roles[i]);
  }
  expect(meshes.every(m=>m.material instanceof THREE.MeshStandardMaterial&&!m.material.transparent)).toBe(true);
  if(lod==='far'){
   const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('MRY-CL06 exact material');m.emissive.setRGB(0,0,0);
   prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:492,fastBuiltinTransparentMeshes:0,fastBuiltinBytes:30524});
   expect(meshes.every(o=>o.material instanceof THREE.MeshLambertMaterial&&o.material.emissive.getHex()===0)).toBe(true);
  }
  dispose(model);dispose(source);dispose(oldSource);
 });
 it('mid registry only; old MGF/MEF exact immutable; manual MREY candidate remains distinct',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({revision,byteLength:93108,sha256:'cb92fecd086610c6a99d1202e7ccaf49f59acbb9c4ac549beb9f6a94aba43358',dimensionsMm:{width:600,depth:700,height:1190},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
  expect(builtinManifestForPreset(oldIds[0],'near','0.1.2')).toMatchObject({sha256:'74ccb9defa086053564ef05fbe3192420e35163c512b35adf825cf39a648ef28'});
  expect(builtinManifestForPreset(oldIds[0],'far','0.1.2')).toMatchObject({sha256:'5ef41cfaf4740e804dd71bc8b0c758a366c8f940275ba3f3ea3fedb48ee04193'});
  expect(builtinManifestForPreset(oldIds[1],'near','0.1.2')).toMatchObject({sha256:'063b01db317df9155f8f7d536d17ec3b2db833ec8734ca126841121670fe94e2'});
  expect(builtinManifestForPreset(oldIds[1],'far','0.1.2')).toMatchObject({sha256:'ecbc7905952bb58740b2fc7e893b88e36980f2fa44c9ab13dee11e4f70a50417'});
  expect(resolveAssetRenderProfile(id)).toEqual({shapeKey:MRYCL06_SHAPE,placementMode:'floor'});
 });
});
