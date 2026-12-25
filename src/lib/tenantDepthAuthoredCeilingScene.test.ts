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

import type {Ceiling} from '../types';
import {deriveTenantDepthAuthoredCeilingAdmission,type TenantDepthAuthoredCeilingSource} from './tenantDepthAuthoredCeilingAdmission';
import {prepareTenantDepthAuthoredCeilingScene} from './tenantDepthAuthoredCeilingScene';
import {buildTenantDepthConceptScene} from './tenantDepthConceptScene';
import * as THREE from 'three';

const ceiling:Ceiling={id:'authored-ceiling',name:'登録天井参考',levelId:level.id,x:3.8,y:9.15,width:2.9,depth:2.45,elevation:2.25,thickness:.12,materialId:'ceiling-white',locked:false};
const ceilingMat:MaterialDefinition={id:'ceiling-white',name:'登録天井色',category:'ceiling',baseColor:'#f5f3ed',roughness:.92,metalness:0,opacity:1,textureScale:1};
function ceilingInput(delta:Partial<Ceiling>={},fixturePair=true){
 const x=input(fixturePair?[{...checkout},{...board}]:[]);
 const source:TenantDepthAuthoredCeilingSource={...x.source,ceilings:[{...ceiling,...delta}],materials:[...x.source.materials,{...ceilingMat}]};
 return {...x,source,choice:{ceilingId:ceiling.id,fixtureIds:fixturePair?ids:[]}};
}
const admit=(i:ReturnType<typeof ceilingInput>)=>deriveTenantDepthAuthoredCeilingAdmission(i.source,i.master,i.selection,i.aspect,i.choice);
describe('M10 one explicitly registered ceiling: source only, optional exact M9 pair not expanded',()=>{
 it.each([2.25,2.35])('A/B explicit FL %.2f, source mm/world datum/geometry and design color',fl=>{
  const i=ceilingInput({elevation:fl}),before=JSON.stringify(i),r=admit(i);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
  const m=r.manifest;expect(m.source).toEqual({xMm:3800,zMm:9150,widthMm:2900,depthMm:2450,undersideFlMm:fl*1000,topFlMm:Math.round((fl+.12)*1000),thicknessMm:120,levelDatumMm:1234.5});
  expect(m.footprintAreaM2).toBeCloseTo(7.105,10);expect(m.absoluteY[0]).toBeCloseTo(1.2345+fl,9);expect(m.absoluteY[1]).toBeCloseTo(1.2345+fl+.12,9);expect(m.worldVerticesM).toHaveLength(8);expect(m.indices).toHaveLength(36);expect(m.expectedDraws).toBe(1);expect(m.expectedTriangles).toBe(12);expect(m.material.scope).toBe('source-design-color-only-not-pbr-or-actual-finish');
  expect(m.roster?.roster.map(f=>f.fixtureId)).toEqual(ids);expect(m.maxVertexErrorMm).toBeLessThan(.05);expect(JSON.stringify(i)).toBe(before);
 });
 it('M7 empty source allowed only explicit zero fixture choice, M8 single/third never auto expanded',()=>{
  const empty=ceilingInput({},false);expect(admit(empty)).toMatchObject({ok:true,manifest:{roster:null}});
  expect(admit({...empty,choice:{...empty.choice,fixtureIds:ids}}).ok).toBe(false);
  const pair=ceilingInput();expect(admit({...pair,choice:{...pair.choice,fixtureIds:[]}}).ok).toBe(false);
  expect(admit({...pair,source:{...pair.source,fixtures:[checkout]}}).ok).toBe(false);
  expect(admit({...pair,source:{...pair.source,fixtures:[checkout,board,{...board,id:'third'}]}}).ok).toBe(false);
 });
 it.each([{x:-.1},{y:11},{y:8.95},{elevation:0},{elevation:3.45},{thickness:0},{width:2.90001},{polygon:rect(0,0,1,1)},{levelId:'wrong'}])('ineligible source source FL/boundary/wall/rectangle HOLD %o',patch=>expect(admit(ceilingInput(patch)).ok).toBe(false));
 it('ceiling intersects exact BL004 native height envelope (not claimed physical support)',()=>{
  expect(admit(ceilingInput({elevation:1.1}))).toMatchObject({ok:false,reason:'ceiling-fixture-volume-hold'});
  expect(admit(ceilingInput({elevation:1.2}))).toMatchObject({ok:false,reason:'ceiling-fixture-volume-hold'});
 });
 it('only one current-level ceiling; missing, duplicate and explicit unknown opaque material HOLD',()=>{
  const i=ceilingInput(),s=i.source;
  expect(admit({...i,source:{...s,ceilings:[]}}).ok).toBe(false);
  expect(admit({...i,source:{...s,ceilings:[...s.ceilings,{...ceiling,id:'extra'}]}}).ok).toBe(false);
  for(const material of [{...ceilingMat,opacity:.5},{...ceilingMat,category:'floor' as const},{...ceilingMat,baseColorAssetId:'map'},{...ceilingMat,baseColor:'unknown'}])expect(admit({...i,source:{...s,materials:[s.materials[0]!,material]}}).ok).toBe(false);
 });
 it('applicable fixed references and height and utility source unknown fail closed; unrelated known outside remains caveat',()=>{
  const i=ceilingInput(),ctx=i.source.project.tenantContext!,project=i.source.project;
  const withCtx=(x:Partial<TenantContextV1>)=>{const source={...i.source,project:{...project,tenantContext:{...ctx,...x}}};const m=deriveTenantFrontageGeometry(source.project.tenantContext,source.levels,source.project.tenantFrontageLayouts,['e2']);if(!m.ok)throw Error(m.issue);return {...i,source,master:m.master};};
  const fixed={id:'beam',name:'beam',kind:'beam' as const,owner:'landlord' as const,polygon:rect(4,9.5,.1,.1),bottomFlM:2.2,topFlM:2.5,evidence:src};
  expect(admit(withCtx({fixedReferences:[fixed]}))).toMatchObject({ok:false,reason:'ceiling-landlord-fixed-volume-hold'});
  expect(admit(withCtx({heightLimits:[{id:'limit',name:'limit',polygon:rect(4,9.5,.1,.1),maxFlM:null,evidence:{state:'unknown'}}]}))).toMatchObject({ok:false,reason:'ceiling-height-reference-hold'});
  expect(admit(withCtx({utilityHandoffs:[{id:'power',name:'power',kind:'power',location:null,capacity:null,evidence:{state:'unknown'}}]}))).toMatchObject({ok:false,reason:'ceiling-utility-location-hold'});
  expect(admit(withCtx({fixedReferences:[{...fixed,bottomFlM:2.5,topFlM:2.8}]})).ok).toBe(true);
 });
 it.each([{pair:false,fl:2.25,draws:9,triangles:60},{pair:true,fl:2.35,draws:17,triangles:896}])('CPU allocation actual old scene roles, exact slab faces and native preservation %o',async v=>{
  const i=ceilingInput({elevation:v.fl},v.pair),snapshot=JSON.stringify(i),base=buildTenantDepthConceptScene(i.source,i.master,i.selection,i.aspect);expect(base.ok).toBe(true);if(!base.ok)throw Error(base.reason);
  const r=await prepareTenantDepthAuthoredCeilingScene(i,()=>true,new AbortController().signal);expect(r.ok).toBe(true);if(!r.ok){base.candidate.dispose();throw Error(r.reason);}
  const owned=r.owned.take();expect(owned).not.toBeNull();if(!owned){base.candidate.dispose();throw Error('missing transfer');}
  const c=owned.candidate,old=base.candidate;
  try{
   expect(c.expectedDraws).toBe(v.draws);expect(c.expectedTriangles).toBe(v.triangles);expect(c.expectedRoleIds?.slice(0,8)).toEqual(old.expectedRoleIds);expect(c.textureCount).toBe(0);expect(c.camera.matrixWorld.toArray()).toEqual(old.camera.matrixWorld.toArray());expect(c.camera.projectionMatrix.toArray()).toEqual(old.camera.projectionMatrix.toArray());
   const oldMeshes=old.root.children as THREE.Mesh[],kept=c.root.children.slice(0,8) as THREE.Mesh[];
   for(let k=0;k<8;k++){const a=oldMeshes[k]!,b=kept[k]!;expect(Array.from(a.geometry.getAttribute('position').array)).toEqual(Array.from(b.geometry.getAttribute('position').array));expect(Array.from(a.geometry.index!.array)).toEqual(Array.from(b.geometry.index!.array));}
   const slab=c.root.children.at(-1) as THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;expect(slab.userData.role).toBe('tenant-authored-ceiling-reference:'+ceiling.id);expect(slab.geometry.getAttribute('position').count).toBe(8);expect(slab.geometry.index!.count).toBe(36);expect(slab.material.color.getHexString()).toBe('f5f3ed');expect(slab.material.side).toBe(THREE.FrontSide);expect(slab.frustumCulled).toBe(true);
   const box=new THREE.Box3().setFromObject(slab,true);expect(box.min.y).toBeCloseTo(1.2345+v.fl,6);expect(box.max.y).toBeCloseTo(1.2345+v.fl+.12,6);expect(box.min.x).toBeCloseTo(3.8,6);expect(box.max.z).toBeCloseTo(11.6,6);
   const lower=new THREE.Raycaster(new THREE.Vector3(5.2,2,10),new THREE.Vector3(0,1,0)).intersectObject(slab)[0];const upper=new THREE.Raycaster(new THREE.Vector3(5.2,5,10),new THREE.Vector3(0,-1,0)).intersectObject(slab)[0];
   expect(lower?.point.y).toBeCloseTo(1.2345+v.fl,6);expect(upper?.point.y).toBeCloseTo(1.2345+v.fl+.12,6);expect(lower?.face?.normal.y).toBe(-1);expect(upper?.face?.normal.y).toBe(1);
   if(v.pair){expect(c.root.children.filter(m=>m.userData.fixtureId===checkout.id)).toHaveLength(4);expect(c.root.children.filter(m=>m.userData.fixtureId===board.id)).toHaveLength(4);}
   expect(JSON.stringify(i)).toBe(snapshot);let geo=0,mat=0;slab.geometry.addEventListener('dispose',()=>geo++);slab.material.addEventListener('dispose',()=>mat++);expect(r.owned.take()).toBeNull();r.owned.dispose();expect(geo).toBe(0);c.dispose();c.dispose();expect([geo,mat]).toEqual([1,1]);
  }finally{c.dispose();old.dispose();}
 });
 it('stale and cancelled prepared source never transfers',async()=>{
  const i=ceilingInput({},false),r=await prepareTenantDepthAuthoredCeilingScene(i,()=>true,new AbortController().signal);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);i.source.ceilings[0]!.elevation+=.1;expect(r.owned.take()).toBeNull();
  const j=ceilingInput({},false),abort=new AbortController();abort.abort();expect((await prepareTenantDepthAuthoredCeilingScene(j,()=>true,abort.signal)).ok).toBe(false);
 });
});
