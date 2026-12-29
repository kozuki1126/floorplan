/** Source-gated headless fixture-only native commit/undo/redo and actual textureless GLB serialization.
 * No browser, full store scene, contact-shadow texture or image claim. */
import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {relative,join} from 'node:path';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {AH1200_TRIAL as C} from '../src/lib/ah1200TrialDescriptor';
import {findAssetPreset,createFixtureFromPreset} from '../src/data/fixtureAssets';
import {createDefaultProject} from '../src/data/templates';
import {fixtureTypeFromFixture} from '../src/data/architecture';
import {decideBuiltinPresetAttachment,verifiedNativeFixtureMismatch,historyReducer,historyStateFromDocument} from '../src/App';
import {planExactFloorFixtureCenter} from '../src/lib/fixtureAutoPlacement';
import {makeDocument,parseDocument} from '../src/lib/storage';
import {jsonBlob,fixturesCsvBlob,dxfBlob} from '../src/lib/exporters';
import {buildPlanSvg} from '../src/lib/planSvg';
import {getBuiltinAssetBlob,builtinAssetForPreset,builtinManifestForPreset} from '../src/lib/builtinAssets';
import {authenticateVerifiedNativeAsset} from '../src/lib/verifiedImportRegistry';
import {assertOpaqueTrialRoles} from '../src/lib/rcs612nTrialRoles';
import {createImportedFixtureRoot,parseImportedGltfBuffer,createGlbExportStaging,createLevelPresentationState,exportGlbFromStaging} from '../src/components/ThreePreview';
import {inspectFixtureModelReference} from '../src/lib/fixtureModelStatus';
import {summarizeManufacturerReferenceBudget} from '../src/lib/manufacturerReferenceBudget';
import type {Fixture,FloorplanDocument} from '../src/types';

const H=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
const ROOT=process.cwd(),OUT=process.env.AH1200_NATIVE_RAW_OUT!,SOURCE=process.env.AH1200_NATIVE_SOURCE_SHA!;
const FIXTURE='fixture-ah1200-proof-explicit',ISSUED='2026-12-30T00:00:00.000Z';
function inv(){const rows:Array<[string,number,string]>=[];function walk(p:string){for(const e of readdirSync(p,{withFileTypes:true})){const q=join(p,e.name);if(e.isDirectory())walk(q);else if(e.isFile()){const b=readFileSync(q);rows.push([relative(ROOT,q),b.length,H(b)])}else throw Error('nonregular src')}}walk(ROOT+'/src');rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);return[rows.length,H(rows.map(([p,n,h])=>p+'\0'+n+'\0'+h+'\n').join(''))]}
const meta=(b:Buffer)=>({bytes:b.length,sha256:H(b)});
const noTextures=(root:THREE.Object3D)=>{root.traverse(o=>{if(o instanceof THREE.Mesh){for(const m of Array.isArray(o.material)?o.material:[o.material])expect(Object.values(m).some(v=>v instanceof THREE.Texture)).toBe(false);}})};
const boxes=(root:THREE.Object3D)=>{root.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(root,true);return {min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new THREE.Vector3()).toArray()}};
function triangleCount(root:THREE.Object3D){let triangles=0,meshes=0;root.traverse(o=>{if(o instanceof THREE.Mesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3}});return {triangles,meshes}}
/** Genuine Blob bytes into ArrayBuffer, as in current offline-cg worker. No canvas or fabricated bytes. */
class BlobFileReader {
 result:ArrayBuffer|null=null;
 onloadend:(()=>void)|null=null;
 readAsArrayBuffer(blob:Blob){expect(blob).toBeInstanceOf(Blob);void blob.arrayBuffer().then(b=>{this.result=b;this.onloadend?.()});}
}
function structural(raw:Buffer){
 expect(raw.readUInt32LE(0)).toBe(0x46546c67);expect(raw.readUInt32LE(4)).toBe(2);expect(raw.readUInt32LE(8)).toBe(raw.length);
 const len=raw.readUInt32LE(12);expect(len%4).toBe(0);expect(raw.readUInt32LE(16)).toBe(0x4e4f534a);const j=JSON.parse(raw.subarray(20,20+len).toString('utf8')),binStart=28+len;
 expect(raw.readUInt32LE(24+len)).toBe(0x004e4942);expect(binStart+raw.readUInt32LE(20+len)).toBe(raw.length);expect(j.buffers).toHaveLength(1);expect(j.buffers[0].uri).toBeUndefined();
 expect(j.images??[]).toEqual([]);expect(j.textures??[]).toEqual([]);expect(j.animations??[]).toEqual([]);expect(j.skins??[]).toEqual([]);
 for(const v of j.bufferViews??[]){expect(v.buffer).toBe(0);expect(Number.isInteger(v.byteOffset??0)).toBe(true);expect(Number.isInteger(v.byteLength)).toBe(true);expect((v.byteOffset??0)+v.byteLength).toBeLessThanOrEqual(raw.length-binStart)}
 return {j,bin:raw.subarray(binStart)};
}
function rawFixtureGeometry(raw:Buffer){
 const {j,bin}=structural(raw),owner=j.nodes.map((n:any,i:number)=>({n,i})).filter(({n}:any)=>n.extras?.selectableId===FIXTURE&&n.extras?.importedAssetVerifiedSha256===C.lods.near.sha256);
 expect(owner).toHaveLength(1);const o=owner[0].n;expect(o.extras).toMatchObject({importedAssetVerifiedPresetId:C.presetId,importedAssetVerifiedLod:'near',importedAssetUniformScaleMicrounits:1000000,importedAssetEvidenceStatus:'candidate-visual-HOLD-not-adopted',importedAssetSupportSurfaceStatus:'excluded-reference-only'});
 const seen=new Set<number>(),meshNodes:any[]=[];function visit(i:number){expect(seen.has(i)).toBe(false);seen.add(i);const n=j.nodes[i];if(n.mesh!==undefined)meshNodes.push(n);for(const ch of n.children??[])visit(ch)}visit(owner[0].i);
 const roles=meshNodes.flatMap(n=>j.meshes[n.mesh].primitives.map((p:any)=>{
  expect(p.mode??4).toBe(4);const a=j.accessors[p.indices],b=j.bufferViews[a.bufferView];expect(a.type).toBe('SCALAR');expect([5121,5123,5125]).toContain(a.componentType);expect(a.count%3).toBe(0);
  const position=j.accessors[p.attributes.POSITION];expect(position.type).toBe('VEC3');expect(position.componentType).toBe(5126);expect(position.count).toBeGreaterThan(0);
  const u=a.componentType===5121?1:a.componentType===5123?2:4,start=(b.byteOffset??0)+(a.byteOffset??0);expect(start+a.count*u).toBeLessThanOrEqual((b.byteOffset??0)+b.byteLength);for(let i=0;i<a.count;i++){const q=start+i*u,index=u===1?bin.readUInt8(q):u===2?bin.readUInt16LE(q):bin.readUInt32LE(q);expect(index).toBeLessThan(position.count)}
  const m=j.materials[p.material];return {name:m.name,tri:a.count/3,rough:m.pbrMetallicRoughness?.roughnessFactor??1,metal:m.pbrMetallicRoughness?.metallicFactor??1,rgb:(m.pbrMetallicRoughness?.baseColorFactor??[1,1,1,1]).slice(0,3)};
 }));
 expect(roles).toHaveLength(5);expect(roles.reduce((n:number,r:any)=>n+r.tri,0)).toBe(844);
 for(const r of roles){const p=C.lods.near.roles.find(s=>s.name===r.name);expect(p).toBeDefined();expect(r.tri).toBe(p!.tri);expect(r.rough).toBeCloseTo(p!.rough,6);expect(r.metal).toBeCloseTo(p!.metal,6);r.rgb.forEach((v:number,i:number)=>expect(v).toBeCloseTo(p!.rgb[i],6));}
 expect(new Set(roles.map((r:any)=>r.name)).size).toBe(5);return {roles,triangles:844,ownerExtras:o.extras,imageCount:(j.images??[]).length};
}

it('actual native transaction, exact reopened Near and textureless isolated fixture GLB',async()=>{
 expect(SOURCE).toBe('51cf31f3b0667b513a4fd4c549f895c91aa10736413edf91af123fcad52e56de');expect(inv()).toEqual([1507,SOURCE]);expect(existsSync(OUT)).toBe(false);expect(Object.keys(process.env).filter(k=>k.startsWith('VITE_'))).toEqual([]);
 mkdirSync(OUT);const r:any={terminal:'HOLD',scope:'headless isolated AH placement transaction and actual fixture-only GLB',source:[1507,SOURCE],browserActual:false,fullStoreGlbActual:false,physical:false,visual:'HOLD',requirementFulfilled:false,nativeSampleMutated:false,files:{}};const save=()=>writeFileSync(join(OUT,'receipt.json'),JSON.stringify(r,null,2)+'\n');save();
 const record=(n:string,b:Buffer)=>{writeFileSync(join(OUT,n),b,{flag:'wx'});r.files[n]=meta(b);save()};
 const formerReader=Object.getOwnPropertyDescriptor(globalThis,'FileReader'); let root:THREE.Group|undefined,sourceRoot:THREE.Group|undefined,reopenedRoot:THREE.Group|undefined;
 try{
  const project={...createDefaultProject('cafe'),id:'project-ah1200-proof-isolated',name:'AH-1200 原寸配置試験（架空・販売/施工未確定）'};
  const empty={...makeDocument(project,[],[],[]),updatedAt:ISSUED};
  const base=historyStateFromDocument(empty),h0={past:[],present:base,future:[],lastKey:null,lastTime:0};const before=JSON.stringify(h0);
  const p=findAssetPreset(C.presetId)!;const proposed:Fixture={...createFixtureFromPreset(p,3.45,3.75,base.levels[0]!.id),id:FIXTURE,phase:'new'};
  const ctx={project:base.project,levelId:base.levels[0]!.id,levels:base.levels,fixtures:base.fixtures,walls:base.walls,obstacles:base.obstacles,verticalConnections:base.verticalConnections,authoredWallThickness:true};
  const planned=planExactFloorFixtureCenter(proposed,{x:3.45,y:3.75},ctx);if(!planned.ok)throw Error('explicit center collision HOLD:'+planned.reason);
  const f=planned.fixture;expect([f.x,f.y,f.width,f.depth,f.height]).toEqual([2.85,3.45,1.2,.6,.8]);expect(planExactFloorFixtureCenter(proposed,{x:-1,y:-1},ctx).ok).toBe(false);
  expect(planExactFloorFixtureCenter(proposed,{x:3.45,y:3.75},{...ctx,fixtures:[{...f,id:'existing-obstruction'}]}).ok).toBe(false);
  const manifest=builtinManifestForPreset(C.presetId,'near',C.revision)!,a=builtinAssetForPreset(C.presetId,'near',C.revision)!;
  expect(verifiedNativeFixtureMismatch(manifest,f)).toBeNull();const link=decideBuiltinPresetAttachment(a,f,ctx.fixtures,base.assets);expect(link.status).toBe('linked');expect(link.assetModelId).toBe(a.id);
  const t=fixtureTypeFromFixture(f);f.fixtureTypeId=t.id;t.assetModelId=link.assetModelId;
  const next={...base,fixtures:[...base.fixtures,f],fixtureTypes:[...base.fixtureTypes,t],assets:link.assets};const h1=historyReducer(h0,{type:'commit',next});expect(h1.past).toEqual([base]);expect(h1.present).toEqual(next);expect(JSON.stringify(h0)).toBe(before);
  const undo=historyReducer(h1,{type:'undo'});expect(undo.present).toBe(base);expect(historyReducer(undo,{type:'redo'}).present).toBe(h1.present);
  const d:FloorplanDocument={...makeDocument(next.project,next.zones,next.fixtures,next.obstacles,next),updatedAt:ISSUED};
  const native=Buffer.from(await jsonBlob(d).arrayBuffer());record('isolated-native.json',native);
  const reopened=parseDocument(native.toString('utf8'));if(!reopened)throw Error('reopen failed');expect(Buffer.from(await jsonBlob(reopened).arrayBuffer())).toEqual(native);expect(reopened.fixtures).toHaveLength(1);expect(reopened.assets).toHaveLength(1);expect(reopened.fixtureTypes).toHaveLength(1);
  const rf=reopened.fixtures[0]!,rt=reopened.fixtureTypes[0]!,ra=reopened.assets[0]!;
  expect(rf).toMatchObject({id:FIXTURE,width:1.2,depth:.6,height:.8,placementMode:'floor',assetPresetId:C.presetId,shapeKey:C.shapeKey,sourceUrl:C.sourceUrl,model:C.sku});expect(rt.assetModelId).toBe(ra.id);expect(rf.unitCostYen).toBeUndefined();expect(inspectFixtureModelReference(rf,reopened)).toMatchObject({registrationStatus:'matched',trialVisualHold:true,referenceConditionsMatch:false});
  const budget=summarizeManufacturerReferenceBudget(reopened.fixtures,reopened.levels.map(l=>l.id));expect(budget.subtotalExTaxYen).toBeNull();expect(budget.unconfirmedPriceCount).toBe(1);
  const csv=Buffer.from(await fixturesCsvBlob(reopened).arrayBuffer());expect(csv.toString()).toContain('AH-1200 配膳台（開発配置参考・外観HOLD）');record('isolated-fixtures.csv',csv);record('isolated-plan.dxf',Buffer.from(await dxfBlob(reopened,{levelId:rf.levelId}).arrayBuffer()));record('isolated-plan.svg',Buffer.from(buildPlanSvg(reopened,{levelId:rf.levelId,drawingScaleMode:'jis',respectLayerVisibility:false})));
  r.nativeCommit={explicitCenterM:[3.45,3.75],collisionOutsideRejected:true,occupiedCenterRejected:true,undoRedoExact:true,reopenByteExact:true,sourceUntouched:true,assetId:ra.id,unitCostYen:null};save();
  const raw=await getBuiltinAssetBlob(ra.storageKey);expect(raw?.size).toBe(46700);const bytes=await raw!.arrayBuffer();expect(H(new Uint8Array(bytes))).toBe(C.lods.near.sha256);expect((await authenticateVerifiedNativeAsset(bytes))?.sha256).toBe(C.lods.near.sha256);
  sourceRoot=await parseImportedGltfBuffer(bytes);assertOpaqueTrialRoles(C,sourceRoot,'near');root=createImportedFixtureRoot(sourceRoot,rf,rt,ra,reopened.project,reopened.levels,reopened.fixtures,reopened.ceilings,1);noTextures(root);expect(triangleCount(root)).toEqual({triangles:844,meshes:5});const b=boxes(root);expect(b.size[0]).toBeCloseTo(1.2,6);expect(b.size[1]).toBeCloseTo(.8,6);expect(b.size[2]).toBeCloseTo(.6,6);
  const isolated=new THREE.Group();isolated.name='AH1200_Only_Fixture_Proof';isolated.add(root);Object.defineProperty(globalThis,'FileReader',{value:BlobFileReader,writable:true,configurable:true});
  const stage=createGlbExportStaging(isolated,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',exportQuality:'detailed',proofScope:'isolated-fixture-only'});
  noTextures(stage.root);const blob=await exportGlbFromStaging(stage);expect(blob.type).toBe('model/gltf-binary');expect(blob.size).toBeGreaterThan(0);expect(blob.size).toBeLessThan(1024*1024);
  const result=Buffer.from(await blob.arrayBuffer());record('isolated-ah1200.glb',result);const rawProof=rawFixtureGeometry(result);r.rawGLB=rawProof;
  const parsed=await new GLTFLoader().parseAsync(result.buffer.slice(result.byteOffset,result.byteOffset+result.byteLength) as ArrayBuffer,'');reopenedRoot=parsed.scene;noTextures(reopenedRoot);expect(triangleCount(reopenedRoot)).toEqual({triangles:844,meshes:5});
  const bx=boxes(reopenedRoot);for(const key of ['min','max','size'] as const)bx[key].forEach((v,i)=>expect(v).toBeCloseTo(b[key][i]!,6));
  r.serializedFixture={actualGLB:true,sourceSHA:C.lods.near.sha256,sourceBounds:b,reparsedBounds:bx,triangles:844,draws:5,textures:0,images:0,byteReader:'actual Blob.arrayBuffer',authority:'isolated-fixture-only'};expect(inv()).toEqual([1507,SOURCE]);r.terminal='PASS_NATIVE_AUTHORED_TRANSACTION_AND_ISOLATED_FIXTURE_GLB_ONLY';save();
 }catch(e){r.failure=String(e);save();throw e}
 finally{if(formerReader)Object.defineProperty(globalThis,'FileReader',formerReader);else delete (globalThis as any).FileReader;const g=new Set<THREE.BufferGeometry>(),m=new Set<THREE.Material>();for(const q of [root,sourceRoot,reopenedRoot])q?.traverse(o=>{if(o instanceof THREE.Mesh){g.add(o.geometry);for(const y of Array.isArray(o.material)?o.material:[o.material])m.add(y)}});g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());}
},120000);
