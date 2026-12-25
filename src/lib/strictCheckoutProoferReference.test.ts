import {describe,it,expect} from 'vitest';
import type {Ceiling,Fixture,Level,StoreProject,Wall} from '../types';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {fixtureSpecificationAudit} from './fixtureSpecificationAudit';
import {findFreeFixturePlacement,planExactFloorFixtureCenter,type FixturePlacementContext} from './fixtureAutoPlacement';
import {
 CHECKOUT_FLAT_PRESET_ID,MBKH4E_PRESET_ID,isCheckoutFlatReference,checkoutFlatNominal,isMbkh4eReference,mbkh4eNominal,
 isStrictCheckoutProoferReference,strictCheckoutProoferNominal,fixtureSupportPlane,isValidFixtureSupport,
 findSupportFixture,placeFixtureOnSupport,applyFixturePatch,measureFixtureAuthoredEnvelope,measureSurfaceFixtureSupport,
 hasGroundedGeometricSupport,planWallFixturePlacement,hasValidWallFixtureHost,ceilingPanelHostElevation,
 directCeilingReferenceHostElevation,fixturePlacementBaseElevation
} from './fixturePlacement';

const CASES=[
 {id:CHECKOUT_FLAT_PRESET_ID,model:'61-838-6-1',maker:'ストア・エキスプレス',kind:'counter',shape:'checkout-flat-open-storage-reference',w:1.2,d:.6,h:.91,sourceNominal:{height:.9},deltaAxis:'height',deltaMm:-10,recognize:isCheckoutFlatReference,other:isMbkh4eReference,nominal:checkoutFlatNominal,wrongModel:'61-809-53-2',sourceWords:['H900','H910','差10mm','調整範囲未確認','W1155×D577×H647']},
 {id:MBKH4E_PRESET_ID,model:'MBKH-4E',maker:'マルゼン',kind:'custom',shape:'proofer-ten-rail-closed-reference',w:.77,d:.68,h:1,sourceNominal:{depth:.645},deltaAxis:'depth',deltaMm:-35,recognize:isMbkh4eReference,other:isCheckoutFlatReference,nominal:mbkh4eNominal,wrongModel:'MBKH-4EL',sourceWords:['06926','770×645×1000','前把手35','参考D680','10段65mm','H1560mm','MBCO搭載/支持']},
] as const;
type C=typeof CASES[number];
function fixture(c:C):Fixture{return {...createFixtureFromPreset(findAssetPreset(c.id)!,2,2),id:c.id,x:2,y:2,rotation:37.125,phase:'new'};}
const wall:Wall={id:'wall',name:'wall',levelId:'level_ground',start:{x:0,y:1},end:{x:10,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
const ceiling:Ceiling={id:'ceiling',name:'ceiling',levelId:'level_ground',x:-10,y:-10,width:20,depth:20,elevation:3.2,thickness:.15,locked:false};
const LEVELS:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.2,locked:false}];

describe('Exact checkout/proofer static floor occupancy, not support or installation certification',()=>{
 it.each(CASES)('dedicated SKU identity and source versus authored envelope: $id',c=>{
  const f=fixture(c),p=findAssetPreset(c.id)!;
  expect(resolveAssetRenderProfile(c.id)).toEqual({shapeKey:c.shape,placementMode:'floor'});
  expect(f).toMatchObject({assetPresetId:c.id,model:c.model,manufacturer:c.maker,kind:c.kind,shapeKey:c.shape,width:c.w,depth:c.d,height:c.h,placementMode:'floor'});
  for(const s of c.sourceWords)expect(p.sourceNote).toContain(s);
  expect(c.recognize(f)).toBe(true);expect(c.other(f)).toBe(false);expect(c.nominal(f)).toBe(true);
  expect(isStrictCheckoutProoferReference(f)).toBe(true);expect(strictCheckoutProoferNominal(f)).toBe(true);
  expect(fixtureSupportPlane(f)).toBeNull();
  const q=measureFixtureAuthoredEnvelope(f,[f],3.2)!;
  expect(q.fl).toMatchObject({bottom:0,top:c.h,reference:'floor'});
  const t=f.rotation*Math.PI/180;
  expect(q.spanX).toBeCloseTo(c.w*Math.abs(Math.cos(t))+c.d*Math.abs(Math.sin(t)),10);
  expect(q.spanY).toBeCloseTo(c.w*Math.abs(Math.sin(t))+c.d*Math.abs(Math.cos(t)),10);
  expect(c.nominal({...f,phase:'existing',rotation:-749.125})).toBe(true);
 });
 it.each(CASES)('rejects changed SKU/shape, manufacturer, nominal-only dimensions, 0.1mm and adjustments: $id',c=>{
  const f=fixture(c),other=CASES.find(q=>q.id!==c.id)!;
  const invalid:Partial<Fixture>[]=[
   {assetPresetId:other.id},{shapeKey:other.shape},{model:other.model},{model:c.wrongModel},{manufacturer:'other'},
   {assetPresetId:undefined},{shapeKey:undefined},{shapeKey:'cabinet-solid'},{shapeKey:'worktable-open'},
   {kind:c.kind==='counter'?'sink':'counter'},{levelId:''},c.sourceNominal,
   {width:c.w+.0001},{depth:c.d+.0001},{height:c.h+.0001},{height:undefined},
   {x:NaN},{y:Infinity},{rotation:NaN},
   {adjustment:{kind:'custom-dimension',referencePresetId:c.id,reason:'独立調整（同寸でも原本と別）'}}
  ];
  for(const p of invalid){
   const g={...f,...p};expect(isStrictCheckoutProoferReference(g),JSON.stringify(p)).toBe(true);
   expect(c.nominal(g),JSON.stringify(p)).toBe(false);expect(strictCheckoutProoferNominal(g),JSON.stringify(p)).toBe(false);
   expect(fixtureSupportPlane(g),JSON.stringify(p)).toBeNull();
  }
  const edited:Fixture={...f,...c.sourceNominal,adjustment:{kind:'custom-dimension',referencePresetId:c.id,reason:'公称基準に変更した別調整モデル'}};
  expect(strictCheckoutProoferNominal(edited)).toBe(false);
  const audit=fixtureSpecificationAudit(edited);
  expect(audit).toMatchObject({referencePresetId:c.id,dimensionStatus:'changed',identityStatus:'match',adjustmentStatus:'authored-adjustment'});
  expect(audit.dimensions.find(d=>d.axis===c.deltaAxis)?.deltaMm).toBe(c.deltaMm);
  expect(measureFixtureAuthoredEnvelope({...f,height:c.h+.0005},[f],3.2)?.fl?.top).toBeCloseTo(c.h+.0005,10);
 });
 it.each(CASES)('no false floor reference, host, vertical mounting or upper-surface fallback: $id',c=>{
  const f=fixture(c);
  const invalid:Partial<Fixture>[]=[
   {placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},
   {phase:'demolish'},{supportFixtureId:'desk'},{supportFixtureId:''},{hostWallId:'wall'},{hostWallId:''},
   {hostWallSide:1},{wallMountBaseElevation:0}
  ];
  for(const p of invalid){
   const g={...f,...p};expect(c.nominal(g),JSON.stringify(p)).toBe(false);
   expect(measureFixtureAuthoredEnvelope(g,[g],3.2,[ceiling],[wall])?.fl,JSON.stringify(p)).toBeNull();
   expect(fixturePlacementBaseElevation(g,[g],3.2,[ceiling])).toBe(0);
  }
  const wallSpoof:Fixture={...f,placementMode:'wall',hostWallId:wall.id,hostWallSide:1,wallMountBaseElevation:.8};
  expect(planWallFixturePlacement(wallSpoof,wall,3.2)).toBeUndefined();expect(hasValidWallFixtureHost(wallSpoof,[wall],3.2)).toBe(false);
  const ceilSpoof:Fixture={...f,shapeKey:'aircon-cassette-panel',kind:'aircon',placementMode:'ceiling',width:.95,depth:.95,height:.04};
  expect(ceilingPanelHostElevation(ceilSpoof,3.2,[ceiling])).toBeNull();
  expect(directCeilingReferenceHostElevation(ceilSpoof,3.2,[ceiling])).toBeNull();
 });
 it.each(CASES)('no child or upper support even by role, old ID or fake proofer oven assembly: $id',c=>{
  const f=fixture(c);
  const desk:Fixture={...createFixture('counter',2,2),id:'desk',x:0,y:0,width:5,depth:5,height:.8,placementMode:'floor'};
  const child:Fixture={...createFixture('custom',2,2),id:'child',x:f.x+.1,y:f.y+.1,width:.2,depth:.2,height:.2,placementMode:'surface',model:'MBCO-4E'};
  const idSpoof:Fixture={...f,shapeKey:'worktable-open',kind:'counter'};
  const shapeSpoof:Fixture={...f,assetPresetId:'storeexpress-61-809-53-2-white',kind:'counter'};
  for(const support of [f,idSpoof,shapeSpoof]){
   expect(fixtureSupportPlane(support)).toBeNull();
   expect(isValidFixtureSupport([support,child],child,support)).toBe(false);
   expect(placeFixtureOnSupport(child,support)).toEqual({supportFixtureId:undefined});
  }
  const attached:Fixture={...f,placementMode:'surface',supportFixtureId:desk.id};
  expect(isValidFixtureSupport([desk,attached],attached,desk)).toBe(false);
  expect(findSupportFixture([desk,attached],attached)).toBeUndefined();
  expect(placeFixtureOnSupport(attached,desk)).toEqual({supportFixtureId:undefined});
  expect(hasGroundedGeometricSupport(attached,[desk,attached])).toBe(false);
  expect(measureSurfaceFixtureSupport(attached,[desk,attached])?.status).toBe('invalid');
  const patched=applyFixturePatch([desk,f],f.id,{placementMode:'surface',supportFixtureId:desk.id},f.levelId).find(x=>x.id===f.id)!;
  expect(patched).toMatchObject({x:f.x,y:f.y,supportFixtureId:undefined});
 });
 it.each(CASES)('auto and exact placement use authored occupied footprint without old 5mm leak: $id',c=>{
  const f={...fixture(c),rotation:0},center={x:f.x+f.width/2,y:f.y+f.depth/2};
  function context(depth:number):FixturePlacementContext{
   const x=center.x-(c.w+.1)/2,y=center.y-depth/2;
   const project:StoreProject={...createDefaultProject('retail'),frontage:6,depth:6,footprint:undefined,shellPolygon:[{x,y},{x:x+c.w+.1,y},{x:x+c.w+.1,y:y+depth},{x,y:y+depth}]};
   return {project,levels:LEVELS,levelId:f.levelId,fixtures:[],walls:[],obstacles:[],verticalConnections:[],clearance:0,maxCandidates:64,gridStep:.05};
  }
  const fail=context(c.d-.004),pass=context(c.d+.004),before=JSON.stringify({f,fail,pass});
  expect(planExactFloorFixtureCenter(f,center,fail)).toEqual({ok:false,reason:'outside'});
  expect(findFreeFixturePlacement(f,center,fail)).toMatchObject({found:false,scope:'fallback'});
  expect(planExactFloorFixtureCenter(f,center,pass)).toMatchObject({ok:true,fixture:{assetPresetId:c.id,width:c.w,depth:c.d,height:c.h}});
  expect(findFreeFixturePlacement(f,center,pass)).toMatchObject({found:true,scope:'plan'});
  expect(JSON.stringify({f,fail,pass})).toBe(before);
 });
 it('v4 JSON and same-brand old countertop/other kitchen references unchanged',()=>{
  const fs=CASES.map(fixture),old=[
   {...createFixtureFromPreset(findAssetPreset('storeexpress-61-809-53-2-white')!,4,3),id:'old-mobile',rotation:90,phase:'new' as const},
   {...createFixtureFromPreset(findAssetPreset('maruzen-bw126')!,5,3),id:'old-bw',rotation:30,phase:'new' as const}
  ];
  expect(old[0]).toMatchObject({kind:'counter',model:'61-809-53-2',width:.9,depth:.45,height:.92,shapeKey:'cabinet-solid'});
  expect(old[1]).toMatchObject({kind:'counter',model:'BW-126',width:1.2,depth:.6,height:.8,shapeKey:'worktable-open'});
  for(const f of old){expect(isStrictCheckoutProoferReference(f)).toBe(false);expect(strictCheckoutProoferNominal(f)).toBe(false);expect(fixtureSupportPlane(f)).not.toBeNull();}
  const all=[...fs,...old],doc=makeDocument(createDefaultProject('retail'),[],all,[]);
  const parsed=parseDocument(JSON.stringify(doc))!;
  for(let i=0;i<all.length;i++){
   const f=all[i],g=parsed.fixtures[i];
   expect(g).toMatchObject({id:f.id,assetPresetId:f.assetPresetId,manufacturer:f.manufacturer,model:f.model,shapeKey:f.shapeKey,placementMode:'floor',width:f.width,depth:f.depth,height:f.height,x:f.x,y:f.y,rotation:f.rotation});
  }
  expect(parsed.fixtures.slice(0,2).every(strictCheckoutProoferNominal)).toBe(true);
  for(const f of parsed.fixtures.slice(2))expect(fixtureSupportPlane(f)).not.toBeNull();
 });
});
