import JSZip from 'jszip';
import {describe,expect,it,vi} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import type {Ceiling,CgGlbExportOptions,FloorplanDocument,Zone} from '../types';
import {MAX_GLB_ASSET_BYTES} from './assetValidation';
import {deriveWalkthroughSourceLinkV1,inspectWalkthroughPlanV1,type WalkthroughPlanV1} from './walkthroughPlanV1';
import {prepareWalkthroughSidecarDownload} from './walkthroughSidecarSessionV1';
import {prepareWalkthroughProductionPackageV1,walkthroughPackageLeaseIsCurrentV1,type WalkthroughPackageCgReceiptV1,type WalkthroughPackageCgRequestV1,type WalkthroughPackageLeaseV1} from './walkthroughProductionPackageV1';

const doc=(locked=false):FloorplanDocument=>{
 const d=makeDocument({...createDefaultProject('cafe'),id:'project-a',frontage:9,depth:11.5},[],[],[]);
 d.levels=[{id:'level_ground',name:'1階',elevation:0,height:2.8,locked},{id:'upper',name:'2階',elevation:3.2,height:2.7,locked}];
 const z:Zone={id:'z',name:'注文',kind:'checkout',levelId:'level_ground',x:1,y:1,width:2,depth:2,color:'#fff',locked,required:true,notes:''};
 const c:Ceiling={id:'c',name:'登録天井',levelId:'upper',x:0,y:0,width:4,depth:4,elevation:2.6,thickness:.1,locked};
 d.zones=[z];d.ceilings=[c];return d;
};
async function fixture(document=doc()){
 const source=await deriveWalkthroughSourceLinkV1(document);if(!source)throw Error('fixture source');
 const plan:WalkthroughPlanV1={app:'floorplan-walkthrough-plan',version:1,id:'plan-a',title:'制作参考',coordinateUnit:'mm',timeUnit:'seconds',axis:'plan-x-right-y-down-local-fl',source,aspect:{width:16,height:9},frameRate:24,shots:[
  {id:'outside',title:'外観',levelId:'level_ground',domain:'exterior',durationSeconds:2,transition:{kind:'start'},eyeHeightMm:1620,lens:{focalLengthMm:26,sensorWidthMm:36,nearClipMm:50},position:{interpolation:'linear',keys:[{timeSeconds:0,xMm:100,yMm:15000},{timeSeconds:2,xMm:200,yMm:14000}]},aim:{kind:'target',track:{interpolation:'linear',keys:[{timeSeconds:0,xMm:100,yMm:10000,flMm:1450},{timeSeconds:2,xMm:200,yMm:10000,flMm:1450}]}}},
  {id:'upper-shot',title:'上階',levelId:'upper',domain:'interior',durationSeconds:2,transition:{kind:'hard-cut',reason:'level-change'},eyeHeightMm:1600.1,lens:{focalLengthMm:28,sensorWidthMm:36,nearClipMm:50},position:{interpolation:'linear',keys:[{timeSeconds:0,xMm:100,yMm:1500},{timeSeconds:2,xMm:200,yMm:1400}]},aim:{kind:'yaw-pitch',yaw:{interpolation:'linear',keys:[{timeSeconds:0,degrees:-18},{timeSeconds:2,degrees:18}]},pitch:{interpolation:'linear',keys:[{timeSeconds:0,degrees:-5},{timeSeconds:2,degrees:-8}]}}}
 ]};
 const record=await inspectWalkthroughPlanV1(plan,document);if(!record.ok||record.sourceState!=='current')throw Error('fixture inspection');
 const lease:WalkthroughPackageLeaseV1={owner:{projectId:document.project.id,replacementEpoch:3},document,record,eligible:true,generation:1};
 return {document,record,lease,plan};
}
function cgJson(document:FloorplanDocument,policy:CgGlbExportOptions['ceilingPolicy']){
 const registeredCeilingIds=document.ceilings.map(c=>c.id);
 return {
  asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],
  nodes:[{name:'Floorplan_DetailedExportModel',children:[1,2],extras:{exportQuality:'detailed',viewportIndependent:true,projectName:document.project.name,storeType:document.project.storeType,units:'meters',importedFixtureCount:0,cgExport:{version:1,ceilingPolicy:policy,registeredCeilingIds,includedCeilingIds:policy==='include-registered'?[...registeredCeilingIds]:[],removedPlanningRows:document.zones.map(z=>({zoneId:z.id,role:'tint'}))}}},
   {name:'Level_Model_1階_level_ground',children:[3],extras:{levelId:'level_ground',levelElevation:0}},
   {name:'Level_Model_2階_upper',children:[4],translation:[0,3.2,0],extras:{levelId:'upper',levelElevation:3.2}},
   {mesh:0},{mesh:0}],
  meshes:[{primitives:[{attributes:{POSITION:0}}]}],
  accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[1,0,1]}],
  bufferViews:[{buffer:0,byteOffset:0,byteLength:36}],buffers:[{byteLength:36}],
 };
}
function glb(json:unknown,type='model/gltf-binary'){
 const raw=new TextEncoder().encode(JSON.stringify(json)),padded=Math.ceil(raw.length/4)*4;
 const buffer=new ArrayBuffer(28+padded+36),v=new DataView(buffer),b=new Uint8Array(buffer);
 v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,buffer.byteLength,true);
 v.setUint32(12,padded,true);v.setUint32(16,0x4e4f534a,true);b.fill(32,20,20+padded);b.set(raw,20);
 v.setUint32(20+padded,36,true);v.setUint32(24+padded,0x004e4942,true);
 [0,0,0,1,0,0,0,0,1].forEach((n,i)=>v.setFloat32(28+padded+i*4,n,true));
 return new Blob([buffer],{type});
}
const sha=async(bytes:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
const producer=(document:FloorplanDocument,change?:(j:any)=>void)=>vi.fn(async(request:WalkthroughPackageCgRequestV1)=>{
 const j=cgJson(document,request.options.ceilingPolicy);change?.(j);return {request,blob:glb(j)};
});
const args=(lease:WalkthroughPackageLeaseV1,requestFreshCg: (r:WalkthroughPackageCgRequestV1)=>Promise<WalkthroughPackageCgReceiptV1>,ceilingPolicy:unknown='include-registered')=>({issued:lease,getCurrent:()=>lease,getReplacementEpoch:()=>lease.owner.replacementEpoch,ceilingPolicy,requestFreshCg});

describe('W5a fresh, bounded, source-owned editorial production package',()=>{
 it.each(['include-registered','omit-cutaway'] as const)('roundtrips exact bytes and deterministic ZIP for %s; no document/sidecar mutation',async policy=>{
  const f=await fixture(),before=JSON.stringify([f.document,f.record]),raw=glb(cgJson(f.document,policy)),bytes=await raw.arrayBuffer();
  const requestFreshCg=vi.fn(async(request:WalkthroughPackageCgRequestV1)=>({request,blob:raw}));
  const out=await prepareWalkthroughProductionPackageV1(args(f.lease,requestFreshCg,policy));
  expect(out.ok).toBe(true);if(!out.ok)throw Error(out.issue);
  expect(requestFreshCg).toHaveBeenCalledTimes(1);
  const issued=requestFreshCg.mock.calls[0][0];expect(issued.lease).toBe(f.lease);expect(issued.source).toEqual(f.plan.source);expect(issued.options).toEqual({ceilingPolicy:policy});expect(Object.isFrozen(issued)).toBe(true);
  const pack=await JSZip.loadAsync(await out.blob.arrayBuffer());
  expect(Object.keys(pack.files)).toEqual(['manifest.json','scene.cg.glb','walkthrough.floorplan-walkthrough.json','README.txt']);
  const manifest=JSON.parse(await pack.file('manifest.json')!.async('string'));expect(manifest).toEqual(out.manifest);
  expect(manifest.source).toEqual(f.plan.source);expect(manifest.cg.ceilingPolicy).toBe(policy);expect(manifest.cg.registeredCeilingIds).toEqual(['c']);expect(manifest.cg.includedCeilingIds).toEqual(policy==='include-registered'?['c']:[]);
  expect(manifest.coordinates.levels).toEqual([{id:'level_ground',elevationM:0},{id:'upper',elevationM:3.2}]);
  expect(manifest.coordinates.gltfAxis).toBe('X=planXmm/1000-frontageM/2;Y=levelElevationM+FLmm/1000;Z=planYmm/1000-depthM/2');
  expect(manifest.plan).toEqual({id:'plan-a',durationSeconds:4,frameRate:24,aspect:{width:16,height:9},shotIds:['outside','upper-shot']});
  expect(manifest.limitations).toMatchObject({render:'not-assessed',collision:'not-assessed',audio:'none',video:'none'});
  expect(out.rendererAdmission).toBe(false);expect(out.filename).toBe('walkthrough-production.zip');expect(out.blob.type).toBe('application/zip');
  const model=await pack.file('scene.cg.glb')!.async('arraybuffer');expect(new Uint8Array(model)).toEqual(new Uint8Array(bytes));
  expect(manifest.files.scene.bytes).toBe(bytes.byteLength);expect(manifest.files.scene.sha256).toBe(await sha(bytes));
  const n=new DataView(bytes).getUint32(12,true);expect(manifest.files.scene.jsonChunkSha256).toBe(await sha(bytes.slice(20,20+n)));expect(manifest.files.scene.binChunkSha256).toBe(await sha(bytes.slice(28+n)));
  const sidecar=await pack.file('walkthrough.floorplan-walkthrough.json')!.async('string'),expected=prepareWalkthroughSidecarDownload(f.plan,f.lease.owner,()=>true);if(!expected.ok)throw Error('expected');
  expect(sidecar).toBe(expected.file.json);expect(JSON.parse(sidecar)).toEqual(f.plan);
  for(const path of ['walkthrough.floorplan-walkthrough.json','README.txt']){const b=await pack.file(path)!.async('arraybuffer');const a=path.endsWith('json')?manifest.files.sidecar:manifest.files.readme;expect(a.bytes).toBe(b.byteLength);expect(a.sha256).toBe(await sha(b));}
  expect(out.archiveSha256).toBe(await sha(await out.blob.arrayBuffer()));const again=await prepareWalkthroughProductionPackageV1(args(f.lease,requestFreshCg,policy));if(!again.ok)throw Error(again.issue);
  expect(again.archiveSha256).toBe(out.archiveSha256);expect(new Uint8Array(await again.blob.arrayBuffer())).toEqual(new Uint8Array(await out.blob.arrayBuffer()));expect(JSON.stringify([f.document,f.record])).toBe(before);
 });
 it('requires current exact owner/epoch/record and rejects invalid policy before a producer runs',async()=>{
  const f=await fixture(),requestFreshCg=producer(f.document);
  expect(walkthroughPackageLeaseIsCurrentV1(f.lease,f.lease,3)).toBe(true);
  expect(walkthroughPackageLeaseIsCurrentV1(f.lease,{...f.lease},3)).toBe(false);
  expect(walkthroughPackageLeaseIsCurrentV1(f.lease,f.lease,4)).toBe(false);
  expect(await prepareWalkthroughProductionPackageV1({...args(f.lease,requestFreshCg),getCurrent:()=>null})).toEqual({ok:false,issue:'stale-lease'});
  expect(await prepareWalkthroughProductionPackageV1({...args(f.lease,requestFreshCg),getReplacementEpoch:()=>4})).toEqual({ok:false,issue:'stale-lease'});
  const foreign={...f.lease,owner:{projectId:'other',replacementEpoch:3}};expect(await prepareWalkthroughProductionPackageV1(args(foreign,requestFreshCg))).toEqual({ok:false,issue:'stale-lease'});
  for(const p of [undefined,null,'auto','visible','include-registered '])expect(await prepareWalkthroughProductionPackageV1({...args(f.lease,requestFreshCg),ceilingPolicy:p})).toEqual({ok:false,issue:'invalid-policy'});
  expect(requestFreshCg).not.toHaveBeenCalled();
 });
 it('rejects stale, unconfirmed, invalid version and changed native source before CG; valid locked current source remains export-only',async()=>{
  const f=await fixture(),requestFreshCg=producer(f.document);
  for(const state of ['stale','source-unconfirmed','unbound'] as const){const lease={...f.lease,record:{...f.record,sourceState:state}};expect(await prepareWalkthroughProductionPackageV1(args(lease,requestFreshCg))).toEqual({ok:false,issue:'source-not-current'});}
  const changed={...f.lease,document:{...f.document,project:{...f.document.project,depth:12}}};expect(await prepareWalkthroughProductionPackageV1(args(changed,requestFreshCg))).toEqual({ok:false,issue:'source-not-current'});
  const forged={...f.lease,record:{...f.record,plan:{...f.plan,version:2} as unknown as WalkthroughPlanV1}};expect(await prepareWalkthroughProductionPackageV1(args(forged,requestFreshCg))).toEqual({ok:false,issue:'invalid-sidecar'});
  const invalid=structuredClone(f.plan);invalid.shots[1].eyeHeightMm=2800;const bad={...f.lease,record:{...f.record,plan:invalid}};expect(await prepareWalkthroughProductionPackageV1(args(bad,requestFreshCg))).toEqual({ok:false,issue:'source-not-current'});expect(requestFreshCg).not.toHaveBeenCalled();
  const locked=await fixture(doc(true)),snapshot=JSON.stringify(locked.document);expect(await prepareWalkthroughProductionPackageV1(args(locked.lease,producer(locked.document)))).toMatchObject({ok:true});expect(JSON.stringify(locked.document)).toBe(snapshot);
 });
 it('rejects an arbitrary old or copied receipt rather than admitting matching project name/raw metadata',async()=>{
  const f=await fixture(),blob=glb(cgJson(f.document,'include-registered'));let previous:WalkthroughPackageCgReceiptV1|undefined;
  const fresh=async(request:WalkthroughPackageCgRequestV1)=>{previous={request,blob};return previous;};
  expect(await prepareWalkthroughProductionPackageV1(args(f.lease,fresh))).toMatchObject({ok:true});
  expect(await prepareWalkthroughProductionPackageV1(args(f.lease,async()=>previous!))).toEqual({ok:false,issue:'cg-receipt-mismatch'});
  expect(await prepareWalkthroughProductionPackageV1(args(f.lease,async request=>({request:{...request},blob})))).toEqual({ok:false,issue:'cg-receipt-mismatch'});
  expect(await prepareWalkthroughProductionPackageV1(args(f.lease,async()=>{throw Error('unsupported authored CG material');}))).toEqual({ok:false,issue:'cg-export-failed'});
 });
 it('does not mistake a direct imported-style child carrying level metadata for another level coordinate root',async()=>{
  const f=await fixture();const source=producer(f.document,j=>{j.nodes[0].children.push(5);j.nodes.push({name:'Imported_style_reference',mesh:0,extras:{levelId:'upper',levelElevation:3.2,selectableType:'fixture'},translation:[1,3.2,2]});});
  expect(await prepareWalkthroughProductionPackageV1(args(f.lease,source))).toMatchObject({ok:true});
 });
 it('rejects malformed CG structure, ordinary metadata, wrong policy, foreign/duplicate rows and missing/misplaced levels',async()=>{
  const f=await fixture();
  for(const change of [
   (j:any)=>delete j.nodes[0].extras.cgExport,
   (j:any)=>{j.nodes[0].extras.cgExport.ceilingPolicy='omit-cutaway';},
   (j:any)=>{j.nodes[0].extras.cgExport.includedCeilingIds=[];},
   (j:any)=>{j.nodes[0].extras.cgExport.registeredCeilingIds=['foreign'];},
   (j:any)=>{j.nodes[0].extras.cgExport.removedPlanningRows.push({zoneId:'foreign',role:'tint'});},
   (j:any)=>{j.nodes[0].extras.cgExport.removedPlanningRows.push({zoneId:'z',role:'tint'});},
   (j:any)=>{j.nodes[0].extras.cgExport.removedPlanningRows=[];},
   (j:any)=>{j.nodes[2].translation=[0,0,0];},
   (j:any)=>{j.nodes[2].extras.levelId='foreign';},
   (j:any)=>{j.nodes[0].children=[1];},
   (j:any)=>{j.nodes[3].extras={cgExport:{version:1}};},
   (j:any)=>{j.nodes[0].translation=[1,0,0];},
   (j:any)=>{j.meshes=[];},
   (j:any)=>{j.nodes[3].children=[0];},
   (j:any)=>{j.buffers[0].uri='https://invalid.example/asset.bin';}
  ])expect(await prepareWalkthroughProductionPackageV1(args(f.lease,producer(f.document,change)))).toEqual({ok:false,issue:'invalid-glb'});
  expect(await prepareWalkthroughProductionPackageV1(args(f.lease,async request=>({request,blob:new Blob([new Uint8Array([0,1,2,3])],{type:'model/gltf-binary'})})))).toEqual({ok:false,issue:'invalid-glb'});
  expect(await prepareWalkthroughProductionPackageV1(args(f.lease,async request=>({request,blob:glb(cgJson(f.document,'include-registered'),'model/gltf+json')})))).toEqual({ok:false,issue:'invalid-glb'});
 });
 it('checks size before reading a model; no partial package',async()=>{
  const f=await fixture(),read=vi.fn(async()=>new ArrayBuffer(1));
  class Oversize extends Blob {override get size(){return MAX_GLB_ASSET_BYTES+1;}override arrayBuffer(){return read();}}
  const result=await prepareWalkthroughProductionPackageV1(args(f.lease,async request=>({request,blob:new Oversize([],{type:'model/gltf-binary'})})));
  expect(result).toEqual({ok:false,issue:'file-size'});expect(read).not.toHaveBeenCalled();
 });
 it('same-ID replacement, record/lease ABA and in-place source mutation during fresh CG await cannot publish',async()=>{
  const f=await fixture(),blob=glb(cgJson(f.document,'include-registered'));
  let current:WalkthroughPackageLeaseV1|null=f.lease,epoch=3,release:(r:WalkthroughPackageCgReceiptV1)=>void=()=>{},started:(request:WalkthroughPackageCgRequestV1)=>void=()=>{};
  const start=new Promise<WalkthroughPackageCgRequestV1>(r=>{started=r;});
  const pending=prepareWalkthroughProductionPackageV1({...args(f.lease,async request=>{started(request);return new Promise(r=>{release=r;});}),getCurrent:()=>current,getReplacementEpoch:()=>epoch});
  const request=await start;current={...f.lease,generation:3,owner:{...f.lease.owner,replacementEpoch:4}};epoch=4;release({request,blob});
  expect(await pending).toEqual({ok:false,issue:'stale-lease'});
  current=f.lease;epoch=3;const changed=await prepareWalkthroughProductionPackageV1({...args(f.lease,async request=>{current={...f.lease,generation:4,record:{...f.record}};return {request,blob};}),getCurrent:()=>current,getReplacementEpoch:()=>epoch});
  expect(changed).toEqual({ok:false,issue:'stale-lease'});
  current=f.lease;const edited=await prepareWalkthroughProductionPackageV1({...args(f.lease,async request=>{f.document.project.depth+=.1;return {request,blob};}),getCurrent:()=>current,getReplacementEpoch:()=>epoch});
  expect(edited).toEqual({ok:false,issue:'source-not-current'});
 });
 it('expires during actual Blob read and rejects in-place editorial mutation before package return',async()=>{
  const f=await fixture();let current:WalkthroughPackageLeaseV1|null=f.lease;
  class LateRead extends Blob {override async arrayBuffer(){const bytes=await super.arrayBuffer();current=null;return bytes;}}
  const bytes=await glb(cgJson(f.document,'include-registered')).arrayBuffer();
  expect(await prepareWalkthroughProductionPackageV1({...args(f.lease,async request=>({request,blob:new LateRead([bytes],{type:'model/gltf-binary'})})),getCurrent:()=>current})).toEqual({ok:false,issue:'stale-lease'});
  current=f.lease;const edited=await prepareWalkthroughProductionPackageV1(args(f.lease,async request=>{f.record.plan.shots[0].title='別の下書き';return {request,blob:new Blob([bytes],{type:'model/gltf-binary'})};}));
  expect(edited).toEqual({ok:false,issue:'source-not-current'});
 });
});
