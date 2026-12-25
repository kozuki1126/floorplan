import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixture} from '../data/fixtures';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {AS25C_PRESET_ID,AS25C_SHAPE} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const revision='0.1.2',id=AS25C_PRESET_ID,project=createDefaultProject('retail');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const near=builtinAssetForPreset(id,'near',revision)!;
const f:Fixture={...createFixture('custom',2,2,'active'),id:'as25c',name:'AS25C',x:2,y:2,width:.566,depth:.847,height:1.055,rotation:37.125,phase:'new',placementMode:'floor',assetPresetId:id,shapeKey:AS25C_SHAPE,manufacturer:'愛工舎',model:'AS25C',fixtureTypeId:'as25c-type'};
const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:'AS25C',width:f.width,depth:f.depth,height:f.height!,assetModelId:near?.id,frontClearance:0,sideClearance:0,utilities:[]};
const bad:Partial<Fixture>[]=[{width:.5661},{height:1.0551},{depth:.8471},{height:1.315},{assetPresetId:'maruzen-bw126'},{assetPresetId:undefined},{shapeKey:'worktable-open'},{shapeKey:undefined},{kind:'chair'},{manufacturer:'wrong'},{model:'AS50C'},{supportFixtureId:'other'},{supportFixtureId:''},{hostWallId:'x'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe('AS25C independent native registration, explicit fallback and exact fast draw roles',()=>{
 it('strict native identity gate before staging and pure model reference readout',()=>{
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active')).toHaveLength(0);
  const legacy=builtinAssetForPreset('maruzen-bw126-bg950','near')!;
  expect(fastBuiltinFixtureImportRequests([f],[{...type,assetModelId:legacy.id}],[legacy],'active',context)).toHaveLength(0);
  const spoof:Fixture={...f,assetPresetId:'maruzen-bw126-bg950',model:'BW-126',width:1.2,depth:.6,height:.95,kind:'counter',manufacturer:'マルゼン'};
  expect(fastBuiltinFixtureImportRequests([spoof],[{...type,assetModelId:legacy.id,width:1.2,depth:.6,height:.95}],[legacy],'active',context)).toHaveLength(0);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context),JSON.stringify(patch)).toHaveLength(0);
  const status=inspectFixtureModelReference(f,{fixtures:[f],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2});
  expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',registrationStatus:'matched',placementStatus:'matched',shapeStatus:'matched'});
  expect(status?.referenceNote).toContain('H1315mmは資料値のみ');
  const invalid={...f,height:1.315};
  expect(inspectFixtureModelReference(invalid,{fixtures:[invalid],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2})).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch',rows:[{axis:'幅',registeredMm:566,editedMm:566,deltaMm:0},{axis:'奥行',registeredMm:847,editedMm:847,deltaMm:0},{axis:'高さ',registeredMm:1055,editedMm:1315,deltaMm:260}]});
 });
 it.each([['near',110184,4924,5],['far',26056,476,3]] as const)('%s exact immutable source and synchronous import gating',async(lod,bytes,triangles,draws)=>{
  const asset=builtinAssetForPreset(id,lod,revision)!;
  const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);
  expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const modified=buf.slice(0);new Uint8Array(modified)[modified.byteLength-1]^=1;
  expect(await authenticateVerifiedNativeAsset(modified)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow('AS25C');
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:566,depth:847,height:1055},importedAssetReferenceGuardOpenHeightMm:1315,importedAssetReferenceBowlOutsideDiameterMm:480,importedAssetReferenceBowlBodyDiameterMm:446,importedAssetReferenceBowlHeightMm:300,importedAssetReferenceBowlCapacityL:45,importedAssetGuardState:'closed',importedAssetBowlState:'empty',importedAssetDeviceState:'off',importedAssetOperationStatus:'not-modeled',importedAssetSafetyStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetInstallationStatus:'unverified'});
  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(draws);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  expect(meshes.every(m=>m.material instanceof THREE.MeshStandardMaterial&&!m.material.transparent)).toBe(true);
  if(lod==='far'){
   const m=meshes[0].material as THREE.MeshStandardMaterial;
   m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('AS25C exact material');m.emissive.setRGB(0,0,0);
   prepareFastBuiltinPreview(model);
   expect(model.userData).toMatchObject({fastBuiltinDraws:3,fastBuiltinRenderTriangles:476,fastBuiltinTransparentMeshes:0});
   expect(meshes.every(m=>m.material instanceof THREE.MeshLambertMaterial&&m.material.emissive.getHex()===0)).toBe(true);
  }
  dispose(model);dispose(source);
 });
 it('mid exact registry only (not an unrequested app bundle)',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({revision,byteLength:68836,sha256:'44b088e69824e1945437c2199f36baf507f07459a82ea2a63e6e155c84ff6c92',dimensionsMm:{width:566,depth:847,height:1055},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
 });
});

