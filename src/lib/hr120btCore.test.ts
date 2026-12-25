import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createWall} from '../data/architecture';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import type {Fixture,Level} from '../types';
import {
 HR120BT_PRESET_ID,HR120BT_SHAPE,isHr120btReference,hr120btIdentity,hr120btNominal,hr120btExplicitFloor,
 treWtNbNominal,kzBoardNominal,sar350tvcNominal,bs096BgNominal,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,fixturePlacementBaseElevation,
 measureFixtureAuthoredEnvelope,canPreciselyNudgeFixture,hasValidWallFixtureHost,directCeilingReferenceHostElevation,
 fixturePlacementMode,isFloorFixtureAlignmentReference,applyFixturePatch
} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
const make=(id:string):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),phase:'new',rotation:37.125});
const levels:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.5,locked:false}];
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
const makeHr=()=>make(HR120BT_PRESET_ID);
describe('HR-120BT separate closed refrigerator',()=>{
 it('registers exact 683 closed handle depth, not 650 nominal body or open depth',()=>{
  const f=makeHr(),p=findAssetPreset(HR120BT_PRESET_ID)!;
  expect(p).toMatchObject({manufacturer:'ホシザキ',model:'HR-120BT',kind:'fridge',category:'refrigeration',widthMm:1200,depthMm:683,heightMm:1910});
  for(const s of ['D39032','650','33mm','D683','冷蔵4扉','D1191','資料値のみ','未認証'])expect(p.sourceNote).toContain(s);
  expect(resolveAssetRenderProfile(HR120BT_PRESET_ID)).toMatchObject({shapeKey:HR120BT_SHAPE,placementMode:'floor'});
  expect(hr120btIdentity(f)).toBe(true);expect(hr120btNominal(f)).toBe(true);expect(hr120btExplicitFloor(f)).toBe(true);
  expect(fixturePlacementMode(f)).toBe('floor');expect(fixtureSupportPlane(f)).toBeNull();
  const before=JSON.stringify(f);expect(measureFixtureAuthoredEnvelope(f,[f],3.5)?.fl).toEqual({bottom:0,top:1.91,reference:'floor',withinStorey:true});
  expect(findFreeFixturePlacement(f,{x:3,y:2},context).found).toBe(true);expect(JSON.stringify(f)).toBe(before);
  const parsed=parseDocument(JSON.stringify(makeDocument(project,[],[f],[])))!;
  expect(parsed.fixtures[0]).toMatchObject({assetPresetId:HR120BT_PRESET_ID,shapeKey:HR120BT_SHAPE,placementMode:'floor',width:1.2,depth:.683,height:1.91,rotation:37.125});
  expect(hr120btNominal(parsed.fixtures[0])).toBe(true);
 });
 it('rejects nominal body/open/adjustment and all identity mismatches',()=>{
  const f=makeHr();
  const edits:Partial<Fixture>[]=[
   {width:f.width+1e-6},{width:f.width-1e-6},{depth:f.depth+1e-6},{depth:f.depth-1e-6},{height:f.height!+1e-6},{height:f.height!-1e-6},
   {depth:.65},{depth:1.191},{height:1.94},{height:undefined},{height:Infinity},{x:NaN},{rotation:Infinity},{levelId:''},
   {assetPresetId:undefined},{assetPresetId:'hoshizaki-hrf120bt3-handle683'},{assetPresetId:'hoshizaki-hr75bt3'},
   {shapeKey:undefined},{shapeKey:'fridge-vertical'},{shapeKey:'fridge-four-door-split-freezer-closed'},
   {manufacturer:'Hoshizaki'},{manufacturer:'ホシザキ '},{model:'HR-120BT '},{model:'HRF-120BT3'},{model:'HR-120BT-ML'},{kind:'freezer'},
   {adjustment:{kind:'custom-dimension',reason:'edited'}},
  ];
  for(const edit of edits){const g={...f,...edit};expect(isHr120btReference(g)).toBe(true);expect(hr120btNominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();}
  const authored={...f,height:1.94};expect(measureFixtureAuthoredEnvelope(authored,[authored],3.5)?.fl?.top).toBe(1.94);
 });
 it('disallows implicit support, wall and ceiling hosts and malformed floor placement',()=>{
  const f=makeHr(),host={...createFixture('counter',3,2),width:2,depth:2,height:.8,id:'parent'};
  const child={...make('maruzen-mef5tae'),id:'child',placementMode:'surface' as const,supportFixtureId:f.id};
  expect(isValidFixtureSupport([f,child],child,f)).toBe(false);
  const invalid:Partial<Fixture>[]=[
   {placementMode:undefined},{placementMode:'surface'},{placementMode:'ceiling'},{placementMode:'wall'},
   {supportFixtureId:'parent'},{supportFixtureId:''},{hostWallId:'wall'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},
  ];
  for(const edit of invalid){
   const g={...f,...edit};expect(hr120btNominal(g)).toBe(false);expect(hr120btExplicitFloor(g)).toBe(false);
   expect(fixtureSupportPlane(g)).toBeNull();expect(measureFixtureAuthoredEnvelope(g,[g,host],3.5)?.fl).toBeNull();
   expect(fixturePlacementBaseElevation(g,[g,host],3.5)).toBe(0);
   expect(canPreciselyNudgeFixture(g,[g,host])).toBe(false);expect(isFloorFixtureAlignmentReference(host,g)).toBe(false);
   expect(isValidFixtureSupport([g,host],g,host)).toBe(false);
   expect(findFreeFixturePlacement(g,{x:3,y:2},context).found).toBe(false);expect(directCeilingReferenceHostElevation(g,3.5,[])).toBeNull();
  }
  expect(isSurfacePlaceable({...f,placementMode:'surface',supportFixtureId:'parent'})).toBe(false);
  expect(applyFixturePatch([host,f],f.id,{placementMode:'surface',supportFixtureId:'parent'}).find(x=>x.id===f.id)?.supportFixtureId).toBeUndefined();
  const wall=createWall(project,{x:0,y:0},{x:10,y:0},'level_ground');
  expect(hasValidWallFixtureHost({...f,placementMode:'wall',hostWallId:wall.id,hostWallSide:1},[wall],3.5)).toBe(false);
 });
});
it('preserves same-sized split HRF and other existing references',()=>{
 const hrf=make('hoshizaki-hrf120bt3-handle683');
 expect(hrf).toMatchObject({width:1.2,depth:.683,height:1.91,shapeKey:'fridge-four-door-split-freezer-closed',kind:'freezer',model:'HRF-120BT3'});
 for(const f of[hrf,make('hoshizaki-hr75bt3'),createFixture('fridge',3,2)]) {
  expect(isHr120btReference(f)).toBe(false);expect(hr120btNominal(f)).toBe(false);
 }
 expect(hr120btNominal({...hrf,assetPresetId:HR120BT_PRESET_ID,shapeKey:HR120BT_SHAPE})).toBe(false);
 expect(treWtNbNominal(make('tanico-tre-wt90nb'))).toBe(true);
 expect(treWtNbNominal(make('tanico-tre-wt150nb'))).toBe(true);
 expect(kzBoardNominal(make('storeexpress-61-535-29-1-black-board-double'))).toBe(true);
 expect(sar350tvcNominal(make('panasonic-sar350tvc-open-three-shelf-glass-sides'))).toBe(true);
 expect(bs096BgNominal(make('maruzen-bs1096-bg950'))).toBe(true);
 expect(isSurfacePlaceable(make('maruzen-mef5tae'))).toBe(true);
});
