import {describe,it,expect} from 'vitest';
import type {Level,Point,TenantContextV1} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {buildTenantLeaseReferenceSvg,TENANT_LEASE_REFERENCE_PROFILE} from './tenantLeaseReferenceSvg';
import {sanitizeTenantContextV1} from './tenantContextV1';
import type {TenantConstraintAuditScene} from './tenantConstraintAuditV1';
const unknown={state:'unknown'} as const;
const ref={state:'reference',label:'貸主作図参考',documentRef:'A-01',recordedOn:'2026-12-25'} as const;
const rect=(x:number,y:number,w:number,h:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const level:Level={id:'level_ground',name:'施設2階',elevation:1.2345,height:3.2,locked:false};
function context(points=rect(0,0,8,12),common=rect(0,12,8,4)):TenantContextV1{
 const vertices=points.map((p,i)=>({...p,id:'v-'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-reference-a',levelId:level.id,facilityName:'駅ビル & モール',unitName:'区画A-01',evidence:ref,vertices,edges:vertices.map((v,i)=>({id:'edge-'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===2?'mall-front':'unknown',owner:i===2?'shared':'unknown',evidence:unknown})),primaryFrontEdgeId:'edge-2',commonAreas:[{id:'common-a',name:'共用通路',polygon:common,evidence:unknown}],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
}
const scene=(c:TenantContextV1|undefined):TenantConstraintAuditScene=>({context:c,activeLevelId:level.id,levels:[level],fixtures:[]});
const build=(s:TenantConstraintAuditScene)=>{const r=buildTenantLeaseReferenceSvg(s);expect(r.ok,JSON.stringify(r)).toBe(true);if(!r.ok)throw new Error(r.reason);return r;};
const getTag=(svg:string,role:string)=>{const t=svg.match(new RegExp(`<[^>]+data-role="${role}"[^>]*>`))?.[0];expect(t).toBeDefined();return t!;};
const attr=(tag:string,key:string)=>tag.match(new RegExp(` ${key}="([^\"]*)"`))?.[1];
const pts=(tag:string)=>attr(tag,'points')!.split(' ').map(v=>v.split(',').map(Number));
const asJSON=(r:string)=>JSON.parse(r.replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
const contract=(svg:string)=>asJSON(svg.match(/<metadata data-role="tenant-lease-reference-contract">([^<]+)<\/metadata>/)![1]);
describe('tenant lease/common reference A3 (separate, not physical or approved)',()=>{
 it('keeps 96/32 m² separate, scale 1:100 physical 1m, exact source positions/evidence and authored JSON invariant',()=>{
  const c=context();c.fixedReferences=[{id:'fix-1',name:'貸主柱',owner:'landlord',kind:'column',polygon:rect(.5,.5,.5,.5),bottomFlM:null,topFlM:null,evidence:unknown}];c.heightLimits=[{id:'height-1',name:'梁下',polygon:rect(2,2,2,1),maxFlM:null,evidence:unknown}];c.utilityHandoffs=[{id:'water-1',name:'給水',kind:'water',location:{x:7.5,y:.5,flM:.3005},capacity:null,evidence:unknown},{id:'gas-unknown',name:'ガス',kind:'gas',location:null,capacity:null,evidence:unknown}];
  expect(sanitizeTenantContextV1(c)).toEqual(c);const s=scene(c),before=JSON.stringify(s),r=build(s),svg=r.svg;expect(JSON.stringify(s)).toBe(before);expect(r).toMatchObject({profile:TENANT_LEASE_REFERENCE_PROFILE,scale:100,leaseReferenceAreaM2:'96',commonReferenceAreaM2:'32',omittedUtilityLocationCount:1,auditState:'reference-only'});expect(svg).toContain('width="420mm" height="297mm" viewBox="0 0 420 297"');expect(svg).toContain('駅ビル &amp; モール');expect(svg).toContain('施工/申請不可');expect(svg).toContain('契約/内法/売場面積とは別');expect(svg).toContain('位置未確認（図示なし）');expect(svg).toContain('data-kind="utility" data-evidence="unknown" data-location="unknown"');expect(svg).not.toMatch(/data-role="utility-location-reference" data-reference-id="gas-unknown"/);
  const lease=getTag(svg,'lease-reference'),common=getTag(svg,'common-reference'),scaleLine=getTag(svg,'physical-scale-1m');expect(asJSON(attr(lease,'data-world-grid')!)).toEqual([[0,0],[80000,0],[80000,120000],[0,120000]]);expect(pts(lease)[1][0]-pts(lease)[0][0]).toBeCloseTo(80,9);expect(pts(lease)[2][1]-pts(lease)[1][1]).toBeCloseTo(120,9);expect(pts(common)[0][1]).toBeCloseTo(pts(lease)[2][1],9);expect(Number(attr(scaleLine,'x2'))-Number(attr(scaleLine,'x1'))).toBeCloseTo(10,9);expect(getTag(svg,'height-limit-reference')).toContain('data-max-fl-mm="unknown"');expect(getTag(svg,'landlord-fixed-reference')).toContain('data-bottom-fl-mm="unknown" data-top-fl-mm="unknown"');expect(getTag(svg,'utility-location-reference')).toContain('data-fl-mm="300.5"');expect(svg).not.toContain('data-role="fixture"');
  const m=contract(svg);expect(m).toMatchObject({coordinateUnit:'0.1mm-grid',paperUnit:'mm',axis:'x-right-y-down',leaseReferenceAreaM2:'96',commonReferenceAreaM2:'32',utilityLocationsOmitted:1,auditCounts:{conflict:0,review:0,noConflict:0}});
  // Invert source XY metadata independently, including all plotted vertices.
  for(const tag of [lease,common,getTag(svg,'landlord-fixed-reference'),getTag(svg,'height-limit-reference')]){const paper=pts(tag),source=asJSON(attr(tag,'data-world-grid')!);paper.forEach(([x,y],i)=>{expect((x-m.paperOrigin[0])*m.scale*10+m.gridOrigin[0]).toBeCloseTo(source[i][0],6);expect((y-m.paperOrigin[1])*m.scale*10+m.gridOrigin[1]).toBeCloseTo(source[i][1],6);});}
 });
 it('handles concave 76/44 m² reference and exact 0.1mm-grid area; diagonal length is explicitly approximate on paper',()=>{
  const l=context([{x:0,y:0},{x:10,y:0},{x:10,y:4},{x:6,y:4},{x:6,y:10},{x:0,y:10}],[{x:6,y:4},{x:10,y:4},{x:10,y:12},{x:0,y:12},{x:0,y:10},{x:6,y:10}]);expect(sanitizeTenantContextV1(l)).toEqual(l);expect(build(scene(l))).toMatchObject({leaseReferenceAreaM2:'76',commonReferenceAreaM2:'44'});
  const f=context(rect(1.0001,-2,7.0005,5.5),rect(1.0001,3.5,7.0005,2));expect(build(scene(f))).toMatchObject({leaseReferenceAreaM2:'38.50275',commonReferenceAreaM2:'14.001'});
  const d=context([{x:0,y:0},{x:7.0005,y:0},{x:6,y:6},{x:0,y:6}],rect(0,6,6,2));const svg=build(scene(d)).svg;expect(svg).toContain('辺長 ≈');expect(svg).toContain('data-length-mm="'+String(Math.hypot(10005,60000)/10)+'"');
 });
 it('reuses existing fixture audit counts without drawing, certifying, or changing fixtures',()=>{
  const c=context(),s=scene(c);s.fixtures=[createFixtureFromPreset(findAssetPreset('hoshizaki-hr120bt-handle683')!,7.5,11.7,level.id)];const before=JSON.stringify(s),r=build(s);expect(JSON.stringify(s)).toBe(before);expect(contract(r.svg).auditCounts.conflict).toBe(1);expect(r.svg).toContain('什器参考レビュー（図示なし）：干渉 1');expect(r.svg).not.toContain(s.fixtures[0].id);
 });
 it('fails closed on standalone, foreign level, broken geometry, no fit, unprintable text and schedule capacity',()=>{
  const c=context();expect(buildTenantLeaseReferenceSvg(scene(undefined))).toMatchObject({ok:false,issue:'not-applicable'});expect(buildTenantLeaseReferenceSvg({...scene(c),activeLevelId:'other'})).toMatchObject({ok:false,issue:'not-applicable'});expect(buildTenantLeaseReferenceSvg({...scene(c),levels:[level,level]})).toMatchObject({ok:false,issue:'invalid-level'});expect(buildTenantLeaseReferenceSvg(scene({...c,vertices:[c.vertices[0],c.vertices[2],c.vertices[1],c.vertices[3]]}))).toMatchObject({ok:false,issue:'invalid-context'});expect(buildTenantLeaseReferenceSvg(scene(context(rect(0,0,150,150),rect(0,150,150,20))))).toMatchObject({ok:false,issue:'scale-hold'});expect(buildTenantLeaseReferenceSvg(scene({...c,facilityName:'ア'.repeat(180)}))).toMatchObject({ok:false,issue:'sheet-content-hold'});expect(buildTenantLeaseReferenceSvg(scene({...c,facilityName:'施設\n名'}))).toMatchObject({ok:false,issue:'sheet-content-hold'});
  const dense={...c,utilityHandoffs:Array.from({length:28},(_,i)=>({id:'u-'+i,name:'引込参考'+i,kind:'power' as const,location:null,capacity:null,evidence:unknown}))};expect(sanitizeTenantContextV1(dense)).toEqual(dense);expect(buildTenantLeaseReferenceSvg(scene(dense))).toMatchObject({ok:false,issue:'sheet-content-hold',reason:'reference-schedule-overflow'});
 });
});
