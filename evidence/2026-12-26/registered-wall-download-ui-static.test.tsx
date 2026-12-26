import {renderToStaticMarkup} from 'react-dom/server';
import {describe,it,expect,vi} from 'vitest';
import {createDefaultProject} from '../data/templates';
import type {TenantContextV1,Opening,MaterialDefinition} from '../types';
import type {RegisteredWallDesignSource} from '../lib/registeredWallDesignReference';
import type {RegisteredWallReferenceGlbInput} from '../lib/registeredWallDesignReferenceGlb';
import {RegisteredWallDesignReferenceDownload,registeredWallReferenceOptions,prepareRegisteredWallReferenceDownload,resetRegisteredWallReferenceDraft,saveRegisteredWallReference,type RegisteredWallReferenceDownloadProps} from './RegisteredWallDesignReferenceDownload';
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

const props=():RegisteredWallReferenceDownloadProps=>({source:source(),activeLevelId:'l1',wallId:'wall-main',disabled:false,modeToken:'editing'});
const correct={edgeId:'e2',commonAreaId:'common-ref'};
function reviewed(p=props()){const r=prepareRegisteredWallReferenceDownload(p,correct);if(!r.ok)throw Error(r.reason);return r;}
function blob(){return new Blob([new Uint8Array([1,2,3])],{type:'model/gltf-binary'});}
describe('compact separate selected wall GLB reference action',()=>{
 it('closed default, no auto source/technical text wall, no save or selects until explicit expand',()=>{
  const p=props(),before=JSON.stringify(p),h=renderToStaticMarkup(<RegisteredWallDesignReferenceDownload {...p}/>);
  expect(h).toContain('data-role="registered-wall-design-reference-disclosure"');expect(h).toContain('登録壁3D（参考）');expect(h).toContain('通常外観とは別');expect(h).toContain('min-height:44px');expect(h).not.toContain('<select');expect(h).not.toContain('設計寸法GLB保存');expect(h).not.toContain('上部外皮・通常ファサード');expect(JSON.stringify(p)).toBe(before);
 });
 it('options reference only; edge and common explicit; exact design dimensions without default fallback',()=>{
  const p=props(),o=registeredWallReferenceOptions(p);if(!o.ok)throw Error(o.reason);
  expect(o.edges.map(x=>x.id)).toEqual(['e2']);expect(o.common.map(x=>x.id)).toEqual(['common-ref']);
  for(const d of [{edgeId:'',commonAreaId:''},{edgeId:'e2',commonAreaId:''},{edgeId:'missing',commonAreaId:'common-ref'},{edgeId:'e2',commonAreaId:'missing'}])expect(prepareRegisteredWallReferenceDownload(p,d)).toEqual({ok:false,reason:'explicit-choice'});
  const r=reviewed(p);expect(r.manifest).toMatchObject({lengthTicks:42000,thicknessTicks:2000,heightTicks:30000,expectedTriangles:120,volumeTicks3:'1902000000000',upperShell:'not-in-reference-scope',normalFacadeUnchanged:true});
  expect(r.manifest.apertures.map(x=>x.id)).toEqual(['door-a','win-b']);
 });
 it('only explicit current reviewed source invokes independent builder and save once, exact filename/scope, no change',async()=>{
  const p=props(),r=reviewed(p),before=JSON.stringify(p),b=blob(),builder=vi.fn(async(input:RegisteredWallReferenceGlbInput)=>{expect(input.choice).toEqual(r.choice);expect(input.isCurrent()).toBe(true);return {ok:true as const,blob:b,sourceSnapshotSha:'test-only',manifest:r.manifest};}),save=vi.fn();
  expect(await saveRegisteredWallReference(p,correct,r,()=>true,new AbortController().signal,builder,save)).toEqual({ok:true});
  expect(builder).toHaveBeenCalledTimes(1);expect(save).toHaveBeenCalledOnce();expect(save).toHaveBeenCalledWith(b,'registered-wall_wall-main_l1_design-reference.glb');expect(JSON.stringify(p)).toBe(before);
 });
 it('read-only viewing/lock may reference; absent tenant/unknown owner/unsupported interior/pending/foreign current level HOLD',()=>{
  const locked=props();locked.source.walls=[{...locked.source.walls[0]!,locked:true}];locked.modeToken='viewing';expect(prepareRegisteredWallReferenceDownload(locked,correct).ok).toBe(true);
  const noTenant=props();delete noTenant.source.project.tenantContext;expect(prepareRegisteredWallReferenceDownload(noTenant,correct).ok).toBe(false);
  const unknown=props();unknown.source.project.tenantContext!.edges[2]!.owner='unknown';expect(prepareRegisteredWallReferenceDownload(unknown,correct).ok).toBe(false);
  const interior=props();interior.source.walls=interior.source.walls.map(w=>({...w,start:{x:3,y:7},end:{x:7.2,y:7}}));expect(prepareRegisteredWallReferenceDownload(interior,correct)).toEqual({ok:false,reason:'wall-edge-contact'});
  expect(prepareRegisteredWallReferenceDownload({...props(),disabled:true},correct)).toEqual({ok:false,reason:'source-busy'});
  expect(prepareRegisteredWallReferenceDownload({...props(),activeLevelId:'other'},correct).ok).toBe(false);
 });
 it('reviewed snapshot mismatch/abort/current false prevents even builder invocation',async()=>{
  const p=props(),r=reviewed(p),builder=vi.fn(async()=>({ok:true as const,blob:blob(),sourceSnapshotSha:'test-only',manifest:r.manifest})),save=vi.fn();
  p.source.walls=[{...p.source.walls[0]!,thickness:.22}];
  expect(await saveRegisteredWallReference(p,correct,r,()=>true,new AbortController().signal,builder,save)).toEqual({ok:false,reason:'source-stale-or-aborted'});
  const c=new AbortController();c.abort();
  expect(await saveRegisteredWallReference(props(),correct,r,()=>true,c.signal,builder,save)).toEqual({ok:false,reason:'source-stale-or-aborted'});
  expect(await saveRegisteredWallReference(props(),correct,r,()=>false,new AbortController().signal,builder,save)).toEqual({ok:false,reason:'source-stale-or-aborted'});
  expect(builder).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();
 });
 it('async target/source stale or incorrect helper output never downloads',async()=>{
  const p=props(),r=reviewed(p),save=vi.fn();let active=true,start!:()=>void,finish!:()=>void;
  const started=new Promise<void>(resolve=>{start=resolve;}),pending=new Promise<void>(resolve=>{finish=resolve;});
  const builder=vi.fn(async()=>{start();await pending;return {ok:true as const,blob:blob(),sourceSnapshotSha:'test-only',manifest:r.manifest};});
  const task=saveRegisteredWallReference(p,correct,r,()=>active,new AbortController().signal,builder,save);
  await started;active=false;finish();expect(await task).toEqual({ok:false,reason:'source-stale-or-aborted'});expect(save).not.toHaveBeenCalled();
  const p2=props(), r2=reviewed(p2);
  const bad=async()=>{p2.source.walls=[{...p2.source.walls[0]!,thickness:.24}];return {ok:true as const,blob:blob(),sourceSnapshotSha:'test-only',manifest:r2.manifest};};
  expect(await saveRegisteredWallReference(p2,correct,r2,()=>true,new AbortController().signal,bad,save)).toEqual({ok:false,reason:'source-recheck'});
  const invalidBlob=async()=>({ok:true as const,blob:new Blob(['bad'],{type:'text/plain'}),sourceSnapshotSha:'test-only',manifest:r.manifest});
  expect(await saveRegisteredWallReference(props(),correct,r,()=>true,new AbortController().signal,invalidBlob,save)).toEqual({ok:false,reason:'source-recheck'});expect(save).not.toHaveBeenCalled();
 });
 it('scope A→B→A synchronously discards prior source choices, flags and feedback',()=>{
  const a={scope:'A',revision:0,edgeId:'e2',commonAreaId:'common-ref',busy:true,feedback:'old'};
  expect(resetRegisteredWallReferenceDraft(a,'A')).toBe(a);
  const b=resetRegisteredWallReferenceDraft(a,'B');expect(b).toEqual({scope:'B',revision:1,edgeId:'',commonAreaId:'',busy:false,feedback:''});
  expect(resetRegisteredWallReferenceDraft(b,'A')).toEqual({scope:'A',revision:2,edgeId:'',commonAreaId:'',busy:false,feedback:''});
 });
});
