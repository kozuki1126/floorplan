import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createWall} from '../data/architecture';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import type {Fixture,Level} from '../types';
import {
 CHECKOUT_SMALLTOP_PRESET_ID,CHECKOUT_SMALLTOP_SHAPE,isCheckoutSmalltopReference,checkoutSmalltopIdentity,checkoutSmalltopNominal,checkoutSmalltopExplicitFloor,
 as25cNominal,mgf18kNominal,isCheckoutFlatReference,strictCheckoutProoferNominal,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,fixturePlacementBaseElevation,
 measureFixtureAuthoredEnvelope,canPreciselyNudgeFixture,hasValidWallFixtureHost,directCeilingReferenceHostElevation,
 fixturePlacementMode,isFloorFixtureAlignmentReference,applyFixturePatch
} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
const make=(id:string=CHECKOUT_SMALLTOP_PRESET_ID):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),phase:'new',rotation:37.125});
const levels:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.5,locked:false}];
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
describe('checkout small-top BL005 fixed static floor-only geometry',()=>{
 it('publishes exact W1200 D600 H1100, independent staff H900 and customer H1100 source-only heights',()=>{
  const f=make(),p=findAssetPreset(CHECKOUT_SMALLTOP_PRESET_ID)!;
  expect(p).toMatchObject({manufacturer:'ストア・エキスプレス',model:'61-830-18-1',kind:'counter',category:'display',widthMm:1200,depthMm:600,heightMm:1100});
  expect(p.sourceNote).toContain('スタッフ主天板FL900');expect(p.sourceNote).toContain('小天板FL1100');expect(p.sourceNote).toContain('載置支持対象外');
  expect(resolveAssetRenderProfile(p.id)).toMatchObject({shapeKey:CHECKOUT_SMALLTOP_SHAPE,placementMode:'floor'});
  expect(checkoutSmalltopIdentity(f)).toBe(true);expect(checkoutSmalltopNominal(f)).toBe(true);expect(checkoutSmalltopExplicitFloor(f)).toBe(true);
  expect(fixturePlacementMode(f)).toBe('floor');expect(fixtureSupportPlane(f)).toBeNull();
  const before=JSON.stringify(f);expect(measureFixtureAuthoredEnvelope(f,[f],3.5)?.fl).toEqual({bottom:0,top:1.1,reference:'floor',withinStorey:true});
  expect(findFreeFixturePlacement(f,{x:3,y:2},context).found).toBe(true);
  expect(JSON.stringify(f)).toBe(before);
  const parsed=parseDocument(JSON.stringify(makeDocument(project,[],[f],[])))!;
  expect(parsed.fixtures[0]).toMatchObject({assetPresetId:CHECKOUT_SMALLTOP_PRESET_ID,shapeKey:CHECKOUT_SMALLTOP_SHAPE,placementMode:'floor',height:1.1,rotation:37.125});
  expect(checkoutSmalltopNominal(parsed.fixtures[0])).toBe(true);
 });
 it('rejects 1 micrometre edits of all dimensions, staff-height substitution and identity edits',()=>{
  const f=make();
  const edits:Partial<Fixture>[]=[
   {width:f.width+1e-6},{width:f.width-1e-6},{depth:f.depth+1e-6},{depth:f.depth-1e-6},{height:f.height!+1e-6},{height:f.height!-1e-6},
   {height:.900},{height:.910},{height:undefined},{height:Infinity},{x:NaN},{rotation:Infinity},{levelId:''},
   {assetPresetId:undefined},{assetPresetId:'storeexpress-61-838-6-1-black-flat-open-h910-reference'},{shapeKey:undefined},{shapeKey:'checkout-flat-open-storage-reference'},
   {manufacturer:'Store Express'},{manufacturer:'ストア・エキスプレス '},{model:'61-830-18-1 '},{kind:'custom'},
   {adjustment:{kind:'custom-dimension',reason:'edited'}},
  ];
  for(const edit of edits){const g={...f,...edit};expect(isCheckoutSmalltopReference(g)).toBe(true);expect(checkoutSmalltopNominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();}
  const authored={...f,height:.9};expect(measureFixtureAuthoredEnvelope(authored,[authored],3.5)?.fl?.top).toBe(.9);
 });
 it('retains no-support and no-host protection even though kind counter ordinarily supports other equipment',()=>{
  const f=make(),host={...createFixture('counter',3,2),width:2,depth:2,height:.8,id:'parent'};
  const child={...make('maruzen-mef5tae'),id:'child',placementMode:'surface' as const,supportFixtureId:f.id};
  expect(fixtureSupportPlane(host)).not.toBeNull();expect(fixtureSupportPlane(f)).toBeNull();expect(isValidFixtureSupport([f,child],child,f)).toBe(false);
  const invalid:Partial<Fixture>[]=[
   {placementMode:undefined},{placementMode:'surface'},{placementMode:'ceiling'},{placementMode:'wall'},
   {supportFixtureId:'parent'},{supportFixtureId:''},{hostWallId:'wall'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},
  ];
  for(const edit of invalid){
   const g={...f,...edit};expect(checkoutSmalltopNominal(g)).toBe(false);expect(checkoutSmalltopExplicitFloor(g)).toBe(false);
   expect(fixtureSupportPlane(g)).toBeNull();expect(measureFixtureAuthoredEnvelope(g,[g,host],3.5)?.fl).toBeNull();
   expect(fixturePlacementBaseElevation(g,[g,host],3.5)).toBe(0);
   expect(canPreciselyNudgeFixture(g,[g,host])).toBe(false);expect(isFloorFixtureAlignmentReference(host,g)).toBe(false);
   expect(isValidFixtureSupport([g,host],g,host)).toBe(false);
   expect(findFreeFixturePlacement(g,{x:3,y:2},context).found).toBe(false);
   expect(directCeilingReferenceHostElevation(g,3.5,[])).toBeNull();
  }
  const attached={...f,placementMode:'surface' as const,supportFixtureId:'parent'};
  expect(isSurfacePlaceable(attached)).toBe(false);
  expect(applyFixturePatch([host,f],f.id,{placementMode:'surface',supportFixtureId:'parent'}).find(x=>x.id===f.id)?.supportFixtureId).toBeUndefined();
  const wall=createWall(project,{x:0,y:0},{x:10,y:0},'level_ground');
  expect(hasValidWallFixtureHost({...f,placementMode:'wall',hostWallId:wall.id,hostWallSide:1},[wall],3.5)).toBe(false);
 });
 it('retains separate BL006 black flat and the AS25C / MGF / ordinary surface presets',()=>{
  const flat=make('storeexpress-61-838-6-1-black-flat-open-h910-reference'),as=make('aicohsha-as25c-closed'),mgf=make('maruzen-mgf18k-bg-chimney1015'),mef=make('maruzen-mef5tae');
  expect(isCheckoutFlatReference(flat)).toBe(true);expect(strictCheckoutProoferNominal(flat)).toBe(true);expect(flat.height).toBe(.91);expect(isCheckoutSmalltopReference(flat)).toBe(false);
  expect(as25cNominal(as)).toBe(true);expect(mgf18kNominal(mgf)).toBe(true);expect(isCheckoutSmalltopReference(as)).toBe(false);expect(isCheckoutSmalltopReference(mgf)).toBe(false);
  expect(isCheckoutSmalltopReference(mef)).toBe(false);expect(mef.placementMode).toBe('surface');expect(isSurfacePlaceable(mef)).toBe(true);
 });
});
