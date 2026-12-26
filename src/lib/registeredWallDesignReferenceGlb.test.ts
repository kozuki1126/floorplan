import {describe,it,expect,vi,afterEach} from 'vitest';
import * as THREE from 'three';
import {createDefaultProject} from '../data/templates';
import type {TenantContextV1,Point,Opening,MaterialDefinition} from '../types';
import {registeredWallDesignSnapshot,REGISTERED_WALL_DESIGN_REFERENCE,type RegisteredWallDesignSource,type RegisteredWallDesignChoice} from './registeredWallDesignReference';
import {buildRegisteredWallDesignReferenceGlb,type RegisteredWallReferenceGlbInput} from './registeredWallDesignReferenceGlb';
const ev={state:'reference',label:'汎用合成設計・施工承認なし'} as const;
const material:MaterialDefinition={id:'mat-wall-ref',name:'設計色',category:'wall',baseColor:'#ded8c5',opacity:1,roughness:.82,metalness:0,textureScale:1};
const opening=(id:string,offset:number,width:number,height:number,sillHeight:number,kind:Opening['kind']):Opening=>({id,name:id,hostWallId:'wall-main',offset,width,height,sillHeight,kind,handing:'left',operation:kind==='door'?'swing-in':kind==='window'?'fixed':'none',locked:false});
function context():TenantContextV1{
 const vertices=[{id:'a',x:2,y:2},{id:'b',x:10,y:2},{id:'c',x:10,y:8},{id:'d',x:2,y:8}];
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-ref',levelId:'l1',facilityName:'合成施設',unitName:'合成区画',evidence:ev,vertices,
 edges:[{id:'e0',startVertexId:'a',endVertexId:'b',role:'unknown',owner:'tenant',evidence:ev},{id:'e1',startVertexId:'b',endVertexId:'c',role:'unknown',owner:'tenant',evidence:ev},{id:'e2',startVertexId:'c',endVertexId:'d',role:'mall-front',owner:'tenant',evidence:ev},{id:'e3',startVertexId:'d',endVertexId:'a',role:'unknown',owner:'tenant',evidence:ev}],primaryFrontEdgeId:'e2',
 commonAreas:[{id:'common-ref',name:'共用参考',polygon:[{x:2,y:8},{x:10,y:8},{x:10,y:12},{x:2,y:12}],evidence:ev}],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
}
function source():RegisteredWallDesignSource{
 return {project:{...createDefaultProject('retail'),id:'generic-wall-source',frontage:12,depth:12,floorElevation:-.4505,ceilingHeight:3.5,footprint:undefined,shellPolygon:undefined,tenantContext:context()},
 levels:[{id:'l1',name:'参考階',elevation:-.4505,height:3.5,locked:false}],
 walls:[{id:'wall-main',name:'登録壁',levelId:'l1',start:{x:3,y:8},end:{x:7.2,y:8},height:3,thickness:.2,baseOffset:0,phase:'new',materialId:material.id,locked:false}],
 openings:[opening('door-a',1,.9,2.1,0,'door'),opening('win-b',3,1.2,1,1,'window')],materials:[material]};
}
const choose=(s:RegisteredWallDesignSource,openingId?:string):RegisteredWallDesignChoice=>({projectId:s.project.id,tenantId:'tenant-ref',levelId:'l1',edgeId:'e2',commonAreaId:'common-ref',wallId:'wall-main',...(openingId?{selectedOpeningId:openingId}:{}),sourceSnapshot:registeredWallDesignSnapshot(s)});

class TestFileReader {
 result:ArrayBuffer|string|null=null;onloadend:(()=>void)|null=null;
 readAsArrayBuffer(blob:Blob){void blob.arrayBuffer().then(b=>{this.result=b;this.onloadend?.();});}
}
afterEach(()=>vi.unstubAllGlobals());
function variants(){
 const a=source(),w=a.walls[0]!,b={...a,walls:[{...w,start:w.end,end:w.start}],openings:a.openings.map(o=>({...o,offset:4.2-o.offset}))};
 const turn=(p:Point)=>({x:12-p.y,y:p.x}),c=source(),ctx=c.project.tenantContext!;
 ctx.vertices=ctx.vertices.map(v=>({...v,...turn(v)}));ctx.commonAreas=ctx.commonAreas.map(v=>({...v,polygon:v.polygon.map(turn)}));
 c.walls=c.walls.map(w=>({...w,start:turn(w.start),end:turn(w.end)}));
 return [['generic-horizontal',a],['generic-reversed',b],['generic-vertical',c]]as const;
}
const inputs=(s=source(),isCurrent=()=>true,signal?:AbortSignal):RegisteredWallReferenceGlbInput=>({source:s,choice:choose(s),isCurrent,...(signal?{signal}:{})});
const watched=(root:THREE.Object3D|THREE.Object3D[],disposed:{geometry:number;material:number})=>{
 if(Array.isArray(root))throw Error('one root expected');const mesh=root.children[0] as THREE.Mesh;
 mesh.geometry.addEventListener('dispose',()=>{disposed.geometry++;});
 (mesh.material as THREE.Material).addEventListener('dispose',()=>{disposed.material++;});
};
describe('production independent registered wall GLB helper — no normal renderer',()=>{
 it.each(variants())('actual CPU GLTFExporter from pure generic %s source exact',(tag,s)=> (async()=>{
  vi.stubGlobal('FileReader',TestFileReader);const before=JSON.stringify(s),r=await buildRegisteredWallDesignReferenceGlb(inputs(s));if(!r.ok)throw Error(tag+':'+r.reason);
  expect(r.manifest.scope).toBe(REGISTERED_WALL_DESIGN_REFERENCE);expect(r.manifest.expectedTriangles).toBe(120);expect(r.manifest.volumeTicks3).toBe('1902000000000');expect(r.manifest.upperShell).toBe('not-in-reference-scope');expect(r.blob.type).toBe('model/gltf-binary');expect(r.sourceSnapshotSha).toMatch(/^[0-9a-f]{64}$/);
  const raw=await r.blob.arrayBuffer(),v=new DataView(raw);expect(v.getUint32(0,true)).toBe(0x46546c67);expect(v.getUint32(8,true)).toBe(raw.byteLength);
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,v.getUint32(12,true))));expect(json.nodes).toHaveLength(2);expect(json.meshes).toHaveLength(1);expect(json.nodes[0].extras.sourceSnapshotSha).toBe(r.sourceSnapshotSha);expect(JSON.stringify(s)).toBe(before);
 })());
 it('invalid source/no current/aborted before allocation never constructs exporter',async()=>{
  const factory=vi.fn(()=>({parseAsync:async()=>new ArrayBuffer(1)}));
  const bad=source();bad.walls=[{...bad.walls[0]!,thickness:.2001}];expect(await buildRegisteredWallDesignReferenceGlb(inputs(bad),factory)).toMatchObject({ok:false});
  expect(await buildRegisteredWallDesignReferenceGlb(inputs(source(),()=>false),factory)).toEqual({ok:false,reason:'source-stale-or-aborted'});
  const ctrl=new AbortController();ctrl.abort();expect(await buildRegisteredWallDesignReferenceGlb(inputs(source(),()=>true,ctrl.signal),factory)).toEqual({ok:false,reason:'source-stale-or-aborted'});expect(factory).not.toHaveBeenCalled();
 });
 it('abort during actual exporter wait discards bytes after settling and disposes once',async()=>{
  const disposed={geometry:0,material:0},ctrl=new AbortController();
  let start!:()=>void;const started=new Promise<void>(r=>{start=r;});let finish!:(b:ArrayBuffer)=>void;const pending=new Promise<ArrayBuffer>(r=>{finish=r;});
  const result=buildRegisteredWallDesignReferenceGlb(inputs(source(),()=>true,ctrl.signal),()=>({parseAsync:async root=>{watched(root,disposed);start();return pending;}}));
  await started;ctrl.abort();expect(disposed).toEqual({geometry:0,material:0});finish(new ArrayBuffer(4));expect(await result).toEqual({ok:false,reason:'source-stale-or-aborted'});expect(disposed).toEqual({geometry:1,material:1});
 });
 it('source changed during exporter wait, even if current callback erroneously says true, discards and disposes',async()=>{
  const disposed={geometry:0,material:0},s=source();let start!:()=>void;const started=new Promise<void>(r=>{start=r;});let finish!:(b:ArrayBuffer)=>void;const pending=new Promise<ArrayBuffer>(r=>{finish=r;});
  const result=buildRegisteredWallDesignReferenceGlb(inputs(s),()=>({parseAsync:async root=>{watched(root,disposed);start();return pending;}}));
  await started;s.walls=[{...s.walls[0]!,thickness:.22}];finish(new ArrayBuffer(4));expect(await result).toEqual({ok:false,reason:'source-stale-or-aborted'});expect(disposed).toEqual({geometry:1,material:1});
 });
 it('bad GLB / exporter exception are HOLD and owned resources disposed exactly once',async()=>{
  for(const fail of [false,true]){
   const disposed={geometry:0,material:0};const r=await buildRegisteredWallDesignReferenceGlb(inputs(),()=>({parseAsync:async root=>{watched(root,disposed);if(fail)throw Error('injected proof');return new ArrayBuffer(4);}}));
   expect(r).toEqual({ok:false,reason:fail?'reference-export-error':'reference-glb-invalid'});expect(disposed).toEqual({geometry:1,material:1});
  }
 });
});
