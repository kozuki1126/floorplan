import {describe,it,expect} from 'vitest';
import type {Point,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {deriveTenantFrontageFrame} from './tenantFrontageFrame';
import {deriveTenantInteriorFloorReference,type TenantInteriorFloorInput}from './tenantConceptInteriorFloorReference';
const src={state:'reference',label:'明示合成資料・施工/実測未認証'}as const;
const level={id:'floor2',height:3.5,elevation:1.2345};
const rect=(x:number,y:number,w:number,h:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
function fixture(points=rect(0,0,8,12),front=2,common=rect(0,12,8,4),station:[number,number]=[2000,3600]):TenantInteriorFloorInput{
 const vertices=points.map((v,i)=>({...v,id:'v'+i}));
 const c:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'合成施設',unitName:'明示開口案',evidence:src,vertices,edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length]!.id,role:i===front?'mall-front':'unknown',owner:'tenant',evidence:src})),primaryFrontEdgeId:'e'+front,commonAreas:[{id:'common',name:'共用参考',polygon:common,evidence:src}],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
 const e=c.primaryFrontEdgeId!,f=deriveTenantFrontageFrame(c,level,e);if(!f.ok)throw Error(f.issue);
 const [a,b]=station,w=f.frame.lengthMmExact;
 const layout:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'open-layout',tenantId:c.id,levelId:c.levelId,edgeId:e,heightMm:2600,evidence:src,elements:[
 {id:'glass',kind:'panel',panelKind:'glass',evidence:src,rect:{startStationMm:0,endStationMm:a,bottomFlMm:0,topFlMm:2600}},
 {id:'entry',kind:'entrance',evidence:src,rect:{startStationMm:a,endStationMm:b,bottomFlMm:0,topFlMm:2100}},
 {id:'above',kind:'panel',panelKind:'opaque',evidence:src,rect:{startStationMm:a,endStationMm:b,bottomFlMm:2100,topFlMm:2600}},
 {id:'opaque',kind:'panel',panelKind:'opaque',evidence:src,rect:{startStationMm:b,endStationMm:w,bottomFlMm:0,topFlMm:2600}},
 {id:'unknown',kind:'unknown',evidence:{state:'unknown'},rect:null}]};
 return {context:c,levels:[level],layouts:[layout],edgeId:e,frontEntranceId:'entry',commonAreaId:'common'};
}
function ready(i:TenantInteriorFloorInput){const before=JSON.stringify(i),r=deriveTenantInteriorFloorReference(i);expect(r.ok,JSON.stringify(r)).toBe(true);if(!r.ok)throw Error(r.reason);expect(JSON.stringify(i)).toBe(before);return r.manifest;}
describe('separate tenant boundary FL0 reference floor, no usable/finish/walking claim',()=>{
 it('exact 96m² tenant and separate 32m² common source, no slab, known entry full shared, exact level FL',()=>{
  const i=fixture(),ctx=i.context as TenantContextV1;ctx.fixedReferences=[{id:'unknown-column',name:'未知柱',kind:'column',owner:'landlord',polygon:rect(.2,10,.3,.3),bottomFlM:null,topFlM:null,evidence:{state:'unknown'}}];
  const r=ready(i);expect(r).toMatchObject({role:'tenant-interior-floor-reference',scope:'source-boundary-fl0-plane-only',sourceGrossBoundaryAreaM2:96,twiceAreaGridUnits:'19200000000',areaScope:'gross-source-polygon-not-usable-area',floorHeightM:1.2345,sourceFlMm:0,thicknessMm:0,expectedDraws:1,expectedTextures:0,expectedTriangles:2,sharedEntranceStationMm:[2000,3600],sharedFrontStationIntervalsMm:[[0,8000]],commonAreaSeparate:true,actualFloorFinish:'unverified',actualFloorElevation:'unverified',actualWalkingSurface:'unverified',legalLeaseArea:'unverified',omittedLandlordFixedIds:['unknown-column'],omittedUnknownFrontageIds:['unknown']});
  expect(r.worldVerticesM).toEqual([[0,1.2345,0],[8,1.2345,0],[8,1.2345,12],[0,1.2345,12]]);expect(r.sourceVertexIds).toEqual(['v0','v1','v2','v3']);expect(r.sourceCommonPolygonM).toEqual(rect(0,12,8,4));expect(r.maxFloat32ErrorMm).toBeLessThan(.1);
 });
 it('concave L 76m² with exact corner edge, reverse ring and collinear points source retained',()=>{
  const l=fixture([{x:0,y:0},{x:10,y:0},{x:10,y:4},{x:6,y:4},{x:6,y:10},{x:0,y:10}],2,rect(6,4,4,4),[1000,2600]);const lr=ready(l);expect(lr.sourceGrossBoundaryAreaM2).toBe(76);expect(lr.expectedTriangles).toBe(4);expect(lr.sharedFrontStationIntervalsMm).toEqual([[0,4000]]);
  const reverse=ready(fixture([{x:0,y:12},{x:8,y:12},{x:8,y:0},{x:0,y:0}],0));expect(reverse.sourceGrossBoundaryAreaM2).toBe(96);expect(reverse.expectedTriangles).toBe(2);
  const collinear=ready(fixture([{x:0,y:0},{x:4,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}],3));expect(collinear.sourceVertexIds).toHaveLength(5);expect(collinear.sourceGrossBoundaryAreaM2).toBe(96);expect(collinear.expectedTriangles).toBe(2);
 });
 it('explicit partial contact accepted only when it covers whole known entrance; no inferred common extension',()=>{
  expect(ready(fixture(rect(0,0,8,12),2,rect(4,12,4,4))).sharedFrontStationIntervalsMm).toEqual([[0,4000]]);
  expect(deriveTenantInteriorFloorReference(fixture(rect(0,0,8,12),2,rect(5,12,3,4)))).toMatchObject({ok:false,reason:'entrance-not-fully-shared'});
  expect(deriveTenantInteriorFloorReference(fixture(rect(0,0,8,12),2,rect(0,13,8,4)))).toMatchObject({ok:false,reason:'common-source-hold',detail:'no-shared-front'});
  // Build the valid frontage first; then mutate only the test's raw common-area
  // input to overlap the tenant. The helper, not fixture construction, must reject.
  const overlap=fixture(),ctx=overlap.context as TenantContextV1;
  expect(deriveTenantInteriorFloorReference({...overlap,context:{...ctx,commonAreas:[{...ctx.commonAreas[0]!,polygon:rect(0,11,8,4)}]}})).toMatchObject({ok:false,reason:'invalid-context'});
 });
 it('closed shutter, unknown or non-FL0 entry and invalid selected reference HOLD',()=>{
  const i=fixture(),c=i.context as TenantContextV1,layout=(i.layouts as TenantFrontageLayoutV1[])[0]!,entry=layout.elements.find(e=>e.id==='entry')!;
  expect(deriveTenantInteriorFloorReference({...i,frontEntranceId:'glass'})).toMatchObject({ok:false,reason:'front-entrance-hold'});
  expect(deriveTenantInteriorFloorReference({...i,layouts:[{...layout,elements:[...layout.elements,{id:'shutter',kind:'security-shutter',pose:'closed-reference',entranceId:'entry',rect:entry.rect!,evidence:src}]}]})).toMatchObject({ok:false,reason:'front-entrance-hold'});
  expect(deriveTenantInteriorFloorReference({...i,layouts:[{...layout,elements:layout.elements.map(e=>e.id==='entry'?{...e,evidence:{state:'unknown'}}:e)}]})).toMatchObject({ok:false,reason:'front-entrance-hold'});
  expect(deriveTenantInteriorFloorReference({...i,layouts:[{...layout,elements:layout.elements.map(e=>e.id==='entry'?{...e,rect:{...e.rect!,bottomFlMm:100}}:e)}]})).toMatchObject({ok:false,reason:'front-entrance-hold'});
  expect(deriveTenantInteriorFloorReference({...i,context:{...c,evidence:{state:'unknown'}}})).toMatchObject({ok:false,reason:'invalid-context'});
  expect(deriveTenantInteriorFloorReference({...i,commonAreaId:'other'})).toMatchObject({ok:false,reason:'common-source-hold',detail:'common-area-missing'});
  expect(deriveTenantInteriorFloorReference({...i,edgeId:'other'})).toMatchObject({ok:false,reason:'invalid-selection'});
 });
});
