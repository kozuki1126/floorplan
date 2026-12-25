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
import {type TenantDepthFixtureSource} from './tenantDepthFixtureAdmission';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
const select:TenantDepthConceptSelection={commonAreaId:'common',frontEntranceId:'entry',wallId:'interior-wall',passageId:'passage',stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60};
const f:Fixture={id:'authored-bl007',name:'61-830-2-1',kind:'counter',levelId:'l2',assetPresetId:'storeexpress-61-830-2-1-white-cutaway-h900-reference',manufacturer:'ストア・エキスプレス',model:'61-830-2-1',sourceUrl:'https://www.store-express.com/shop/g/g61-830-2-1/',shapeKey:'checkout-cutaway-open-reference',placementMode:'floor',x:4.2,y:10,width:1.2,depth:.6,height:.9,rotation:0,color:'#ffffff',phase:'new',locked:false};
function input(fixtures:Fixture[]=[{...f}],obstacles:TenantDepthFixtureSource['obstacles']=[]){
 const base=candidateFixture().source,source:TenantDepthFixtureSource={...base,fixtures,obstacles};
 const m=deriveTenantFrontageGeometry(source.project.tenantContext,source.levels,source.project.tenantFrontageLayouts,['e2']);if(!m.ok)throw Error(m.issue);
 return {source,master:m.master,selection:{...select},aspect:16/9,fixtureId:f.id};
}

import * as THREE from 'three';
import {prepareTenantDepthFixtureScene} from './tenantDepthFixtureScene';
import {buildTenantDepthConceptScene} from './tenantDepthConceptScene';
const fixtureRole=(x:THREE.Object3D)=>String(x.userData.role).startsWith('fixture-reference:');
describe('M8 exact original Far candidate CPU ownership only',()=>{
 it('adds only the four exact native role meshes to unchanged M7 view and geometry',async()=>{
  const i=input(),before=JSON.stringify(i),base=buildTenantDepthConceptScene(i.source,i.master,i.selection,i.aspect);expect(base.ok).toBe(true);if(!base.ok)throw Error(base.reason);
  const r=await prepareTenantDepthFixtureScene(i,()=>true,new AbortController().signal);expect(r.ok).toBe(true);if(!r.ok){base.candidate.dispose();throw Error(r.reason);}
  const p=r.owned.take();expect(p).not.toBeNull();if(!p){base.candidate.dispose();throw Error('no prepared candidate');}
  try{
   expect(r.owned.take()).toBeNull();
   const c=p.candidate,a=base.candidate;
   expect(c.expectedDraws).toBe(12);expect(c.expectedTriangles).toBe(544);expect(c.materialCount).toBe(a.materialCount+4);expect(c.textureCount).toBe(0);
   expect(c.expectedRoleIds?.slice(0,8)).toEqual(a.expectedRoleIds);
   expect(c.camera.matrixWorld.toArray()).toEqual(a.camera.matrixWorld.toArray());expect(c.camera.projectionMatrix.toArray()).toEqual(a.camera.projectionMatrix.toArray());
   const old=c.root.children.filter(x=>!fixtureRole(x)) as THREE.Mesh[];
   const beforeMeshes=a.root.children as THREE.Mesh[];
   expect(old.map(m=>m.userData.role)).toEqual(beforeMeshes.map(m=>m.userData.role));
   for(let k=0;k<old.length;k++){const m=old[k]!,n=beforeMeshes[k]!;expect(Array.from(m.geometry.getAttribute('position').array)).toEqual(Array.from(n.geometry.getAttribute('position').array));expect(Array.from(m.geometry.index!.array)).toEqual(Array.from(n.geometry.index!.array));expect((m.material as THREE.MeshBasicMaterial).color.getHex()).toBe((n.material as THREE.MeshBasicMaterial).color.getHex());}
   const meshes=c.root.children.filter(fixtureRole) as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>[];
   expect(meshes.length).toBe(4);expect(meshes.reduce((n,m)=>n+m.geometry.index!.count/3,0)).toBe(496);
   const box=new THREE.Box3();for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshStandardMaterial);expect(m.material.transparent).toBe(false);expect(m.scale.toArray()).toEqual([1,1,1]);expect(m.position.toArray()).toEqual([4.8,1.2345,10.3]);expect(m.parent).toBe(c.root);expect(m.castShadow||m.receiveShadow).toBe(false);box.union(new THREE.Box3().setFromObject(m,true));}
   expect(box.min.x).toBeCloseTo(4.2,6);expect(box.max.x).toBeCloseTo(5.4,6);expect(box.min.z).toBeCloseTo(10,6);expect(box.max.z).toBeCloseTo(10.6,6);expect(box.min.y).toBeCloseTo(1.2345,6);expect(box.max.y).toBeCloseTo(2.1345,6);
   const tops=[4.8-.31,4.8+.31].map(x=>new THREE.Raycaster(new THREE.Vector3(x,3,10.337),new THREE.Vector3(0,-1,0)).intersectObjects(meshes,true)[0]?.point.y??NaN).sort((x,y)=>x-y);
   expect(tops[0]).toBeCloseTo(1.2345+.75,5);expect(tops[1]).toBeCloseTo(1.2345+.9,5);
   expect(c.scene.children.filter(x=>x instanceof THREE.Light).length).toBe(2);expect(p.lightingScope).toBe('illustrative-fixed-unshadowed-no-optical-approval');expect(JSON.stringify(i)).toBe(before);
   let geometryDisposals=0,materialDisposals=0;for(const m of meshes){m.geometry.addEventListener('dispose',()=>geometryDisposals++);m.material.addEventListener('dispose',()=>materialDisposals++);}
   r.owned.dispose();expect(geometryDisposals).toBe(0);c.dispose();c.dispose();expect(geometryDisposals).toBe(4);expect(materialDisposals).toBe(4);
  }finally{p.candidate.dispose();base.candidate.dispose();}
 });
 it('does not transfer stale or user-aborted candidate, or unsupported authored dimensions',async()=>{
  const a=new AbortController(),r=await prepareTenantDepthFixtureScene(input(),()=>true,a.signal);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);a.abort();expect(r.owned.take()).toBeNull();
  const i=input(),p=prepareTenantDepthFixtureScene(i,()=>true,new AbortController().signal);i.source.fixtures[0]!.x+=.1;expect((await p).ok).toBe(false);
  expect((await prepareTenantDepthFixtureScene(input([{...f,width:1.2001}]),()=>true,new AbortController().signal)).ok).toBe(false);
 });
});
