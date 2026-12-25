import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import {createFixture} from '../data/fixtures';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {CHECKOUT_SMALLTOP_PRESET_ID,CHECKOUT_SMALLTOP_SHAPE} from '../lib/fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from '../lib/builtinAssets';
import {authenticateVerifiedNativeAsset,verifiedNativeManifestForPreset} from '../lib/verifiedImportRegistry';
import {inspectFixtureModelReference} from '../lib/fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests,prepareFastBuiltinPreview} from './ThreePreview';
const revision='0.1.0',id=CHECKOUT_SMALLTOP_PRESET_ID,project=createDefaultProject('restaurant');
const levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
const context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
const near=builtinAssetForPreset(id,'near',revision)!;
const f:Fixture={...createFixture('counter',2,2,'active'),id:'smalltop',name:'61-830-18-1',x:2,y:2,width:1.2,depth:.600,height:1.1,rotation:37.125,phase:'new',placementMode:'floor',assetPresetId:id,shapeKey:CHECKOUT_SMALLTOP_SHAPE,manufacturer:'ストア・エキスプレス',model:'61-830-18-1',fixtureTypeId:'smalltop-type'};
const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:f.name,width:f.width,depth:f.depth,height:f.height!,assetModelId:near?.id,frontClearance:0,sideClearance:0,utilities:[]};
const flat='storeexpress-61-838-6-1-black-flat-open-h910-reference',mgf='maruzen-mgf18k-bg-chimney1015',as25='aicohsha-as25c-closed';
const bad:Partial<Fixture>[]=[{width:1.2001},{height:1.1001},{depth:.6001},{height:.9},{height:.91},{assetPresetId:flat},{assetPresetId:mgf},{assetPresetId:as25},{assetPresetId:undefined},{shapeKey:'checkout-flat-open-storage-reference'},{shapeKey:undefined},{kind:'custom'},{manufacturer:'wrong'},{model:'61-838-6-1'},{supportFixtureId:'other'},{supportFixtureId:''},{hostWallId:'x'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{placementMode:undefined},{levelId:'unknown'},{adjustment:{kind:'custom-dimension',referencePresetId:id,reason:'edited'}}];
function dispose(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
describe('61-830-18-1 exact white smalltop open checkout; no support on either top',()=>{
 it('strict native identity gate; BL006, MGF and AS25 cannot alias BL005',()=>{
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active')).toHaveLength(0);
  for(const old of [flat,mgf,as25]){
   const legacy=builtinAssetForPreset(old,'near')!;
   expect(legacy).not.toBeNull();expect(fastBuiltinFixtureImportRequests([f],[{...type,assetModelId:legacy.id}],[legacy],'active',context)).toHaveLength(0);
   const preset=findAssetPreset(old)!;
   const spoof:Fixture={...f,assetPresetId:old,model:preset.model,width:preset.widthMm/1000,depth:preset.depthMm/1000,height:preset.heightMm/1000,kind:preset.kind,manufacturer:preset.manufacturer};
   expect(fastBuiltinFixtureImportRequests([spoof],[{...type,assetModelId:legacy.id,width:spoof.width,depth:spoof.depth,height:spoof.height!}],[legacy],'active',context)).toHaveLength(0);
  }
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context),JSON.stringify(patch)).toHaveLength(0);
  const status=inspectFixtureModelReference(f,{fixtures:[f],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2});
  expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',registrationStatus:'matched',placementStatus:'matched',shapeStatus:'matched'});
  expect(status?.referenceNote).toContain('スタッフ天板FL900');expect(status?.referenceNote).toContain('下面FL1070');expect(status?.referenceNote).toContain('両天板の載置支持対象外');
  const invalid={...f,height:.9};
  expect(inspectFixtureModelReference(invalid,{fixtures:[invalid],fixtureTypes:[type],assets:[near]},{storeyHeight:3.2})).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch',rows:[{axis:'幅',registeredMm:1200,editedMm:1200,deltaMm:0},{axis:'奥行',registeredMm:600,editedMm:600,deltaMm:0},{axis:'高さ',registeredMm:1100,editedMm:900,deltaMm:-200}]});
 });
 it.each([
  ['near',85952,1832,[['White_coated_wood',160],['White_melamine',24],['Dark_static_markers',1280],['Satin_hardware',176],['White_adjuster',192]]],
  ['far',24744,416,[['White_coated_wood',144],['White_melamine',24],['Dark_static_markers',64],['Satin_hardware',88],['White_adjuster',96]]],
 ] as const)('%s exact immutable source and synchronous import gates',async(lod,bytes,triangles,roles)=>{
  const asset=builtinAssetForPreset(id,lod,revision)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buf.byteLength).toBe(bytes);expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod,revision));
  const changed=buf.slice(0);new Uint8Array(changed)[changed.byteLength-1]^=1;expect(await authenticateVerifiedNativeAsset(changed)).toBeNull();
  const source=await parseImportedGltfBuffer(buf);
  for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[]),JSON.stringify(patch)).toThrow('61-830-18-1');
  const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
  expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:1200,depth:600,height:1100},importedAssetManufacturerNominalBodyMm:{width:1200,depth:600,height:1100},importedAssetStaffWorktopElevationMm:900,importedAssetCustomerSmalltopElevationMm:1100,importedAssetCustomerSmalltopDepthMm:200,importedAssetCustomerSmalltopThicknessMm:30,importedAssetCustomerSmalltopUnderClearanceMm:170,importedAssetReferenceOpeningMm:{width:1156,depth:579,height:648},importedAssetReferenceDrawerInteriorMm:{width:518,depth:388,height:77},importedAssetDrawerCount:2,importedAssetDrawerState:'closed',importedAssetLockState:'right-only-static-approximation',importedAssetAdjustableShelfCount:0,importedAssetSupportSurfaceStatus:'both-tops-excluded-reference-only',importedAssetSupportLoadStatus:'unverified',importedAssetInstallationStatus:'unverified',importedAssetOperationStatus:'not-modeled'});
  const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(5);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
  for(const [name,tri] of roles){const mesh=meshes.find(o=>(o.material as THREE.MeshStandardMaterial).name===name)!;expect(mesh).toBeDefined();expect((mesh.geometry.index?.count??mesh.geometry.getAttribute('position').count)/3).toBe(tri);}
  expect(meshes.every(m=>m.material instanceof THREE.MeshStandardMaterial&&!m.material.transparent)).toBe(true);
  if(lod==='far'){
   const m=meshes[0].material as THREE.MeshStandardMaterial;
   m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('61-830-18-1 exact material');m.emissive.setRGB(0,0,0);
   prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:5,fastBuiltinRenderTriangles:416,fastBuiltinTransparentMeshes:0,fastBuiltinBytes:24744});
   expect(meshes.every(o=>o.material instanceof THREE.MeshLambertMaterial&&o.material.emissive.getHex()===0)).toBe(true);
  }
  dispose(model);dispose(source);
 });
 it('mid authenticated registry only; BL006, MGF and AS25 retained byte-for-byte',()=>{
  expect(verifiedNativeManifestForPreset(id,'mid',revision)).toMatchObject({revision,byteLength:55372,sha256:'2020f9ccf944ff28d2f92765d637d41b725e2c37b6639ac918c1c99194ade122',dimensionsMm:{width:1200,depth:600,height:1100},placementMode:'floor'});
  expect(builtinAssetForPreset(id,'mid',revision)).toBeNull();
  expect(builtinManifestForPreset(flat,'near','0.1.2')).toMatchObject({byteLength:43716,sha256:'dde04b95c22b8b80aa04fbe91b2b695e822c54d0068848af74586fb108c073e6',dimensionsMm:{width:1200,depth:600,height:910},placementMode:'floor'});
  expect(builtinManifestForPreset(flat,'far','0.1.2')).toMatchObject({byteLength:22996,sha256:'ff79930a0c46d35468d6bed234eb0cedb035a50eef6b1d022d98b4daceba7c02'});
  expect(builtinManifestForPreset(mgf,'near','0.1.2')).toMatchObject({byteLength:45092,sha256:'74ccb9defa086053564ef05fbe3192420e35163c512b35adf825cf39a648ef28'});
  expect(builtinManifestForPreset(mgf,'far','0.1.2')).toMatchObject({byteLength:25872,sha256:'5ef41cfaf4740e804dd71bc8b0c758a366c8f940275ba3f3ea3fedb48ee04193'});
  expect(builtinManifestForPreset(as25,'near','0.1.2')).toMatchObject({byteLength:110184,sha256:'e14909a9c08715586521bb76abd0eee17965d25b31bebb8dfb293248f9a30b29'});
  expect(builtinManifestForPreset(as25,'far','0.1.2')).toMatchObject({byteLength:26056,sha256:'a61a5fb5b89148c184603f04bccfba9feec95efe93bd2bb2a87e82653cdfddb8'});
  expect(resolveAssetRenderProfile(id)).toEqual({shapeKey:CHECKOUT_SMALLTOP_SHAPE,placementMode:'floor'});
 });
});
