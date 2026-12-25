import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixture} from '../data/fixtures';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {MGF18K_PRESET_ID,MGF18K_SHAPE} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const revision='0.1.2',id=MGF18K_PRESET_ID,project=createDefaultProject('restaurant');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const near=builtinAssetForPreset(id,'near',revision)!;
const f:Fixture={...createFixture('custom',2,2,'active'),id:'mgf18k',name:'MGF-18K',x:2,y:2,width:.430,depth:.600,height:1.015,rotation:37.125,phase:'new',placementMode:'floor',assetPresetId:id,shapeKey:MGF18K_SHAPE,manufacturer:'マルゼン',model:'MGF-18K',fixtureTypeId:'mgf18k-type'};
const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:'MGF-18K',width:f.width,depth:f.depth,height:f.height!,assetModelId:near?.id,frontClearance:0,sideClearance:0,utilities:[]};
const bad:Partial<Fixture>[]=[{width:.4301},{height:1.0151},{depth:.6001},{height:.8},{height:.95},{depth:.725},{assetPresetId:'maruzen-mef5tae'},{assetPresetId:'aicohsha-as25c-closed'},{assetPresetId:undefined},{shapeKey:'fryer-counter'},{shapeKey:undefined},{kind:'counter'},{manufacturer:'wrong'},{model:'MGF-18KX'},{supportFixtureId:'other'},{supportFixtureId:''},{hostWallId:'x'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe('MGF-18K fixed empty floor reference; no operation/heat/gas/safety or installation admission',()=>{
 it('strict native identity gate, old electric fryer cannot alias new dedicated gas fryer',()=>{
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active')).toHaveLength(0);
  for(const old of ['maruzen-mef5tae','aicohsha-as25c-closed']){
   const legacy=builtinAssetForPreset(old,'near')!;
   expect(legacy).not.toBeNull();expect(fastBuiltinFixtureImportRequests([f],[{...type,assetModelId:legacy.id}],[legacy],'active',context)).toHaveLength(0);
   const preset=findAssetPreset(old)!;
   const spoof:Fixture={...f,assetPresetId:old,model:preset.model,width:preset.widthMm/1000,depth:preset.depthMm/1000,height:preset.heightMm/1000,kind:preset.kind,manufacturer:preset.manufacturer};
   expect(fastBuiltinFixtureImportRequests([spoof],[{...type,assetModelId:legacy.id,width:spoof.width,depth:spoof.depth,height:spoof.height!}],[legacy],'active',context)).toHaveLength(0);
  }
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context),JSON.stringify(patch)).toHaveLength(0);
  const status=inspectFixtureModelReference(f,{fixtures:[f],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2});
  expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',registrationStatus:'matched',placementStatus:'matched',shapeStatus:'matched'});
  expect(status?.referenceNote).toContain('公称430×600×800mm');expect(status?.referenceNote).toContain('BG150＋煙突65');expect(status?.referenceNote).toContain('前出125mmは資料値のみ');
  const invalid={...f,height:.8};
  expect(inspectFixtureModelReference(invalid,{fixtures:[invalid],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2})).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch',rows:[{axis:'幅',registeredMm:430,editedMm:430,deltaMm:0},{axis:'奥行',registeredMm:600,editedMm:600,deltaMm:0},{axis:'高さ',registeredMm:1015,editedMm:800,deltaMm:-215}]});
 });
 it.each([
  ['near',45092,918,[['steel',532],['dark',262],['oilcan',124]]],
  ['far',25872,456,[['steel.002',324],['dark.002',72],['oilcan.002',60]]],
 ] as const)('%s exact immutable source and synchronous import gates',async(lod,bytes,triangles,roles)=>{
  const asset=builtinAssetForPreset(id,lod,revision)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const changed=buf.slice(0);new Uint8Array(changed)[changed.byteLength-1]^=1;expect(await authenticateVerifiedNativeAsset(changed)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow('MGF-18K');
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:430,depth:600,height:1015},importedAssetManufacturerNominalBodyMm:{width:430,depth:600,height:800},importedAssetReferenceBackguardHeightMm:150,importedAssetReferenceChimneyAdditionalHeightMm:65,importedAssetReferenceTankOpeningMm:{width:390,depth:440,height:120},importedAssetReferenceTankBottomWidthMm:370,importedAssetReferenceLegPitchMm:{width:404,depth:547},importedAssetReferenceControlCoverOpenProjectionMm:125,importedAssetReferenceControlCoverOpenStatus:'source-reference-only-no-motion-or-installation-admission',importedAssetControlCoverState:'closed',importedAssetTankState:'empty',importedAssetRightDrainboardState:'absent-envelope-unconfirmed',importedAssetHeatPipeVisual:'estimated-round-pipes-dark-surface-markers-not-holes',importedAssetOperationStatus:'not-modeled',importedAssetGasPathStatus:'not-modeled',importedAssetSafetyStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetInstallationStatus:'unverified'});
  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(3);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  for(const [name,tri] of roles){const mesh=meshes.find(o=>(o.material as THREE.MeshStandardMaterial).name===name)!;expect(mesh).toBeDefined();expect((mesh.geometry.index?.count??mesh.geometry.getAttribute('position').count)/3).toBe(tri);}
  expect(meshes.every(m=>m.material instanceof THREE.MeshStandardMaterial&&!m.material.transparent)).toBe(true);
  if(lod==='far'){
   const m=meshes[0].material as THREE.MeshStandardMaterial;
   m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('MGF-18K exact material');m.emissive.setRGB(0,0,0);
   prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:3,fastBuiltinRenderTriangles:456,fastBuiltinTransparentMeshes:0,fastBuiltinBytes:25872});
   expect(meshes.every(o=>o.material instanceof THREE.MeshLambertMaterial&&o.material.emissive.getHex()===0)).toBe(true);
  }
  dispose(model);dispose(source);
 });
 it('mid verified source registry only and previous AS25C / MEF-5TAE untouched',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({revision,byteLength:39316,sha256:'51e99c2d2b437da49e34cda2315a03a083dedc0c5f0f46e2f6d2c60691a9747f',dimensionsMm:{width:430,depth:600,height:1015},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
  expect(resolveAssetRenderProfile('maruzen-mef5tae')).toEqual({shapeKey:'fryer-counter',placementMode:'surface'});
  expect(builtinManifestForPreset('maruzen-mef5tae','near','0.1.2')).toMatchObject({byteLength:98588,sha256:'063b01db317df9155f8f7d536d17ec3b2db833ec8734ca126841121670fe94e2',dimensionsMm:{width:300,depth:420,height:200},placementMode:'surface'});
  expect(builtinManifestForPreset('maruzen-mef5tae','far','0.1.2')).toMatchObject({byteLength:35052,sha256:'ecbc7905952bb58740b2fc7e893b88e36980f2fa44c9ab13dee11e4f70a50417'});
  expect(builtinManifestForPreset('aicohsha-as25c-closed','near','0.1.2')).toMatchObject({byteLength:110184,sha256:'e14909a9c08715586521bb76abd0eee17965d25b31bebb8dfb293248f9a30b29'});
  expect(builtinManifestForPreset('aicohsha-as25c-closed','far','0.1.2')).toMatchObject({byteLength:26056,sha256:'a61a5fb5b89148c184603f04bccfba9feec95efe93bd2bb2a87e82653cdfddb8'});
 });
});
