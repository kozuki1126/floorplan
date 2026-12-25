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


import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {type TenantDepthRosterSource} from './tenantDepthFixtureRosterAdmission';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
const select:TenantDepthConceptSelection={commonAreaId:'common',frontEntranceId:'entry',wallId:'interior-wall',passageId:'passage',stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60};
const checkout:Fixture={"assetPresetId":"storeexpress-61-830-2-1-white-cutaway-h900-reference","color":"#e1e0da","depth":0.6,"fixtureTypeId":"type-fixture-apparel-cutaway-checkout-cutaway-checkout","height":0.9,"id":"authored-bl007","kind":"counter","levelId":"l2","locked":false,"manufacturer":"ストア・エキスプレス","model":"61-830-2-1","name":"61-830-2-1 木製レジカウンター 白（切欠き・高低面・閉引出し）","phase":"new","placementMode":"floor","rotation":0,"shapeKey":"checkout-cutaway-open-reference","sourceUrl":"https://www.store-express.com/shop/g/g61-830-2-1/","width":1.2,"x":4.2,"y":10},board:Fixture={"assetPresetId":"storeexpress-61-26-5-1-white-board-single","color":"#e8e9e7","depth":0.478,"fixtureTypeId":"type-fixture-convenience-board-gondola-trial-board-single","height":1.2,"id":"authored-bl004","kind":"shelf","levelId":"l2","locked":false,"manufacturer":"ストア・エキスプレス","model":"61-26-5-1","name":"KZ片面ボード本体 白 W90 H1200（標準床板のみ・単体）","phase":"new","placementMode":"floor","rotation":0,"shapeKey":"gondola-single-board-empty-static","sourceUrl":"https://www.store-express.com/shop/g/g61-26-5-1/","width":0.926,"x":5.65,"y":9.35};
const types:FixtureTypeDefinition[]=[{"assetModelId":"builtin-storeexpress-61-830-2-1-white-cutaway-h900-reference-0.1.0-near-5b91d0c30f76","depth":0.6,"frontClearance":0.9,"height":0.9,"id":"type-fixture-apparel-cutaway-checkout-cutaway-checkout","manufacturer":"ストア・エキスプレス","model":"61-830-2-1","name":"61-830-2-1 木製レジカウンター 白（切欠き・高低面・閉引出し）","sideClearance":0.1,"utilities":[],"width":1.2},{"assetModelId":"builtin-storeexpress-61-26-5-1-white-board-single-0.1.0-near-02516fa40faa","depth":0.478,"frontClearance":0.9,"height":1.2,"id":"type-fixture-convenience-board-gondola-trial-board-single","manufacturer":"ストア・エキスプレス","model":"61-26-5-1","name":"KZ片面ボード本体 白 W90 H1200（標準床板のみ・単体）","sideClearance":0.1,"utilities":[],"width":0.926}];
const assets:AssetModel[]=[{"byteLength":184804,"id":"builtin-storeexpress-61-830-2-1-white-cutaway-h900-reference-0.1.0-near-5b91d0c30f76","mimeType":"model/gltf-binary","name":"61-830-2-1（切欠き高低面・閉引出し静止参考）","storageKey":"builtin:storeexpress-61-830-2-1-white-cutaway-h900-reference-0.1.0-near-5b91d0c30f76","updatedAt":"2026-12-23T00:00:00.000Z"},{"byteLength":42424,"id":"builtin-storeexpress-61-26-5-1-white-board-single-0.1.0-near-02516fa40faa","mimeType":"model/gltf-binary","name":"61-26-5-1（組込・白片面ボード標準床板参考）","storageKey":"builtin:storeexpress-61-26-5-1-white-board-single-0.1.0-near-02516fa40faa","updatedAt":"2026-12-23T00:00:00.000Z"}];
const ids=[checkout.id,board.id]as const;
function input(fixtures:Fixture[]=[{...checkout},{...board}],overrides:Partial<TenantDepthRosterSource>={}){
 const base=candidateFixture().source,source:TenantDepthRosterSource={...base,fixtures,obstacles:[],fixtureTypes:types.map(t=>({...t})),assets:assets.map(a=>({...a})),...overrides};
 const m=deriveTenantFrontageGeometry(source.project.tenantContext,source.levels,source.project.tenantFrontageLayouts,['e2']);if(!m.ok)throw Error(m.issue);
 return {source,master:m.master,selection:{...select},aspect:16/9};
}

import * as THREE from 'three';
import {prepareTenantDepthFixtureRosterScene} from './tenantDepthFixtureRosterScene';
import {buildTenantDepthConceptScene} from './tenantDepthConceptScene';
const withIds=(i:ReturnType<typeof input>)=>({...i,fixtureIds:ids});
const selected=(c:THREE.Group,id:string)=>c.children.filter(o=>o.userData.fixtureId===id) as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>[];
describe('M9 two exact Far original geometry atomic CPU candidate',()=>{
 it.each([{x:5.65,y:9.35,rotation:0,bounds:[5.65,6.576,9.35,9.828]},{x:5.55,y:9.48,rotation:90,bounds:[5.774,6.252,9.256,10.182]}])('A/B actual native original parse, 2 source transforms, no base changes or arbitrary placement %o',async q=>{
  const i=withIds(input([checkout,{...board,x:q.x,y:q.y,rotation:q.rotation}])),snapshot=JSON.stringify(i),base=buildTenantDepthConceptScene(i.source,i.master,i.selection,i.aspect);
  expect(base.ok).toBe(true);if(!base.ok)throw Error(base.reason);
  const result=await prepareTenantDepthFixtureRosterScene(i,()=>true,new AbortController().signal);expect(result.ok).toBe(true);if(!result.ok){base.candidate.dispose();throw Error(result.reason);}
  const ready=result.owned.take();expect(ready).not.toBeNull();if(!ready){base.candidate.dispose();throw Error('no pair');}
  const c=ready.candidate,old=base.candidate;
  try{
   expect(result.owned.take()).toBeNull();expect(c.expectedDraws).toBe(16);expect(c.expectedTriangles).toBe(884);expect(c.materialCount).toBe(old.materialCount+8);expect(c.textureCount).toBe(0);
   expect(c.expectedRoleIds?.slice(0,8)).toEqual(old.expectedRoleIds);expect(c.expectedRoleIds?.length).toBe(16);expect(c.root.children.length).toBe(16);expect(c.camera.matrixWorld.toArray()).toEqual(old.camera.matrixWorld.toArray());expect(c.camera.projectionMatrix.toArray()).toEqual(old.camera.projectionMatrix.toArray());
   const oldMeshes=old.root.children as THREE.Mesh[],nativeBase=c.root.children.slice(0,8) as THREE.Mesh[];
   for(let k=0;k<8;k++){const a=oldMeshes[k]!,b=nativeBase[k]!;expect(Array.from(a.geometry.getAttribute('position').array)).toEqual(Array.from(b.geometry.getAttribute('position').array));expect(Array.from(a.geometry.index!.array)).toEqual(Array.from(b.geometry.index!.array));expect((a.material as THREE.MeshBasicMaterial).color.getHex()).toBe((b.material as THREE.MeshBasicMaterial).color.getHex());}
   const A=selected(c.root,checkout.id),B=selected(c.root,board.id);expect(A.length).toBe(4);expect(B.length).toBe(4);expect(A.reduce((n,m)=>n+m.geometry.index!.count/3,0)).toBe(496);expect(B.reduce((n,m)=>n+m.geometry.index!.count/3,0)).toBe(340);
   const box=new THREE.Box3();for(const m of B){expect(m.material).toBeInstanceOf(THREE.MeshStandardMaterial);expect(m.material.transparent||m.castShadow||m.receiveShadow).toBe(false);expect(m.scale.toArray()).toEqual([1,1,1]);expect(m.rotation.y===0?0:m.rotation.y).toBe(q.rotation===0?0:-q.rotation*Math.PI/180);expect(m.parent).toBe(c.root);box.union(new THREE.Box3().setFromObject(m,true));}
   expect(box.min.x).toBeCloseTo(q.bounds[0]!,6);expect(box.max.x).toBeCloseTo(q.bounds[1]!,6);expect(box.min.z).toBeCloseTo(q.bounds[2]!,6);expect(box.max.z).toBeCloseTo(q.bounds[3]!,6);expect(box.min.y).toBeCloseTo(1.2345,6);expect(box.max.y).toBeCloseTo(2.4345,6);
   if(q.rotation===0){const bx=q.x+.926/2,bz=q.y+.478/2;const face=new THREE.Raycaster(new THREE.Vector3(bx,1.2345+.8,bz+.5),new THREE.Vector3(0,0,-1)).intersectObjects(B,true)[0];const stage=new THREE.Raycaster(new THREE.Vector3(bx,3,bz+.037),new THREE.Vector3(0,-1,0)).intersectObjects(B,true)[0];expect(face?.object.name).toBe('Batch_Opaque_solid_resin_board');expect(face?.point.z).toBeCloseTo(bz-.195,6);expect(stage?.point.y).toBeCloseTo(1.2345+.11,6);}
   expect(c.scene.children.filter(o=>o instanceof THREE.Light).length).toBe(2);expect(JSON.stringify(i)).toBe(snapshot);
   let g=0,m=0;for(const x of A.concat(B)){x.geometry.addEventListener('dispose',()=>g++);x.material.addEventListener('dispose',()=>m++);}
   result.owned.dispose();expect(g).toBe(0);c.dispose();c.dispose();expect(g).toBe(8);expect(m).toBe(8);
  }finally{ready.candidate.dispose();old.dispose();}
 });
 it('partial acquisition cancellation releases first exactly once, no second lease',async()=>{
  const i=withIds(input()),abort=new AbortController(),progress:string[]=[];
  const r=await prepareTenantDepthFixtureRosterScene(i,()=>true,abort.signal,(id)=>{progress.push(id);abort.abort();});
  expect(r.ok).toBe(false);if(r.ok)throw Error('unexpected transfer');expect(progress).toEqual([checkout.id]);expect(r.disposedSourceIds).toEqual([checkout.id]);
 });
 it('second member parsed then current source stale releases both atomically',async()=>{
  const i=withIds(input()),progress:string[]=[];
  const r=await prepareTenantDepthFixtureRosterScene(i,()=>true,new AbortController().signal,id=>{progress.push(id);if(progress.length===2)i.source.fixtures[1]!.x+=.1;});
  expect(r.ok).toBe(false);if(r.ok)throw Error('unexpected transfer');expect(progress).toEqual([checkout.id,board.id]);expect(r.disposedSourceIds).toEqual([checkout.id,board.id]);
 });
 it('source overlap or third fixture rejected before native acquisition',async()=>{
  for(const fixtures of [[checkout,{...board,x:4.4,y:10.1}],[checkout,board,{...board,id:'third'}]]){
   const progress:string[]=[],r=await prepareTenantDepthFixtureRosterScene(withIds(input(fixtures)),()=>true,new AbortController().signal,id=>progress.push(id));
   expect(r.ok).toBe(false);if(r.ok)throw Error('unexpected transfer');expect(progress).toEqual([]);expect(r.disposedSourceIds).toEqual([]);
  }
 });
 it('late source change invalidates owned candidate before transfer',async()=>{
  const i=withIds(input()),r=await prepareTenantDepthFixtureRosterScene(i,()=>true,new AbortController().signal);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);i.source.fixtures[1]!.x+=.1;expect(r.owned.take()).toBeNull();r.owned.dispose();
 });
});
