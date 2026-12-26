import {describe,it,expect} from 'vitest';
import {createDefaultProject} from '../data/templates';
import type {TenantContextV1,Point,Opening,Wall,MaterialDefinition} from '../types';
import {planRegisteredWallDesignReference,registeredWallDesignSnapshot,REGISTERED_WALL_DESIGN_REFERENCE,type RegisteredWallDesignSource,type RegisteredWallDesignChoice} from './registeredWallDesignReference';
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
function ready(s=source(),choice=choose(s)){const r=planRegisteredWallDesignReference(s,choice);if(!r.ok)throw Error(r.reason);return r.manifest;}
const changeWall=(s:RegisteredWallDesignSource,p:Partial<Wall>)=>({...s,walls:s.walls.map(w=>w.id==='wall-main'?{...w,...p}:w)});
const changeOpening=(s:RegisteredWallDesignSource,id:string,p:Partial<Opening>)=>({...s,openings:s.openings.map(o=>o.id===id?{...o,...p}:o)});
const hit=(m:ReturnType<typeof ready>,s:number,f:number,n:number)=>Math.abs(n)<m.thicknessTicks/2&&m.cells.some(c=>s>c.rect[0]&&s<c.rect[1]&&f>c.rect[2]&&f<c.rect[3]);
function worldSet(m:ReturnType<typeof ready>){return m.faces.map(f=>f.worldVerticesM.map(v=>v.map(x=>Math.round(x*10000)).join(',')).sort().join('|')).sort();}
function checkWinding(m:ReturnType<typeof ready>){
 const [tx,ty]=m.sourceFrame.tangent,[nx,ny]=m.sourceFrame.outwardNormal,[x0,y0]=m.sourceFrame.startTicks;
 for(const f of m.faces){
  const [a,b,c]=f.worldVerticesM;if(!a||!b||!c)throw Error('face');
  const u=b.map((v,i)=>v-a[i]!),v=c.map((v,i)=>v-a[i]!);
  const n=[u[1]!*v[2]!-u[2]!*v[1]!,u[2]!*v[0]!-u[0]!*v[2]!,u[0]!*v[1]!-u[1]!*v[0]!],len=Math.hypot(...n);expect(len).toBeGreaterThan(0);
  const center=f.worldVerticesM[0]!.map((_,j)=>f.worldVerticesM.reduce((sum,w)=>sum+w[j]!,0)/4);
  const probe=(sign:number)=>{const p=center.map((x,j)=>x+sign*n[j]!/len*.000025),dx=p[0]!*10000-x0!,dy=p[2]!*10000-y0!;return hit(m,dx*tx!+dy*ty!,p[1]!*10000-m.datumTicks,dx*nx!+dy*ny!)};
  expect(probe(-1)).toBe(true);expect(probe(1)).toBe(false);
 }
}
describe('general selected registered wall source-only design dimension reference',()=>{
 it('arbitrary mall tenant inside larger footprint, door and raised window, exact 0.1mm source and independent negative rays',()=>{
  const s=source(),before=JSON.stringify(s),m=ready(s,choose(s,'win-b'));
  expect(m).toMatchObject({scope:REGISTERED_WALL_DESIGN_REFERENCE,referenceOnly:true,normalFacadeUnchanged:true,upperShell:'not-in-reference-scope',datumTicks:-4505,lengthTicks:42000,thicknessTicks:2000,heightTicks:30000,areaTicks2:'951000000',volumeTicks3:'1902000000000',expectedRoleDraws:1,sourceIdentity:{owner:'tenant',selectedOpeningId:'win-b'}});
  expect(m.apertures.map(o=>[o.id,o.rect])).toEqual([['door-a',[5500,14500,0,21000]],['win-b',[24000,36000,10000,20000]]]);
  for(const n of [-999,0,999]){expect(hit(m,10000,10000,n)).toBe(false);expect(hit(m,30000,15000,n)).toBe(false);expect(hit(m,30000,5000,n)).toBe(true);expect(hit(m,30000,25000,n)).toBe(true);}
  expect(hit(m,15000,10000,1001)).toBe(false);expect(m.expectedTriangles).toBe(m.faces.length*2);
  expect(worldSet(m)).toHaveLength(new Set(worldSet(m)).size);checkWinding(m);
  expect(JSON.stringify(s)).toBe(before);expect(ready(s,choose(s,'win-b'))).toEqual(m);
 });
 it('rotated axis and reversed source endpoints with fresh request preserve dimensions and world quads',()=>{
  const s=source(),m=ready(s),w=s.walls[0]!;
  const reversed=changeWall(s,{start:w.end,end:w.start});reversed.openings=s.openings.map(o=>({...o,offset:4.2-o.offset}));
  const r=ready(reversed);expect(r.volumeTicks3).toBe(m.volumeTicks3);expect(worldSet(r)).toEqual(worldSet(m));checkWinding(r);
  const turn=(p:Point)=>({x:12-p.y,y:p.x}),a=source(),ctx=a.project.tenantContext!;
  ctx.vertices=ctx.vertices.map(v=>({...v,...turn(v)}));ctx.commonAreas=ctx.commonAreas.map(c=>({...c,polygon:c.polygon.map(turn)}));
  a.walls=a.walls.map(w=>({...w,start:turn(w.start),end:turn(w.end)}));
  const rotated=ready(a);expect(rotated.volumeTicks3).toBe(m.volumeTicks3);expect(rotated.sourceFrame.tangent).toEqual([0,1]);checkWinding(rotated);
  const shared=source();shared.project.tenantContext!.edges[2]!.owner='shared';expect(ready(shared).sourceIdentity.owner).toBe('shared');
 });
 it.each([[.12,'220800000000'],[.3,'552000000000']]as const)('M11 dimensional regression values with arbitrary synthetic identity %s',(t,v)=>{
  const s=changeWall(source(),{start:{x:4.2,y:8},end:{x:6.2,y:8},height:2.6,thickness:t});s.openings=[opening('pass-a',1,1.6,2.1,0,'passage')];
  s.levels=[{...s.levels[0]!,elevation:1.2345}];const m=ready(s);expect(m).toMatchObject({lengthTicks:20000,heightTicks:26000,thicknessTicks:t*10000,datumTicks:12345,volumeTicks3:v});checkWinding(m);
 });
 it('one 0.1mm source move exact and one tick pier difference versus touch',()=>{
  const s=source(),m=ready(changeWall(s,{end:{x:7.2001,y:8}}));expect(m.lengthTicks).toBe(42001);
  const touch=changeOpening(s,'win-b',{offset:2.05});expect(planRegisteredWallDesignReference(touch,choose(touch))).toEqual({ok:false,reason:'opening-station-touch-overlap'});
  const free=changeOpening(s,'win-b',{offset:2.0501});expect(ready(free).apertures[1]!.rect[0]-ready(free).apertures[0]!.rect[1]).toBe(1);
 });
 it('explicit source/no auto fallback and unknown edge owner/material/source HOLD',()=>{
  const s=source();expect(planRegisteredWallDesignReference(s,null)).toEqual({ok:false,reason:'selection-required'});
  expect(planRegisteredWallDesignReference(changeWall(s,{thickness:.22}),choose(s))).toEqual({ok:false,reason:'source-stale'});
  expect(planRegisteredWallDesignReference(s,{...choose(s),edgeId:'missing'})).toMatchObject({ok:false});
  expect(planRegisteredWallDesignReference(s,{...choose(s),selectedOpeningId:'missing'})).toMatchObject({ok:false});
  for(const owner of ['unknown','landlord']as const){const a=source();a.project.tenantContext!.edges[2]!.owner=owner;expect(planRegisteredWallDesignReference(a,choose(a))).toMatchObject({ok:false});}
  const noContext=source();delete noContext.project.tenantContext;expect(planRegisteredWallDesignReference(noContext,choose(noContext))).toMatchObject({ok:false});
  const noCommon=source();noCommon.project.tenantContext!.commonAreas[0]!.evidence={state:'unknown'};expect(planRegisteredWallDesignReference(noCommon,choose(noCommon))).toMatchObject({ok:false});
  const noMat=source();noMat.materials=[];expect(planRegisteredWallDesignReference(noMat,choose(noMat))).toMatchObject({ok:false});
 });
 it('unsupported axis/base/phase/half-grid/corner/level HOLD',()=>{
  for(const patch of [{thickness:.2001},{height:3.6},{baseOffset:.0001},{phase:'demolish' as const},{levelId:'l2'},{start:{x:3,y:7.9999}},{start:{x:2,y:8}},{end:{x:7.20005,y:8}},{start:{x:3,y:7},end:{x:7.2,y:7}}]){
   const a=changeWall(source(),patch);expect(planRegisteredWallDesignReference(a,choose(a))).toMatchObject({ok:false});
  }
  const duplicate=source();duplicate.walls=[...duplicate.walls,duplicate.walls[0]!];expect(planRegisteredWallDesignReference(duplicate,choose(duplicate))).toEqual({ok:false,reason:'duplicate-source'});
 });
 it('unknown/malformed/duplicate opening and invalid rectangles HOLD',()=>{
  for(const patch of [{width:1.2001},{width:0},{height:3},{sillHeight:-.1},{offset:.6},{offset:3.6},{hostWallId:'missing'}]){
   const a=changeOpening(source(),'win-b',patch);expect(planRegisteredWallDesignReference(a,choose(a))).toMatchObject({ok:false});
  }
  const duplicate=source();duplicate.openings=[...duplicate.openings,duplicate.openings[0]!];expect(planRegisteredWallDesignReference(duplicate,choose(duplicate))).toEqual({ok:false,reason:'duplicate-source'});
  const a=source();a.openings=[];expect(planRegisteredWallDesignReference(a,choose(a))).toMatchObject({ok:false});
 });
 it('adjacent wall and landlord fixed contact HOLD; 0.1mm positive gap remains separate',()=>{
  const s=source(),w=s.walls[0]!,touch={...w,id:'next',start:{x:7.2,y:8},end:{x:9,y:8}};
  const bad={...s,walls:[w,touch]};expect(planRegisteredWallDesignReference(bad,choose(bad))).toEqual({ok:false,reason:'other-wall-contact'});
  const free={...s,walls:[w,{...touch,start:{x:7.2001,y:8}}]};expect(ready(free).lengthTicks).toBe(42000);
  const fixed=source();fixed.project.tenantContext!.fixedReferences=[{id:'column',name:'既存柱',kind:'column',owner:'landlord',polygon:[{x:4,y:7.7},{x:4.2,y:7.7},{x:4.2,y:7.9},{x:4,y:7.9}],bottomFlM:null,topFlM:null,evidence:{state:'unknown'}}];expect(planRegisteredWallDesignReference(fixed,choose(fixed))).toMatchObject({ok:false});
 });
});
