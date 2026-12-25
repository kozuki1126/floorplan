import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {NKB120_PRESET_ID} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const id=NKB120_PRESET_ID,revision='0.1.1',project=createDefaultProject('restaurant');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const near=builtinAssetForPreset(id,'near',revision)!;
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),levelId:'active',rotation:37.125,phase:'new',fixtureTypeId:'nkb120-type'};
const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:f.name,width:f.width,depth:f.depth,height:f.height!,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
const bad:Partial<Fixture>[]=[{width:1.2001},{depth:.6001},{height:1.5001},{height:1.470},{assetPresetId:'toshibatec-qt30h-12-black-18deg'},{assetPresetId:undefined},{shapeKey:'pos-flat-12-fixed18'},{shapeKey:undefined},{sourceUrl:undefined},{sourceUrl:'https://example.com'},{manufacturer:'wrong'},{model:'NKB-90'},{model:'NKB-150'},{supportFixtureId:'other'},{hostWallId:'x'},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe('NKB-120 native static source envelope',()=>{
 it('strict SKU and envelope; no support or install',()=>{
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active')).toHaveLength(0);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context),JSON.stringify(patch)).toHaveLength(0);
  const status=inspectFixtureModelReference(f,{fixtures:[f],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2});
  expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',registrationStatus:'matched',placementStatus:'matched',shapeStatus:'matched'});
  expect(status?.referenceNote).toContain('1200×600×1500');expect(status?.referenceNote).toContain('FL1000/1400');expect(status?.referenceNote).toContain('支持');
 });
 it.each([['near',63396,1132,[428,228,344,24,108]],['far',32452,488,[112,196,48,24,108]]] as const)('%s exact source roles and no generic scaling',async(lod,bytes,triangles,roles)=>{
  const asset=builtinAssetForPreset(id,lod,revision)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const changed=buf.slice(0);new Uint8Array(changed)[changed.byteLength-1]^=1;expect(await authenticateVerifiedNativeAsset(changed)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow('NKB-120');
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:1200,depth:600,height:1500},importedAssetDimensionScope:'manufacturer-catalog-envelope-static-reference',importedAssetManufacturerNominalBodyMm:{width:1200,depth:600,height:1500},importedAssetModeledReferenceEnvelopeMm:{width:1200,depth:600,height:1500},importedAssetCounterElevationMm:600,importedAssetShelfCount:2,importedAssetShelfDepthMm:320,importedAssetTrayDepthMm:30,importedAssetShelfPitchMm:25,importedAssetShelfModeledElevationsMm:[1000,1400],importedAssetShelfElevationsStatus:'estimated',importedAssetManufacturerShelfLoadReferenceKg:30,importedAssetClosedSlidingDoorCount:2,importedAssetState:'empty-static-open-upper-rear-closed-lower-storage',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetOperationStatus:'unverified',importedAssetSupportLoadStatus:'unverified',importedAssetStabilityStatus:'unverified',importedAssetInstallationStatus:'unverified',importedAssetSafetyStatus:'unverified',importedAssetFinishStatus:'historical-photo-derived-not-current-color-certified'});
  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(5);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  for(const [i,name] of ["dark", "frame", "metal", "panel", "wood"].entries()){const m=meshes.find(o=>(o.material as THREE.MeshStandardMaterial).name===name)!;expect(m).toBeDefined();expect((m.geometry.index?.count??m.geometry.getAttribute('position').count)/3).toBe(roles[i]);}
  if(lod==='far'){const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('NKB-120 exact material');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:5,fastBuiltinRenderTriangles:488,fastBuiltinTransparentMeshes:0,fastBuiltinBytes:32452});}
  dispose(model);dispose(source);
 });
 it('mid registry-only; existing POS remains separate',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({byteLength:50460,sha256:'b478a697971297e93ea00298f3ba18ba08cb1a8f26bb36405c1d18361d3eca20',dimensionsMm:{width:1200,depth:600,height:1500},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
  expect(findAssetPreset('toshibatec-qt30h-12-black-18deg')?.kind).toBe('register');
 });
});
