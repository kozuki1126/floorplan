import {describe,it,expect} from 'vitest';
import type {Fixture,Wall,Level,Opening} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference} from './fixtureModelStatus';
import {jtsb116lhNominal,isJtsb116lhReference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport,hasValidJtsb116lhWallReference,planWallFixturePlacement,normalizeFixtureWallHosts,fixturePlacementBaseElevation} from './fixturePlacement';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {fixtureSeatCapacity} from './seating';
import {validate} from './validate';
const id='mitsubishi-jtsb116lh-wall-reference';
const wall:Wall={id:'wall',name:'壁',levelId:'level_ground',start:{x:0,y:1},end:{x:6,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
const level:Level={id:'level_ground',name:'1階',elevation:0,height:3.2,locked:false};
const pending:Fixture={...createFixtureFromPreset(findAssetPreset(id)!,2,0),id:'jt',fixtureTypeId:'type',levelId:level.id,x:2,y:0,rotation:0,phase:'new'};
const authored={...pending,wallMountBaseElevation:.8505};
const f=planWallFixturePlacement(authored,wall,3.2)!;
const asset=builtinAssetForPreset(id)!;
const state={fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]};
const context={storeyHeight:3.2,walls:[wall]};
const fl=(g:Fixture,walls=[wall])=>measureFixtureAuthoredEnvelope(g,[g],3.2,[],walls)?.fl;
describe('JT-SB116LH-W static open wall reference',()=>{
 it('requires explicit authored base before wall; never derives an install height',()=>{
  expect(pending.wallMountBaseElevation).toBeUndefined();expect(planWallFixturePlacement(pending,wall,3.2)).toBeUndefined();
  expect(fixturePlacementBaseElevation(pending,[],3.2)).toBe(0);expect(fl(pending)).toBeNull();expect(fl(authored)).toBeNull();
  expect(f).toMatchObject({hostWallId:'wall',hostWallSide:-1,rotation:0,wallMountBaseElevation:.8505});
  expect(f.y+f.depth).toBeCloseTo(.95,10);expect(jtsb116lhNominal(f)).toBe(true);
  expect(hasValidJtsb116lhWallReference(f,[wall],3.2)).toBe(true);
  expect(fl(f)).toMatchObject({bottom:.8505,reference:'wall'});expect(fl(f)?.top).toBeCloseTo(1.6055,12);
  const status=inspectFixtureModelReference(f,state,context)!;
  expect(status).toMatchObject({dimensionStatus:'exact',referenceConditionsMatch:true,placementStatus:'matched',componentGeometryApproximate:true});expect(status.referenceNote).toContain('本体W300×D219×H755mm');
 });
 it('strict native size and geometric authored FL remain separate',()=>{
  const g={...f,width:.3005,x:f.x-.00025};
  expect(jtsb116lhNominal(g)).toBe(false);expect(fl(g)?.bottom).toBe(.8505);
  expect(inspectFixtureModelReference(g,{...state,fixtures:[g]},context)).toMatchObject({dimensionStatus:'mismatch',referenceConditionsMatch:false});
 });
 it('retains authored geometric FL for edited D220.5 with exact rear contact; no exact native',()=>{const edited={...f,depth:.2205,y:f.y+.0005};expect(jtsb116lhNominal(edited)).toBe(false);expect(hasValidJtsb116lhWallReference(edited,[wall],3.2)).toBe(true);expect(fl(edited)?.bottom).toBe(.8505);const g={...f,y:f.y+.0005};expect(hasValidJtsb116lhWallReference(g,[wall],3.2)).toBe(false);});
 it('rejects missing, duplicate, shifted, wrong-side, wrong-mode, nonfinite, outside, retired refs, absent base',()=>{
  for(const g of [{...f,hostWallId:undefined},{...f,hostWallSide:1 as const},{...f,y:f.y+.0005},{...f,rotation:1},{...f,x:-.5},{...f,wallMountBaseElevation:undefined},{...f,wallMountBaseElevation:-.1},{...f,wallMountBaseElevation:NaN},{...f,wallMountBaseElevation:2.5},{...f,phase:'demolish' as const},{...f,placementMode:'floor' as const},{...f,placementMode:'surface' as const},{...f,placementMode:'ceiling' as const},{...f,placementMode:undefined},{...f,supportFixtureId:'desk'}]){
   expect(hasValidJtsb116lhWallReference(g,[wall],3.2)).toBe(false);expect(fl(g)).toBeNull();
  }
  for(const walls of [[],[wall,wall],[{...wall,levelId:'other'}],[{...wall,phase:'demolish' as const}]]){expect(fl(f,walls)).toBeNull();}
  const g=normalizeFixtureWallHosts([f],[],[level])[0];expect(g).toMatchObject({x:f.x,y:f.y,rotation:f.rotation,wallMountBaseElevation:.8505});expect(g.hostWallId).toBeUndefined();
 });
 it('admits exact non-cardinal wall face but rejects authored opening interference',()=>{
  const diagonal={...wall,end:{x:6,y:4}};
  const mounted=planWallFixturePlacement(authored,diagonal,3.2)!;
  expect(mounted).toBeDefined();expect(hasValidJtsb116lhWallReference(mounted,[diagonal],3.2)).toBe(true);
  expect(hasValidJtsb116lhWallReference({...mounted,rotation:mounted.rotation+.001},[diagonal],3.2)).toBe(false);
  const opening:Opening={id:'void',name:'開口',kind:'window',hostWallId:wall.id,offset:f.x+f.width/2,width:.6,height:.6,sillHeight:.8,handing:'left',operation:'fixed',locked:false};
  expect(hasValidJtsb116lhWallReference(f,[wall],3.2,[],[opening])).toBe(false);
  expect(hasValidJtsb116lhWallReference(f,[wall],3.2,[],[{...opening,sillHeight:2.2}])).toBe(true);
  expect(hasValidJtsb116lhWallReference(f,[wall,wall],3.2)).toBe(false);
 });
 it('does not infer guest seat capacity or supported objects even when kind/identity spoofed',()=>{
  for(const kind of ['chair','table2','table4','counter','sofa'] as const)for(const g of [{...f,kind,placementMode:'floor' as const,width:2,depth:2,height:1},{...f,kind,assetPresetId:undefined,placementMode:'floor' as const,width:2,depth:2,height:1},{...f,kind,shapeKey:undefined,placementMode:'floor' as const,width:2,depth:2,height:1}]){
   expect(isJtsb116lhReference(g)).toBe(true);expect(fixtureSeatCapacity(g)).toBe(0);expect(fixtureSupportPlane(g)).toBeNull();expect(fl(g)).toBeNull();
  }
  const desk={...createFixture('counter',1,1),id:'desk',x:0,y:0,width:4,depth:4,height:.8,levelId:level.id,placementMode:'floor' as const};
  const child={...f,placementMode:'surface' as const,supportFixtureId:'desk'};
  expect(isValidFixtureSupport([desk,child],child,desk)).toBe(false);
  expect(fixtureSeatCapacity({...createFixture('chair',1,1),placementMode:'floor'})).toBe(1);
 });
 it('pending base persists without automatic host on reload, and warning remains for valid wall',()=>{
  const project=createDefaultProject('retail');
  const doc=makeDocument(project,[],[authored],[]);const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures[0]).toMatchObject({assetPresetId:id,wallMountBaseElevation:.8505,x:authored.x,y:authored.y});
  expect(got.fixtures[0].hostWallId).toBeUndefined();
  const issues=(g:Fixture)=>validate(project,[],[g],[],{walls:[wall],levels:[level]}).issues.filter(i=>i.ruleId?.startsWith('equipment.jtsb116lh'));
  expect(issues(authored).map(i=>i.ruleId)).toEqual(['equipment.jtsb116lh.wall-host-unconfirmed','equipment.jtsb116lh.installation-unverified']);
  expect(issues(f).map(i=>i.ruleId)).toEqual(['equipment.jtsb116lh.installation-unverified']);
  expect(issues({...f,phase:'demolish'})).toEqual([]);
 });
});
