import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixture} from '../data/fixtures';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {BS1096_BG_PRESET_ID,BS2096_BG_PRESET_ID} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const revision='0.1.0',project=createDefaultProject('restaurant');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const inputs=[
 {id:BS1096_BG_PRESET_ID,model:'BS1-096',shape:'sink-single-bg950-reference',bowlCount:1,bowlWidth:820,partition:null,drains:[[450,355]],nearBytes:55072,midBytes:37044,farBytes:20488,nearTri:1082,farTri:320,midSha:'ff22f7851b5539ff697d917a34c22e576b977a9a33a64b684717effd1be1295b',nearRoles:[354,96,280,352],farRoles:[64,32,128,96]},
 {id:BS2096_BG_PRESET_ID,model:'BS2-096',shape:'sink-double-bg950-reference',bowlCount:2,bowlWidth:395,partition:30,drains:[[235,355],[665,355]],nearBytes:75932,midBytes:47800,farBytes:26888,nearTri:1556,farTri:464,midSha:'177e554e668db72b0953947d9ceea447cf0a515dd1b68d1c67bd600aa759483f',nearRoles:[596,192,368,400],farRoles:[128,64,160,112]},
] as const;
const oldIds=['maruzen-bs2-126n','maruzen-bw126-bg950','storeexpress-61-830-18-1-white-smalltop-open-h1100','maruzen-mgf18k-bg-chimney1015','aicohsha-as25c-closed'];
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe.each(inputs)('strict dedicated $model no alias even equal exterior',v=>{
 const id=v.id,other=inputs.find(x=>x.id!==id)!;
 const near=builtinAssetForPreset(id,'near',revision)!;
 const f:Fixture={...createFixture('sink',2,2,'active'),id:v.model,name:v.model,x:2,y:2,width:.9,depth:.6,height:.95,rotation:37.125,phase:'new',placementMode:'floor',assetPresetId:id,shapeKey:v.shape,manufacturer:'マルゼン',model:v.model,fixtureTypeId:'bs096-type'};
 const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:f.name,width:f.width,depth:f.depth,height:f.height!,assetModelId:near?.id,frontClearance:0,sideClearance:0,utilities:[]};
 const bad:Partial<Fixture>[]=[{width:.9001},{height:.9501},{depth:.6001},{height:.8},{assetPresetId:other.id},{shapeKey:other.shape},{model:other.model},{assetPresetId:oldIds[0]},{assetPresetId:undefined},{shapeKey:undefined},{kind:'custom'},{manufacturer:'wrong'},{supportFixtureId:'other'},{supportFixtureId:''},{hostWallId:'x'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
 it('exact native gate, identity crossover and status fallback',()=>{
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active')).toHaveLength(0);
  for(const old of [other.id,...oldIds]){
   const otherAsset=builtinAssetForPreset(old,'near')!;expect(otherAsset).not.toBeNull();
   expect(fastBuiltinFixtureImportRequests([f],[{...type,assetModelId:otherAsset.id}],[otherAsset],'active',context)).toHaveLength(0);
   const preset=findAssetPreset(old)!;
   const spoof:Fixture={...f,assetPresetId:old,model:preset.model,width:preset.widthMm/1000,depth:preset.depthMm/1000,height:preset.heightMm/1000,kind:preset.kind,manufacturer:preset.manufacturer};
   expect(fastBuiltinFixtureImportRequests([spoof],[{...type,assetModelId:otherAsset.id,width:spoof.width,depth:spoof.depth,height:spoof.height!}],[otherAsset],'active',context)).toHaveLength(0);
  }
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context),JSON.stringify(patch)).toHaveLength(0);
  const status=inspectFixtureModelReference(f,{fixtures:[f],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2});
  expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',registrationStatus:'matched',placementStatus:'matched',shapeStatus:'matched'});
  expect(status?.referenceNote).toContain(v.model);expect(status?.referenceNote).toContain(v.bowlCount===1?'820×460×250mmの一槽':'395×460×250mmの二槽');expect(status?.referenceNote).toContain('支持・荷重・配管・排水');
  const invalid={...f,height:.8};
  expect(inspectFixtureModelReference(invalid,{fixtures:[invalid],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2})).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch',rows:[{axis:'幅',registeredMm:900,editedMm:900,deltaMm:0},{axis:'奥行',registeredMm:600,editedMm:600,deltaMm:0},{axis:'高さ',registeredMm:950,editedMm:800,deltaMm:-150}]});
  const cross={...f,assetPresetId:other.id,shapeKey:other.shape,model:other.model};
  expect(inspectFixtureModelReference(cross,{fixtures:[cross],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2})?.referenceConditionsMatch).toBe(false);
 });
 it.each(['near','far'] as const)('%s immutable source and strict same-size SKU import',async lod=>{
  const bytes=lod==='near'?v.nearBytes:v.farBytes,triangles=lod==='near'?v.nearTri:v.farTri,roles=lod==='near'?v.nearRoles:v.farRoles;
  const asset=builtinAssetForPreset(id,lod,revision)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const changed=buf.slice(0);new Uint8Array(changed)[changed.byteLength-1]^=1;expect(await authenticateVerifiedNativeAsset(changed)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow('BS096');
  const otherAsset=builtinAssetForPreset(other.id,lod,revision)!;
  const otherSource=await parseImportedGltfBuffer(await(await getBuiltinAssetBlob(otherAsset.storageKey))!.arrayBuffer());
  expect(()=>createImportedFixtureRoot(otherSource,f,{...type,assetModelId:otherAsset.id},otherAsset,project,levels,[f],[])).toThrow('BS096');
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:900,depth:600,height:950},importedAssetManufacturerNominalBodyMm:{width:900,depth:600,height:800},importedAssetReferenceDeckHeightMm:800,importedAssetReferenceBackguardHeightMm:150,importedAssetReferenceBackguardDepthMm:60,importedAssetReferenceBowlCount:v.bowlCount,importedAssetReferenceBowlMm:{width:v.bowlWidth,depth:460,height:250},importedAssetReferencePartitionWidthMm:v.partition,importedAssetReferenceDrainDiameterMm:186,importedAssetReferenceDrainCentersFromLeftFrontMm:v.drains,importedAssetReferenceLegPitchMm:{width:834,depth:485},importedAssetReferenceShelfElevationMm:200,importedAssetDrainGeometry:'open-static-apertures-throat-inferred',importedAssetBasinState:'empty-dry-static',importedAssetFaucetState:'absent',importedAssetConnectedHoseState:'absent',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified',importedAssetPlumbingStatus:'unverified',importedAssetDrainageStatus:'unverified',importedAssetInstallationStatus:'unverified',importedAssetOperationStatus:'not-modeled'});
  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(4);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  for(const [i,name] of ['dark','inner','steel','trim'].entries()){const mesh=meshes.find(o=>(o.material as THREE.MeshStandardMaterial).name===name)!;expect(mesh).toBeDefined();expect((mesh.geometry.index?.count??mesh.geometry.getAttribute('position').count)/3).toBe(roles[i]);}
  expect(meshes.every(m=>m.material instanceof THREE.MeshStandardMaterial&&!m.material.transparent)).toBe(true);
  if(lod==='far'){
   const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('BS096 exact material');m.emissive.setRGB(0,0,0);
   prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:triangles,fastBuiltinTransparentMeshes:0,fastBuiltinBytes:bytes});
   expect(meshes.every(o=>o.material instanceof THREE.MeshLambertMaterial&&o.material.emissive.getHex()===0)).toBe(true);
  }
  dispose(model);dispose(source);dispose(otherSource);
 });
 it('mid authenticated but unbundled; dedicated shape profile',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({revision,byteLength:v.midBytes,sha256:v.midSha,dimensionsMm:{width:900,depth:600,height:950},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
  expect(resolveAssetRenderProfile(id)).toEqual({shapeKey:v.shape,placementMode:'floor'});
 });
});
it('old sink, worktable, checkout, MGF, AS25 exact registry retained',()=>{
 const pairs=[
  [oldIds[0],'0.1.1','53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a','8d417d22f12210b00eff5849e624067d7cd4b2086eb53f04c0799d62398c8f93'],
  [oldIds[1],'0.1.1','f53bbf1502359743e23225a12742cb16f9be19f9ac6f54bf6fdf6fe5fe397f8c','5051766832863d92379496353ffb26fd189ac3ca0cadd034f988d21a5ceba8b2'],
  [oldIds[2],'0.1.0','aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2','0d85e0dea86b59bfcfd596928b7331b99d6ac20b9f6b44c5d2177d99f1f83b7a'],
  [oldIds[3],'0.1.2','74ccb9defa086053564ef05fbe3192420e35163c512b35adf825cf39a648ef28','5ef41cfaf4740e804dd71bc8b0c758a366c8f940275ba3f3ea3fedb48ee04193'],
  [oldIds[4],'0.1.2','e14909a9c08715586521bb76abd0eee17965d25b31bebb8dfb293248f9a30b29','a61a5fb5b89148c184603f04bccfba9feec95efe93bd2bb2a87e82653cdfddb8'],
 ] as const;
 for(const [id,rev,nearSha,farSha]of pairs){expect(builtinManifestForPreset(id,'near',rev)?.sha256).toBe(nearSha);expect(builtinManifestForPreset(id,'far',rev)?.sha256).toBe(farSha);}
});
