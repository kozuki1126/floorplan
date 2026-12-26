import {it,expect} from 'vitest';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {makeDocument,parseDocument} from './storage';
import {DEFAULT_FACADE_SPECIFICATION} from './facadeSettings';
import {deriveExteriorShellOwnership} from './exteriorShellOwnership';
import {deriveFacadeDesign,facadeStoreyRoleForLevel} from './facadeDesign';
import {deriveFacadeAssembly,facadeOpeningIntervalsFromPlans} from './facadeAssembly';
import {buildExteriorShellSegments2D} from './storefrontPlan2D';
import {deriveTenantFrontageLayout} from './tenantFrontageLayout';
import {planRegisteredWallDesignReference,registeredWallDesignSnapshot} from './registeredWallDesignReference';
import {facadeCornerClosureFootprints} from '../components/ThreePreview';
import {createDefaultProject} from '../data/templates';
import type {TenantContextV1,TenantFrontageLayoutV1,TenantFrontageElementV1,MaterialDefinition,Wall} from '../types';
import {admitNormalFacadeOwnerIntent,normalFacadeOwnerSourceSnapshot,NORMAL_FACADE_OWNER_INTENT,type NormalFacadeOwnerSource,type NormalFacadeOwnerIntent,type OwnerRoleReviewSource} from './normalFacadeOwnerIntent';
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

const sha=(x:string)=>createHash('sha256').update(x).digest('hex');
type R=readonly[number,number,number,number];
const intersects=(a:R,b:R)=>Math.min(a[1],b[1])>Math.max(a[0],b[0])&&Math.min(a[3],b[3])>Math.max(a[2],b[2]);
const contains=(a:R,b:R)=>a[0]<=b[0]&&a[1]>=b[1]&&a[2]<=b[2]&&a[3]>=b[3];
const area=(r:R)=>(r[1]-r[0])*(r[3]-r[2]);
const rr=(r:{xMm:number;yMm:number;widthMm:number;heightMm:number}):R=>[r.xMm*10,(r.xMm+r.widthMm)*10,r.yMm*10,(r.yMm+r.heightMm)*10];
it('actual normal source full-bay groups on explicit separate full-height design, independent roles still reviewed',()=>{
 const out=process.env.OWNER_FULL_BAY_ROSTER_OUT;if(!out)throw Error('new output directory required');mkdirSync(out,{recursive:false});
 // Predeclared from earlier actual source bays [0,1000,2000,3600,5066,6533,8000].
 // New wall covers entire three internal bay groups, reaches storey H3500. Separate new high passive entry H3300 is intentional to avoid inherited sign band, not M12.
 const owned:R=[10000,50660,0,35000],aperture:R=[20000,36000,0,33000];
 for(const t of [.12,.3]){
  const tag=t===.12?'t120':'t300',draft=source(t),projectId='new-owner-full-bay-h3500-trial-'+tag;
  draft.project={...draft.project,id:projectId,name:'別合成・全ベイ3500mm所有試験 '+tag,facade:{...DEFAULT_FACADE_SPECIFICATION,style:'minimal',awningProjection:0,targetGlazingRatio:0,signText:''}};
  draft.walls=[{...draft.walls[0]!,start:{x:2.934,y:12},end:{x:7,y:12},height:3.5}];
  draft.openings=[{...draft.openings[0]!,offset:2.266,height:3.3}];
  const l=draft.project.tenantFrontageLayouts![0]!;l.heightMm=3500;l.elements=[
   panel('left-outside',rect(0,1000,0,3500),'glass'),panel('left',rect(1000,2000,0,3500)),
   {id:'entry',kind:'entrance',rect:rect(2000,3600,0,3300),evidence:ev},panel('lintel',rect(2000,3600,3300,3500)),panel('right-long',rect(3600,5066,0,3500)),panel('right-outside',rect(5066,8000,0,3500),'glass')];
  const doc=makeDocument(draft.project,[],[],[],{levels:[...draft.levels],walls:[...draft.walls],openings:[...draft.openings],materials:[...draft.materials]});
  const raw=JSON.stringify(doc),parsed=parseDocument(raw);if(!parsed)throw Error('native parse failed');expect(parsed.project.id).toBe(projectId);
  const s:NormalFacadeOwnerSource={project:parsed.project,levels:parsed.levels,walls:parsed.walls,openings:parsed.openings,materials:parsed.materials,fixtures:parsed.fixtures,obstacles:parsed.obstacles,ceilings:parsed.ceilings,zones:parsed.zones};
  const snapshot=normalFacadeOwnerSourceSnapshot(s),i=intent(s),level=s.levels[0]!;
  const oldIntent=admitNormalFacadeOwnerIntent(s,i);expect(oldIntent).toEqual({ok:false,reason:'wall-frame'}); // previous upper-retaining mode cannot silently activate full-height wall
  const wallRef=planRegisteredWallDesignReference(s,{projectId,levelId:level.id,tenantId:i.identity.tenantId,edgeId:i.identity.leaseEdgeId,commonAreaId:i.identity.commonAreaId,wallId:i.identity.wallId,selectedOpeningId:i.identity.openingId,sourceSnapshot:registeredWallDesignSnapshot(s)});
  if(!wallRef.ok)throw Error(wallRef.reason);
  expect(wallRef.manifest).toMatchObject({lengthTicks:40660,heightTicks:35000,thicknessTicks:t*10000,volumeTicks3:t===.12?'1074120000000':'2685300000000'});
  const master=deriveTenantFrontageLayout(s.project.tenantContext!,level,s.project.tenantFrontageLayouts![0]);if(!master.ok)throw Error(master.issue);expect(master.master.status).toBe('concept-reference-only');
  const layout=master.master.layout,entry=layout.elements.find(x=>x.id===i.identity.entranceId);expect(entry?.rect).toEqual(rect(2000,3600,0,3300));
  const bodyRects=layout.elements.filter(x=>i.identity.opaqueElementIds.includes(x.id)).map(x=>{if(x.kind!=='panel'||x.panelKind!=='opaque'||x.evidence.state!=='reference')throw Error('body source');return [x.rect.startStationMm*10,x.rect.endStationMm*10,x.rect.bottomFlMm*10,x.rect.topFlMm*10]as R;});
  expect(bodyRects).toHaveLength(3);expect(bodyRects.every(x=>contains(owned,x)&&!intersects(x,aperture))).toBe(true);expect(bodyRects.reduce((n,x)=>n+area(x),0)).toBe(area(owned)-area(aperture));
  const shell=deriveExteriorShellOwnership({project:s.project,levelId:level.id,zones:s.zones,walls:s.walls,openings:s.openings});
  expect(shell.exteriorAuthoredWallIds.has(i.identity.wallId)).toBe(true);expect(shell.wallThickness).toBe(.16);expect(shell.wallHeight).toBe(3.5);
  const d=deriveFacadeDesign({project:s.project,level:{id:level.id,elevation:s.project.floorElevation??0,height:shell.wallHeight},walls:s.walls,openings:s.openings,storeyRole:facadeStoreyRoleForLevel(s.levels,level.id)});if(!d.ok)throw Error('facade source');
  const same=(a:{x:number;y:number},b:{x:number;y:number})=>a.x===b.x&&a.y===b.y;
  const es=d.design.edges.filter(e=>e.footprintSetId===i.identity.footprintSetId&&e.regionId===i.identity.regionId&&e.ringId===i.identity.ringId&&same(e.start,i.identity.boundaryStart)&&same(e.end,i.identity.boundaryEnd));
  expect(es).toHaveLength(1);const edge=es[0]!,elev=d.design.facadeElevations.find(x=>x.edgeId===edge.id)!;
  expect(elev.bays.map(b=>[b.startStationMm,b.endStationMm])).toEqual([[0,1000],[1000,2000],[2000,3600],[3600,5066],[5066,6533],[6533,8000]]);
  expect(elev.signBand.enabled).toBe(false);expect(elev.awning.enabled).toBe(false);expect(d.design.settings.targetGlazingRatio).toBe(.15);
  const actual=facadeOpeningIntervalsFromPlans(d.design,shell.exteriorOpeningPlans3D);
  expect(actual.filter(x=>x.elevationId===elev.id)).toEqual([{elevationId:elev.id,sourceId:i.identity.openingId,startStationMm:2000,endStationMm:3600,bottomMm:0,topMm:3300,kind:'service'}]);
  const b=deriveFacadeAssembly({design:d.design,storeyRole:d.design.storeyRole,actualOpeningIntervals:actual}),rows=b.elements.filter(x=>x.elevationId===elev.id);
  expect(new Set(rows.map(x=>x.id)).size).toBe(rows.length);expect(rows.every(x=>x.segmentId&&x.bayId&&!x.sourceOpeningId&&x.layer!=='canopy')).toBe(true);
  const groups=[...new Set(rows.map(x=>x.segmentId!))].map(id=>{
   const members=rows.filter(x=>x.segmentId===id),inside=members.filter(x=>contains(owned,rr(x.rect))),cross=members.filter(x=>intersects(owned,rr(x.rect))&&!contains(owned,rr(x.rect)));
   return {segmentId:id,bayId:members[0]!.bayId,classification:cross.length||inside.length&&inside.length!==members.length?'crossing':inside.length?'fully-inside':'fully-outside',memberIds:members.map(x=>x.id),envelopeAreaTicks2:members.filter(x=>x.layer==='envelope-partition').reduce((n,x)=>n+area(rr(x.rect)),0),crossingIds:cross.map(x=>x.id)};
  });
  expect(groups.filter(g=>g.classification==='crossing')).toHaveLength(0);expect(groups.filter(g=>g.classification==='fully-inside')).toHaveLength(3);expect(groups.filter(g=>g.classification==='fully-outside')).toHaveLength(3);
  const inside=groups.filter(g=>g.classification==='fully-inside'),outside=groups.filter(g=>g.classification==='fully-outside'),insideIds=new Set(inside.flatMap(g=>g.memberIds));
  expect(inside.reduce((n,g)=>n+g.envelopeAreaTicks2,0)).toBe(area(owned)-area(aperture));
  expect(rows.filter(x=>insideIds.has(x.id)).every(x=>!intersects(rr(x.rect),aperture))).toBe(true);
  // Actual separate normal renderer addFacadeDesignElevationModel3D always emits mullions, including across group edge.
  // Its fixed 55 mm width/105 mm depth/outward center 310 mm; skip near actual opening inclusive ±20 mm exactly as current source.
  const normalOpen=shell.exteriorOpeningPlans3D.filter(x=>x.gap.shellEdgeIndex===edge.edgeIndex);
  const visibleMullions=elev.mullions.filter(x=>!normalOpen.some(o=>x.station>=o.gap.startStation-.02&&x.station<=o.gap.endStation+.02));
  const mullionRows=visibleMullions.map(x=>({...x,rectTicks:[x.stationMm*10-275,x.stationMm*10+275,x.bottomMm*10,x.topMm*10]as R,normalFaceTicks:[2575,3625]}));
  const crossingMullions=mullionRows.filter(x=>intersects(x.rectTicks,owned)&&!contains(owned,x.rectTicks));
  expect(crossingMullions.map(x=>x.stationMm).sort((a,b)=>a-b)).toEqual([1000,5066]);
  // Actual corner footprint producer, not a guessed bounding box; all adjacent corner vertices project outside owned S interval.
  const cornerRows=[...facadeCornerClosureFootprints(d.design,.176),...facadeCornerClosureFootprints(d.design,.196)].filter(x=>x.edgeIds.includes(edge.id)).map(x=>({...x,stationTicks:x.points.map(p=>Math.round(((p.x-edge.start.x)*(edge.end.x-edge.start.x)/edge.length+(p.y-edge.start.y)*(edge.end.y-edge.start.y)/edge.length)*10000))}));
  expect(cornerRows.every(x=>Math.max(...x.stationTicks)<=owned[0]||Math.min(...x.stationTicks)>=owned[1])).toBe(true);
  const segments=buildExteriorShellSegments2D(s.project,shell.exteriorOpeningPlans3D,level.id).filter(x=>x.boundaryEdgeId===edge.id);
  const receipt={status:'HOLD_SHARED_BOUNDARY_MULLIONS_AND_NORMAL_ROLE_OWNERSHIP_NOT_PROVED',normalFacadeUnchanged:true,geometryAdmission:false,actualM12OldHold:true,sourceSha:sha(raw),sourceSnapshotSha:sha(snapshot),identity:i.identity,sourceDesign:{owned,aperture,fullWallHeightTicks:35000,levelHeightTicks:35000,explicitNewTrialNoUpperDomain:true,wallVolumeTicks3:wallRef.manifest.volumeTicks3,oldIntentHold:oldIntent},design:{id:d.design.id,revision:d.design.revisionKey,edge,elevation:elev,settings:d.design.settings},actualIntervals:actual,assembly:{id:b.id,allRows:b.elements.length,frontRows:rows,groups,insideCount:insideIds.size,outsideCount:outside.flatMap(g=>g.memberIds).length,insideIds:[...insideIds]},independentRendererJobs:{mullionRows,crossingMullions,cornerRows,signBandDisabled:!elev.signBand.enabled,awningDisabled:!elev.awning.enabled,sourcePassageNoGeneratedDoorPortal:true,ordinaryShellSegments:segments},caveat:'Mullion projection disjoint in N from t120/t300 source body does not prove allowable shared boundary role or support. No automatic removal or retention admission.'};
  expect(normalFacadeOwnerSourceSnapshot(s)).toBe(snapshot);expect(JSON.stringify(doc)).toBe(raw);
  writeFileSync(resolve(out,tag+'.native.json'),raw,{flag:'wx'});writeFileSync(resolve(out,tag+'.source.json'),snapshot,{flag:'wx'});writeFileSync(resolve(out,tag+'.role-proof.json'),JSON.stringify(receipt,null,2),{flag:'wx'});
 }
},30000);
