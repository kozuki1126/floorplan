import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixture} from '../data/fixtures';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {KZ_BOARD_DOUBLE_PRESET_ID,KZ_BOARD_SINGLE_PRESET_ID,KZ_BOARD_DOUBLE_SHAPE,KZ_BOARD_SINGLE_SHAPE} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const revision='0.1.0',project=createDefaultProject('restaurant');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const oldIds=['storeexpress-61-651-3-1-black-net-double','storeexpress-61-651-3-4-black-net-double','rakudana-fos-900-470-1500-single-2shelf'];
const inputs=[
 {id:KZ_BOARD_DOUBLE_PRESET_ID,model:'61-535-29-1',shape:KZ_BOARD_DOUBLE_SHAPE,W:1226,D:876,nomW:1200,insideW:1174,slitSpan:1188,stage:2,nearBytes:61876,farBytes:28364,midBytes:56496,nearTri:1108,farTri:452,midSha:'69e788372ceb056d9e302a17749b3ac9641a996944d7fd9946347cca47dc91cf',nearRoles:[912,12,112,72],farRoles:[256,12,112,72]},
 {id:KZ_BOARD_SINGLE_PRESET_ID,model:'61-26-5-1',shape:KZ_BOARD_SINGLE_SHAPE,W:926,D:478,nomW:900,insideW:874,slitSpan:888,stage:1,nearBytes:42424,farBytes:22296,midBytes:37044,nearTri:748,farTri:340,midSha:'5a2f5df650ec4b56625ebb3808a00f86ab09a8c7ecc718e149754dd687f14cc7',nearRoles:[576,12,100,60],farRoles:[168,12,100,60]},
] as const;
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe.each(inputs)('strict $model fixed empty standard base and solid resin board',v=>{
 const id=v.id,other=inputs.find(x=>x.id!==id)!;
 const near=builtinAssetForPreset(id,'near',revision)!;
 const f:Fixture={...createFixture('shelf',2,2,'active'),id:v.model,name:v.model,x:2,y:2,width:v.W/1000,depth:v.D/1000,height:1.2,rotation:37.125,phase:'new',placementMode:'floor',assetPresetId:id,shapeKey:v.shape,manufacturer:'ストア・エキスプレス',model:v.model,fixtureTypeId:'kz-board-type'};
 const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:f.name,width:f.width,depth:f.depth,height:f.height!,assetModelId:near?.id,frontClearance:0,sideClearance:0,utilities:[]};
 const bad:Partial<Fixture>[]=[{width:f.width+.0001},{height:1.2001},{depth:f.depth+.0001},{width:v.nomW/1000},{height:1.65},{assetPresetId:other.id},{shapeKey:other.shape},{model:other.model},{assetPresetId:oldIds[0]},{assetPresetId:undefined},{shapeKey:undefined},{kind:'custom'},{manufacturer:'wrong'},{supportFixtureId:'other'},{supportFixtureId:''},{hostWallId:'x'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
 it('strict gate preserves net family and refuses cross-registration',()=>{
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
  expect(status?.referenceNote).toContain(v.model);expect(status?.referenceNote).toContain(v.stage===2?'個別未確認':'後面床板なし');expect(status?.referenceNote).toContain('実穴ではない');expect(status?.referenceNote).toContain('支持・荷重・固定');
  const invalid={...f,width:v.nomW/1000};
  expect(inspectFixtureModelReference(invalid,{fixtures:[invalid],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2})).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch',rows:[{axis:'幅',registeredMm:v.W,editedMm:v.nomW,deltaMm:v.nomW-v.W},{axis:'奥行',registeredMm:v.D,editedMm:v.D,deltaMm:0},{axis:'高さ',registeredMm:1200,editedMm:1200,deltaMm:0}]});
 });
 it.each(['near','far'] as const)('%s immutable own SKU source and opaque roles',async lod=>{
  const bytes=lod==='near'?v.nearBytes:v.farBytes,triangles=lod==='near'?v.nearTri:v.farTri,roles=lod==='near'?v.nearRoles:v.farRoles;
  const asset=builtinAssetForPreset(id,lod,revision)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const changed=buf.slice(0);new Uint8Array(changed)[changed.byteLength-1]^=1;expect(await authenticateVerifiedNativeAsset(changed)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow('KZボード');
  const otherAsset=builtinAssetForPreset(other.id,lod,revision)!;
  const otherSource=await parseImportedGltfBuffer(await(await getBuiltinAssetBlob(otherAsset.storageKey))!.arrayBuffer());
  expect(()=>createImportedFixtureRoot(otherSource,f,{...type,assetModelId:otherAsset.id},otherAsset,project,levels,[f],[])).toThrow('KZボード');
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:v.W,depth:v.D,height:1200},importedAssetManufacturerNominalBodyMm:{width:v.W,depth:v.D,height:1200},importedAssetReferenceNominalWidthMm:v.nomW,importedAssetReferenceInsideWidthMm:v.insideW,importedAssetReferenceInsideDepthMmPerSide:423,importedAssetReferenceSlitCenterSpanMm:v.slitSpan,importedAssetReferencePostSectionMm:{width:26,depth:80},importedAssetReferenceSlitHeightMm:16,importedAssetReferenceSlitPitchMm:25,importedAssetVisualSlitPitchMm:lod==='far'?100:25,importedAssetSlitStatus:'static-surface-marks-not-functional-holes',importedAssetSolidBoardStatus:'opaque-unperforated-static-resin-reference',importedAssetReferenceStageCount:v.stage,importedAssetReferenceStageDepthMm:400,importedAssetReferenceStageElevationMm:110,importedAssetReferenceStageElevationStatus:v.stage===2?'family-reference-not-individually-confirmed':'official-sku-value',importedAssetRearStageStatus:v.stage===2?'present':'absent',importedAssetOptionalShelvesState:'absent',importedAssetConnectionState:'standalone-unlinked-static',importedAssetCasterState:'absent',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified',importedAssetAnchorageStatus:'unverified',importedAssetInstallationStatus:'unverified'});
  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(4);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  for(const [i,name]of ['Dark slit marks and static adjusters','Opaque solid resin board','Powder coated steel frame and stages','Stage edge and panel retainer'].entries()){
   const mesh=meshes.find(o=>(o.material as THREE.MeshStandardMaterial).name===name)!;expect(mesh).toBeDefined();expect((mesh.geometry.index?.count??mesh.geometry.getAttribute('position').count)/3).toBe(roles[i]);
  }
  expect(meshes.every(m=>m.material instanceof THREE.MeshStandardMaterial&&!m.material.transparent)).toBe(true);
  if(lod==='far'){
   const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('KZボード exact material');m.emissive.setRGB(0,0,0);
   prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:triangles,fastBuiltinTransparentMeshes:0,fastBuiltinBytes:bytes});
   expect(meshes.every(o=>o.material instanceof THREE.MeshLambertMaterial&&o.material.emissive.getHex()===0)).toBe(true);
  }
  dispose(model);dispose(source);dispose(otherSource);
 });
 it('mid registry only and own shape',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({revision,byteLength:v.midBytes,sha256:v.midSha,dimensionsMm:{width:v.W,depth:v.D,height:1200},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
  expect(resolveAssetRenderProfile(id)).toEqual({shapeKey:v.shape,placementMode:'floor'});
 });
});
it('original two net SKUs remain independent and immutable',()=>{
 const pairs=[
  [oldIds[0],'a836f6044fae49dd78e11647ebb0720b130848b0c57fb1616632eb7c499029dc','1be6c1381e76e40cc5a6d8fd0a0d8aa7ecccd7d0821ac71e8b685ff975e83542'],
  [oldIds[1],'efc53dee714ce7a12302cbd5830a7c40e5d10a410aa95c0154063afd1e8421e0','706b777825f0fa965554e448f8ad68ec2b7dd7e604c0ad165241d995abef5cba'],
 ] as const;
 for(const [id,nearSha,farSha]of pairs){expect(builtinManifestForPreset(id,'near',revision)?.sha256).toBe(nearSha);expect(builtinManifestForPreset(id,'far',revision)?.sha256).toBe(farSha);}
});
