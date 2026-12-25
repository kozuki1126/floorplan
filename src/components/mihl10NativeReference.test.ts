import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {MIHL10_PRESET_ID} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const id=MIHL10_PRESET_ID,revision='0.1.0',project=createDefaultProject('restaurant');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const near=builtinAssetForPreset(id,'near',revision)!;
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),levelId:'active',rotation:37.125,phase:'new',fixtureTypeId:'mihl10-type'};
const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:f.name,width:f.width,depth:f.depth,height:f.height!,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
const bad:Partial<Fixture>[]=[{width:.6001},{depth:.750},{depth:.770},{height:1.3251},{height:.450},{assetPresetId:'maruzen-mih02c-raised135-static'},{assetPresetId:undefined},{shapeKey:'induction-single-raised-rear-static'},{shapeKey:undefined},{sourceUrl:undefined},{sourceUrl:'https://example.com'},{manufacturer:'wrong'},{model:'MIHL-10S'},{model:'MIHL-10K'},{supportFixtureId:'other'},{hostWallId:'x'},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe('MIHL-10 native static estimated envelope',()=>{
 it('strict source/dim/mount admission; status explicitly not nominal or install',()=>{
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active')).toHaveLength(0);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context),JSON.stringify(patch)).toHaveLength(0);
  const status=inspectFixtureModelReference(f,{fixtures:[f],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2});
  expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',registrationStatus:'matched',placementStatus:'matched',shapeStatus:'matched'});
  expect(status?.referenceNote).toContain('公称本体600×750×450mm');expect(status?.referenceNote).toContain('突出15mmは独立推定');expect(status?.referenceNote).toContain('保温');
 });
 it.each([['near',62928,1202,[12,388,106,192,504]],['far',24676,358,[12,56,42,64,184]]] as const)('%s exact source roles, estimated depth separate',async(lod,bytes,triangles,roles)=>{
  const asset=builtinAssetForPreset(id,lod,revision)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const changed=buf.slice(0);new Uint8Array(changed)[changed.byteLength-1]^=1;expect(await authenticateVerifiedNativeAsset(changed)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow('MIHL-10');
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:600,depth:765,height:1325},importedAssetManufacturerNominalBodyMm:{width:600,depth:750,height:450},importedAssetManufacturerTotalHeightMm:1325,importedAssetModeledReferenceEnvelopeMm:{width:600,depth:765,height:1325},importedAssetDepthProjectionEstimateMm:15,importedAssetDepthProjectionStatus:'independent-estimate-not-installed-envelope',importedAssetReferenceLegPitchMm:{width:486,depth:593},importedAssetState:'off-static-empty',importedAssetThermalStatus:'unverified',importedAssetElectricalStatus:'unverified',importedAssetInstallationStatus:'unverified'});
  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(5);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  for(const [i,name] of ['Black ceramic static IH surface','Brushed stainless trim and adjusters','Inactive controls and filter','Muted red nonilluminated ceramic markings','Satin stainless body and backguard'].entries()){const m=meshes.find(o=>(o.material as THREE.MeshStandardMaterial).name===name)!;expect(m).toBeDefined();expect((m.geometry.index?.count??m.geometry.getAttribute('position').count)/3).toBe(roles[i]);}
  if(lod==='far'){const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('MIHL-10 exact material');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:5,fastBuiltinRenderTriangles:358,fastBuiltinTransparentMeshes:0,fastBuiltinBytes:24676});}
  dispose(model);dispose(source);
 });
 it('mid registry-only; existing MIH02C remains separate',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({byteLength:40888,sha256:'66de2e5564e3dd7a3d604ead72423c295ad3c22d591b2be6146ebfd14e75a4a0',dimensionsMm:{width:600,depth:765,height:1325},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
  expect(findAssetPreset('maruzen-mih02c-raised135-static')?.model).toBe('MIH-02C');
 });
});
