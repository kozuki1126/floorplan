import {describe,it,expect} from 'vitest';
import * as THREE from 'three';
import type {Wall,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {deriveTenantFrontageGeometry} from './tenantFrontageGeometry';
import {deriveTenantDepthConceptAdmission,type TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import {deriveTenantDepthAuthoredCeilingAdmission,type TenantDepthAuthoredCeilingSource} from './tenantDepthAuthoredCeilingAdmission';
import {prepareTenantDepthAuthoredCeilingScene} from './tenantDepthAuthoredCeilingScene';
import {deriveTenantDepthEntranceRevealAdmission,type TenantEntranceRevealChoice} from './tenantDepthEntranceRevealAdmission';
import {prepareTenantDepthEntranceRevealScene} from './tenantDepthEntranceRevealScene';
const pinnedSource={"project":{"aisleWidth":1.2,"budgetYen":15000000,"ceilingHeight":3.5,"depth":12,"expectedCustomers":200,"facade":{"accentColor":"#b9874e","awningProjection":0.9,"frameColor":"#24322f","glassTint":"#9fc8c8","glassType":"clear-low-e","materialPreset":"warm-stone","maximumBayWidth":1.8,"panelColor":"#ddd8cc","plinthHeight":0.32,"preferredBayWidth":1.5,"signBandHeight":0.62,"signIllumination":"halo","signLetterHeight":0.42,"signText":"STORE","style":"contemporary","targetGlazingRatio":0.62},"floorElevation":1.2345,"floorFinish":"concrete","footprint":{"base":{"id":"fps_sdhmp21mhasnj","regions":[{"holes":[],"id":"fpr_towvru2vossu","outer":{"id":"fpring_outer_1s6cx901na066j","points":[{"x":0,"y":0},{"x":8,"y":0},{"x":8,"y":12},{"x":0,"y":12}]}}]},"coordinateUnit":"m","levelOverrides":[],"schemaVersion":4},"frontage":8,"id":"m11-authored-entrance-reveal-trial","name":"M11 登録正面壁・原寸入口奥行き合成設計","notes":"明示合成QA参考案。実測、物理視認、施工、貸主承認なし。既存サンプル/実プロジェクトは変更しない。","staffCount":4,"storeType":"apparel","tenantContext":{"schemaVersion":1,"coordinateUnit":"m","mode":"commercial-tenant","id":"demo-tenant","levelId":"l2","facilityName":"合成施設","unitName":"別設計・開口あり","evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"},"vertices":[{"x":0,"y":0,"id":"v0"},{"x":8,"y":0,"id":"v1"},{"x":8,"y":12,"id":"v2"},{"x":0,"y":12,"id":"v3"}],"edges":[{"id":"e0","startVertexId":"v0","endVertexId":"v1","role":"unknown","owner":"tenant","evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}},{"id":"e1","startVertexId":"v1","endVertexId":"v2","role":"unknown","owner":"tenant","evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}},{"id":"e2","startVertexId":"v2","endVertexId":"v3","role":"mall-front","owner":"tenant","evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}},{"id":"e3","startVertexId":"v3","endVertexId":"v0","role":"unknown","owner":"tenant","evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}}],"primaryFrontEdgeId":"e2","commonAreas":[{"id":"common","name":"4m共用参考","polygon":[{"x":0,"y":12},{"x":8,"y":12},{"x":8,"y":16},{"x":0,"y":16}],"evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}}],"fixedReferences":[{"id":"unknown-column","name":"未確認柱","kind":"column","owner":"landlord","polygon":[{"x":0.2,"y":10},{"x":0.5,"y":10},{"x":0.5,"y":10.3},{"x":0.2,"y":10.3}],"bottomFlM":null,"topFlM":null,"evidence":{"state":"unknown"}}],"heightLimits":[],"utilityHandoffs":[]},"tenantFrontageLayouts":[{"schemaVersion":1,"coordinateUnit":"mm","id":"m11-front-reveal-compatible","tenantId":"demo-tenant","levelId":"l2","edgeId":"e2","heightMm":2600,"evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"},"elements":[{"id":"glass","kind":"panel","panelKind":"glass","rect":{"startStationMm":0,"endStationMm":1800,"bottomFlMm":0,"topFlMm":2600},"evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}},{"id":"opaque-pier","kind":"panel","panelKind":"opaque","rect":{"startStationMm":1800,"endStationMm":2000,"bottomFlMm":0,"topFlMm":2600},"evidence":{"state":"reference","label":"M11 合成明示設計・実施工承認なし"}},{"id":"entry","kind":"entrance","rect":{"startStationMm":2000,"endStationMm":3600,"bottomFlMm":0,"topFlMm":2100},"evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}},{"id":"above","kind":"panel","panelKind":"opaque","rect":{"startStationMm":2000,"endStationMm":3600,"bottomFlMm":2100,"topFlMm":2600},"evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}},{"id":"opaque","kind":"panel","panelKind":"opaque","rect":{"startStationMm":3600,"endStationMm":8000,"bottomFlMm":0,"topFlMm":2600},"evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}}]}]},"levels":[{"id":"l2","height":3.5,"elevation":1.2345,"name":"参考階","locked":false}],"walls":[{"id":"interior-wall","name":"設計内装壁","levelId":"l2","start":{"x":1,"y":9},"end":{"x":7,"y":9},"thickness":0.12,"height":2.6,"baseOffset":0,"materialId":"ivory","phase":"new","locked":false},{"id":"front-wall-authored","name":"登録正面壁・合成設計","levelId":"l2","start":{"x":4.2,"y":12},"end":{"x":6.2,"y":12},"thickness":0.12,"height":2.6,"baseOffset":0,"materialId":"mat_wall_white","phase":"new","locked":false}],"openings":[{"id":"passage","name":"設計通り抜け開口（負形）","hostWallId":"interior-wall","kind":"passage","offset":4.2,"width":1.4,"height":2.1,"sillHeight":0,"handing":"left","operation":"none","locked":false},{"id":"front-passage-authored","name":"登録正面通路・負形","kind":"passage","hostWallId":"front-wall-authored","offset":1,"width":1.6,"height":2.1,"sillHeight":0,"handing":"left","operation":"none","locked":false}],"materials":[{"baseColor":"#eee9dd","category":"wall","id":"mat_wall_white","metalness":0,"name":"壁・白塗装","opacity":1,"roughness":0.86,"textureScale":1,"unitCostYen":5600},{"baseColor":"#f5f3ed","category":"ceiling","id":"mat_ceiling_white","metalness":0,"name":"天井・白","opacity":1,"roughness":0.92,"textureScale":1,"unitCostYen":6200},{"baseColor":"#b8895d","category":"floor","id":"mat_floor_oak","metalness":0.01,"name":"オーク調床","opacity":1,"roughness":0.68,"textureScale":1.2,"unitCostYen":8900},{"baseColor":"#bfe8ee","category":"glass","id":"mat_glass_clear","metalness":0,"name":"透明ガラス","opacity":0.28,"roughness":0.12,"textureScale":1},{"baseColor":"#b8c2c1","category":"metal","id":"mat_metal_steel","metalness":0.72,"name":"ステンレス","opacity":1,"roughness":0.28,"textureScale":1},{"id":"ivory","name":"合成設計アイボリー","category":"wall","baseColor":"#ded8c5","roughness":0.8,"metalness":0,"opacity":1,"textureScale":1}],"fixtures":[],"obstacles":[],"ceilings":[{"id":"authored-ceiling","name":"登録天井参考","levelId":"l2","x":3.8,"y":9.15,"width":2.9,"depth":2.45,"elevation":2.25,"thickness":0.12,"materialId":"mat_ceiling_white","locked":false}],"fixtureTypes":[],"assets":[]};
const selection:TenantDepthConceptSelection={commonAreaId:'common',frontEntranceId:'entry',wallId:'interior-wall',passageId:'passage',stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60};
const choice:TenantEntranceRevealChoice={frontWallId:'front-wall-authored',frontOpeningId:'front-passage-authored',ceilingId:'authored-ceiling'};
const clone=()=>JSON.parse(JSON.stringify(pinnedSource)) as TenantDepthAuthoredCeilingSource;
const build=(source:TenantDepthAuthoredCeilingSource=clone(),c:TenantEntranceRevealChoice=choice)=>{
 const m=deriveTenantFrontageGeometry(source.project.tenantContext,source.levels,source.project.tenantFrontageLayouts,['e2']);if(!m.ok)throw Error(m.issue);
 return {source,master:m.master,selection:{...selection},aspect:16/9,choice:c};
};
const derive=(i:ReturnType<typeof build>)=>deriveTenantDepthEntranceRevealAdmission(i.source,i.master,i.selection,i.aspect,i.choice);
const withWall=(delta:Partial<Wall>)=>{const s=clone();return {...s,walls:s.walls.map(w=>w.id===choice.frontWallId?{...w,...delta}:w)};};
const context=(s:TenantDepthAuthoredCeilingSource,patch:Partial<TenantContextV1>)=>({...s,project:{...s.project,tenantContext:{...s.project.tenantContext!,...patch}}});
const layout=(s:TenantDepthAuthoredCeilingSource,patch:Partial<TenantFrontageLayoutV1>)=>({...s,project:{...s.project,tenantFrontageLayouts:s.project.tenantFrontageLayouts!.map(x=>({...x,...patch}))}});
describe('M11 bounded source-bound frontage reveal, old two-wall M7 gate unchanged',()=>{
 it.each([{t:.12,volume:.2208,z0:11.94,z1:12.06},{t:.3,volume:.552,z0:11.85,z1:12.15}])('exact A/B source geometry source datum, area and depth %o',v=>{
  const i=build(withWall({thickness:v.t})),before=JSON.stringify(i),r=derive(i);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
  const m=r.manifest;expect(m.wallStationMm).toEqual([1800,3800]);expect(m.normalFacesMm).toEqual([-v.t*500,v.t*500]);expect(m.levelDatumMm).toBe(1234.5);expect(m.wallThicknessMm).toBe(v.t*1000);expect(m.wallHeightMm).toBe(2600);
  expect(m.aperture).toEqual({stationStartMm:2000,stationEndMm:3600,widthMm:1600,heightMm:2100,sillMm:0,depthMm:v.t*1000,mesh:null});
  expect(m.netVolumeM3).toBeCloseTo(v.volume,12);expect(m.solids.reduce((n,c)=>n+c.volumeM3,0)).toBeCloseTo(v.volume,12);expect(m.expectedDraws).toBe(3);expect(m.expectedTriangles).toBe(36);expect(m.expectedTextures).toBe(0);
  for(const c of m.solids){
   expect(c.indices).toHaveLength(36);expect(c.worldVerticesM).toHaveLength(8);expect(Math.min(...c.worldVerticesM.map(p=>p[2]))).toBeCloseTo(v.z0,9);expect(Math.max(...c.worldVerticesM.map(p=>p[2]))).toBeCloseTo(v.z1,9);
   const vs=c.worldVerticesM.map(v=>new THREE.Vector3(...v)),center=vs.reduce((a,v)=>a.add(v),new THREE.Vector3()).multiplyScalar(1/8);
   for(let j=0;j<36;j+=3){const a=vs[c.indices[j]!]!,b=vs[c.indices[j+1]!]!,d=vs[c.indices[j+2]!]!,n=b.clone().sub(a).cross(d.clone().sub(a));expect(n.dot(a.clone().add(b).add(d).multiplyScalar(1/3).sub(center))).toBeGreaterThan(0);}
  }
  expect(m.materialSource.scope).toBe('design-color-only-not-optical-pbr');expect(m.ceiling?.source.undersideFlMm).toBe(2250);expect(m.maxFloat32ErrorMm).toBeLessThan(.1);
  expect(r.baseSource.walls.map(w=>w.id)).toEqual(['interior-wall']);expect(r.baseSource.openings.map(o=>o.id)).toEqual(['passage']);expect(r.baseSource.project).toBe(i.source.project);expect(r.baseSource.ceilings).toBe(i.source.ceilings);
  expect(deriveTenantDepthConceptAdmission(i.source,i.master,i.selection,i.aspect)).toMatchObject({ok:false,reason:'interior-unsupported-multiple-interior-walls'});
  expect(deriveTenantDepthAuthoredCeilingAdmission(i.source,i.master,i.selection,i.aspect,{ceilingId:'authored-ceiling',fixtureIds:[]}).ok).toBe(false);
  expect(JSON.stringify(i)).toBe(before);
 });
 it('reversed exact wall centerline orientation derives identical physical aperture, not reordered station guess',()=>{
  const s=clone(),w=s.walls.find(w=>w.id===choice.frontWallId)!;const r=derive(build(withWall({start:w.end,end:w.start}))),a=derive(build());expect(r.ok&&a.ok).toBe(true);if(!r.ok||!a.ok)throw Error('orientation HOLD');expect(r.manifest.solids).toEqual(a.manifest.solids);expect(r.manifest.aperture).toEqual(a.manifest.aperture);
 });
 it.each([{start:{x:4.2,y:12.0001}},{thickness:.1201},{height:2.1},{baseOffset:.01},{materialId:'unknown'}])('wall datum/positive thickness/FL/material HOLD %o',delta=>expect(derive(build(withWall(delta))).ok).toBe(false));
 it('wrong aperture width, offset, door leaf and active pose HOLD',()=>{
  const s=clone();for(const patch of [{width:1.599},{offset:1.01},{operation:'sliding' as const},{kind:'door' as const},{leafCount:1 as const},{sillHeight:.01}]){
   const x={...s,openings:s.openings.map(o=>o.id===choice.frontOpeningId?{...o,...patch}:o)};expect(derive(build(x)).ok).toBe(false);
  }
 });
 it('old M10 adjacent glass/sign incompatible; source negative not repaired by clipping',()=>{
  const s=clone(),l=s.project.tenantFrontageLayouts![0]!;
  const oldGlass=l.elements.filter(e=>e.id!=='opaque-pier').map(e=>e.id==='glass'&&e.rect?{...e,rect:{...e.rect,endStationMm:2000}}:e);
  expect(derive(build(layout(s,{elements:oldGlass})))).toMatchObject({ok:false,reason:'reveal-opaque-partition-conflict'});
  const sign={id:'sign-over-entry',kind:'sign' as const,rect:{startStationMm:2000,endStationMm:3600,bottomFlMm:2200,topFlMm:2490},evidence:{state:'reference' as const,label:'synthetic sign'}};
  expect(derive(build(layout(s,{elements:[...l.elements,sign]})))).toMatchObject({ok:false,reason:'reveal-opaque-partition-conflict'});
  const unknown={id:'unknown-front',kind:'unknown' as const,rect:null,evidence:{state:'unknown' as const}};
  expect(derive(build(layout(s,{elements:[...l.elements,unknown]})))).toMatchObject({ok:false,reason:'reveal-unknown-frontage-location-hold'});
 });
 it('source IDs, shared centerline, extra host and explicit ceiling scope fail closed',()=>{
  const s=clone();
  expect(derive(build(s,{...choice,frontWallId:'missing'})).ok).toBe(false);
  expect(derive(build({...s,walls:[...s.walls,{...s.walls[0]!,id:'third'}]})).ok).toBe(false);
  expect(derive(build({...s,openings:[...s.openings,{...s.openings[0]!,id:'orphan',hostWallId:'nonexistent'}]})).ok).toBe(false);
  const ctx=s.project.tenantContext!;const smaller=ctx.commonAreas.map(c=>({...c,polygon:c.polygon.map(p=>({x:p.x===0?.2:p.x,y:p.y}))}));expect(derive(build(context(s,{commonAreas:smaller}))).ok).toBe(false);
  expect(derive(build(s,{frontWallId:choice.frontWallId,frontOpeningId:choice.frontOpeningId}))).toMatchObject({ok:false,reason:'reveal-ceiling-explicit-source-hold'});
  const noCeiling={...s,ceilings:[]};expect(derive(build(noCeiling,{frontWallId:choice.frontWallId,frontOpeningId:choice.frontOpeningId})).ok).toBe(true);
 });
 it('unknown landlord/utility within wall area and ceiling contact HOLD',()=>{
  const s=clone(),src=s.project.tenantContext!;
  const block={id:'unknown-beam',name:'unknown',kind:'beam' as const,owner:'landlord' as const,polygon:[{x:4.25,y:12},{x:4.35,y:12},{x:4.35,y:12.02},{x:4.25,y:12.02}],bottomFlM:null,topFlM:null,evidence:{state:'unknown' as const}};
  expect(derive(build(context(s,{fixedReferences:[...src.fixedReferences,block]})))).toMatchObject({ok:false,reason:'reveal-landlord-fixed-volume-hold'});
  expect(derive(build(context(s,{utilityHandoffs:[{id:'u',name:'u',kind:'power',location:null,capacity:null,evidence:{state:'unknown'}}]})))).toMatchObject({ok:false,reason:'reveal-utility-location-hold'});
  const c=clone(),ceils=c.ceilings.map(x=>({...x,depth:2.8}));expect(derive(build({...c,ceilings:ceils}))).toMatchObject({ok:false,reason:'reveal-ceiling-wall-conflict'});
 });
 it.each([.12,.3])('independent CPU scene, exact base source camera roles, aperture empty and jamb/head ray %s',async thickness=>{
  const i=build(withWall({thickness})),before=JSON.stringify(i),p=derive(i);if(!p.ok)throw Error(p.reason);
  const r0=await prepareTenantDepthAuthoredCeilingScene({source:p.baseSource,master:i.master,selection:i.selection,aspect:i.aspect,choice:{ceilingId:'authored-ceiling',fixtureIds:[]}},()=>true,new AbortController().signal);if(!r0.ok)throw Error(r0.reason);
  const a=r0.owned.take();if(!a)throw Error('no base');
  const r=await prepareTenantDepthEntranceRevealScene(i,()=>true,new AbortController().signal);if(!r.ok){a.candidate.dispose();throw Error(r.reason);}const b=r.owned.take();if(!b){a.candidate.dispose();throw Error('no reveal');}
  const A=a.candidate,B=b.candidate;
  try{
   expect(B.expectedDraws).toBe(A.expectedDraws+3);expect(B.expectedTriangles).toBe(A.expectedTriangles+36);expect(B.materialCount).toBe(A.materialCount+1);expect(B.textureCount).toBe(0);expect(B.expectedRoleIds?.slice(0,A.expectedDraws)).toEqual(A.expectedRoleIds);expect(B.camera.matrixWorld.toArray()).toEqual(A.camera.matrixWorld.toArray());expect(B.camera.projectionMatrix.toArray()).toEqual(A.camera.projectionMatrix.toArray());
   const prior=A.root.children as THREE.Mesh[],kept=B.root.children.slice(0,A.expectedDraws)as THREE.Mesh[];
   for(let j=0;j<prior.length;j++){expect(Array.from(kept[j]!.geometry.getAttribute('position').array)).toEqual(Array.from(prior[j]!.geometry.getAttribute('position').array));expect(Array.from(kept[j]!.geometry.index!.array)).toEqual(Array.from(prior[j]!.geometry.index!.array));}
   const reveal=B.root.children.slice(-3) as THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>[],datum=1.2345;
   expect(reveal.every(m=>m.material===reveal[0]!.material&&m.material.side===THREE.FrontSide&&m.frustumCulled&&!m.castShadow&&!m.receiveShadow)).toBe(true);
   expect(reveal[0]!.material.color.getHexString()).toBe('eee9dd');
   const ray=(x:number,y:number)=>new THREE.Raycaster(new THREE.Vector3(x,datum+y,15.9),new THREE.Vector3(0,0,-1)).intersectObjects(reveal,true);
   expect(ray(5.2,1.6)).toHaveLength(0);expect(ray(5.2,.05)).toHaveLength(0);expect(ray(6.1,1.6)[0]?.object.userData.role).toBe('front-wall-station-start-jamb');expect(ray(4.3,1.6)[0]?.object.userData.role).toBe('front-wall-station-end-jamb');expect(ray(5.2,2.3)[0]?.object.userData.role).toBe('front-wall-lintel');expect(ray(5.2,2.3)[0]?.point.z).toBeCloseTo(12+thickness/2,6);
   expect(JSON.stringify(i)).toBe(before);let geo=0,mat=0;reveal.forEach(o=>o.geometry.addEventListener('dispose',()=>geo++));reveal[0]!.material.addEventListener('dispose',()=>mat++);r.owned.dispose();expect(geo).toBe(0);B.dispose();B.dispose();expect([geo,mat]).toEqual([3,1]);
  }finally{B.dispose();A.dispose();}
 });
 it('cancel before allocation and stale source before transfer are HOLD',async()=>{
  const i=build(),a=new AbortController();a.abort();expect((await prepareTenantDepthEntranceRevealScene(i,()=>true,a.signal)).ok).toBe(false);
  const r=await prepareTenantDepthEntranceRevealScene(i,()=>true,new AbortController().signal);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);i.source.walls[1]!.thickness=.3;expect(r.owned.take()).toBeNull();
 });
});
