import {describe,it,expect} from 'vitest';
import type {Point,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {deriveTenantFrontageFrame} from './tenantFrontageFrame';
import {deriveTenantFrontageGeometry} from './tenantFrontageGeometry';
import {type TenantCorridorCameraInput} from './tenantConceptCorridorCameraV1';
const source={state:'reference',label:'合成資料・実測/施工承認なし'} as const;
const level={id:'floor2',height:3.5,elevation:1.2345};
const points=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}];
const rect=(x:number,y:number,w:number,h:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
function context(pts:Point[]=points,front=2,poly:Point[]=rect(0,12,8,4)):TenantContextV1{
 const vertices=pts.map((p,i)=>({...p,id:'v'+i}));return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'unit-a',levelId:level.id,facilityName:'合成施設',unitName:'試作区画',evidence:source,vertices,edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===front?'mall-front':'unknown',owner:'tenant',evidence:source})),primaryFrontEdgeId:'e'+front,commonAreas:[{id:'common-a',name:'資料上の共用通路',polygon:poly,evidence:source}],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
}
function input(c:TenantContextV1,stationMm=4000,normalOffsetMm=2000,aspect=16/9):TenantCorridorCameraInput{
 const id=c.primaryFrontEdgeId!,f=deriveTenantFrontageFrame(c,level,id);if(!f.ok)throw Error(f.issue);
 const layout:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'layout-'+id,tenantId:c.id,levelId:c.levelId,edgeId:id,heightMm:2600,evidence:source,elements:[{id:'panel-a',kind:'panel',panelKind:'glass',evidence:source,rect:{startStationMm:0,endStationMm:f.frame.lengthMmExact,bottomFlMm:0,topFlMm:2600}}]};
 const d=deriveTenantFrontageGeometry(c,[level],[layout],[id]);if(!d.ok)throw Error(d.issue);return {context:c,levels:[level],master:d.master,edgeId:id,commonAreaId:'common-a',stationMm,normalOffsetMm,aspect};
}
import {deriveTenantCorridorViewpoint} from './tenantConceptCorridorViewpointV2';
function ready(i:TenantCorridorCameraInput,fov:number){const raw=JSON.stringify(i),r=deriveTenantCorridorViewpoint({...i,verticalFovDeg:fov});expect(r.ok,JSON.stringify(r)).toBe(true);if(!r.ok)throw Error(r.reason);expect(JSON.stringify(i)).toBe(raw);return r.reference;}
describe('explicit customer viewpoint lenses, never auto fit or infer visibility',()=>{
 it('measures 35/45/60 framing at same selected point without changing camera',()=>{
  const i=input(context()),a=ready(i,35),b=ready(i,45),c=ready(i,60);
  for(const r of [a,b,c]){expect(r.camera.eyeM).toEqual(b.camera.eyeM);expect(r.camera.targetM).toEqual(b.camera.targetM);expect(r.camera.cameraAutoFit).toBe(false);expect(r.physicalVisibility).toBe('unverified');expect(r.referenceWholeStorefrontFit).toBe('separate-concept-view-not-customer-point');expect(r.framing.components[0]?.status).toBe('partly-framed-reference');}
  expect(a.framing.stationCoverageRatio).toBeLessThan(b.framing.stationCoverageRatio);
  expect(b.framing.stationCoverageRatio).toBeCloseTo(.36818983,7);
  expect(c.framing.stationCoverageRatio).toBeGreaterThan(b.framing.stationCoverageRatio);
  expect(c.framing.stationCoverageMm).toBeCloseTo(4000*Math.tan(Math.PI/6)*16/9,7);
  expect(ready({...i,aspect:320/720},60).framing.stationCoverageRatio).toBeLessThan(.13);
  const moved=ready({...i,normalOffsetMm:3900},60);expect(moved.camera.eyeM[2]).toBeCloseTo(15.9,8);expect(moved.framing.components[0]?.status).toBe('fully-framed-reference');expect(moved.framing.stationCoverageRatio).toBe(1);
 });
 it('reports per-component clip not a visibility or submitted role claim; whole-plane coverage preserves negative entrance separately',()=>{
  const c=context(),id=c.primaryFrontEdgeId!,f=deriveTenantFrontageFrame(c,level,id);if(!f.ok)throw Error(f.issue);
  const layout:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'mixed',tenantId:c.id,levelId:c.levelId,edgeId:id,heightMm:2600,evidence:source,elements:[
   {id:'left',kind:'panel',panelKind:'glass',evidence:source,rect:{startStationMm:0,endStationMm:2000,bottomFlMm:0,topFlMm:2600}},
   {id:'center',kind:'panel',panelKind:'opaque',evidence:source,rect:{startStationMm:2000,endStationMm:5000,bottomFlMm:0,topFlMm:2600}},
   {id:'door',kind:'entrance',evidence:source,rect:{startStationMm:5000,endStationMm:6000,bottomFlMm:0,topFlMm:2600}},
   {id:'mystery',kind:'unknown',evidence:{state:'unknown'},rect:null},
   {id:'right',kind:'panel',panelKind:'glass',evidence:source,rect:{startStationMm:6000,endStationMm:8000,bottomFlMm:0,topFlMm:2600}}
  ]};
  const d=deriveTenantFrontageGeometry(c,[level],[layout],[id]);if(!d.ok)throw Error(d.issue);
  const r=ready({...input(c),master:d.master,aspect:320/720},45);
  expect(r.framing.components.map(x=>[x.id,x.status])).toEqual([['left','outside-or-boundary-only-reference'],['center','partly-framed-reference'],['door','outside-or-boundary-only-reference'],['right','outside-or-boundary-only-reference']]);
  expect(r.framing.components.find(x=>x.id==='door')?.nature).toBe('entrance-negative-no-mesh');expect(r.framing.omittedUnknownIds).toEqual(['mystery']);
  expect(r.framing.outsideSurfaceRoles).toEqual(['panel-glass-schematic']);expect(r.framing.partiallyClippedSurfaceRoles).toEqual(['panel-opaque']);
  expect(r.framing.components.find(x=>x.id==='center')?.fraction).toBeGreaterThan(0);
  expect(r.framing.components.find(x=>x.id==='center')?.fraction).toBeLessThan(1);
 });
 it('invalid fov and out-of-polygon user coordinates are HOLD, never clamp or relocate',()=>{
  const i=input(context());
  for(const fov of [0,34.9,46,90,NaN,Infinity])expect(deriveTenantCorridorViewpoint({...i,verticalFovDeg:fov})).toEqual({ok:false,reason:'invalid-fov'});
  expect(deriveTenantCorridorViewpoint({...i,verticalFovDeg:60,normalOffsetMm:4000})).toMatchObject({ok:false,reason:'eye-not-in-common'});
  expect(deriveTenantCorridorViewpoint({...i,verticalFovDeg:35,stationMm:0})).toMatchObject({ok:false,reason:'station-not-shared'});
  const c=context(),ref={id:'block',name:'未知柱',kind:'column' as const,owner:'landlord' as const,polygon:rect(3.5,12.2,.2,.3),bottomFlM:null,topFlM:null,evidence:{state:'unknown'}as const};
  for(const fov of [35,45,60])expect(deriveTenantCorridorViewpoint({...i,context:{...c,fixedReferences:[ref]},verticalFovDeg:fov})).toMatchObject({ok:false,reason:'fixed-reference-in-fan',detail:'block'});
 });
});
