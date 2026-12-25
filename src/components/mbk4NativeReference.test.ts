import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixture} from '../data/fixtures';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {MBK4_PRESET_ID,MBK4_SHAPE} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const revision='0.1.0',id=MBK4_PRESET_ID,project=createDefaultProject('restaurant');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const near=builtinAssetForPreset(id,'near',revision)!;
const f:Fixture={...createFixture('custom',2,2,'active'),id:'mbk4',name:'MBK-4',x:2,y:2,width:.77,depth:.645,height:.85,rotation:37.125,phase:'new',placementMode:'floor',assetPresetId:id,shapeKey:MBK4_SHAPE,manufacturer:'マルゼン',model:'MBK-4',fixtureTypeId:'mbk4-type'};
const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:f.name,width:f.width,depth:f.depth,height:f.height!,assetModelId:near?.id,frontClearance:0,sideClearance:0,utilities:[]};
const oldIds=['maruzen-mbkh4e-handle680-closed','maruzen-mehx-t126-closed632','maruzen-bw126-bg950'];
const bad:Partial<Fixture>[]=[{width:.7701},{height:.8501},{depth:.6451},{height:1.41},{height:1.46},{height:.5},{assetPresetId:oldIds[0]},{assetPresetId:oldIds[1]},{assetPresetId:'maruzen-mbco4e-fixed805740'},{assetPresetId:undefined},{shapeKey:'proofer-ten-rail-closed-reference'},{shapeKey:'worktable-open'},{shapeKey:undefined},{kind:'counter'},{manufacturer:'wrong'},{model:'MBKH-4E'},{model:'MBK-S4'},{model:'MBCO-4E'},{supportFixtureId:'other'},{supportFixtureId:''},{hostWallId:'x'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe('MBK-4 standalone empty stand 7 rail pairs and one open bay',()=>{
 it('native gate, MBKH/MEHX/BW, alternate stand and assembled oven unaccepted; no top support or assembly claim',()=>{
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
  expect(status?.referenceNote).toContain('公称770×645×850mm');expect(status?.referenceNote).toContain('右開口253mm');expect(status?.referenceNote).toContain('組合せH1410と個別和1460差50未解決');expect(status?.referenceNote).toContain('上面支持・荷重');
  const invalid={...f,height:1.41};
  expect(inspectFixtureModelReference(invalid,{fixtures:[invalid],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2})).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch',rows:[{axis:'幅',registeredMm:770,editedMm:770,deltaMm:0},{axis:'奥行',registeredMm:645,editedMm:645,deltaMm:0},{axis:'高さ',registeredMm:850,editedMm:1410,deltaMm:560}]});
 });
 it.each([
  ['near',59316,1060,[496,192,336,36]],
  ['far',29692,476,[80,192,168,36]],
 ] as const)('%s exact immutable source, four material roles and standalone open bays',async(lod,bytes,triangles,roles)=>{
  const asset=builtinAssetForPreset(id,lod,revision)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const changed=buf.slice(0);new Uint8Array(changed)[changed.byteLength-1]^=1;expect(await authenticateVerifiedNativeAsset(changed)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow('MBK-4');
  const oldAsset=builtinAssetForPreset(oldIds[0],lod,'0.1.2')!;
  const oldSource=await parseImportedGltfBuffer(await(await getBuiltinAssetBlob(oldAsset.storageKey))!.arrayBuffer());
  expect(()=>createImportedFixtureRoot(oldSource,f,{...type,assetModelId:oldAsset.id},oldAsset,project,levels,[f],[])).toThrow('MBK-4');
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:770,depth:645,height:850},importedAssetManufacturerNominalBodyMm:{width:770,depth:645,height:850},importedAssetReferenceLegHeightMm:125,importedAssetReferenceStandBodyHeightMm:685,importedAssetReferenceTopFoldHeightMm:40,importedAssetReferenceRightOpenWidthMm:253,importedAssetReferenceLeftOpenWidthMm:367,importedAssetReferenceLeftOpenWidthStatus:'independent-estimate',importedAssetReferenceRailPairCount:7,importedAssetReferenceRailBoardCount:14,importedAssetReferenceRailPitchMm:88,importedAssetReferenceRailFirstElevationMm:200,importedAssetReferenceRailFirstElevationStatus:'independent-estimate',importedAssetReferenceTopSheetThicknessMm:1.2,importedAssetReferenceBottomSheetThicknessMm:1.2,importedAssetReferenceRailSheetThicknessMm:1.2,importedAssetReferenceOuterSheetThicknessMm:1.0,importedAssetReferenceLegCount:4,importedAssetReferenceLegPitchMm:{width:650,depth:525},importedAssetReferenceProductMassKg:60,importedAssetReferenceMassStatus:'source-product-weight-not-support-load',importedAssetTrayState:'absent',importedAssetOvenState:'absent',importedAssetBayState:'empty-static-open',importedAssetCatalogCompatibleProducts:['MBCO-4E(L)','MBDO-4E','MBDO-D4E'],importedAssetCompatibleProductsStatus:'catalog-only-no-fit-or-support-admission',importedAssetCatalogCombinationNominalHeightMm:1410,importedAssetReferenceIndividualHeightSumMm:1460,importedAssetCombinationHeightDifferenceMm:-50,importedAssetCombinationHeightStatus:'unresolved-no-assembly-admission',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified',importedAssetConnectionStatus:'unverified',importedAssetInstallationStatus:'unverified'});
  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(4);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  for(const [i,name] of ['Satin adjuster reference','Satin SUS430 cabinet shell','Satin SUS430 seven tray rail pairs','Satin SUS430 top and bottom plate'].entries()){
   const mesh=meshes.find(o=>(o.material as THREE.MeshStandardMaterial).name===name)!;expect(mesh).toBeDefined();expect((mesh.geometry.index?.count??mesh.geometry.getAttribute('position').count)/3).toBe(roles[i]);
  }
  expect(meshes.every(m=>m.material instanceof THREE.MeshStandardMaterial&&!m.material.transparent)).toBe(true);
  if(lod==='far'){
   const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('MBK-4 exact material');m.emissive.setRGB(0,0,0);
   prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:476,fastBuiltinTransparentMeshes:0,fastBuiltinBytes:29692});
   expect(meshes.every(o=>o.material instanceof THREE.MeshLambertMaterial&&o.material.emissive.getHex()===0)).toBe(true);
  }
  dispose(model);dispose(source);dispose(oldSource);
 });
 it('mid registry only; old MBKH/MEHX/BW immutable',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({revision,byteLength:43568,sha256:'7f90fb998188c0406ac8017096dc0ed2000311e444599cd8566812046dd448dd',dimensionsMm:{width:770,depth:645,height:850},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
  expect(builtinManifestForPreset(oldIds[0],'near','0.1.2')).toMatchObject({sha256:'887f7805105d3e8a70a784af1545a9404da938b2991d9e6e481c30b8ef0184a4'});
  expect(builtinManifestForPreset(oldIds[0],'far','0.1.2')).toMatchObject({sha256:'ea9c79fb4ad5cc8548cfa696861373b6ad98d6b6a68f75b9a00075f9e7e00e1b'});
  expect(builtinManifestForPreset(oldIds[1],'near','0.1.2')).toMatchObject({sha256:'643e79169062ec28d53c2a5ce1cf5a32a200b4e8ca148e8352edd88c6ca881fd'});
  expect(builtinManifestForPreset(oldIds[1],'far','0.1.2')).toMatchObject({sha256:'1ed40bb6a1a3f134a3cb1ce1d1c111c2ac0665b567bd3cfabc73346966a25da6'});
  expect(builtinManifestForPreset(oldIds[2],'near','0.1.1')).toMatchObject({sha256:'f53bbf1502359743e23225a12742cb16f9be19f9ac6f54bf6fdf6fe5fe397f8c'});
  expect(builtinManifestForPreset(oldIds[2],'far','0.1.1')).toMatchObject({sha256:'5051766832863d92379496353ffb26fd189ac3ca0cadd034f988d21a5ceba8b2'});
  expect(resolveAssetRenderProfile(id)).toEqual({shapeKey:MBK4_SHAPE,placementMode:'floor'});
 });
});
