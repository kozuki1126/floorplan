import {describe,expect,it} from 'vitest';
import type {Point,TenantContextV1} from '../types';
import {deriveTenantFrontageLayout} from './tenantFrontageLayout';
import type {TenantFrontageLayoutV1,TenantFrontageRectMm,TenantFrontageElementV1,TenantFrontageLayoutMaster} from './tenantFrontageLayout';
import {deriveTenantFrontageFrame} from './tenantFrontageFrame';
const unknown={state:'unknown'} as const;
const source={state:'reference',label:'試作参考図（承認なし）',documentRef:'concept-A'} as const;
const level={id:'floor2',elevation:4.2505,height:3.5};
const rect=(s0:number,s1:number,z0:number,z1:number):TenantFrontageRectMm=>({startStationMm:s0,endStationMm:s1,bottomFlMm:z0,topFlMm:z1});
const polygon=(w=8,h=12):Point[]=>[{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}];
const ctx=(points=polygon(),fronts=[2]):TenantContextV1=>{
 const vertices=points.map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'unit-a',levelId:level.id,facilityName:'参考モール',unitName:'試作区画',evidence:source,vertices,
  edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length].id,role:fronts.includes(i)?'mall-front':'unknown',owner:'tenant',evidence:source})),
  primaryFrontEdgeId:fronts.length?'e'+fronts[0]:null,commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
};
const panel=(id:string,r:TenantFrontageRectMm):TenantFrontageElementV1=>({id,kind:'panel',panelKind:'glass',rect:r,evidence:source});
const entry=(id:string,r:TenantFrontageRectMm):TenantFrontageElementV1=>({id,kind:'entrance',rect:r,evidence:source});
const sign=(id:string,r:TenantFrontageRectMm):TenantFrontageElementV1=>({id,kind:'sign',rect:r,evidence:source});
const shutter=(id:string,openingId:string,r:TenantFrontageRectMm):TenantFrontageElementV1=>({id,kind:'security-shutter',entranceId:openingId,pose:'closed-reference',rect:r,evidence:source});
const layout=(elements:TenantFrontageElementV1[],edgeId='e2',heightMm:number|null=3000):TenantFrontageLayoutV1=>
 ({schemaVersion:1,coordinateUnit:'mm',id:'layout-'+edgeId,tenantId:'unit-a',levelId:level.id,edgeId,heightMm,evidence:source,elements});
const get=(context:TenantContextV1,v:TenantFrontageLayoutV1):TenantFrontageLayoutMaster=>{
 const r=deriveTenantFrontageLayout(context,level,v);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);return r.master;
};
describe('tenant frontage layout master',()=>{
 it('inline 8m: distinct panels and entrance, intentional sign overlay and linked static shutter',()=>{
  const c=ctx(), opening=rect(2000,3600,0,2300);
  c.commonAreas=[{id:'common',name:'4m共用通路参考',polygon:[{x:0,y:12},{x:8,y:12},{x:8,y:16},{x:0,y:16}],evidence:unknown}];
  const v=layout([panel('left',rect(0,2000,0,3000)),entry('door',opening),panel('above',rect(2000,3600,2300,3000)),
   panel('right',rect(3600,8000,0,3000)),sign('brand',rect(2000,3600,2500,2900)),shutter('shutter','door',opening)]);
  const before=JSON.stringify([c,v]),m=get(c,v);
  expect(m.frame.edgeId).toBe('e2');expect(m.layout).toEqual(v);expect(m.layout).not.toBe(v);
  expect(m.status).toBe('needs-review');expect(m.reviewIssues).toContain('shutter-operation-fire-rating-unverified:shutter');
  expect(m.partitionAreaMm2).toBe(24_000_000);expect(m.entranceAreaMm2).toBe(3_680_000);expect(m.panelAreaMm2).toBe(20_320_000);expect(m.unallocatedAreaMm2).toBe(0);
  const door=m.elements.find(e=>e.id==='door')!;
  expect(door).toMatchObject({layer:'partition',widthMm:1600,heightMm:2300,areaMm2:3_680_000,viewRect:{leftMm:4400,rightMm:6000,bottomFlMm:0,topFlMm:2300},planEndpoints:{start:{x:6,y:12},end:{x:4.4,y:12}}});
  expect(m.elements.find(e=>e.id==='brand')?.layer).toBe('overlay');
  expect(m.elements.find(e=>e.id==='shutter')?.layer).toBe('overlay');
  expect(JSON.stringify([c,v])).toBe(before);
 });
 it('corner two faces keep distinct edge lengths and authored station projections',()=>{
  const c=ctx(polygon(),[1,2]);
  const a=get(c,layout([panel('right-edge',rect(0,12000,0,3000))],'e1'));
  const b=get(c,layout([panel('bottom-edge',rect(0,8000,0,3000))],'e2'));
  expect(a.frame.lengthMmExact).toBe(12000);expect(b.frame.lengthMmExact).toBe(8000);
  expect(a.elements[0].planEndpoints).toEqual({start:{x:8,y:0},end:{x:8,y:12}});
  expect(b.elements[0].planEndpoints).toEqual({start:{x:8,y:12},end:{x:0,y:12}});
  expect(c.primaryFrontEdgeId).toBe('e1');
  expect(deriveTenantFrontageLayout(c,level,layout([panel('bad',rect(0,12000,0,3000))],'e2'))).toMatchObject({ok:false,issue:'outside-station'});
 });
 it('opposite directions retain physical view and station identity, with exact .1mm rects',()=>{
  const a=get(ctx(),layout([panel('panel',rect(1000.1,3000.2,50.5,2500.5))]));
  const reverse=ctx([{x:0,y:12},{x:8,y:12},{x:8,y:0},{x:0,y:0}],[0]);
  const b=get(reverse,layout([panel('panel',rect(4999.8,6999.9,50.5,2500.5))],'e0'));
  const ar=a.elements[0],br=b.elements[0];
  expect(ar.rect?.startStationMm).toBe(1000.1);expect(br.rect?.startStationMm).toBe(4999.8);
  expect(ar.widthMm).toBeCloseTo(2000.1,8);expect(ar.heightMm).toBe(2450);
  expect(ar.viewRect?.leftMm).toBeCloseTo(br.viewRect!.leftMm,8);expect(ar.viewRect?.rightMm).toBeCloseTo(br.viewRect!.rightMm,8);
  expect(ar.planEndpoints?.start.x).toBeCloseTo(br.planEndpoints!.end.x,8);
  expect(ar.planEndpoints?.end.x).toBeCloseTo(br.planEndpoints!.start.x,8);
  expect(ar.planEndpoints?.start.y).toBe(12);
 });
 it('oblique edge exact endpoint is not silently rounded; 0.1mm overshoot fails',()=>{
  const c=ctx([{x:.0001,y:.0002},{x:5.1234,y:3.9876},{x:2,y:7}],[0]);
  const r=deriveTenantFrontageFrame(c,level,'e0');if(!r.ok)throw Error(r.issue);
  const L=r.frame.lengthMmExact;
  expect(L).not.toBe(Math.round(L));
  const m=get(c,layout([panel('diagonal',rect(0,L,0,3000))],'e0'));
  expect(m.elements[0].widthMm).toBe(L);
  expect(m.elements[0].planEndpoints?.end.x).toBeCloseTo(c.vertices[1].x,10);
  const over=Math.ceil(L*10)/10+.1;
  expect(deriveTenantFrontageLayout(c,level,layout([panel('outside',rect(0,over,0,3000))],'e0'))).toMatchObject({ok:false,issue:'outside-station'});
 });
 it('touching is allowed but 0.1mm partition overlap or out-of-range fails; no partial master',()=>{
  const c=ctx(),a=panel('a',rect(0,2000,0,3000));
  expect(get(c,layout([a,entry('b',rect(2000,3600,0,2300))])).elements).toHaveLength(2);
  for(const [r,issue] of [[rect(1999.9,3600,0,2300),'partition-overlap'],[rect(-.1,100,0,100),'outside-station'],[rect(7999.9,8000.1,0,100),'outside-station'],[rect(3000,3600,0,3000.1),'outside-height'],[rect(3000,3600,-.1,3000),'outside-height']] as const){
   const result=deriveTenantFrontageLayout(c,level,layout([a,entry('b',r)]));expect(result).toMatchObject({ok:false,issue});expect('master' in result).toBe(false);
  }
  expect(deriveTenantFrontageLayout(c,level,layout([a,entry('b',rect(3000.05,3600,0,2300))]))).toMatchObject({ok:false,issue:'invalid-element'});
 });
 it('overlay partition accounting, sign conflicts, exact shutter link and distinct IDs',()=>{
  const c=ctx(),r=rect(2000,3600,0,2300),door=entry('door',r);
  expect(deriveTenantFrontageLayout(c,level,layout([door,sign('s',rect(2000,3600,2200,2500))]))).toMatchObject({ok:false,issue:'sign-over-entrance'});
  expect(deriveTenantFrontageLayout(c,level,layout([sign('s1',rect(0,1000,2500,2900)),sign('s2',rect(999.9,2000,2500,2900))]))).toMatchObject({ok:false,issue:'sign-overlap'});
  expect(deriveTenantFrontageLayout(c,level,layout([door,shutter('s','wrong',r)]))).toMatchObject({ok:false,issue:'shutter-link-invalid'});
  expect(deriveTenantFrontageLayout(c,level,layout([door,shutter('s','door',rect(2000,3600,0,2299.9))]))).toMatchObject({ok:false,issue:'shutter-opening-mismatch'});
  expect(deriveTenantFrontageLayout(c,level,layout([door,shutter('s1','door',r),shutter('s2','door',r)]))).toMatchObject({ok:false,issue:'duplicate-shutter'});
  expect(deriveTenantFrontageLayout(c,level,layout([door,panel('door',rect(0,1000,0,1000))]))).toMatchObject({ok:false,issue:'duplicate-id'});
 });
 it('unknown element and height source stay unresolved, never allocated area',()=>{
  const c=ctx(),v=layout([{id:'unknown-1',kind:'unknown',rect:null,evidence:unknown},{id:'unknown-2',kind:'unknown',rect:rect(1000,1200,0,300),evidence:unknown},panel('panel',rect(0,1000,0,1000))],'e2',null);
  const m=get(c,v);expect(m.status).toBe('needs-review');expect(m.unallocatedAreaMm2).toBeNull();expect(m.partitionAreaMm2).toBe(1_000_000);
  expect(m.reviewIssues).toContain('frontage-height-unknown');expect(m.reviewIssues).toContain('element-type-unknown:unknown-1');
  expect(m.elements[0]).toMatchObject({layer:'reference-only',rect:null,areaMm2:null,viewRect:null});
  expect(m.elements[1]).toMatchObject({layer:'reference-only',widthMm:200,areaMm2:null});
  expect(deriveTenantFrontageLayout(c,level,layout([panel('too-tall',rect(0,1000,0,3500.1))],'e2',null))).toMatchObject({ok:false,issue:'outside-height'});
  expect(deriveTenantFrontageLayout(c,level,layout([],'e2',3500.1))).toMatchObject({ok:false,issue:'invalid-height'});
 });
 it('rejects malformed input, foreign identity and owner HOLD without automatic substitution',()=>{
  const c=ctx(polygon(),[1,2]),v=layout([]);
  for(const change of [{tenantId:'other'},{levelId:'other'}])expect(deriveTenantFrontageLayout(c,level,{...v,...change})).toMatchObject({ok:false,issue:'identity-mismatch'});
  expect(deriveTenantFrontageLayout(c,level,{...v,edgeId:'stale'})).toMatchObject({ok:false,issue:'frontage-frame-hold',frameIssue:'stale-edge'});
  expect(deriveTenantFrontageLayout(c,level,{...v,edgeId:'e0'})).toMatchObject({ok:false,issue:'frontage-frame-hold',frameIssue:'not-mall-front'});
  c.edges[2].owner='unknown';expect(deriveTenantFrontageLayout(c,level,v)).toMatchObject({ok:false,issue:'frontage-frame-hold',frameIssue:'owner-unconfirmed'});
  c.edges[2].owner='landlord';expect(deriveTenantFrontageLayout(c,level,v)).toMatchObject({ok:false,issue:'frontage-frame-hold',frameIssue:'landlord-reference-only'});
  c.edges[2].owner='shared';expect(get(c,v).frame.status).toBe('concept-reference-only');
  expect(deriveTenantFrontageLayout(c,level,{...v,coordinateUnit:'m'})).toMatchObject({ok:false,issue:'invalid-layout'});
  expect(deriveTenantFrontageLayout(c,level,{...v,approved:true})).toMatchObject({ok:false,issue:'invalid-layout'});
  expect(deriveTenantFrontageLayout(c,level,{...v,elements:[{...panel('p',rect(0,100,0,100)),panelKind:['glass']}]})).toMatchObject({ok:false,issue:'invalid-element'});
 });
});
