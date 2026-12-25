import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createWall} from '../data/architecture';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import type {Fixture,Level} from '../types';
import {
 MRYCL06_PRESET_ID,MRYCL06_SHAPE,isMrycl06Reference,mrycl06Identity,mrycl06Nominal,mrycl06ExplicitFloor,
 hr120btNominal,mgf18kNominal,treWtNbNominal,kzBoardNominal,sar350tvcNominal,bs096BgNominal,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,fixturePlacementBaseElevation,
 measureFixtureAuthoredEnvelope,canPreciselyNudgeFixture,hasValidWallFixtureHost,directCeilingReferenceHostElevation,
 fixturePlacementMode,isFloorFixtureAlignmentReference,applyFixturePatch
} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
const make=(id:string):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),phase:'new',rotation:37.125});
const levels:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.5,locked:false}];
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
const makeMry=()=>make(MRYCL06_PRESET_ID);
describe('MRY-CL06 closed-shutter fixed lift reference',()=>{
 it('registers conservative lift1190 reference, not body800/BG950/exhaust1145',()=>{
  const f=makeMry(),p=findAssetPreset(MRYCL06_PRESET_ID)!;
  expect(p).toMatchObject({manufacturer:'マルゼン',model:'MRY-CL06',kind:'custom',category:'kitchen',widthMm:600,depthMm:700,heightMm:1190});
  for(const s of ['06797','800mm','BG950','1145','1190','1高5低','6閉シャッター','籠なし','推定','未認証'])expect(p.sourceNote).toContain(s);
  expect(resolveAssetRenderProfile(MRYCL06_PRESET_ID)).toMatchObject({shapeKey:MRYCL06_SHAPE,placementMode:'floor'});
  expect(mrycl06Identity(f)).toBe(true);expect(mrycl06Nominal(f)).toBe(true);expect(mrycl06ExplicitFloor(f)).toBe(true);
  expect(fixturePlacementMode(f)).toBe('floor');expect(fixtureSupportPlane(f)).toBeNull();
  const before=JSON.stringify(f);expect(measureFixtureAuthoredEnvelope(f,[f],3.5)?.fl).toEqual({bottom:0,top:1.19,reference:'floor',withinStorey:true});
  expect(findFreeFixturePlacement(f,{x:3,y:2},context).found).toBe(true);expect(JSON.stringify(f)).toBe(before);
  const parsed=parseDocument(JSON.stringify(makeDocument(project,[],[f],[])))!;
  expect(parsed.fixtures[0]).toMatchObject({assetPresetId:MRYCL06_PRESET_ID,shapeKey:MRYCL06_SHAPE,placementMode:'floor',width:.6,depth:.7,height:1.19,rotation:37.125});
  expect(mrycl06Nominal(parsed.fixtures[0])).toBe(true);
 });
 it('rejects nominal body/BG/exhaust/adjustment and all identity mismatches',()=>{
  const f=makeMry();
  const edits:Partial<Fixture>[]=[
   {width:f.width+1e-6},{width:f.width-1e-6},{depth:f.depth+1e-6},{depth:f.depth-1e-6},{height:f.height!+1e-6},{height:f.height!-1e-6},
   {height:.8},{height:.95},{height:1.145},{depth:.6},{height:undefined},{height:Infinity},{x:NaN},{rotation:Infinity},{levelId:''},
   {assetPresetId:undefined},{assetPresetId:'maruzen-mrey06-reference'},{assetPresetId:'maruzen-mrycl06d'},
   {shapeKey:undefined},{shapeKey:'gas-fryer-open-empty-closed-controls-reference'},{shapeKey:'fryer-counter'},
   {manufacturer:'Maruzen'},{manufacturer:'マルゼン '},{model:'MRY-CL06 '},{model:'MREY-06'},{model:'MRY-CL06D'},{kind:'stove'},
   {adjustment:{kind:'custom-dimension',reason:'edited'}},
  ];
  for(const edit of edits){const g={...f,...edit};expect(isMrycl06Reference(g)).toBe(true);expect(mrycl06Nominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();}
  const authored={...f,height:1.25};expect(measureFixtureAuthoredEnvelope(authored,[authored],3.5)?.fl?.top).toBe(1.25);
 });
 it('disallows implicit support, wall and ceiling hosts and malformed floor placement',()=>{
  const f=makeMry(),host={...createFixture('counter',3,2),width:2,depth:2,height:.8,id:'parent'};
  const child={...make('maruzen-mef5tae'),id:'child',placementMode:'surface' as const,supportFixtureId:f.id};
  expect(isValidFixtureSupport([f,child],child,f)).toBe(false);
  const invalid:Partial<Fixture>[]=[
   {placementMode:undefined},{placementMode:'surface'},{placementMode:'ceiling'},{placementMode:'wall'},
   {supportFixtureId:'parent'},{supportFixtureId:''},{hostWallId:'wall'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},
  ];
  for(const edit of invalid){
   const g={...f,...edit};expect(mrycl06Nominal(g)).toBe(false);expect(mrycl06ExplicitFloor(g)).toBe(false);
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
it('preserves other existing references and does not admit manual or different model IDs',()=>{
 const mgf=make('maruzen-mgf18k-bg-chimney1015');
 for(const f of[mgf,make('hoshizaki-hr120bt-handle683'),createFixture('custom',3,2)]) {
  expect(isMrycl06Reference(f)).toBe(false);expect(mrycl06Nominal(f)).toBe(false);
 }
 expect(mrycl06Nominal({...makeMry(),model:'MREY-06'})).toBe(false);
 expect(mrycl06Nominal({...makeMry(),model:'MRY-CL06D'})).toBe(false);
 expect(mgf18kNominal(mgf)).toBe(true);
 expect(hr120btNominal(make('hoshizaki-hr120bt-handle683'))).toBe(true);
 expect(treWtNbNominal(make('tanico-tre-wt90nb'))).toBe(true);
 expect(treWtNbNominal(make('tanico-tre-wt150nb'))).toBe(true);
 expect(kzBoardNominal(make('storeexpress-61-535-29-1-black-board-double'))).toBe(true);
 expect(sar350tvcNominal(make('panasonic-sar350tvc-open-three-shelf-glass-sides'))).toBe(true);
 expect(bs096BgNominal(make('maruzen-bs1096-bg950'))).toBe(true);
 expect(isSurfacePlaceable(make('maruzen-mef5tae'))).toBe(true);
});
