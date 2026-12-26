import {describe,it,expect} from 'vitest';
import type {Level,Point,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {inspectTenantWallWorkAgainstReferences,type TenantWallWorkAuditSceneV1} from './tenantConstraintAuditV1';
const level:Level={id:'l2',name:'2F',height:3.2,elevation:4.2505,locked:false},other:Level={id:'l1',name:'1F',height:3,elevation:0,locked:false};
const source:TenantEvidenceV1={state:'reference',label:'合成資料・未承認'};
const unknown:TenantEvidenceV1={state:'unknown'};
const rect=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
function context(points=rect(0,0,8,12)):TenantContextV1 {
 const vertices=points.map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'施設',unitName:'区画',evidence:source,vertices,
 edges:vertices.map((p,i)=>({id:'e'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===2?'mall-front':'party-wall',owner:i===1?'landlord':i===2?'shared':'tenant',evidence:source})),
 primaryFrontEdgeId:'e2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
}
const wall=(p:Partial<Wall>={}):Wall=>({id:'w',name:'登録壁',levelId:level.id,start:{x:1,y:1},end:{x:3,y:1},thickness:.12,height:2.6,baseOffset:0,phase:'new',locked:false,...p});
const scene=(patch:Partial<TenantWallWorkAuditSceneV1>={}):TenantWallWorkAuditSceneV1=>({context:context(),activeLevelId:level.id,levels:[level,other],walls:[wall()],...patch});
const result=(s:TenantWallWorkAuditSceneV1)=>{const r=inspectTenantWallWorkAgainstReferences(s);if(r.state!=='reference-only')throw Error(r.reason);return r;};
const row=(s:TenantWallWorkAuditSceneV1)=>result(s).rows[0];
function fixed(id:string,polygon:Point[],bottomFlM:number|null,topFlM:number|null,evidence:TenantEvidenceV1=source):TenantContextV1['fixedReferences'][number]{
 return {id,name:id,kind:'column',owner:'landlord',polygon,bottomFlM,topFlM,evidence};
}
const complete=()=>({...context(),commonAreas:[{id:'common',name:'共用側',polygon:rect(0,12,8,4),evidence:source}],fixedReferences:[fixed('pillar',rect(4,2,1,1),0,3.2),fixed('beam',rect(1,6,1,1),2.8,3.2),fixed('shaft',rect(6,8,1,1),null,null,unknown)]});
describe('Tenant wall work envelopes: source-only, no construction authority',()=>{
 it('exact source phase, lock is not ownership, relative FL and full uncut envelope, no source mutation',()=>{
  const s=scene({walls:[wall({phase:'existing',locked:true,baseOffset:.1001}),wall({id:'w2',phase:'demolish'}),wall({id:'w3'}),wall({id:'foreign',levelId:other.id})]});
  const before=JSON.stringify(s),r=result(s);
  expect(r).toMatchObject({contextId:'tenant',levelId:'l2',scope:'authored-wall-work-envelopes-only',heightLimitsAssessed:false,openingsSubtracted:false,approval:'not-assessed',otherLevelWallIds:['foreign']});
  expect(r.rows.map(v=>[v.wallId,v.phase,v.workScope,v.locked,v.owner,v.approval])).toEqual([['w','existing','existing-reference',true,'unrecorded','not-assessed'],['w2','demolish','proposed-work',false,'unrecorded','not-assessed'],['w3','new','proposed-work',false,'unrecorded','not-assessed']]);
  const w=r.rows[0];expect(w.sourceGeometry).toMatchObject({start:{x:1,y:1},end:{x:3,y:1},thicknessMm:120,lengthMm:2000});expect(w.sourceGeometry!.bottomFlMm).toBeCloseTo(100.1,7);expect(w.sourceGeometry!.topFlMm).toBeCloseTo(2700.1,7);
  expect(w.footprintM).toEqual([{x:1,y:1.06},{x:3,y:1.06},{x:3,y:.94},{x:1,y:.94}]);expect(w.state).toBe('no-envelope-intersection-reference');expect(JSON.stringify(s)).toBe(before);
 });
 it('120mm wall exact lease contact, 0.1mm outward and inward or entirely outside',()=>{
  const r=(x:number)=>row(scene({walls:[wall({start:{x,y:2},end:{x,y:4}})]}));
  expect(r(7.94).lease).toMatchObject({relation:'touching',contact:true,outsideAreaMm2:0});
  expect(r(7.94).lease!.edges[1]).toMatchObject({edgeId:'e1',owner:'landlord',contact:true,distanceMm:0});
  expect(r(7.9401).lease).toMatchObject({relation:'crossing',contact:true});expect(r(7.9401).lease!.outsideAreaMm2).toBeCloseTo(200,4);expect(r(7.9401).intersections).toContainEqual({kind:'lease-outside',referenceId:'tenant'});
  expect(r(7.9399).lease).toMatchObject({relation:'inside',contact:false,outsideAreaMm2:0});expect(r(7.9399).lease!.edges[1].distanceMm).toBeCloseTo(.1,6);
  expect(r(8.5).lease!.relation).toBe('outside');
 });
 it('common contact and outward 0.1mm work area are distinct',()=>{
  const r=(y:number)=>row(scene({context:complete(),walls:[wall({start:{x:1,y},end:{x:3,y}})]}));
  const t=r(11.94);expect(t.common[0]).toMatchObject({referenceId:'common',relation:'touching',overlapMm2:0});expect(t.intersections).toEqual([]);expect(t.reviewReasons).toContain('common-envelope-contact:common');
  const o=r(11.9401);expect(o.common[0].relation).toBe('overlap');expect(o.common[0].overlapMm2).toBeCloseTo(200,4);expect(o.intersections).toContainEqual({kind:'common-envelope-overlap',referenceId:'common'});
 });
 it('demolition work envelope intersects known column, but does not infer landlord wall ownership or approval',()=>{
  const r=row(scene({context:complete(),walls:[wall({phase:'demolish',locked:true,start:{x:3.5,y:2.5},end:{x:5.5,y:2.5}})]}));
  expect(r.fixed[0]).toMatchObject({referenceId:'pillar',owner:'landlord',relation:'overlap',vertical:'overlap',bottomFlMm:0,topFlMm:3200,overlapFlMm:2600});expect(r.fixed[0].overlapMm2).toBeCloseTo(120000,4);
  expect(r.intersections).toContainEqual({kind:'fixed-envelope-overlap',referenceId:'pillar'});expect(r).toMatchObject({phase:'demolish',owner:'unrecorded',locked:true,state:'envelope-intersection-reference',approval:'not-assessed',coordination:'not-assessed'});
 });
 it('FL separation/touch/0.1mm overlap against beam; FL unknown remains unknown not a collision claim',()=>{
  const r=(h:number)=>row(scene({context:complete(),walls:[wall({start:{x:1.1,y:6.5},end:{x:1.9,y:6.5},height:h})]}));
  expect(r(2.7999).fixed[1]).toMatchObject({relation:'overlap',vertical:'separated',overlapFlMm:0});expect(r(2.8).fixed[1]).toMatchObject({relation:'overlap',vertical:'touching',overlapFlMm:0});expect(r(2.8).reviewReasons).toContain('fixed-envelope-contact:beam');
  expect(r(2.8001).fixed[1].vertical).toBe('overlap');expect(r(2.8001).fixed[1].overlapFlMm).toBeCloseTo(.1,6);expect(r(2.8001).intersections).toContainEqual({kind:'fixed-envelope-overlap',referenceId:'beam'});
  const u=row(scene({context:complete(),walls:[wall({start:{x:6.1,y:8.5},end:{x:6.9,y:8.5}})]}));
  expect(u.fixed[2]).toMatchObject({relation:'overlap',vertical:'unknown',overlapFlMm:null,bottomFlMm:null,topFlMm:null});expect(u.intersections).toEqual([]);expect(u.reviewReasons).toContain('fixed-fl-unknown:shaft');
 });
 it('arbitrary diagonal uses authored centerline normal; reverse endpoints hold equivalent geometry and measurements',()=>{
  const rad=37.125*Math.PI/180,a={x:2,y:2},b={x:2+2*Math.cos(rad),y:2+2*Math.sin(rad)};
  const p=row(scene({walls:[wall({start:a,end:b,thickness:.3})]})),q=row(scene({walls:[wall({start:b,end:a,thickness:.3})]}));
  expect(p.sourceGeometry!.lengthMm).toBeCloseTo(2000,8);expect(p.sourceGeometry!.thicknessMm).toBe(300);expect(p.footprintM).toHaveLength(4);
  for(let i=0;i<4;i++){const x=p.footprintM![i],y=q.footprintM![(i+2)%4];expect(x.x).toBeCloseTo(y.x,10);expect(x.y).toBeCloseTo(y.y,10);}
  expect(p.lease!.relation).toBe(q.lease!.relation);for(let i=0;i<4;i++)expect(p.lease!.edges[i].distanceMm).toBeCloseTo(q.lease!.edges[i].distanceMm,7);
 });
 it('concave L/notch lease edge crossing despite inside endpoints and signed base offset kept',()=>{
  const c=context([{x:0,y:0},{x:8,y:0},{x:8,y:8},{x:5,y:8},{x:5,y:3},{x:3,y:3},{x:3,y:8},{x:0,y:8}]);
  const r=row(scene({context:c,walls:[wall({start:{x:2,y:4},end:{x:6,y:4},thickness:.1,baseOffset:-.0001})]}));
  expect(r.lease!.relation).toBe('crossing');expect(r.lease!.outsideAreaMm2).toBeCloseTo(200000,4);expect(r.sourceGeometry!.bottomFlMm).toBeCloseTo(-.1,7);expect(r.reviewReasons).toContain('wall-fl-outside-storey-reference');
 });
 it('unknown evidence, unknown phase, malformed geometry and duplicates never yield positive certainty; no row omitted',()=>{
  const c=context();c.edges[1]={...c.edges[1],owner:'unknown',role:'unknown',evidence:unknown};
  const u=row(scene({context:c}));expect(u.state).toBe('review-required');expect(u.reviewReasons).toContain('boundary-owner-unknown:e1');expect(u.reviewReasons).toContain('boundary-evidence-unknown:e1');
  for(const patch of [{thickness:0},{end:{x:1,y:1}},{height:NaN},{baseOffset:Infinity},{phase:'unexpected' as Wall['phase']}]){const r=row(scene({walls:[wall(patch)]}));expect(r).toMatchObject({state:'review-required',footprintM:null,sourceGeometry:null,lease:null,intersections:[]});expect(r.reviewReasons.length).toBeGreaterThan(0);}
  const dup=result(scene({walls:[wall(),wall({levelId:other.id})]}));expect(dup.rows[0].reviewReasons).toContain('invalid-or-duplicate-wall-id');expect(dup.otherLevelWallIds).toEqual(['w']);
 });
 it('standalone, other floor, malformed context, duplicate level, and complexity limit fail closed',()=>{
  expect(inspectTenantWallWorkAgainstReferences(scene({context:undefined}))).toEqual({state:'not-applicable',reason:'standalone',rows:[]});
  expect(inspectTenantWallWorkAgainstReferences(scene({activeLevelId:other.id}))).toEqual({state:'not-applicable',reason:'different-level',rows:[]});
  expect(inspectTenantWallWorkAgainstReferences(scene({context:{...context(),vertices:[]}}))).toMatchObject({state:'hold',reason:'invalid-context'});
  expect(inspectTenantWallWorkAgainstReferences(scene({levels:[level,{...level}]}))).toMatchObject({state:'hold',reason:'invalid-level'});
  expect(inspectTenantWallWorkAgainstReferences(scene({walls:Array.from({length:513},(_,i)=>wall({id:'w'+i}))}))).toMatchObject({state:'hold',reason:'complexity-limit',rows:[]});
 });
});
