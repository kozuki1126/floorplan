import {describe,it,expect} from 'vitest';
import {createDefaultProject} from '../data/templates';
import type {TenantContextV1,TenantFrontageLayoutV1,TenantFrontageElementV1,MaterialDefinition,Wall} from '../types';
import {admitNormalFacadeOwnerIntent,normalFacadeOwnerSourceSnapshot,normalFacadeOwnerRosterSnapshot,NORMAL_FACADE_OWNER_INTENT,type NormalFacadeOwnerSource,type NormalFacadeOwnerIntent,type OwnerRoleReviewSource,type OwnerRoleDecision,type OwnerRoleRow} from './normalFacadeOwnerIntent';
const ev={state:'reference',label:'合成ソース・施工未認証'} as const;
const rect=(s:number,e:number,b:number,t:number)=>({startStationMm:s,endStationMm:e,bottomFlMm:b,topFlMm:t});
const panel=(id:string,r:ReturnType<typeof rect>,panelKind:'opaque'|'glass'='opaque'):TenantFrontageElementV1=>({id,kind:'panel',panelKind,rect:r,evidence:ev});
function source(t=.12):NormalFacadeOwnerSource{
 const ctx:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-ref',levelId:'l2',facilityName:'新合成所有試験',unitName:'source-only',evidence:ev,
 vertices:[{id:'a',x:0,y:0},{id:'b',x:8,y:0},{id:'c',x:8,y:12},{id:'d',x:0,y:12}],edges:[{id:'e0',startVertexId:'a',endVertexId:'b',role:'unknown',owner:'tenant',evidence:ev},{id:'e1',startVertexId:'b',endVertexId:'c',role:'unknown',owner:'tenant',evidence:ev},{id:'e2',startVertexId:'c',endVertexId:'d',role:'mall-front',owner:'tenant',evidence:ev},{id:'e3',startVertexId:'d',endVertexId:'a',role:'unknown',owner:'tenant',evidence:ev}],primaryFrontEdgeId:'e2',
 commonAreas:[{id:'common-ref',name:'共用部参考',polygon:[{x:0,y:12},{x:8,y:12},{x:8,y:16},{x:0,y:16}],evidence:ev}],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
 const layout:TenantFrontageLayoutV1={id:'layout-ref',schemaVersion:1,coordinateUnit:'mm',tenantId:ctx.id,levelId:'l2',edgeId:'e2',evidence:ev,heightMm:2600,elements:[
 panel('left-outside',rect(0,1800,0,2600),'glass'),panel('left',rect(1800,2000,0,2600)),
 {id:'entry',kind:'entrance',rect:rect(2000,3600,0,2100),evidence:ev},panel('lintel',rect(2000,3600,2100,2600)),panel('right-long',rect(3600,8000,0,2600))]};
 const wall:Wall={id:'wall-ref',name:'登録壁・新合成',levelId:'l2',start:{x:4.2,y:12},end:{x:6.2,y:12},height:2.6,thickness:t,baseOffset:0,phase:'new',materialId:'mat-wall',locked:false};
 const mat:MaterialDefinition={id:'mat-wall',name:'白',category:'wall',baseColor:'#eee9dd',opacity:1,roughness:.86,metalness:0,textureScale:1};
 return {project:{...createDefaultProject('retail'),id:'owner-intent-new-synthetic',frontage:8,depth:12,ceilingHeight:3.5,floorElevation:1.2345,shellPolygon:undefined,footprint:{schemaVersion:4,coordinateUnit:'m',base:{id:'fs-ref',regions:[{id:'region-ref',outer:{id:'ring-ref',points:ctx.vertices.map(v=>({x:v.x,y:v.y}))},holes:[]}]},levelOverrides:[]},tenantContext:ctx,tenantFrontageLayouts:[layout]},levels:[{id:'l2',name:'参考',height:3.5,elevation:1.2345,locked:false}],walls:[wall],openings:[{id:'pass-ref',name:'開口',kind:'passage',hostWallId:wall.id,offset:1,width:1.6,height:2.1,sillHeight:0,operation:'none',handing:'left',locked:false}],materials:[mat],fixtures:[],obstacles:[],ceilings:[],zones:[]};
}
function intent(s:NormalFacadeOwnerSource):NormalFacadeOwnerIntent{
 return {schemaVersion:1,scope:NORMAL_FACADE_OWNER_INTENT,sourceSnapshot:normalFacadeOwnerSourceSnapshot(s),identity:{projectId:s.project.id,levelId:'l2',tenantId:'tenant-ref',leaseEdgeId:'e2',commonAreaId:'common-ref',footprintSetId:'fs-ref',regionId:'region-ref',ringId:'ring-ref',boundaryStart:{x:8,y:12},boundaryEnd:{x:0,y:12},wallId:'wall-ref',openingId:'pass-ref',layoutId:'layout-ref',entranceId:'entry',opaqueElementIds:['left','lintel','right-long']},mode:'registered-wall-priority-in-owned-station-fl',upperPolicy:'retain-original-generated-domain',evidence:ev,roleReview:{state:'pending'}};
}
const solid=(id:string,rect:OwnerRoleRow['rect']):OwnerRoleRow=>({id,kind:'shell-solid',rect});
function roster(s:NormalFacadeOwnerSource,i=intent(s)):OwnerRoleReviewSource{
 return {scope:'synthetic-source-roster-review-only',sourceSnapshot:normalFacadeOwnerSourceSnapshot(s),identity:i.identity,generatedHeightTicks:35000,generatedThicknessTicks:1600,rows:[
 solid('lower-left',[0,20000,0,21000]),{id:'negative',kind:'opening-void',rect:[20000,36000,0,21000],sourceOpeningId:'pass-ref'},solid('lower-right',[36000,80000,0,21000]),solid('lintel-strip',[0,80000,21000,26000]),
 solid('upper-low',[0,80000,26000,28000]),solid('upper-left',[0,24000,28000,30000]),{id:'upper-cut',kind:'documented-upper-void',rect:[24000,28000,28000,30000]},solid('upper-right',[28000,80000,28000,30000]),solid('upper-high',[0,80000,30000,35000])]};
}
function decisions():OwnerRoleDecision[]{
 return [{id:'lower-left',action:'split-retain-outside',retainedRects:[[0,18000,0,21000]]},{id:'negative',action:'retain-opening-void',retainedRects:[[20000,36000,0,21000]]},{id:'lower-right',action:'split-retain-outside',retainedRects:[[38000,80000,0,21000]]},{id:'lintel-strip',action:'split-retain-outside',retainedRects:[[0,18000,21000,26000],[38000,80000,21000,26000]]},{id:'upper-low',action:'retain',retainedRects:[[0,80000,26000,28000]]},{id:'upper-left',action:'retain',retainedRects:[[0,24000,28000,30000]]},{id:'upper-cut',action:'retain-upper-void',retainedRects:[[24000,28000,28000,30000]]},{id:'upper-right',action:'retain',retainedRects:[[28000,80000,28000,30000]]},{id:'upper-high',action:'retain',retainedRects:[[0,80000,30000,35000]]}];
}
const verified=(i:NormalFacadeOwnerIntent,r:OwnerRoleReviewSource,d=decisions()):NormalFacadeOwnerIntent=>({...i,roleReview:{state:'verified-synthetic-review',rosterSnapshot:normalFacadeOwnerRosterSnapshot(r),decisions:d}});
describe('normal facade explicit design intent, no normal admission',()=>{
 it.each([[.12,'220800000000'],[.3,'552000000000']]as const)('exact source layout/passive wall t%s, pending role remains not admitted',(t,volume)=>{
  const s=source(t),i=intent(s),before=JSON.stringify({s,i}),r=admitNormalFacadeOwnerIntent(s,i);
  expect(r).toMatchObject({ok:true,state:'source-intent-valid-role-pending',geometryAdmission:false,manifest:{normalFacadeUnchanged:true,sourceIntentOnly:true,neverNormalAdmission:true,owned:[18000,38000,0,26000],aperture:[20000,36000,0,21000],bodyVolumeTicks3:volume}});
  if(!r.ok)throw Error(r.reason);
  const right=r.manifest.linkedOpaque.find(x=>x.id==='right-long')!;expect(right.rect).toEqual([36000,80000,0,26000]);expect(right.ownedPieces.every(p=>p[1]===38000)).toBe(true);expect(JSON.stringify({s,i})).toBe(before);
  expect(admitNormalFacadeOwnerIntent(s,null)).toEqual({ok:false,reason:'explicit-intent-required'});
 });
 it('explicit synthetic role decisions exact, upper/adjacent retained and never geometry admission',()=>{
  const s=source(),i=intent(s),r=roster(s,i),v=verified(i,r),before=JSON.stringify({s,r,v});const out=admitNormalFacadeOwnerIntent(s,v,r);
  expect(out).toMatchObject({ok:true,state:'verified-synthetic-role-review-only',geometryAdmission:false,manifest:{roleDecisions:decisions(),generatedHeightTicks:35000,generatedThicknessTicks:1600,neverNormalAdmission:true}});
  expect(JSON.stringify({s,r,v})).toBe(before);expect(admitNormalFacadeOwnerIntent(s,v,r)).toEqual(out);
 });
 it('stale dependency, wrong boundary/lease/source/entry/layout/opaque IDs HOLD',()=>{
  const s=source(),i=intent(s);
  const changed={...s,walls:[{...s.walls[0]!,thickness:.3}]};expect(admitNormalFacadeOwnerIntent(changed,i)).toEqual({ok:false,reason:'source-stale'});
  for(const patch of [{wallId:'alien'},{openingId:'alien'},{layoutId:'alien'},{entranceId:'alien'},{regionId:'alien'},{leaseEdgeId:'e0'},{opaqueElementIds:['left','lintel']},{opaqueElementIds:['left','left','right-long']},{boundaryStart:{x:0,y:12},boundaryEnd:{x:8,y:12}}]){
   expect(admitNormalFacadeOwnerIntent(s,{...i,identity:{...i.identity,...patch}})).toMatchObject({ok:false});
  }
  const inner=source();inner.project.footprint!.base.regions[0]!.outer.points=[{x:0,y:0},{x:8,y:0},{x:8,y:16},{x:0,y:16}];expect(admitNormalFacadeOwnerIntent(inner,intent(inner))).toMatchObject({ok:false});
  const standalone=source();delete standalone.project.tenantContext;expect(admitNormalFacadeOwnerIntent(standalone,intent(standalone))).toMatchObject({ok:false});
 });
 it('unknown source, missing coverage, glass/closed shutter, altered opening HOLD',()=>{
  for(const mode of ['gap','glass','unknown','shutter','door','owner']as const){
   const s=source(),l=s.project.tenantFrontageLayouts![0]!;
   if(mode==='gap')l.elements=l.elements.filter(e=>e.id!=='lintel');
   if(mode==='glass')l.elements=l.elements.map(e=>e.id==='left'?panel('left',rect(1800,2000,0,2600),'glass'):e);
   if(mode==='unknown')l.elements.push({id:'unknown',kind:'unknown',rect:null,evidence:{state:'unknown'}});
   if(mode==='shutter')l.elements.push({id:'shutter',kind:'security-shutter',pose:'closed-reference',entranceId:'entry',rect:rect(2000,3600,0,2100),evidence:ev});
   if(mode==='door')s.openings=s.openings.map(o=>({...o,kind:'door',operation:'swing-in'}));
   if(mode==='owner')s.project.tenantContext!.edges[2]!.owner='unknown';
   expect(admitNormalFacadeOwnerIntent(s,intent(s))).toMatchObject({ok:false});
  }
 });
 it('changed/missing roster or wrong decisions including upper/adjacent deletion HOLD',()=>{
  const s=source(),i=intent(s),r=roster(s,i),v=verified(i,r);
  expect(admitNormalFacadeOwnerIntent(s,v)).toEqual({ok:false,reason:'role-review-stale'});
  expect(admitNormalFacadeOwnerIntent(s,v,{...r,generatedHeightTicks:34999})).toEqual({ok:false,reason:'role-review-stale'});
  for(const d of [decisions().slice(1),[...decisions(),decisions()[0]!],decisions().map(x=>x.id==='upper-high'?{...x,action:'replace-owned' as const,retainedRects:[]}:x),decisions().map(x=>x.id==='lower-left'?{...x,retainedRects:[[0,18001,0,21000] as const]}:x)]){
   expect(admitNormalFacadeOwnerIntent(s,verified(i,r,d),r)).toMatchObject({ok:false});
  }
 });
 it('duplicate, positive overlap, unclassified generated canopy/trim, mismapped aperture, upper intrusion HOLD',()=>{
  const s=source(),i=intent(s),r=roster(s,i);
  const alternatives:OwnerRoleRow[][]=[
   [...r.rows,r.rows[0]!],r.rows.slice(1),[...r.rows,solid('overlap',[0,1,0,1])],
   [...r.rows,{id:'canopy',kind:'facade-job',sourceRole:'canopy-top',rect:[1500,78500,24050,24500]}],
   [...r.rows,{id:'trim',kind:'facade-job',sourceRole:'frame-jamb',rect:[19000,21000,0,23000]}],
   r.rows.map(x=>x.id==='negative'?{...x,sourceOpeningId:'unknown'}:x),
   r.rows.map(x=>x.id==='negative'?solid('negative',x.rect):x),
   r.rows.map(x=>x.id==='upper-cut'?{...x,rect:[24000,28000,25999,30000]}:x)
  ];
  for(const rows of alternatives){const changed={...r,rows};expect(admitNormalFacadeOwnerIntent(s,verified(i,changed),changed)).toMatchObject({ok:false});}
 });
 it('reversed wall direction still exact; 0.1mm changed station with stale intent HOLD',()=>{
  const s=source(),w=s.walls[0]!,rev={...s,walls:[{...w,start:w.end,end:w.start}]};
  expect(admitNormalFacadeOwnerIntent(rev,intent(rev))).toMatchObject({ok:true,manifest:{owned:[18000,38000,0,26000],aperture:[20000,36000,0,21000]}});
  const changed={...s,walls:[{...w,start:{x:4.2001,y:12}}]};expect(admitNormalFacadeOwnerIntent(changed,intent(s))).toEqual({ok:false,reason:'source-stale'});
 });
});
