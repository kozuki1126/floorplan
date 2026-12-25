import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {VTB20_PRESET_ID} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const id=VTB20_PRESET_ID,revision='0.1.1',project=createDefaultProject('restaurant');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const near=builtinAssetForPreset(id,'near',revision)!;
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),levelId:'active',rotation:37.125,phase:'new',fixtureTypeId:'vtb20-type'};
const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:f.name,width:f.width,depth:f.depth,height:f.height!,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
const bad:Partial<Fixture>[]=[{width:.6001},{depth:.300},{depth:.350},{depth:.3601},{height:1.6001},{height:1.570},{assetPresetId:'toshibatec-qt30h-12-black-18deg'},{assetPresetId:undefined},{shapeKey:'pos-flat-12-fixed18'},{shapeKey:undefined},{sourceUrl:undefined},{sourceUrl:'https://example.com'},{manufacturer:'wrong'},{model:'VT-B10'},{model:'VT-S20'},{supportFixtureId:'other'},{hostWallId:'x'},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe('VT-B20 native static estimated envelope',()=>{
 it('strict source/dim/mount admission; status explicitly not nominal or install',()=>{
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active')).toHaveLength(0);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context),JSON.stringify(patch)).toHaveLength(0);
  const status=inspectFixtureModelReference(f,{fixtures:[f],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2});
  expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',registrationStatus:'matched',placementStatus:'matched',shapeStatus:'matched'});
  expect(status?.referenceNote).toContain('公称600×300×1600');expect(status?.referenceNote).toContain('後10推定');expect(status?.referenceNote).toContain('決済');
 });
 it.each([['near',125424,2282,[92,220,130,1060,780]],['far',28648,430,[92,84,2,112,140]]] as const)('%s exact source roles, estimated depth separate',async(lod,bytes,triangles,roles)=>{
  const asset=builtinAssetForPreset(id,lod,revision)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const changed=buf.slice(0);new Uint8Array(changed)[changed.byteLength-1]^=1;expect(await authenticateVerifiedNativeAsset(changed)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow('VT-B20');
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({"importedAssetUniformScaleMicrounits":1000000,"importedAssetFittedSizeMm":{"width":600,"depth":360,"height":1600},"importedAssetDimensionScope":"estimated-closed-reference-not-manufacturer-maximum","importedAssetManufacturerNominalBodyMm":{"width":600,"depth":300,"height":1600},"importedAssetModeledReferenceEnvelopeMm":{"width":600,"depth":360,"height":1600},"importedAssetFrontOnlyReferenceDepthMm":350,"importedAssetFrontProjectionBracketMm":50,"importedAssetRearProjectionEstimateMm":10,"importedAssetActualOccupiedEnvelopeStatus":"unverified","importedAssetFixedButtonCount":64,"importedAssetReferenceOutputPockets":2,"importedAssetState":"closed-empty-OFF-static","importedAssetSupportSurfaceStatus":"excluded-reference-only","importedAssetOperationStatus":"unverified","importedAssetPaymentStatus":"unverified","importedAssetDoorSweepStatus":"unverified","importedAssetElectricalStatus":"unverified","importedAssetStabilityStatus":"unverified","importedAssetInstallationStatus":"unverified","importedAssetSafetyStatus":"unverified"});
  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(5);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  for(const [i,name] of ["Cool white cabinet and outlet surround", "Dark OFF display and empty recesses", "Muted slate button bands and static marks", "Neutral silver control trim", "Warm muted sign and blank button faces"].entries()){const m=meshes.find(o=>(o.material as THREE.MeshStandardMaterial).name===name)!;expect(m).toBeDefined();expect((m.geometry.index?.count??m.geometry.getAttribute('position').count)/3).toBe(roles[i]);}
  if(lod==='far'){const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('VT-B20 exact material');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:5,fastBuiltinRenderTriangles:430,fastBuiltinTransparentMeshes:0,fastBuiltinBytes:28648});}
  dispose(model);dispose(source);
 });
 it('mid registry-only; existing POS remains separate',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({byteLength:120204,sha256:'e55af5927d095e80771de878a132987797266b91749eec6107d71b313c37a462',dimensionsMm:{width:600,depth:360,height:1600},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
  expect(findAssetPreset('toshibatec-qt30h-12-black-18deg')?.kind).toBe('register');
 });
});
