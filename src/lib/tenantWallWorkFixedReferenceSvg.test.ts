import {describe,it,expect} from 'vitest';
import type {Level,TenantContextV1,TenantEvidenceV1,Wall,Point} from '../types';
import {buildTenantWallWorkFixedReferenceSvg} from './tenantWallWorkFixedReferenceSvg';
import type {TenantWallWorkAuditSceneV1} from './tenantConstraintAuditV1';
const source:TenantEvidenceV1={state:'reference',label:'合成資料・未承認',documentRef:'QA-WORK',recordedOn:'2026-12-26'};
const level:Level={id:'l2',name:'2F',height:3.2,elevation:4.2505,locked:false};
const rect=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
function context():TenantContextV1{
 const vertices=rect(0,0,8,12).map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'施設',unitName:'区画',evidence:source,vertices,edges:vertices.map((p,i)=>({id:'e'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===2?'mall-front':'party-wall',owner:'landlord',evidence:source})),primaryFrontEdgeId:'e2',commonAreas:[],heightLimits:[],utilityHandoffs:[],fixedReferences:[{id:'pillar',name:'貸主柱',kind:'column',owner:'landlord',polygon:rect(4,2,1,1),bottomFlM:0,topFlM:3.2,evidence:source}]};
}
const wall=(p:Partial<Wall>={}):Wall=>({id:'demolish-pillar',name:'登録撤去壁',levelId:level.id,start:{x:3.5,y:2.5},end:{x:5.5,y:2.5},thickness:.12,height:2.6,baseOffset:0,phase:'demolish',locked:true,...p});
const scene=(p:Partial<TenantWallWorkAuditSceneV1>={}):TenantWallWorkAuditSceneV1=>({context:context(),activeLevelId:level.id,levels:[level],walls:[wall()],...p});
const result=(s=scene(),fixture='pillar')=>{const r=buildTenantWallWorkFixedReferenceSvg(s,'demolish-pillar',fixture);if(!r.ok)throw Error(r.reason);return r;};
const tag=(svg:string,role:string)=>{const t=svg.match(new RegExp('<[^>]+data-role="'+role+'"[^>]*>'))?.[0];if(!t)throw Error(role);return t;};
const attr=(t:string,k:string)=>{const v=t.match(new RegExp('(?:^| )'+k+'="([^"]*)"'))?.[1];if(v===undefined)throw Error(k);return v;};
const n=(t:string,k:string)=>Number(attr(t,k));
const positions=(t:string)=>attr(t,'points').split(' ').map(v=>v.split(',').map(Number));
describe('explicit registered wall full-work envelope and landlord-fixed source A3 reference',()=>{
 it('exact source, paper dimensions and FL aligned intervals; no ownership, quantity, section, claim or mutation',()=>{
  const s=scene(),before=JSON.stringify(s),r=result(s),v=r.svg;
  expect(r.scale).toBe(20);expect(v).toContain('width="420mm" height="297mm" viewBox="0 0 420 297"');expect(v).toContain('data-wall-owner="unrecorded" data-reference-owner="landlord" data-approval="not-assessed"');
  expect(v).toContain('data-level-datum-mm="4250.5"');expect(v).toContain('data-openings-subtracted="false"');expect(v).toContain('横断面ではない');expect(v).toContain('工事数量・構造・実体積');expect(v).toContain('施工・申請不可');
  const p=positions(tag(v,'wall-work-envelope-plan'));expect(Math.max(...p.map(a=>a[0]))-Math.min(...p.map(a=>a[0]))).toBeCloseTo(100,9);expect(Math.max(...p.map(a=>a[1]))-Math.min(...p.map(a=>a[1]))).toBeCloseTo(6,9);
  const f=positions(tag(v,'landlord-fixed-plan'));expect(Math.max(...f.map(a=>a[0]))-Math.min(...f.map(a=>a[0]))).toBeCloseTo(50,9);expect(Math.max(...f.map(a=>a[1]))-Math.min(...f.map(a=>a[1]))).toBeCloseTo(50,9);
  const wfl=tag(v,'wall-fl-interval'),ffl=tag(v,'fixed-fl-interval');expect(n(wfl,'height')).toBeCloseTo(130,9);expect(n(ffl,'height')).toBeCloseTo(160,9);
  expect(n(wfl,'y')+n(wfl,'height')).toBeCloseTo(n(ffl,'y')+n(ffl,'height'),9);
  expect(v).toContain('120000 mm²');expect(v).toContain('FL 重複 ／ 重複 2600 mm');expect(v).toContain('data-paper-length-mm="50" data-model-length-mm="1000"');
  expect(JSON.stringify(s)).toBe(before);
 });
 it('exact fixed reference bounds and scale fallback; one selected ID, no automatic references',()=>{
  const c=context();c.fixedReferences[0].topFlM=3.2;c.fixedReferences.push({...c.fixedReferences[0],id:'other',polygon:rect(0,0,1,1)});
  const r=result(scene({context:c}));expect(r.svg).not.toContain('data-reference-id="other"');
  const s=scene({walls:[wall({start:{x:1,y:2.5},end:{x:7,y:2.5}})]});const f=result(s);expect(f.scale).toBe(50);expect(f.svg).toContain('data-paper-length-mm="50" data-model-length-mm="2500"');
  expect(buildTenantWallWorkFixedReferenceSvg(scene(),'','pillar')).toMatchObject({ok:false,reason:'explicit-ids-required'});
  expect(buildTenantWallWorkFixedReferenceSvg(scene(),'not-registered','pillar')).toMatchObject({ok:false,reason:'source-id-hold'});
  expect(buildTenantWallWorkFixedReferenceSvg(scene(),'demolish-pillar','missing')).toMatchObject({ok:false,reason:'source-id-hold'});
 });
 it('fresh authored geometry: adjacent FLs exactly touch or separate, no false volume claim',()=>{
  for(const [height,rel]of [[2.7999,'separated'],[2.8,'touching'],[2.8001,'overlap']]as const){
   const c=context();c.fixedReferences[0].bottomFlM=2.8;const r=result(scene({context:c,walls:[wall({height})]}));
   expect(r.svg).toContain('data-fl-relation="'+rel+'"');
   const t=tag(r.svg,'wall-fl-interval');expect(n(t,'data-top-fl-mm')).toBeCloseTo(height*1000,7);
  }
  const c=context();c.fixedReferences[0].bottomFlM=2.8;const f=result(scene({context:c,walls:[wall({height:2.8001})]}));expect(f.svg).toContain('重複 0.1 mm');
 });
 it('stale/far/touch-only, missing provenance, invalid geometry, duplicate walls and source unfit refuse export',()=>{
  const checks:TenantWallWorkAuditSceneV1[]=[
   scene({walls:[wall({start:{x:1,y:1},end:{x:3,y:1}})]}),
   scene({walls:[wall({start:{x:3.5,y:1.94},end:{x:5.5,y:1.94}})]}),
   scene({context:undefined}),scene({walls:[wall({thickness:0})]}),scene({walls:[wall(),wall()]}),scene({walls:[wall({start:{x:-100,y:2.5},end:{x:100,y:2.5}})]}),
  ];
  const c=context();c.fixedReferences[0].bottomFlM=null;c.fixedReferences[0].topFlM=null;checks.push(scene({context:c}));
  const u=context();u.fixedReferences[0].evidence={state:'unknown'};checks.push(scene({context:u}));
  const far=context();far.evidence={state:'unknown'};checks.push(scene({context:far}));
  for(const input of checks){const r=buildTenantWallWorkFixedReferenceSvg(input,'demolish-pillar','pillar');expect(r.ok).toBe(false);expect(r).not.toHaveProperty('svg');}
 });
 it('actual input strings escaped; unfit evidence is HOLD, not clipped or truncated',()=>{
  const s=scene();s.context!.fixedReferences[0].evidence={state:'reference',label:'<柱>&資料'};
  const v=result(s).svg;expect(v).toContain('&lt;柱&gt;&amp;資料');expect(v).not.toContain('<柱>');
  s.context!.fixedReferences[0].evidence={state:'reference',label:'長'.repeat(150)};
  expect(buildTenantWallWorkFixedReferenceSvg(s,'demolish-pillar','pillar')).toMatchObject({ok:false,reason:'source-text-hold'});
 });
});
