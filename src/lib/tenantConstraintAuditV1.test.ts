import {describe,it,expect} from 'vitest';
import type {Fixture,Level,Point,TenantContextV1,TenantEvidenceV1} from '../types';
import {inspectTenantLayoutAgainstLease,type TenantConstraintAuditScene} from './tenantConstraintAuditV1';
const source:TenantEvidenceV1={state:'reference',label:'図面例・未承認'};
const unknown:TenantEvidenceV1={state:'unknown'};
const level:Level={id:'level2',name:'2F',height:3.2,elevation:4.25,locked:false};
const other:Level={id:'level1',name:'1F',height:3,elevation:0,locked:false};
const rectangle=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
function context(points=rectangle(0,0,8,12)):TenantContextV1{
 const vertices=points.map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'施設',unitName:'区画',evidence:source,vertices,
  edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===0?'mall-front':'party-wall',owner:'tenant',evidence:source})),
  primaryFrontEdgeId:'e0',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
}
const fixture=(p:Partial<Fixture>={}):Fixture=>({id:'f',name:'試験什器',kind:'custom',levelId:level.id,x:1,y:1,width:1,depth:1,height:1,rotation:0,color:'#777777',locked:false,phase:'new',placementMode:'floor',...p});
const scene=(p:Partial<TenantConstraintAuditScene>={}):TenantConstraintAuditScene=>({context:context(),activeLevelId:level.id,levels:[level,other],fixtures:[fixture()],...p});
const result=(s:TenantConstraintAuditScene)=>{const r=inspectTenantLayoutAgainstLease(s);if(r.state!=='reference-only')throw Error(r.reason);return r;};
const row=(s:TenantConstraintAuditScene)=>result(s).rows[0];
describe('P1b tenant authored fixture read-only reference audit',()=>{
 it('standalone, foreign level, stale/duplicate level and malformed context are distinct, no automatic defaults',()=>{
  expect(inspectTenantLayoutAgainstLease(scene({context:undefined}))).toEqual({state:'not-applicable',reason:'standalone',rows:[]});
  expect(inspectTenantLayoutAgainstLease(scene({activeLevelId:other.id}))).toEqual({state:'not-applicable',reason:'different-level',rows:[]});
  expect(inspectTenantLayoutAgainstLease(scene({activeLevelId:'missing'}))).toMatchObject({state:'hold',reason:'invalid-level'});
  expect(inspectTenantLayoutAgainstLease(scene({levels:[other]}))).toMatchObject({state:'hold',reason:'invalid-level'});
  expect(inspectTenantLayoutAgainstLease(scene({levels:[level,{...level}]}))).toMatchObject({state:'hold',reason:'invalid-level'});
  expect(inspectTenantLayoutAgainstLease(scene({context:{...context(),vertices:[]}}))).toMatchObject({state:'hold',reason:'invalid-context'});
 });
 it('reference inside, minimum distance and nearest stable edges, explicit FL, no mutation or compliance claim',()=>{
  const s=scene(),before=JSON.stringify(s),r=result(s),f=r.rows[0];
  expect(f).toMatchObject({state:'no-geometric-conflict-reference',fl:{bottomMm:0,topMm:1000,reference:'floor'},lease:{relation:'inside',contact:false,minBoundaryDistanceMm:1000,outsideAreaMm2:0,nearestEdgeIds:['e0','e3']},conflicts:[],uncertainties:[]});
  expect(r.approval).toBe('not-assessed');expect(JSON.stringify(s)).toBe(before);
  expect(f.lease?.edges[0]).toMatchObject({edgeId:'e0',role:'mall-front',owner:'tenant',source:'reference',distanceMm:1000});
 });
 it('0.1mm crossing vs exact touch vs outside (including outside touching) distinct',()=>{
  const touching=row(scene({fixtures:[fixture({x:0,y:2})]}));expect(touching.lease).toMatchObject({relation:'touching',contact:true,minBoundaryDistanceMm:0,outsideAreaMm2:0});
  const marginal=row(scene({fixtures:[fixture({x:-.0001,y:2})]}));expect(marginal.lease).toMatchObject({relation:'crossing',contact:true,minBoundaryDistanceMm:0});
  expect(marginal.lease?.outsideAreaMm2).toBeCloseTo(100,4);expect(marginal.conflicts).toContainEqual({kind:'lease-outside',referenceId:'tenant'});
  const outside=row(scene({fixtures:[fixture({x:-2,y:2})]}));expect(outside.lease).toMatchObject({relation:'outside',contact:false,minBoundaryDistanceMm:1000,outsideAreaMm2:1e6});
  const outsideTouch=row(scene({fixtures:[fixture({x:-1,y:2})]}));expect(outsideTouch.lease).toMatchObject({relation:'outside',contact:true,minBoundaryDistanceMm:0,outsideAreaMm2:1e6});
 });
 it('actual rotated corners, not AABB; concave notch crossing detected despite all corners inside',()=>{
  const diamond=context([{x:0,y:2},{x:2,y:0},{x:4,y:2},{x:2,y:4}]);
  const rotated=row(scene({context:diamond,fixtures:[fixture({x:1,y:1,width:2,depth:2,rotation:45})]}));expect(rotated.lease?.relation).toBe('inside');expect(rotated.conflicts).toEqual([]);
  expect(rotated.lease?.minBoundaryDistanceMm).toBeCloseTo((Math.SQRT2-1)*1000,5);
  const notch=context([{x:0,y:0},{x:8,y:0},{x:8,y:8},{x:5,y:8},{x:5,y:3},{x:3,y:3},{x:3,y:8},{x:0,y:8}]);
  const crossing=row(scene({context:notch,fixtures:[fixture({x:2,y:4,width:4,depth:1})]}));expect(crossing.lease?.relation).toBe('crossing');expect(crossing.lease?.outsideAreaMm2).toBeCloseTo(2e6,4);
 });
 it('overlap topology catches containment and identical rings; common-area contact is not positive area',()=>{
  const c=context();c.commonAreas=[{id:'mall',name:'通路',polygon:rectangle(0,-4,8,4),evidence:source}];
  const touch=row(scene({context:c,fixtures:[fixture({x:1,y:0})]}));expect(touch.common[0]).toMatchObject({relation:'touching',distanceMm:0,overlapMm2:0});expect(touch.conflicts).toEqual([]);
  const intrude=row(scene({context:c,fixtures:[fixture({x:1,y:-.0001})]}));expect(intrude.common[0].relation).toBe('overlap');expect(intrude.common[0].overlapMm2).toBeCloseTo(100,4);expect(intrude.conflicts).toContainEqual({kind:'common-area-overlap',referenceId:'mall'});
  const same=row(scene({context:c,fixtures:[fixture({x:0,y:-4,width:8,depth:4})]}));expect(same.common[0]).toMatchObject({relation:'overlap',overlapMm2:32e6});
  const contains=row(scene({fixtures:[fixture({x:-1,y:-1,width:10,depth:14})]}));expect(contains.lease?.relation).toBe('crossing');
 });
 it('unknown ownership and source do not erase geometric conflict or claim approval',()=>{
  const c=context();c.evidence=unknown;c.edges[0].owner='unknown';c.edges[0].evidence=unknown;
  const f=row(scene({context:c}));expect(f.state).toBe('review-required');expect(f.lease?.relation).toBe('inside');expect(f.uncertainties).toContain('boundary-owner-unknown:e0');
  const crossed=row(scene({context:c,fixtures:[fixture({x:-.0001})]}));expect(crossed.state).toBe('geometric-conflict');expect(crossed.uncertainties).toContain('lease-evidence-unknown');
  const owner=context();owner.edges[0].owner='landlord';const touch=row(scene({context:owner,fixtures:[fixture({y:0})]}));expect(touch.state).toBe('review-required');expect(touch.uncertainties).toContain('ownership-boundary-contact:e0');expect(touch.conflicts).toEqual([]);
 });
 it('fixed reference requires positive plan AND vertical volume overlap; FL touch/separate vs 0.1mm conflict',()=>{
  const c=context();c.fixedReferences=[{id:'beam',name:'貸主梁',kind:'beam',owner:'landlord',polygon:rectangle(1,1,1,1),bottomFlM:1,topFlM:1.5,evidence:source}];
  const f=row(scene({context:c}));expect(f.fixed[0]).toMatchObject({relation:'overlap',vertical:'touching',overlapFlMm:0});expect(f.conflicts).toEqual([]);
  const above={...c,fixedReferences:[{...c.fixedReferences[0],bottomFlM:1.0001}]};expect(row(scene({context:above})).fixed[0].vertical).toBe('separated');
  const below={...c,fixedReferences:[{...c.fixedReferences[0],bottomFlM:.9999}]};const overlap=row(scene({context:below}));expect(overlap.fixed[0].vertical).toBe('overlap');expect(overlap.fixed[0].overlapFlMm).toBeCloseTo(.1,7);expect(overlap.conflicts).toContainEqual({kind:'fixed-volume-overlap',referenceId:'beam'});
  const unknownFl={...c,fixedReferences:[{...c.fixedReferences[0],bottomFlM:null,topFlM:null}]};const hold=row(scene({context:unknownFl}));expect(hold.fixed[0].vertical).toBe('unknown');expect(hold.state).toBe('review-required');expect(hold.conflicts).toEqual([]);
 });
 it('height limits 0.1mm at exact boundary, separate source unknown; storey exceed separately measured',()=>{
  const c=context();c.heightLimits=[{id:'low',name:'低天井指定',polygon:rectangle(0,0,3,3),maxFlM:1,evidence:source}];
  expect(row(scene({context:c})).heights[0]).toMatchObject({status:'touching',remainingMm:0});
  const f=row(scene({context:c,fixtures:[fixture({height:1.0001})]}));expect(f.heights[0].status).toBe('exceeds');expect(f.heights[0].remainingMm).toBeCloseTo(-.1,7);expect(f.conflicts).toContainEqual({kind:'height-limit-exceeded',referenceId:'low'});
  const limitUnknown={...c,heightLimits:[{...c.heightLimits[0],maxFlM:null}]};const hold=row(scene({context:limitUnknown}));expect(hold.heights[0].status).toBe('unknown');expect(hold.state).toBe('review-required');
  const storey=row(scene({fixtures:[fixture({height:3.2001})]}));expect(storey.conflicts).toContainEqual({kind:'storey-height-exceeded',referenceId:level.id});
 });
 it('unsupported surface/implicit floor/missing or invalid height never invent FL; known geometric support can supply authored FL',()=>{
  for(const f of [fixture({placementMode:'surface',supportFixtureId:'missing'}),fixture({height:undefined}),fixture({height:NaN}),fixture({placementMode:undefined}),fixture({placementMode:'wall',hostWallId:'not-found',hostWallSide:1,wallMountBaseElevation:.8})]){
   const r=row(scene({fixtures:[f]}));expect(r.fl).toBeNull();expect(r.uncertainties).toContain('fixture-fl-unknown');
  }
  const support=fixture({id:'base',kind:'counter',x:1,y:1,width:2,depth:2,height:.8});
  const child=fixture({x:1.5,y:1.5,width:.5,depth:.5,height:.4,placementMode:'surface',supportFixtureId:'base'});
  const r=result(scene({fixtures:[child,support]}));expect(r.rows[0].fl).toMatchObject({bottomMm:800,reference:'surface'});expect(r.rows[0].fl?.topMm).toBeCloseTo(1200,8);
  const overhang={...child,x:.9999};expect(result(scene({fixtures:[overhang,support]})).rows[0].fl).toBeNull();
  expect(result(scene({fixtures:[child,{...support,placementMode:undefined}]})).rows[0].fl).toBeNull();
 });
 it('other levels, demolished, duplicate ids and invalid footprints explicit; complexity fails closed',()=>{
  const r=result(scene({fixtures:[fixture(),fixture({id:'gone',phase:'demolish'}),fixture({id:'other',levelId:other.id}),fixture({id:'invalid',width:0}),fixture({id:'dup'}),fixture({id:'dup'})]}));
  expect(r.excludedDemolishIds).toEqual(['gone']);expect(r.excludedOtherLevelIds).toEqual(['other']);
  expect(r.rows[1]).toMatchObject({state:'review-required',footprint:null,uncertainties:['invalid-authored-footprint']});
  expect(r.rows[2]).toMatchObject({state:'review-required',footprint:null,uncertainties:['duplicate-fixture-id']});
  expect(inspectTenantLayoutAgainstLease(scene({fixtures:Array.from({length:513},(_,i)=>fixture({id:'f'+i}))}))).toMatchObject({state:'hold',reason:'complexity-limit'});
 });
});
