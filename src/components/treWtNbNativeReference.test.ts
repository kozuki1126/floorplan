import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixture} from '../data/fixtures';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {TRE_WT150NB_PRESET_ID,TRE_WT90NB_PRESET_ID,TRE_WT_NB_SHAPE} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const revision='0.1.0',project=createDefaultProject('restaurant');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const oldIds=['tanico-tre-wt180nb','maruzen-bw126-bg950'];
const inputs=[
 {id:TRE_WT150NB_PRESET_ID,model:'TRE-WT-150NB',shape:TRE_WT_NB_SHAPE,W:1500,D:600,nominalWidths:[250,350,350,350],panelCount:4,nearBytes:70140,farBytes:24720,midBytes:45940,nearTri:1428,farTri:388,midSha:'d4724089be40a38121cc66777682d66debe48bcba7b1e6878bfe113b19bcd244',nearRoles:[368,240,808,12],farRoles:[80,144,152,12]},
 {id:TRE_WT90NB_PRESET_ID,model:'TRE-WT-90NB',shape:TRE_WT_NB_SHAPE,W:900,D:600,nominalWidths:[350,350],panelCount:2,nearBytes:63680,farBytes:20852,midBytes:39480,nearTri:1308,farTri:316,midSha:'963181f426a1b674f221518545aa0bcecfc62b308c980d51560d8c4f065672fa',nearRoles:[368,120,808,12],farRoles:[80,72,152,12]},
] as const;
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe.each(inputs)('strict $model fixed no-backguard removable plate worktable',v=>{
 const id=v.id,other=inputs.find(x=>x.id!==id)!;
 const near=builtinAssetForPreset(id,'near',revision)!;
 const f:Fixture={...createFixture('counter',2,2,'active'),id:v.model,name:v.model,x:2,y:2,width:v.W/1000,depth:v.D/1000,height:.85,rotation:37.125,phase:'new',placementMode:'floor',assetPresetId:id,shapeKey:v.shape,manufacturer:'タニコー',model:v.model,fixtureTypeId:'tre-wtnb-type'};
 const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:f.name,width:f.width,depth:f.depth,height:f.height!,assetModelId:near?.id,frontClearance:0,sideClearance:0,utilities:[]};
 const bad:Partial<Fixture>[]=[{width:f.width+.0001},{height:.8501},{depth:f.depth+.0001},{height:.8},{height:1},{assetPresetId:other.id},{shapeKey:'worktable-open'},{model:other.model},{assetPresetId:oldIds[0]},{assetPresetId:undefined},{shapeKey:undefined},{kind:'custom'},{manufacturer:'wrong'},{supportFixtureId:'other'},{supportFixtureId:''},{hostWallId:'x'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
 it('strict gate preserves old 180NB/BW family and refuses cross-registration',()=>{
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active')).toHaveLength(0);
  for(const old of [other.id,...oldIds]){
   const otherAsset=builtinAssetForPreset(old,'near')!;expect(otherAsset).not.toBeNull();
   expect(fastBuiltinFixtureImportRequests([f],[{...type,assetModelId:otherAsset.id}],[otherAsset],'active',context)).toHaveLength(0);
   const preset=findAssetPreset(old)!;
   const spoof:Fixture={...f,assetPresetId:old,model:preset.model,width:preset.widthMm/1000,depth:preset.depthMm/1000,height:preset.heightMm/1000,kind:preset.kind,manufacturer:preset.manufacturer};
   const spoofRequests=fastBuiltinFixtureImportRequests([spoof],[{...type,assetModelId:otherAsset.id,width:spoof.width,depth:spoof.depth,height:spoof.height!}],[otherAsset],'active',context);
   // A complete replacement with the other new SKU, all identity, dimensions and assigned asset updated, is valid.
   // Legacy SKU with the dedicated new shape still must be refused.
   if(old===other.id)expect(spoofRequests[0]?.asset?.storageKey).toBe(builtinAssetForPreset(old,'far',revision)!.storageKey);
   else expect(spoofRequests,old).toHaveLength(0);
  }
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context),JSON.stringify(patch)).toHaveLength(0);
  const status=inspectFixtureModelReference(f,{fixtures:[f],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2});
  expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',registrationStatus:'matched',placementStatus:'matched',shapeStatus:'matched'});
  expect(status?.referenceNote).toContain(v.model);expect(status?.referenceNote).toContain(v.panelCount===4?'250×1＋350×3':'350×2');expect(status?.referenceNote).toContain('棚上FL175');expect(status?.referenceNote).toContain('上面支持対象外');
  const invalid={...f,height:.8};
  expect(inspectFixtureModelReference(invalid,{fixtures:[invalid],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2})).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch',rows:[{axis:'幅',registeredMm:v.W,editedMm:v.W,deltaMm:0},{axis:'奥行',registeredMm:v.D,editedMm:v.D,deltaMm:0},{axis:'高さ',registeredMm:850,editedMm:800,deltaMm:-50}]});
 });
 it.each(['near','far'] as const)('%s immutable own SKU source and opaque roles',async lod=>{
  const bytes=lod==='near'?v.nearBytes:v.farBytes,triangles=lod==='near'?v.nearTri:v.farTri,roles=lod==='near'?v.nearRoles:v.farRoles;
  const asset=builtinAssetForPreset(id,lod,revision)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const changed=buf.slice(0);new Uint8Array(changed)[changed.byteLength-1]^=1;expect(await authenticateVerifiedNativeAsset(changed)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow('TRE-WT-NB');
  const otherAsset=builtinAssetForPreset(other.id,lod,revision)!;
  const otherSource=await parseImportedGltfBuffer(await(await getBuiltinAssetBlob(otherAsset.storageKey))!.arrayBuffer());
  expect(()=>createImportedFixtureRoot(otherSource,f,{...type,assetModelId:otherAsset.id},otherAsset,project,levels,[f],[])).toThrow('TRE-WT-NB');
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:v.W,depth:600,height:850},importedAssetManufacturerNominalBodyMm:{width:v.W,depth:600,height:850},importedAssetReferenceDeckHeightMm:850,importedAssetReferenceWorktopSheetThicknessMm:1.2,importedAssetBackguardState:'absent',importedAssetReferenceSlatPanelCount:v.panelCount,importedAssetReferenceSlatPanelNominalWidthsMm:v.nominalWidths,importedAssetReferenceSlatPanelVisualWidthsMm:v.nominalWidths.map(n=>n-1.2),importedAssetReferenceSlatPanelVisualWidthStatus:'independent-estimate',importedAssetReferenceSlatPanelGapMm:1.2,importedAssetReferenceSlatPanelGapStatus:'independent-estimate',importedAssetReferenceCleaningClearanceMm:150,importedAssetReferenceCleaningClearanceStatus:'series-catalog-static-rail-underside-reference',importedAssetReferenceSlatTopElevationMm:175,importedAssetReferenceSlatTopElevationStatus:'independent-estimate',importedAssetReferenceSlatDepthMm:480,importedAssetReferenceLegCount:4,importedAssetReferenceLegDiameterMm:38,importedAssetReferenceLegPitchMm:{width:v.W-66,depth:495},importedAssetLegGeometryStatus:'independent-estimate',importedAssetUpperShelfState:'absent',importedAssetRemovabilityStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified',importedAssetInstallationStatus:'unverified'});
  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(4);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  for(const [i,name]of ['Dark static adjuster foot reference','Removable solid steel panel reference','Satin steel frame and round legs','Satin SUS430 worktop reference'].entries()){
   const mesh=meshes.find(o=>(o.material as THREE.MeshStandardMaterial).name===name)!;expect(mesh).toBeDefined();expect((mesh.geometry.index?.count??mesh.geometry.getAttribute('position').count)/3).toBe(roles[i]);
  }
  expect(meshes.every(m=>m.material instanceof THREE.MeshStandardMaterial&&!m.material.transparent)).toBe(true);
  if(lod==='far'){
   const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('TRE-WT-NB exact material');m.emissive.setRGB(0,0,0);
   prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:triangles,fastBuiltinTransparentMeshes:0,fastBuiltinBytes:bytes});
   expect(meshes.every(o=>o.material instanceof THREE.MeshLambertMaterial&&o.material.emissive.getHex()===0)).toBe(true);
  }
  dispose(model);dispose(source);dispose(otherSource);
 });
 it('mid registry only and own shape',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({revision,byteLength:v.midBytes,sha256:v.midSha,dimensionsMm:{width:v.W,depth:v.D,height:850},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
  expect(resolveAssetRenderProfile(id)).toEqual({shapeKey:v.shape,placementMode:'floor'});
 });
});
it('original 180NB and BW models remain immutable',()=>{
 const pairs=[
  [oldIds[0],'0.1.0','6da7a17a2970de848137fb943520c35833c4efc4cc9151174485ab0caecb11c7','cca9b6726e5d8eeffc66e6aa4bf0047a467a470b48f26cc03dd0ef9ac1ae630d'],
  [oldIds[1],'0.1.1','f53bbf1502359743e23225a12742cb16f9be19f9ac6f54bf6fdf6fe5fe397f8c','5051766832863d92379496353ffb26fd189ac3ca0cadd034f988d21a5ceba8b2'],
 ] as const;
 for(const [id,rev,nearSha,farSha]of pairs){expect(builtinManifestForPreset(id,'near',rev)?.sha256).toBe(nearSha);expect(builtinManifestForPreset(id,'far',rev)?.sha256).toBe(farSha);}
 expect(resolveAssetRenderProfile(oldIds[0])).toEqual({shapeKey:'worktable-open',placementMode:'floor'});
 expect(resolveAssetRenderProfile(oldIds[1])).toEqual({shapeKey:'worktable-backguard-shelf-open',placementMode:'floor'});
});
