import {describe,it,expect} from 'vitest';
import type {Point,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {deriveTenantFrontageFrame} from './tenantFrontageFrame';
import {deriveTenantFrontageGeometry} from './tenantFrontageGeometry';
import {deriveTenantCorridorCameraReference,type TenantCorridorCameraInput} from './tenantConceptCorridorCameraV1';
const source={state:'reference',label:'合成資料・実測/施工承認なし'} as const;
const unknown={state:'unknown'} as const;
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
function valid(i:TenantCorridorCameraInput){const before=JSON.stringify(i),r=deriveTenantCorridorCameraReference(i);expect(r.ok,JSON.stringify(r)).toBe(true);if(!r.ok)throw Error(r.reason);expect(JSON.stringify(i)).toBe(before);return r.reference;}
const position=(real:readonly number[],want:readonly number[])=>real.forEach((v,i)=>expect(v).toBeCloseTo(want[i]!,9));
describe('exact common corridor eye reference, no auto-fit or visibility claim',()=>{
 it('inline 8m frontage /4m common, physical datum FL1234.5 + assumed eye1600; 2m offset framing stays cropped',()=>{
  const i=input(context());const r=valid(i);position(r.eyeM,[4,2.8345,14]);position(r.targetM,[4,2.8345,12]);expect(r).toMatchObject({profile:'tenant-corridor-eye-reference-v1',scope:'reference-point-and-framing-only',stationMm:4000,normalOffsetMm:2000,eyeFlMm:1600,verticalFovDeg:45,up:[0,1,0],cameraAutoFit:false,pointInSourceCommonPolygon:true,normalSegmentInSourceCommonPolygon:true,actualWalkingPosition:'unverified',actualLineOfSight:'unverified',actualFloorElevation:'unverified',actualSafety:'unverified'});expect(r.inverseErrorMm).toBeLessThan(.1);expect(r.framing.status).toBe('cropped-reference');expect(r.framing.stationOverlapMm).toBeCloseTo(4000*Math.tan(Math.PI/8)*16/9,8);expect(r.framing.stationOverlapRatio).toBeCloseTo(.36819,4);expect(r.framing.outsideNdcCornerCount).toBeGreaterThan(0);
  const mobile=valid({...i,aspect:.45});expect(mobile.eyeM).toEqual(r.eyeM);expect(mobile.targetM).toEqual(r.targetM);expect(mobile.framing.stationOverlapMm).toBeLessThan(r.framing.stationOverlapMm);expect(mobile.framing.status).toBe('cropped-reference');
  const wider=valid({...i,normalOffsetMm:3900,aspect:4});expect(wider.eyeM[2]).toBeCloseTo(15.9,9);expect(wider.framing.status).toBe('all-reference-corners-in-frame');
 });
 it('reversed ring, L corner exact selected reference, and diagonal pose preserve physical alignment and non-snap',()=>{
  const reverse=context([{x:0,y:12},{x:8,y:12},{x:8,y:0},{x:0,y:0}],0);position(valid(input(reverse)).eyeM,[4,2.8345,14]);
  const l=context([{x:0,y:0},{x:10,y:0},{x:10,y:4},{x:6,y:4},{x:6,y:10},{x:0,y:10}],2,[{x:6,y:4},{x:10,y:4},{x:10,y:12},{x:0,y:12},{x:0,y:10},{x:6,y:10}]);const c=valid(input(l,2000,2000));position(c.eyeM,[8,2.8345,6]);position(c.targetM,[8,2.8345,4]);expect(c.edgeId).toBe('e2');
  const diagonal=context([{x:0,y:0},{x:3,y:4},{x:0,y:5}],0,[{x:0,y:0},{x:3,y:4},{x:7,y:1},{x:4,y:-3}]);const d=valid(input(diagonal,2500.1,2000.1));position(d.eyeM,[.6*2.5001+.8*2.0001,2.8345,.8*2.5001-.6*2.0001]);expect(d.inverseErrorMm).toBeLessThan(.1);
 });
 it('HOLD stale source, explicit edge/area mismatch, out-of-interval station, boundary/outside eye and concave crossing',()=>{
  const c=context(),i=input(c);expect(deriveTenantCorridorCameraReference({...i,edgeId:'other'})).toMatchObject({ok:false,reason:'invalid-selection'});expect(deriveTenantCorridorCameraReference({...i,commonAreaId:'other'})).toMatchObject({ok:false,reason:'source-hold',detail:'common-area-missing'});expect(deriveTenantCorridorCameraReference({...i,levels:[{...level,elevation:2}]})).toMatchObject({ok:false,reason:'source-hold',detail:'stale-frame'});expect(deriveTenantCorridorCameraReference({...i,stationMm:0})).toMatchObject({ok:false,reason:'station-not-shared'});expect(deriveTenantCorridorCameraReference({...i,normalOffsetMm:4000})).toMatchObject({ok:false,reason:'eye-not-in-common'});expect(deriveTenantCorridorCameraReference({...i,normalOffsetMm:4000.1})).toMatchObject({ok:false,reason:'eye-not-in-common'});expect(deriveTenantCorridorCameraReference({...i,stationMm:4000.05})).toMatchObject({ok:false,reason:'invalid-reference-coordinate'});expect(deriveTenantCorridorCameraReference({...i,aspect:NaN})).toMatchObject({ok:false,reason:'invalid-reference-coordinate'});
  const unverified={...c,commonAreas:[{...c.commonAreas[0],evidence:unknown}]};expect(deriveTenantCorridorCameraReference({...i,context:unverified})).toMatchObject({ok:false,reason:'source-hold',detail:'unknown-source'});
  const partial=context(points,2,rect(2,12,3,2));expect(deriveTenantCorridorCameraReference(input(partial,1000,1000))).toMatchObject({ok:false,reason:'station-not-shared'});
  const notch=context(points,2,[{x:0,y:12},{x:8,y:12},{x:8,y:13},{x:3,y:13},{x:3,y:14},{x:8,y:14},{x:8,y:17},{x:0,y:17}]);expect(deriveTenantCorridorCameraReference(input(notch,4000,3000))).toMatchObject({ok:false,reason:'reference-segment-outside-common'});
 });
 it('unknown and high fixed obstacles or low/unknown overhang reference in plan fan HOLD; outside source fan does not certify visibility',()=>{
  const c=context(),i=input(c),ref={id:'fix',name:'貸主柱',kind:'column' as const,owner:'landlord' as const,polygon:rect(3.5,12.2,.2,.3),bottomFlM:null,topFlM:null,evidence:unknown};
  expect(deriveTenantCorridorCameraReference({...i,context:{...c,fixedReferences:[ref]}})).toMatchObject({ok:false,reason:'fixed-reference-in-fan',detail:'fix'});
  expect(deriveTenantCorridorCameraReference({...i,context:{...c,fixedReferences:[{...ref,kind:'beam',bottomFlM:3,topFlM:3.4,evidence:source}]}})).toMatchObject({ok:false,reason:'fixed-reference-in-fan',detail:'fix'});
  const h={id:'h',name:'梁下参考',polygon:rect(3.5,12.2,.2,.3),maxFlM:null,evidence:unknown};expect(deriveTenantCorridorCameraReference({...i,context:{...c,heightLimits:[h]}})).toMatchObject({ok:false,reason:'height-reference-hold',detail:'h'});
  expect(deriveTenantCorridorCameraReference({...i,context:{...c,heightLimits:[{...h,maxFlM:2.4,evidence:source}]}})).toMatchObject({ok:false,reason:'height-reference-hold',detail:'h'});
  const r=valid({...i,context:{...c,fixedReferences:[{...ref,polygon:rect(.2,15.5,.2,.3)}],heightLimits:[{...h,maxFlM:3.2,evidence:source}]}});expect(r.actualLineOfSight).toBe('unverified');expect(r.actualSafety).toBe('unverified');
 });
});
