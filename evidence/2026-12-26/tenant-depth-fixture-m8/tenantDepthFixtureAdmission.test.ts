import {describe,it,expect} from 'vitest';
import type {TenantContextV1,TenantFrontageLayoutV1,Wall,Opening,MaterialDefinition,Point} from '../types';
import {type TenantInteriorPassageInput} from './tenantConceptInteriorPassage';
const src={state:'reference',label:'明示合成設計・実施工承認なし'}as const;
const level={id:'l2',height:3.5,elevation:1.2345};
const rect=(x:number,y:number,w:number,h:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
/** Disposable explicitly authored open-front *alternative*, not a mutation or
 * an inferred open pose of the prior synthetic closed shutter sample. */
function candidateFixture():TenantInteriorPassageInput{
 const vertices=rect(0,0,8,12).map((q,i)=>({...q,id:'v'+i}));
 const tenant:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'demo-tenant',levelId:level.id,facilityName:'合成施設',unitName:'別設計・開口あり',evidence:src,vertices,edges:vertices.map((p,i)=>({id:'e'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%vertices.length]!.id,role:i===2?'mall-front':'unknown',owner:'tenant',evidence:src})),primaryFrontEdgeId:'e2',commonAreas:[{id:'common',name:'4m共用参考',polygon:rect(0,12,8,4),evidence:src}],fixedReferences:[{id:'unknown-column',name:'未確認柱',kind:'column',owner:'landlord',polygon:rect(.2,10,.3,.3),bottomFlM:null,topFlM:null,evidence:{state:'unknown'}}],heightLimits:[],utilityHandoffs:[]};
 const facade:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'demo-open-front',tenantId:tenant.id,levelId:level.id,edgeId:'e2',heightMm:2600,evidence:src,elements:[
 {id:'glass',kind:'panel',panelKind:'glass',rect:{startStationMm:0,endStationMm:2000,bottomFlMm:0,topFlMm:2600},evidence:src},
 {id:'entry',kind:'entrance',rect:{startStationMm:2000,endStationMm:3600,bottomFlMm:0,topFlMm:2100},evidence:src},
 {id:'above',kind:'panel',panelKind:'opaque',rect:{startStationMm:2000,endStationMm:3600,bottomFlMm:2100,topFlMm:2600},evidence:src},
 {id:'opaque',kind:'panel',panelKind:'opaque',rect:{startStationMm:3600,endStationMm:8000,bottomFlMm:0,topFlMm:2600},evidence:src},
 {id:'sign',kind:'sign',rect:{startStationMm:2000,endStationMm:3600,bottomFlMm:2200,topFlMm:2490},evidence:src},
 {id:'unknown-frontage',kind:'unknown',rect:null,evidence:{state:'unknown'}}
 ]};
 const wall:Wall={id:'interior-wall',name:'設計内装壁',levelId:level.id,start:{x:1,y:9},end:{x:7,y:9},thickness:.12,height:2.6,baseOffset:0,materialId:'ivory',phase:'new',locked:false};
 const opening:Opening={id:'passage',name:'設計通り抜け開口（負形）',hostWallId:wall.id,kind:'passage',offset:4.2,width:1.4,height:2.1,sillHeight:0,handing:'left',operation:'none',locked:false};
 const material:MaterialDefinition={id:'ivory',name:'合成設計アイボリー',category:'wall',baseColor:'#ded8c5',roughness:.8,metalness:0,opacity:1,textureScale:1};
 return {source:{project:{id:'distinct-authored-open-front-interior',tenantContext:tenant,tenantFrontageLayouts:[facade]},levels:[level],walls:[wall],openings:[opening],materials:[material]},edgeId:'e2',frontEntranceId:'entry',wallId:wall.id,passageId:opening.id};
}

import {deriveTenantFrontageGeometry}from './tenantFrontageGeometry';

import type {Fixture} from '../types';
import {deriveTenantDepthFixtureAdmission,tenantFixtureFootprint,tenantFixturePolygonRelation,type TenantDepthFixtureSource} from './tenantDepthFixtureAdmission';
import {prepareTenantDepthFixtureBytes} from './tenantDepthFixturePreflight';
import {authenticateVerifiedNativeAsset} from './verifiedImportRegistry';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
const select:TenantDepthConceptSelection={commonAreaId:'common',frontEntranceId:'entry',wallId:'interior-wall',passageId:'passage',stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60};
const f:Fixture={id:'authored-bl007',name:'61-830-2-1',kind:'counter',levelId:'l2',assetPresetId:'storeexpress-61-830-2-1-white-cutaway-h900-reference',manufacturer:'ストア・エキスプレス',model:'61-830-2-1',sourceUrl:'https://www.store-express.com/shop/g/g61-830-2-1/',shapeKey:'checkout-cutaway-open-reference',placementMode:'floor',x:4.2,y:10,width:1.2,depth:.6,height:.9,rotation:0,color:'#ffffff',phase:'new',locked:false};
function input(fixtures:Fixture[]=[{...f}],obstacles:TenantDepthFixtureSource['obstacles']=[]){
 const base=candidateFixture().source,source:TenantDepthFixtureSource={...base,fixtures,obstacles};
 const m=deriveTenantFrontageGeometry(source.project.tenantContext,source.levels,source.project.tenantFrontageLayouts,['e2']);if(!m.ok)throw Error(m.issue);
 return {source,master:m.master,selection:{...select},aspect:16/9,fixtureId:f.id};
}
const derive=(i:ReturnType<typeof input>)=>deriveTenantDepthFixtureAdmission(i.source,i.master,i.selection,i.aspect,i.fixtureId);
describe('M8 source-authored single exact fixture preflight only',()=>{
 it.each([0,90,180,270])('rigid authored transform %s and no source write',rotation=>{
  const i=input([{...f,rotation}]),original=JSON.stringify(i),r=derive(i);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
  expect(r.manifest.scale).toBe(1);expect(r.manifest.centerM).toEqual([4.8,1.2345,10.3]);expect(r.manifest.rotationY===0?0:r.manifest.rotationY).toBe(rotation===0?0:-rotation*Math.PI/180);
  expect(r.manifest.geometry).toMatchObject({lod:'far',draws:4,triangles:496,byteLength:30564});expect(JSON.stringify(i)).toBe(original);
 });
 it('concavity, boundary touch and disjoint contact are not accepted',()=>{
  const notch=[{x:0,y:0},{x:5,y:0},{x:5,y:5},{x:3,y:5},{x:3,y:2},{x:2,y:2},{x:2,y:5},{x:0,y:5}];
  expect(tenantFixturePolygonRelation(rect(1,3,3,1),notch,'strict-inside')).toBe(false);
  expect(tenantFixturePolygonRelation(rect(0,1,1,1),rect(0,0,5,5),'strict-inside')).toBe(false);
  expect(tenantFixturePolygonRelation(rect(1,1,1,1),rect(2,1,1,1),'strict-disjoint')).toBe(false);
  expect(tenantFixturePolygonRelation(rect(1,1,1,1),rect(2.0001,1,1,1),'strict-disjoint')).toBe(true);
 });
 it.each([{width:1.2001},{height:.91},{model:'different'},{sourceUrl:'https://invalid.example/'},{placementMode:'surface' as const},{supportFixtureId:'support'},{adjustment:{kind:'custom-dimension' as const,reason:'edited'}},{phase:'demolish' as const},{rotation:30},{x:NaN}])('wrong or unsupported authored variant HOLD %o',delta=>{
  expect(derive(input([{...f,...delta}])).ok).toBe(false);
 });
 it('wrong level, missing, duplicate and extra source fixture HOLD',()=>{
  for(const fixtures of [[],[{...f,levelId:'l1'}],[f,f],[f,{...f,id:'other'}]])expect(derive(input(fixtures)).ok).toBe(false);
 });
 it.each([{x:0},{y:11.4},{x:4.2,y:8.8},{x:.2,y:10}])('boundary/wall/fixed source conflict HOLD %o',delta=>expect(derive(input([{...f,...delta}])).ok).toBe(false));
 it('overlapping authored obstacle HOLD but disjoint valid source is not auto omitted',()=>{
  const o={id:'o',name:'known',kind:'column' as const,levelId:'l2',x:f.x,y:f.y,width:.1,depth:.1,locked:true};
  expect(derive(input([f],[o])).ok).toBe(false);expect(derive(input([f],[{...o,x:7,y:11}])).ok).toBe(true);
 });
 it('preflight authenticates exact builtin Far bytes, consumed only once',async()=>{
  const i=input(),r=await prepareTenantDepthFixtureBytes(i,()=>true,new AbortController().signal);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
  const bytes=r.owned.take();expect(bytes?.byteLength).toBe(30564);if(!bytes)throw Error('no bytes');expect((await authenticateVerifiedNativeAsset(bytes))?.sha256).toBe(r.owned.sha256);expect(r.owned.take()).toBeNull();r.owned.dispose();
 });
 it('aborted before preparation or during asynchronous read never transfers bytes',async()=>{
  const a=new AbortController();a.abort();expect((await prepareTenantDepthFixtureBytes(input(),()=>true,a.signal)).ok).toBe(false);
  const b=new AbortController(),p=prepareTenantDepthFixtureBytes(input(),()=>true,b.signal);b.abort();expect((await p).ok).toBe(false);
 });
 it('source mutation and stale generation after successful read prevent transfer',async()=>{
  const i=input();let current=true;const r=await prepareTenantDepthFixtureBytes(i,()=>current,new AbortController().signal);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);current=false;expect(r.owned.take()).toBeNull();
  const j=input(),q=await prepareTenantDepthFixtureBytes(j,()=>true,new AbortController().signal);expect(q.ok).toBe(true);if(!q.ok)throw Error(q.reason);j.source.fixtures[0]!.x+=.1;expect(q.owned.take()).toBeNull();
 });
 it('explicit owned disposal and abort-after-read never transfer',async()=>{
  const a=new AbortController(),r=await prepareTenantDepthFixtureBytes(input(),()=>true,a.signal);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);a.abort();expect(r.owned.take()).toBeNull();
  const q=await prepareTenantDepthFixtureBytes(input(),()=>true,new AbortController().signal);expect(q.ok).toBe(true);if(!q.ok)throw Error(q.reason);q.owned.dispose();expect(q.owned.take()).toBeNull();
 });
});
