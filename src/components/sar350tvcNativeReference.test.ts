import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixture} from '../data/fixtures';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {SAR350TVC_PRESET_ID,SAR350TVC_SHAPE} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const revision='0.1.0',id=SAR350TVC_PRESET_ID,project=createDefaultProject('restaurant');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const near=builtinAssetForPreset(id,'near',revision)!;
const f:Fixture={...createFixture('fridge',2,2,'active'),id:'sar350tvc',name:'SAR-350TVC',x:2,y:2,width:.89,depth:.6,height:1.5,rotation:37.125,phase:'new',placementMode:'floor',assetPresetId:id,shapeKey:SAR350TVC_SHAPE,manufacturer:'パナソニック',model:'SAR-350TVC',fixtureTypeId:'sar350tvc-type'};
const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:f.name,width:f.width,depth:f.depth,height:f.height!,assetModelId:near?.id,frontClearance:0,sideClearance:0,utilities:[]};
const oldIds=['panasonic-sar-es120fu-open-glass','hoshizaki-rts90std-front459','hoshizaki-rts120std'];
const bad:Partial<Fixture>[]=[{width:.8901},{height:1.5001},{depth:.6001},{height:.898},{assetPresetId:oldIds[0]},{assetPresetId:'panasonic-sar-es120fu'},{assetPresetId:undefined},{shapeKey:'showcase-island-open-glass'},{shapeKey:undefined},{kind:'custom'},{manufacturer:'wrong'},{model:'SAR-ES120FU'},{supportFixtureId:'other'},{supportFixtureId:''},{hostWallId:'x'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe('SAR-350TVC exact empty open three-shelf visual model',()=>{
 it('native gate, wrong old island/closed counter model unaccepted; no cooling/support claim',()=>{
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
  expect(status?.referenceNote).toContain('カタログ252L（図面冷蔵容積281Lは別値）');expect(status?.referenceNote).toContain('棚高FL710/920/1130は固定参考');expect(status?.referenceNote).toContain('上面支持・荷重・施工未認証');
  const invalid={...f,height:.898};
  expect(inspectFixtureModelReference(invalid,{fixtures:[invalid],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2})).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch',rows:[{axis:'幅',registeredMm:890,editedMm:890,deltaMm:0},{axis:'奥行',registeredMm:600,editedMm:600,deltaMm:0},{axis:'高さ',registeredMm:1500,editedMm:898,deltaMm:-602}]});
 });
 it.each([
  ['near',66852,1242,[252,266,2,2,720]],
  ['far',31132,494,[252,64,2,2,174]],
 ] as const)('%s exact immutable source, separate visually translucent panes',async(lod,bytes,triangles,roles)=>{
  const asset=builtinAssetForPreset(id,lod,revision)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const changed=buf.slice(0);new Uint8Array(changed)[changed.byteLength-1]^=1;expect(await authenticateVerifiedNativeAsset(changed)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow('SAR-350TVC');
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:890,depth:600,height:1500},importedAssetManufacturerNominalBodyMm:{width:890,depth:600,height:1500},importedAssetReferenceInteriorMm:{width:845,depth:300,height:898},importedAssetCatalogCapacityL:252,importedAssetDrawingRefrigeratedVolumeL:281,importedAssetReferenceShelfCount:3,importedAssetReferenceShelfAdjustPitchMm:15,importedAssetReferenceShelfAdjustStations:43,importedAssetReferenceShelfAdjustSpanMm:645,importedAssetReferenceShelfDepthMm:300,importedAssetDrawingShelfProjectionMm:305,importedAssetDrawingShelfFrontThicknessMm:25,importedAssetReferenceShelfElevationMm:[710,920,1130],importedAssetReferenceBaseDeckMm:{depth:395,elevation:485},importedAssetReferenceFrontLipElevationMm:500,importedAssetReferenceCatalogTemperatureC:[5,20],importedAssetFrontState:'open-empty-static',importedAssetSideGlassCount:2,importedAssetSideGlassStatus:'independent-translucent-single-surface-visual-only',importedAssetSideGlassPhysicalThicknessStatus:'unverified',importedAssetSidePanelRemovalStatus:'unverified',importedAssetShadeState:'stowed-static',importedAssetLedState:'off',importedAssetTemperatureStatus:'unverified',importedAssetCoolingStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetConnectionStatus:'unverified',importedAssetInstallationStatus:'unverified',importedAssetOperationStatus:'not-modeled'});
  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(5);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  for(const [i,name] of ['Batch_body','Batch_dark','Batch_glass-left','Batch_glass-right','Batch_trim'].entries()){
   const mesh=meshes.find(o=>o.name===name)!;expect(mesh).toBeDefined();expect((mesh.geometry.index?.count??mesh.geometry.getAttribute('position').count)/3).toBe(roles[i]);
  }
  const panes=meshes.filter(o=>(o.material as THREE.MeshStandardMaterial).transparent);
  expect(panes).toHaveLength(2);expect(panes[0]).not.toBe(panes[1]);
  const assertPanes=()=>{for(const p of panes){const m=p.material as THREE.MeshStandardMaterial;expect(m).toBeInstanceOf(THREE.MeshStandardMaterial);expect(m.opacity).toBeCloseTo(.12,6);expect(m.side).toBe(THREE.DoubleSide);expect(m.forceSinglePass).toBe(false);expect(m.depthWrite).toBe(false);expect(m.depthTest).toBe(true);expect(p.castShadow).toBe(false);expect(p.receiveShadow).toBe(false);expect(p.geometry.getAttribute('position').count).toBe(4);}};
  assertPanes();
  if(lod==='far'){
   const m=panes[0].material as THREE.MeshStandardMaterial;m.forceSinglePass=true;
   expect(()=>prepareFastBuiltinPreview(model)).toThrow('SAR-350TVC exact material');m.forceSinglePass=false;
   const savedName=panes[0].name;panes[0].name=panes[1].name;
   expect(()=>prepareFastBuiltinPreview(model)).toThrow('SAR-350TVC exact');panes[0].name=savedName;
   prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:7,fastBuiltinRenderTriangles:498,fastBuiltinTransparentMeshes:2,fastBuiltinBytes:31132});
   assertPanes();expect(meshes.filter(o=>!panes.includes(o)).every(o=>o.material instanceof THREE.MeshLambertMaterial&&o.material.emissive.getHex()===0)).toBe(true);
  }
  dispose(model);dispose(source);
 });
 it('mid source authenticated registry only; existing old SAR/RTS distinct',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({revision,byteLength:50984,sha256:'24b784788470c4a5c226bcaab391d379f6b1fefc38c58efbfafb0b25b57b144b',dimensionsMm:{width:890,depth:600,height:1500},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
  expect(resolveAssetRenderProfile('panasonic-sar-es120fu')).toEqual({shapeKey:'showcase-island',placementMode:'floor'});
  expect(resolveAssetRenderProfile('panasonic-sar-es120fu-open-glass')).toEqual({shapeKey:'showcase-island-open-glass',placementMode:'floor'});
  expect(builtinManifestForPreset(oldIds[0],'near','0.1.2')).toMatchObject({sha256:'f69eec6328e195344c1c6c1b19383f639399fce5bc03ac389671f1da3f9973f2'});
  expect(builtinManifestForPreset(oldIds[0],'far','0.1.2')).toMatchObject({sha256:'4d312af33786c10d0d331954e7665bbc3f8a3ae2097dfd6e57a9e03e33de1608'});
  expect(builtinManifestForPreset(oldIds[1],'near','0.1.2')).toMatchObject({sha256:'e1e1e298b2189ca1edc0df56f2ef1a33ba174ea2bd3c51304c6aabeb847bcbfb'});
  expect(builtinManifestForPreset(oldIds[1],'far','0.1.2')).toMatchObject({sha256:'8d554e3f260f863faf0816d8067e0d94ec83ae4d6616c187981466cef805c8bf'});
  expect(resolveAssetRenderProfile(id)).toEqual({shapeKey:SAR350TVC_SHAPE,placementMode:'floor'});
 });
});
