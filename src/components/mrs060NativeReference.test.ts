import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {MRS060_PRESET_ID} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {verifiedImportedFixtureScale} from '../lib/verifiedImportScale';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const id=MRS060_PRESET_ID,revision='0.1.0',project=createDefaultProject('restaurant');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const near=builtinAssetForPreset(id,'near',revision)!;
const f:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,2),levelId:'active',rotation:37.125,phase:'new',fixtureTypeId:'mrs060-type'};
const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:f.name,width:f.width,depth:f.depth,height:f.height!,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
const bad:Partial<Fixture>[]=[{width:.6021},{width:.600},{depth:.650},{depth:.7436},{height:1.5001},{height:1.510},{height:1.900},{depth:1.262},{assetPresetId:'hoshizaki-hr75bt3'},{assetPresetId:undefined},{shapeKey:'fridge-four-door-single-refrigerator-closed'},{shapeKey:undefined},{sourceUrl:undefined},{sourceUrl:'https://example.com'},{manufacturer:'wrong'},{model:'MRS-060FWSR2'},{model:'MRS-060GWSR2'},{model:'MRS-060FWSR1-15'},{supportFixtureId:'other'},{hostWallId:'x'},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe('MRS-060FWSR2-15 native static closed drawn reference',()=>{
 it('strict source/dim/mount admission; status explicitly not nominal or install',()=>{
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active')).toHaveLength(0);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context),JSON.stringify(patch)).toHaveLength(0);
  const status=inspectFixtureModelReference(f,{fixtures:[f],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2});
  expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',registrationStatus:'matched',placementStatus:'matched',shapeStatus:'matched'});
  expect(status?.referenceNote).toContain('602×743.5×1500');expect(status?.referenceNote).toContain('三重ガラスは資料値、モデル単一透過面');expect(status?.referenceNote).toContain('冷却');
 });
 it.each([['near',41032,712,[40,2,120,454,96]],['far',25192,360,[38,2,72,152,96]]] as const)('%s exact source roles, drawn depth separate',async(lod,bytes,triangles,roles)=>{
  const asset=builtinAssetForPreset(id,lod,revision)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const changed=buf.slice(0);new Uint8Array(changed)[changed.byteLength-1]^=1;expect(await authenticateVerifiedNativeAsset(changed)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow(); // Other dedicated shape guards may reject first; no native substitution is allowed.
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:602,depth:743.5,height:1500},importedAssetManufacturerNominalBodyMm:{width:600,depth:650,height:1500},importedAssetModeledReferenceEnvelopeMm:{width:602,depth:743.5,height:1500},importedAssetReferenceRearTabProjectionMm:50,importedAssetReferenceFrontProjectionMm:93.5,importedAssetReferenceDoorState:'closed-static',importedAssetReferenceShelfCount:6,importedAssetSourceGlassLayerCount:3,importedAssetModelGlassPlaneCount:1,importedAssetGlassOpticsStatus:'single-visual-pane-not-optical-model',importedAssetCoolingStatus:'unverified'});

  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(5);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  for(const [i,name] of ['Black closed door rails and low machine fascia','Illustrative single translucent closed glass pane','Light painted steel shelves','Satin metal rear panel handle and feet','White painted cabinet and aluminium side frame'].entries()){const m=meshes.find(o=>(o.material as THREE.MeshStandardMaterial).name===name)!;expect(m).toBeDefined();expect((m.geometry.index?.count??m.geometry.getAttribute('position').count)/3).toBe(roles[i]);}
  const glass=meshes.filter(m=>(m.material as THREE.MeshStandardMaterial).transparent);expect(glass).toHaveLength(1);expect(glass[0].castShadow).toBe(false);expect((glass[0].material as THREE.MeshStandardMaterial).opacity).toBeCloseTo(.11,6);
  if(lod==='far'){const m=meshes.find(o=>!(o.material as THREE.MeshStandardMaterial).transparent)!.material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('MRS-060FWSR2-15 exact material');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:6,fastBuiltinRenderTriangles:362,fastBuiltinTransparentMeshes:1,fastBuiltinBytes:25192});}
  dispose(model);dispose(source);
 });
 it('fractional import scale exception is only the exact authenticated SKU/revision/size',()=>{
  const m=verifiedNativeManifestForPreset(id,'near',revision)!;const bounds=new THREE.Box3(new THREE.Vector3(-.301,0,-.37175),new THREE.Vector3(.301,1.5,.37175));
  expect(verifiedImportedFixtureScale(m,bounds,{width:.602,depth:.7435,height:1.5})).toBe(1);
  expect(verifiedImportedFixtureScale(m,bounds,{width:.602,depth:.7436,height:1.5})).toBeNull();
  expect(verifiedImportedFixtureScale({...m,revision:'0.1.1'},bounds,{width:.602,depth:.7435,height:1.5})).toBeNull();
  expect(verifiedImportedFixtureScale({...m,presetId:'arbitrary-other'},bounds,{width:.602,depth:.7435,height:1.5})).toBeNull();
 });
 it('mid registry-only; existing refrigerator remains separate',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({byteLength:34792,sha256:'2f6547661786fdaf0e39a2f19100eaf54a8f78d9b8ae0304f7245dbc5d487cff',dimensionsMm:{width:602,depth:743.5,height:1500},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
  expect(findAssetPreset('hoshizaki-hr75bt3')?.model).toBe('HR-75BT3');
 });
});
