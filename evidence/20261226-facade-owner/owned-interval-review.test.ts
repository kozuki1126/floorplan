import {describe,it,expect} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {DEFAULT_FACADE_SPECIFICATION} from './facadeSettings';
import {deriveExteriorShellOwnership} from './exteriorShellOwnership';
import {deriveFacadeDesign,facadeStoreyRoleForLevel} from './facadeDesign';
import {deriveFacadeAssembly,facadeOpeningIntervalsFromPlans,type FacadeAssembly,type FacadeAssemblyElement} from './facadeAssembly';
import {facadeOwnedAssemblySnapshot,reviewSyntheticOpaqueOwnedFacade,reviewActualOwnedFacadeAllocator} from './ownedFacadeIntervalReview';
import type {TenantContextV1,TenantFrontageLayoutV1,TenantFrontageElementV1,MaterialDefinition,Wall} from '../types';
import {normalFacadeOwnerSourceSnapshot,NORMAL_FACADE_OWNER_INTENT,type NormalFacadeOwnerSource,type NormalFacadeOwnerIntent} from './normalFacadeOwnerIntent';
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

const opaque=(id:string,elevationId:string,x:number,y:number,w:number,h:number):FacadeAssemblyElement=>({id,elevationId,bayId:'bay-'+id,segmentId:'seg-'+id,kind:'opaque-panel',role:'solid-infill',layer:'envelope-partition',rect:{xMm:x,yMm:y,widthMm:w,heightMm:h},depthMm:90});
function opaqueFixture():FacadeAssembly{
 const elements=[opaque('left','elev',0,0,2000,3500),opaque('other','other-elev',0,0,8000,3500),opaque('middle-low','elev',2000,2100,1600,500),opaque('middle-upper','elev',2000,2600,1600,900),opaque('right','elev',3600,0,4400,3500)];
 const elevation=(id:string)=>({id:'assembly-elev-'+id,elevationId:id,widthMm:8000,heightMm:3500,assemblyAreaMm2:24640000,partitionAreaMm2:24640000,partitionAreaErrorMm2:0,targetGlazingAreaMm2:0,achievedGlazingAreaMm2:0,targetGlazingPermille:0,achievedGlazingPermille:0,glazingVariancePermille:0,glazingConstrained:false,elementIds:elements.filter(x=>x.elevationId===id).map(x=>x.id)});
 return {id:'synthetic-assembly',designId:'synthetic-design',designRevisionKey:'rev',storeyRole:'base',elements,elevations:[elevation('elev'),elevation('other-elev')]};
}
const input=(baseline=opaqueFixture())=>({scope:'synthetic-opaque-fixture-only' as const,identity:{assemblyId:baseline.id,revision:baseline.designRevisionKey,elevationId:'elev',edgeId:'edge',levelId:'level',owned:[18000,38000,0,26000]as const,aperture:[20000,36000,0,21000]as const},baseline,baselineSnapshot:facadeOwnedAssemblySnapshot(baseline),elevationWidthTicks:80000,elevationHeightTicks:35000});
function add(b:FacadeAssembly,e:FacadeAssemblyElement){b.elements.push(e);b.elevations.find(x=>x.elevationId===e.elevationId)!.elementIds.push(e.id);}
function actual(t:number){
 const draft=source(t);draft.project={...draft.project,id:'owner-intent-normal-roster-trial-'+(t===.12?'t120':'t300'),name:'別合成・通常外観役割調査',facade:{...DEFAULT_FACADE_SPECIFICATION,style:'minimal',awningProjection:0,targetGlazingRatio:0,signText:''}};
 const p=parseDocument(JSON.stringify(makeDocument(draft.project,[],[],[],{levels:[...draft.levels],walls:[...draft.walls],openings:[...draft.openings],materials:[...draft.materials]})));
 if(!p)throw Error('source parse');
 const s:NormalFacadeOwnerSource={project:p.project,levels:p.levels,walls:p.walls,openings:p.openings,materials:p.materials,fixtures:p.fixtures,obstacles:p.obstacles,ceilings:p.ceilings,zones:p.zones};
 const l=s.levels[0]!,shell=deriveExteriorShellOwnership({project:s.project,levelId:l.id,zones:s.zones,walls:s.walls,openings:s.openings});
 const d=deriveFacadeDesign({project:s.project,level:{id:l.id,elevation:s.project.floorElevation??0,height:shell.wallHeight},walls:s.walls,openings:s.openings,storeyRole:facadeStoreyRoleForLevel(s.levels,l.id)});if(!d.ok)throw Error('normal derive');
 const baseline=deriveFacadeAssembly({design:d.design,storeyRole:d.design.storeyRole,actualOpeningIntervals:facadeOpeningIntervalsFromPlans(d.design,shell.exteriorOpeningPlans3D)});
 return {s,i:intent(s),baseline,snapshot:facadeOwnedAssemblySnapshot(baseline)};
}
describe('pure owned facade interval allocator review; no normal geometry admission',()=>{
 it('independent synthetic opaque positive exact areas, unchanged outside order/IDs/lineage',()=>{
  const b=opaqueFixture(),before=facadeOwnedAssemblySnapshot(b),r=reviewSyntheticOpaqueOwnedFacade(input(b));
  if(!r.ok)throw Error(r.reason);
  expect(r).toMatchObject({geometryAdmission:false,manifest:{authority:'synthetic-opaque-fixture-only',normalFacadeUnchanged:true,removedOwnedOpaqueAreaTicks2:'184000000',originalAssemblyMetadataUnchanged:true}});
  const m=r.manifest;expect(m.rows.map(x=>x.sourceId)).toEqual(['left','other','middle-low','middle-upper','right']);
  expect(m.rows[0]).toMatchObject({sourceRect:[0,20000,0,35000],removed:[18000,20000,0,26000],residual:[[0,18000,0,35000],[18000,20000,26000,35000]],unchanged:false});
  expect(m.rows[2]).toMatchObject({removed:[20000,36000,21000,26000],residual:[],residualIds:[],unchanged:false});
  expect(m.rows[3]).toMatchObject({removed:null,residualIds:['middle-upper'],unchanged:true});expect(m.previewElements.filter(e=>e.id==='other'||e.id==='middle-upper')).toEqual([b.elements[1],b.elements[3]]);
  expect(m.previewElements.map(e=>e.id)).toEqual(['left:owned-residual:0,18000,0,35000','left:owned-residual:18000,20000,26000,35000','other','middle-upper','right:owned-residual:36000,38000,26000,35000','right:owned-residual:38000,80000,0,35000']);
  expect(m.previewElements[1]).toMatchObject({rect:{xMm:1800,yMm:2600,widthMm:200,heightMm:900},depthMm:90});
  expect(facadeOwnedAssemblySnapshot(b)).toBe(before);expect(m.baselineTargetAndAreasUnchanged).toEqual(b.elevations);
 });
 it('0.1mm exact mask change, positive unsupported edge touch/outside unchanged',()=>{
  const b=opaqueFixture(),i=input(b),x={...i,identity:{...i.identity,owned:[17999,38000,0,26000]as const}};
  const r=reviewSyntheticOpaqueOwnedFacade(x);if(!r.ok)throw Error(r.reason);
  expect(r.manifest.removedOwnedOpaqueAreaTicks2).toBe('184026000');
  expect(r.manifest.previewElements[0]!.rect.widthMm).toBe(1799.9);
  expect(b.elements[0]!.rect.widthMm).toBe(2000);
 });
 it('source snapshot, stale identity, opening role, duplicate and incomplete body HOLD with no proposed elements',()=>{
  const b=opaqueFixture(),i=input(b);
  expect(reviewSyntheticOpaqueOwnedFacade({...i,baselineSnapshot:'bad'})).toMatchObject({ok:false,geometryAdmission:false});
  expect(reviewSyntheticOpaqueOwnedFacade({...i,identity:{...i.identity,revision:'bad'}})).toMatchObject({ok:false});
  const missing=opaqueFixture();missing.elements=missing.elements.filter(x=>x.id!=='middle-low');missing.elevations[0]!.elementIds=missing.elevations[0]!.elementIds.filter(id=>id!=='middle-low');
  expect(reviewSyntheticOpaqueOwnedFacade(input(missing))).toMatchObject({ok:false,reason:'owned-opaque-coverage'});
  const passage=opaqueFixture();add(passage,{...opaque('source-door','elev',2000,0,1600,2100),sourceOpeningId:'door-ref'});
  expect(reviewSyntheticOpaqueOwnedFacade(input(passage))).toMatchObject({ok:false,reason:'unresolved-generated-assembly-roles',geometryAdmission:false});
  const dup=opaqueFixture();add(dup,dup.elements[0]!);expect(reviewSyntheticOpaqueOwnedFacade(input(dup))).toMatchObject({ok:false,reason:'assembly-roster'});
 });
 it('dependent group crossing or outside mask, canopy/trim/glazing, upper roles not silently deleted',()=>{
  for(const kind of ['glazing','frame-jamb','canopy-top']as const){
   const b=opaqueFixture(),e=b.elements[0]!,x:FacadeAssemblyElement={...opaque('dependent','elev',1800,2400,200,400),kind,role:'unsupported',layer:kind==='glazing'?'envelope-partition':kind==='canopy-top'?'canopy':'trim',bayId:e.bayId,segmentId:e.segmentId};add(b,x);
   const r=reviewSyntheticOpaqueOwnedFacade(input(b));expect(r).toMatchObject({ok:false,reason:'unresolved-generated-assembly-roles',geometryAdmission:false});expect('manifest'in r).toBe(false);
  }
  const b=opaqueFixture(),e=b.elements[0]!;add(b,{...opaque('dependent-above','elev',1800,2600,200,400),kind:'frame-jamb',role:'left-jamb',layer:'trim',bayId:e.bayId,segmentId:e.segmentId});
  const r=reviewSyntheticOpaqueOwnedFacade(input(b));expect(r).toMatchObject({ok:false,reason:'unresolved-generated-assembly-roles',blockers:[{id:'left',reason:'dependent-assembly-group',dependentIds:['dependent-above']}]});
 });
 it('actual separate native t120/t300 generated source19 projected roles fail closed, unchanged source and allocation',()=>{
  const seen:string[][]=[];
  for(const t of [.12,.3]){
   const {s,i,baseline,snapshot}=actual(t),before=normalFacadeOwnerSourceSnapshot(s);
   expect(s.project.facade?.targetGlazingRatio).toBe(.15);expect(s.project.facade?.awningProjection).toBe(0);
   const r=reviewActualOwnedFacadeAllocator(s,i,snapshot);
   expect(r).toMatchObject({ok:false,geometryAdmission:false,reason:'unresolved-generated-assembly-roles'});expect('manifest'in r).toBe(false);
   if(r.ok||!r.candidates||!r.blockers)throw Error('actual role list');
   expect(r.candidates).toHaveLength(19);expect(r.blockers.some(x=>x.kind==='glazing'&&x.reason==='unsupported-dependent-role')).toBe(true);
   expect(r.blockers.some(x=>x.kind==='frame-jamb')).toBe(true);expect(r.blockers.some(x=>x.reason==='dependent-assembly-group')).toBe(true);
   seen.push([...r.candidates]);expect(normalFacadeOwnerSourceSnapshot(s)).toBe(before);expect(facadeOwnedAssemblySnapshot(baseline)).toBe(snapshot);
   expect(reviewActualOwnedFacadeAllocator(s,i,'old-snapshot')).toMatchObject({ok:false,reason:'ordinary-assembly-stale'});
  }
  expect(seen[0]).toEqual(seen[1]);
 });
});
