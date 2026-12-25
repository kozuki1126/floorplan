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
import {deriveTenantDepthRosterAdmission,tenantRosterFixtureFootprint,type TenantDepthRosterSource} from './tenantDepthFixtureRosterAdmission';
import {deriveTenantDepthFixtureAdmission} from './tenantDepthFixtureAdmission';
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
const derive=(i:ReturnType<typeof input>,selected:readonly string[]=ids)=>deriveTenantDepthRosterAdmission(i.source,i.master,i.selection,i.aspect,selected);
describe('M9 exact two authored distinct fixture admission, independent M8 untouched',()=>{
 it('A source preserved; canonical links and pair source envelope at exact dimensions',()=>{
  const i=input(),before=JSON.stringify(i),r=derive(i);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
  const m=r.manifest;expect(m.roster.map(x=>[x.fixtureId,x.model,x.dimensionsMm,x.scale,x.flMm])).toEqual([[checkout.id,'61-830-2-1',[1200,600,900],1,0],[board.id,'61-26-5-1',[926,478,1200],1,0]]);
  expect(m.roster[1]!.boundsM).toEqual({minX:5.65,maxX:6.576,minY:9.35,maxY:9.828});
  expect(m.pairGap).toEqual({scope:'source-footprint-separation-not-route-clearance',xMm:250,yMm:172,closestMm:303.5});
  expect([m.expectedNativeDraws,m.expectedNativeTriangles,m.expectedNativeBytes,m.expectedNativeTextures]).toEqual([8,836,52860,0]);
  expect(m.roster[0]!.far.sha256).toBe('7c017e1125ccaf7f0e663d959675a641accf9cbfc354e3693bc18832323e83c1');expect(m.roster[1]!.far.sha256).toBe('f48ddae2314eb708f4b21d6e6efef4bae4f31b1bb3c8fa9894f8363ff3b70bba');
  expect(JSON.stringify(i)).toBe(before);expect(derive(i,[board.id,checkout.id])).toEqual(r);
  expect(deriveTenantDepthFixtureAdmission(i.source,i.master,i.selection,i.aspect,checkout.id)).toMatchObject({ok:false,reason:'fixture-single-current-level-hold'});
 });
 it('B explicit rotation and position change without automatic transform; exact source rigid world datum',()=>{
  const f={...board,x:5.55,y:9.48,rotation:90},i=input([checkout,f]),r=derive(i);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
  const b=r.manifest.roster[1]!;expect(b.boundsM).toEqual({minX:5.774,maxX:6.252,minY:9.256,maxY:10.182});expect(b.centerM[0]).toBeCloseTo(6.013,9);expect(b.centerM[1]).toBe(1.2345);expect(b.centerM[2]).toBeCloseTo(9.719,9);expect(b.rotationY).toBe(-Math.PI/2);expect(r.manifest.pairGap).toMatchObject({xMm:374,yMm:0,closestMm:374});
  expect(tenantRosterFixtureFootprint({...f,rotation:270})).toEqual([{x:5.774,y:10.182},{x:5.774,y:9.256},{x:6.252,y:9.256},{x:6.252,y:10.182}]);
 });
 it.each([{x:4.4,y:10.1},{x:5.4,y:10},{x:0,y:10},{x:5.65,y:8.9},{x:.2,y:10},{x:5.65,y:12}])('C overlap/contact/boundary/wall/fixed/common source HOLD %o',delta=>expect(derive(input([checkout,{...board,...delta}])).ok).toBe(false));
 it.each([{width:.9261},{height:1.21},{sourceUrl:'https://invalid.example/'},{model:'other'},{rotation:45},{placementMode:'surface' as const},{supportFixtureId:'host'},{phase:'demolish' as const},{adjustment:{kind:'custom-dimension' as const,reason:'edited'}}])('edited SKU / unsupported source HOLD %o',delta=>expect(derive(input([checkout,{...board,...delta}])).ok).toBe(false));
 it('blank/duplicate/extra IDs, third same-floor fixture and two same-SKU HOLD',()=>{
  for(const list of [[],[checkout.id],[checkout.id,checkout.id],[checkout.id,board.id,'third']])expect(derive(input(),list).ok).toBe(false);
  expect(derive(input([checkout,board,{...board,id:'third'}])).ok).toBe(false);
  expect(derive(input([checkout,{...checkout,id:board.id,x:5.65,y:9.35}])).ok).toBe(false);
  expect(derive(input([checkout,{...board,levelId:'other'}])).ok).toBe(false);
 });
 it('unlinked/wrong source references and duplicate records HOLD, registry metadata not raw authentication',()=>{
  expect(derive(input([checkout,{...board,fixtureTypeId:undefined}]))).toMatchObject({ok:false,reason:'roster-canonical-native-link-hold'});
  expect(derive(input(undefined,{assets:[assets[0]!,{...assets[1]!,byteLength:1}]})).ok).toBe(false);
  expect(derive(input(undefined,{fixtureTypes:[types[0]!,types[1]!,types[1]!]})).ok).toBe(false);
  expect(derive(input(undefined,{assets:[assets[0]!,{...assets[1]!,storageKey:'arbitrary'}]})).ok).toBe(false);
 });
 it('authored obstacle and applicable height reference HOLD',()=>{
  const o={id:'block',name:'block',kind:'column' as const,levelId:'l2',x:5.7,y:9.5,width:.1,depth:.1,locked:true};
  expect(derive(input(undefined,{obstacles:[o]})).ok).toBe(false);
  const base=candidateFixture().source,ctx=base.project.tenantContext!,project={...base.project,tenantContext:{...ctx,heightLimits:[{id:'low-board',name:'参考制限',polygon:rect(5.7,9.5,.1,.1),maxFlM:1.1,evidence:src}]}};
  expect(derive(input(undefined,{project})).ok).toBe(false);
 });
});
