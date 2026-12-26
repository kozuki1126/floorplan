import {describe,it,expect} from 'vitest';
import type {Point,TenantContextV1,TenantFrontageLayoutV1,TenantEvidenceV1} from '../types';
import {deriveTenantFrontageEntranceLocator,type TenantFrontageEntranceLocatorSceneV1,type TenantFrontageEntranceLocatorSelectionV1} from './tenantFrontageEntranceLocator';
const level={id:'l2',height:3.2,elevation:4.2505};
const source:TenantEvidenceV1={state:'reference',label:'合成資料・未承認'},unknown:TenantEvidenceV1={state:'unknown'};
const rect=(x:number,y:number,w:number,h:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
function context(points=rect(0,0,8,12),fronts=[2]):TenantContextV1{
 const vertices=points.map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'施設',unitName:'区画',evidence:source,vertices,
 edges:vertices.map((p,i)=>({id:'e'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%vertices.length].id,role:fronts.includes(i)?'mall-front':'party-wall',owner:'tenant',evidence:source})),
 primaryFrontEdgeId:'e'+fronts[0],commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
}
const layout=(edge='e2',start=2000.1,end=3600.2):TenantFrontageLayoutV1=>({
 schemaVersion:1,coordinateUnit:'mm',id:'layout-'+edge,tenantId:'tenant',levelId:level.id,edgeId:edge,heightMm:2800,evidence:source,
 elements:[{id:'entry-'+edge,kind:'entrance',rect:{startStationMm:start,endStationMm:end,bottomFlMm:0,topFlMm:2100.5},evidence:source},
 {id:'shutter-'+edge,kind:'security-shutter',pose:'closed-reference',entranceId:'entry-'+edge,rect:{startStationMm:start,endStationMm:end,bottomFlMm:0,topFlMm:2100.5},evidence:source}]
});
const scene=(patch:Partial<TenantFrontageEntranceLocatorSceneV1>={}):TenantFrontageEntranceLocatorSceneV1=>({projectId:'project',activeLevelId:level.id,context:context(),layouts:[layout()],levels:[level],...patch});
const choice=(edge='e2'):TenantFrontageEntranceLocatorSelectionV1=>({projectId:'project',tenantId:'tenant',levelId:level.id,edgeId:edge,layoutId:'layout-'+edge,entranceId:'entry-'+edge});
const get=(s=scene(),c=choice())=>{const r=deriveTenantFrontageEntranceLocator(s,c);if(!r.ok)throw Error(r.reason);return r;};
describe('explicit conceptual entrance plan/elevation coordinate locator',()=>{
 it('same source entrance station, FL and remaining spans, exact world points with mirrored display, no physical entrance creation',()=>{
  const c=context();c.commonAreas=[{id:'common',name:'4m共用参考',polygon:rect(0,12,8,4),evidence:source}];
  const s=scene({context:c}),before=JSON.stringify(s),r=get(s);
  expect(r).toMatchObject({scope:'concept-entrance-boundary-projection-only',viewReversed:true,edgeLengthMm:8000,levelDatumMm:4250.5,approval:'not-assessed',physicalOpening:'not-assessed',clearance:'not-assessed',edgeOwner:'tenant'});
  expect(r.rect).toEqual({startStationMm:2000.1,endStationMm:3600.2,bottomFlMm:0,topFlMm:2100.5});
  expect(r.canonical.startMarginMm).toBe(2000.1);expect(r.canonical.endMarginMm).toBeCloseTo(4399.8,8);expect(r.canonical.widthMm).toBeCloseTo(1600.1,8);
  expect(r.view.leftMarginMm).toBeCloseTo(4399.8,8);expect(r.view.rightMarginMm).toBeCloseTo(2000.1,8);
  expect(r.plan.entranceStart.x).toBeCloseTo(5.9999,9);expect(r.plan.entranceEnd.x).toBeCloseTo(4.3998,9);expect(r.plan.entranceStart.y).toBe(12);expect(r.plan.entranceEnd.y).toBe(12);
  expect(r.plan.commonSideNormal.y).toBe(1);expect(r.plan.common).toHaveLength(1);expect(r.plan.common[0].polygon).toEqual(c.commonAreas[0].polygon);
  expect(JSON.stringify(s)).toBe(before);
 });
 it('reverse ring keeps same physical opening endpoints and common-side viewing positions with distinct canonical station',()=>{
  const a=get(),b=get(scene({context:context([{x:0,y:12},{x:8,y:12},{x:8,y:0},{x:0,y:0}],[0]),layouts:[layout('e0',4399.8,5999.9)]}),choice('e0'));
  expect(b.viewReversed).toBe(false);expect(b.plan.entranceStart.x).toBeCloseTo(a.plan.entranceEnd.x,9);expect(b.plan.entranceEnd.x).toBeCloseTo(a.plan.entranceStart.x,9);
  expect(b.view.leftMarginMm).toBeCloseTo(a.view.leftMarginMm,8);expect(b.view.rightMarginMm).toBeCloseTo(a.view.rightMarginMm,8);expect(b.plan.commonSideNormal.y).toBe(1);
 });
 it('corner second front remains distinct, no automatic primary or shutter substitution',()=>{
  const s=scene({context:context(undefined,[1,2]),layouts:[layout('e1'),layout('e2')]});
  const a=get(s,choice('e2')),b=get(s,choice('e1'));expect(a.edgeLengthMm).toBe(8000);expect(b.edgeLengthMm).toBe(12000);
  expect(b.plan.entranceStart.x).toBe(8);expect(b.plan.entranceStart.y).toBeCloseTo(2.0001,8);expect(b.plan.commonSideNormal.x).toBe(1);
  expect(deriveTenantFrontageEntranceLocator(s,{...choice('e2'),layoutId:'layout-e1'}).ok).toBe(false);
  expect(deriveTenantFrontageEntranceLocator(s,{...choice('e2'),entranceId:'shutter-e2'})).toEqual({ok:false,reason:'not-registered-entrance'});
 });
 it('oblique source edge uses irrational exact length, 0.1mm station, no guessed world grid',()=>{
  const c=context([{x:0,y:0},{x:8,y:.35},{x:8,y:12},{x:0,y:12}],[0]),s=scene({context:c,layouts:[layout('e0',500.1,1500.2)]});
  const r=get(s,choice('e0')),L=Math.hypot(8,.35);
  expect(r.edgeLengthMm).toBeCloseTo(L*1000,9);expect(r.plan.entranceStart.x).toBeCloseTo(8/L*.5001,11);expect(r.plan.entranceStart.y).toBeCloseTo(.35/L*.5001,11);
  expect(r.plan.entranceEnd.x).toBeCloseTo(8/L*1.5002,11);expect(r.plan.entranceEnd.y).toBeCloseTo(.35/L*1.5002,11);
  expect(Math.hypot(r.plan.entranceEnd.x-r.plan.entranceStart.x,r.plan.entranceEnd.y-r.plan.entranceStart.y)*1000).toBeCloseTo(1000.1,9);
 });
 it('document evidence unknown remains explicit and no common polygon invented',()=>{
  const c=context();c.evidence=unknown;c.edges[2].evidence=unknown;
  const l=layout();l.evidence=unknown;l.elements[0].evidence=unknown;
  const r=get(scene({context:c,layouts:[l]}));expect(r.provenance).toEqual({context:unknown,edge:unknown,layout:unknown,entrance:unknown});expect(r.reviewIssues).toContain('context-source-unknown');expect(r.reviewIssues).toContain('edge-source-unknown');expect(r.plan.common).toEqual([]);
 });
 it('standalone, missing choice, stale/foreign, unknown owner, held layout, duplicate ID and invalid width never produce locator',()=>{
  const s=scene(),bad=context();bad.edges[2].owner='unknown';
  const cases:[TenantFrontageEntranceLocatorSceneV1,TenantFrontageEntranceLocatorSelectionV1|null][]=[
   [scene({context:undefined}),choice()],[s,null],[s,{...choice(),projectId:'other'}],[s,{...choice(),tenantId:'other'}],[s,{...choice(),edgeId:'unknown'}],[s,{...choice(),entranceId:'missing'}],
   [scene({activeLevelId:'l1'}),choice()],[scene({context:bad}),choice()],[scene({layouts:[layout(),layout()]}),choice()],[scene({layouts:[layout('e2',2000,9000)]}),choice()],[scene({levels:[level,level]}),choice()]
  ];
  for(const [s,c]of cases){const r=deriveTenantFrontageEntranceLocator(s,c);expect(r.ok).toBe(false);expect(r).not.toHaveProperty('plan');}
 });
});
