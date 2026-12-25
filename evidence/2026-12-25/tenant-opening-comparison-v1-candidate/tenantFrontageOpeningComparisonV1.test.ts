import {describe,expect,it} from 'vitest';
import type {Opening,Point,TenantContextV1,TenantEvidenceV1,TenantFrontageLayoutV1,TenantReferenceOwnerV1,Wall} from '../types';
import {compareTenantEntranceOpeningV1,type TenantOpeningComparisonSceneV1,type TenantOpeningComparisonSelectionV1,type TenantOpeningComparisonResult} from './tenantFrontageOpeningComparisonV1';

const source:TenantEvidenceV1={state:'reference',label:'合成QA参照・承認なし',documentRef:'QA-OPENING'};
const unknown:TenantEvidenceV1={state:'unknown'};
const level={id:'floor-a',elevation:1.2345,height:2.8};
function context(points:Point[]=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}],front=2,owner:TenantReferenceOwnerV1='tenant'):TenantContextV1{
 const vertices=points.map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence:source,vertices,
  edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===front?'mall-front':'unknown',owner:i===front?owner:'unknown',evidence:source})),
  primaryFrontEdgeId:'e'+front,commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
}
function layout(c:TenantContextV1,edgeId=c.primaryFrontEdgeId!):TenantFrontageLayoutV1{
 return {schemaVersion:1,coordinateUnit:'mm',id:'layout-a',tenantId:c.id,levelId:level.id,edgeId,heightMm:2600,evidence:source,elements:[
  {id:'entry-a',kind:'entrance',rect:{startStationMm:2000.1,endStationMm:3600.1,bottomFlMm:0,topFlMm:2100},evidence:source}
 ]};
}
function make(c=context(),edgeId=c.primaryFrontEdgeId!){
 const edge=c.edges.find(e=>e.id===edgeId)!;
 const a=c.vertices.find(v=>v.id===edge.startVertexId)!,b=c.vertices.find(v=>v.id===edge.endVertexId)!;
 const wall:Wall={id:'wall-a',name:'登録壁',levelId:level.id,start:{x:a.x,y:a.y},end:{x:b.x,y:b.y},thickness:.12,height:2.8,baseOffset:0,phase:'existing',locked:false};
 const opening:Opening={id:'opening-a',name:'登録扉',kind:'door',hostWallId:wall.id,offset:2.8001,width:1.6,height:2.1,sillHeight:0,handing:'left',operation:'swing-in',locked:false};
 const scene={projectId:'project-a',activeLevelId:level.id,context:c,layouts:[layout(c,edgeId)],levels:[{...level}],walls:[wall],openings:[opening]};
 const selection:TenantOpeningComparisonSelectionV1={projectId:scene.projectId,tenantId:c.id,levelId:level.id,edgeId,layoutId:'layout-a',entranceId:'entry-a',wallId:wall.id,openingId:opening.id,datum:'wall-centerline-reference',targetOwner:'landlord',targetEvidence:source};
 return {scene,selection,wall,opening};
}
type Readout=Extract<TenantOpeningComparisonResult,{state:'reference-comparison'}>;
function compare(scene:TenantOpeningComparisonSceneV1,selection:TenantOpeningComparisonSelectionV1):Readout{
 const r=compareTenantEntranceOpeningV1(scene,selection);expect(r.state).toBe('reference-comparison');if(r.state!=='reference-comparison')throw Error(r.issue);return r;
}
const near=(a:number,b:number)=>expect(a).toBeCloseTo(b,7);
const noCertificate=(r:TenantOpeningComparisonResult)=>expect(r).toMatchObject({approval:'not-assessed',construction:'not-assessed',egress:'not-assessed',fire:'not-assessed',usableOpeningWidth:'not-assessed',operation:'not-assessed'});

describe('explicit tenant entrance to registered opening reference comparison',()=>{
 it('retains the inline 0.1mm station rectangle and authored FL, no data mutation or approval',()=>{
  const {scene,selection}=make();const before=JSON.stringify([scene,selection]),r=compare(scene,selection);
  expect(r).toMatchObject({geometry:'same-authored-envelope-reference',evidenceState:'reference',referenceReviewRequired:false,edgeOwner:'tenant',targetOwner:'landlord',levelElevationMm:1234.5,edgeLengthMm:8000,parallelWallReference:true});
  expect(r.ids).toEqual({projectId:'project-a',tenantId:'tenant-a',levelId:'floor-a',edgeId:'e2',layoutId:'layout-a',entranceId:'entry-a',wallId:'wall-a',openingId:'opening-a'});
  near(r.opening.startStationMm,2000.1);near(r.opening.endStationMm,3600.1);near(r.opening.widthMm,1600);near(r.opening.stationSpanMm,1600);
  near(r.opening.bottomFlMm,0);near(r.opening.topFlMm,2100);near(r.opening.startNormalMm,0);near(r.opening.endNormalMm,0);near(r.opening.wallThicknessMm,120);
  expect(Object.values(r.delta)).toEqual([0,0,0,0,0,0,0]);noCertificate(r);
  expect(JSON.stringify([scene,selection])).toBe(before);
  r.entrance.startStationMm=0;expect(JSON.stringify([scene,selection])).toBe(before);
  expect(compare(scene,selection).entrance.startStationMm).toBe(2000.1);
 });
 it('reversed wall direction sorts canonical station rather than mirrored view coordinates',()=>{
  const {scene,selection,wall,opening}=make();const a=compare(scene,selection);
  [wall.start,wall.end]=[wall.end,wall.start];opening.offset=5.1999;
  const b=compare(scene,selection);
  near(b.opening.startStationMm,a.opening.startStationMm);near(b.opening.endStationMm,a.opening.endStationMm);
  expect(b.geometry).toBe('same-authored-envelope-reference');expect(Object.values(b.delta)).toEqual([0,0,0,0,0,0,0]);
 });
 it('reports authored 0.1mm shift and width, height and base+sill differences independently',()=>{
  const {scene,selection,wall,opening}=make();
  opening.offset+=.0001;
  const shift=compare(scene,selection);expect(shift.geometry).toBe('different-envelope-reference');
  near(shift.delta.startStationMm,.1);near(shift.delta.endStationMm,.1);near(shift.delta.widthMm,0);
  opening.width+=.0001;opening.height+=.0001;opening.sillHeight=.0001;wall.baseOffset=.0001;
  const r=compare(scene,selection);
  near(r.delta.startStationMm,.05);near(r.delta.endStationMm,.15);near(r.delta.widthMm,.1);near(r.delta.stationSpanMm,.1);
  near(r.delta.heightMm,.1);near(r.delta.bottomFlMm,.2);near(r.delta.topFlMm,.3);
  expect(r.issues).toContain('authored-dimensions-differ');noCertificate(r);
 });
 it('never treats a parallel offset or skew wall as the frontage plane, even if physical width matches',()=>{
  const {scene,selection,wall}=make();wall.start.y+=.0001;wall.end.y+=.0001;
  const offset=compare(scene,selection);
  expect(offset.geometry).toBe('different-plane-reference');expect(offset.parallelWallReference).toBe(true);
  near(offset.opening.startNormalMm,.1);near(offset.opening.endNormalMm,.1);near(offset.delta.widthMm,0);
  expect(offset.issues).toContain('wall-centreline-offset');
  wall.end.y+=.005;const skew=compare(scene,selection);
  expect(skew.geometry).toBe('different-plane-reference');expect(skew.parallelWallReference).toBe(false);expect(skew.issues).toContain('wall-not-parallel');
 });
 it('does not infer the lease datum, owner or source even when rectangles coincide',()=>{
  const {scene,selection}=make();
  const r=compare(scene,{...selection,datum:'unknown',targetOwner:'unknown',targetEvidence:unknown});
  expect(r).toMatchObject({geometry:'datum-unconfirmed',evidenceState:'unknown',referenceReviewRequired:true,targetOwner:'unknown'});
  expect(r.issues).toEqual(['datum-unconfirmed','target-owner-unconfirmed','target-source-unknown']);
  scene.context.evidence=unknown;scene.context.edges[2].evidence=unknown;scene.layouts[0].evidence=unknown;scene.layouts[0].elements[0].evidence=unknown;
  const q=compare(scene,selection);expect(q.geometry).toBe('same-authored-envelope-reference');expect(q.evidenceState).toBe('unknown');expect(q.referenceReviewRequired).toBe(true);
  expect(q.issues).toEqual(['context-source-unknown','edge-source-unknown','layout-source-unknown','entrance-source-unknown']);
  expect(q.frontageReviewIssues).toContain('layout-source-unknown');noCertificate(q);
 });
 it('L-shaped shared frontage, diagonal irrational edge and nonzero world FL keep reference geometry separate',()=>{
  const corner=context([{x:0,y:0},{x:8,y:0},{x:8,y:5},{x:5,y:5},{x:5,y:12},{x:0,y:12}],3,'shared');
  const a=make(corner,'e3'),c=compare(a.scene,a.selection);
  expect(c).toMatchObject({geometry:'same-authored-envelope-reference',edgeOwner:'shared',edgeLengthMm:7000,levelElevationMm:1234.5});
  near(c.opening.startStationMm,2000.1);near(c.opening.bottomFlMm,0);
  [a.wall.start,a.wall.end]=[a.wall.end,a.wall.start];a.opening.offset=4.1999;
  expect(compare(a.scene,a.selection).geometry).toBe('same-authored-envelope-reference');
  const diagonal=context([{x:.0001,y:.0002},{x:5.1234,y:3.9876},{x:2,y:7}],0);
  const d=make(diagonal,'e0'),q=compare(d.scene,d.selection);expect(q.geometry).toBe('same-authored-envelope-reference');
  expect(q.edgeLengthMm).not.toBe(Math.round(q.edgeLengthMm));near(q.opening.startStationMm,2000.1);near(q.opening.endStationMm,3600.1);
 });
 it('rejects unknown identities and absent selection without any primary/nearest fallback',()=>{
  const {scene,selection}=make();
  expect(compareTenantEntranceOpeningV1({...scene,context:undefined},selection)).toMatchObject({state:'not-applicable',issue:'standalone'});
  expect(compareTenantEntranceOpeningV1(scene,null)).toMatchObject({state:'not-compared',issue:'selection-missing'});
  for(const [patch,issue]of [[{projectId:'foreign'},'foreign-project'],[{tenantId:'other'},'foreign-tenant'],[{levelId:'wrong-level'},'foreign-level'],[{edgeId:'e0'},'layout-edge-mismatch'],[{layoutId:'missing'},'layout-missing'],[{entranceId:'missing'},'entrance-missing'],[{wallId:'missing'},'wall-missing'],[{openingId:'missing'},'opening-missing']] as const){
   const out=compareTenantEntranceOpeningV1(scene,{...selection,...patch});expect(out).toMatchObject({state:'hold',issue});expect('delta'in out).toBe(false);noCertificate(out);
  }
  const empty={...scene,walls:[],openings:[]};
  expect(compareTenantEntranceOpeningV1(empty,selection)).toMatchObject({state:'hold',issue:'wall-missing'});
 });
 it('rejects duplicate or off-level building IDs, wrong host, held landlord edge and non-entrance elements',()=>{
  const {scene,selection,wall,opening}=make();
  expect(compareTenantEntranceOpeningV1({...scene,levels:[level,level]},selection)).toMatchObject({state:'hold',issue:'invalid-level'});
  expect(compareTenantEntranceOpeningV1({...scene,walls:[wall,{...wall}]},selection)).toMatchObject({state:'hold',issue:'wall-ambiguous'});
  expect(compareTenantEntranceOpeningV1({...scene,openings:[opening,{...opening}]},selection)).toMatchObject({state:'hold',issue:'opening-ambiguous'});
  expect(compareTenantEntranceOpeningV1({...scene,walls:[{...wall,levelId:'second'}]},selection)).toMatchObject({state:'hold',issue:'foreign-level'});
  expect(compareTenantEntranceOpeningV1({...scene,openings:[{...opening,hostWallId:'wrong'}]},selection)).toMatchObject({state:'hold',issue:'host-mismatch'});
  scene.context.edges[2].owner='landlord';expect(compareTenantEntranceOpeningV1(scene,selection)).toMatchObject({state:'hold',issue:'layout-held',reason:'landlord-reference-only'});
  scene.context.edges[2].owner='tenant';scene.layouts[0].elements.push({id:'shutter-a',kind:'security-shutter',pose:'closed-reference',entranceId:'entry-a',rect:{...scene.layouts[0].elements[0].rect!},evidence:source});
  expect(compareTenantEntranceOpeningV1(scene,{...selection,entranceId:'shutter-a'})).toMatchObject({state:'hold',issue:'not-entrance'});
 });
 it('rejects raw placement clamping, invalid dimensions, demolished wall, window and fixed door',()=>{
  const {scene,selection,wall,opening}=make();
  for(const patch of [{offset:0},{offset:7.9},{width:9}]){
   expect(compareTenantEntranceOpeningV1({...scene,openings:[{...opening,...patch}]},selection)).toMatchObject({state:'hold',issue:'raw-opening-clamped'});
  }
  for(const patch of [{offset:NaN},{width:0},{height:0},{height:3},{sillHeight:-.1}]){
   expect(compareTenantEntranceOpeningV1({...scene,openings:[{...opening,...patch}]},selection)).toMatchObject({state:'hold',issue:'opening-invalid'});
  }
  expect(compareTenantEntranceOpeningV1({...scene,walls:[{...wall,phase:'demolish'}]},selection)).toMatchObject({state:'hold',issue:'wall-demolish'});
  expect(compareTenantEntranceOpeningV1({...scene,walls:[{...wall,end:wall.start}]},selection)).toMatchObject({state:'hold',issue:'wall-invalid'});
  expect(compareTenantEntranceOpeningV1({...scene,openings:[{...opening,kind:'window'}]},selection)).toMatchObject({state:'hold',issue:'not-door-or-passage'});
  expect(compareTenantEntranceOpeningV1({...scene,openings:[{...opening,operation:'fixed'}]},selection)).toMatchObject({state:'hold',issue:'not-door-or-passage'});
  const passage=compare({...scene,openings:[{...opening,kind:'passage',operation:'none'}]},selection);expect(passage.geometry).toBe('same-authored-envelope-reference');noCertificate(passage);
 });
 it('reports outside selected frontage stations and level FL rather than hiding them by clipping',()=>{
  const {scene,selection,wall,opening}=make();wall.start.x=9;opening.offset=.5;opening.width=.6;
  const outside=compare(scene,selection);expect(outside.geometry).toBe('different-envelope-reference');expect(outside.issues).toContain('opening-outside-frontage-stations');
  near(outside.opening.startStationMm,-800);near(outside.opening.endStationMm,-200);
  wall.height=3.2;opening.sillHeight=1;const tall=compare(scene,selection);
  expect(tall.issues).toContain('opening-outside-level-fl');near(tall.opening.topFlMm,3100);
 });
});
