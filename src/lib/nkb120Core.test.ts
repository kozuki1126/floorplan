import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import type {Fixture,Level} from '../types';
import {NKB120_PRESET_ID,NKB120_SHAPE,isNkb120Reference,nkb120Identity,nkb120ExplicitFloor,nkb120Nominal,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,measureFixtureAuthoredEnvelope,directCeilingReferenceHostElevation} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
import {manufacturerReferencePriceAudit} from './manufacturerReferenceBudget';
const p=findAssetPreset(NKB120_PRESET_ID)!;
const f=():Fixture=>({...createFixtureFromPreset(p,3,2),phase:'new',rotation:37.125});
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const levels:Level[]=[{id:'level_ground',name:'1F',elevation:0,height:3.5,locked:false}];
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
describe('NKB-120 exact catalog envelope static shelf',()=>{
 it('exact SKU, dedicated display shelf / explicit floor, price unknown / FL0',()=>{
  const q=f();expect(p).toMatchObject({model:'NKB-120',manufacturer:'愛知ディスプレイ製作所',kind:'shelf',category:'display',widthMm:1200,depthMm:600,heightMm:1500});expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:NKB120_SHAPE,placementMode:'floor'});expect(nkb120Identity(q)).toBe(true);expect(nkb120Nominal(q)).toBe(true);expect(nkb120ExplicitFloor(q)).toBe(true);expect(manufacturerReferencePriceAudit(q)).toEqual({status:'price-unconfirmed',reference:null});expect(fixtureSupportPlane(q)).toBeNull();
  const before=JSON.stringify(q);expect(measureFixtureAuthoredEnvelope(q,[q],3.5)?.fl).toEqual({bottom:0,top:1.5,reference:'floor',withinStorey:true});expect(findFreeFixturePlacement(q,{x:3,y:2},context).found).toBe(true);expect(JSON.stringify(q)).toBe(before);expect(nkb120Nominal(parseDocument(JSON.stringify(makeDocument(project,[],[q],[])))!.fixtures[0])).toBe(true);
 });
 it('rejects alias and altered dimension, no support/mount or load approval',()=>{
  const q=f(),host={...createFixture('counter',3,2),id:'host',width:2,depth:2,height:.8},child={...createFixture('custom',3,2),id:'child',placementMode:'surface' as const,supportFixtureId:q.id};
  const bad:Partial<Fixture>[]=[{width:1.2001},{depth:.6001},{height:1.5001},{height:undefined},{x:NaN},{rotation:Infinity},{levelId:''},{assetPresetId:undefined},{assetPresetId:'rakudana-fos-900-470-1500-single-2shelf'},{shapeKey:undefined},{model:'NKB-90'},{model:'NKB-150'},{model:'BAK-125K'},{manufacturer:'wrong'},{sourceUrl:undefined},{kind:'counter'},{adjustment:{kind:'custom-dimension',reason:'edited'}},{placementMode:undefined},{placementMode:'wall'},{placementMode:'surface'},{placementMode:'ceiling'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{supportFixtureId:''},{phase:'demolish'}];
  for(const e of bad){const g={...q,...e};expect(isNkb120Reference(g)).toBe(true);expect(nkb120Nominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();expect(isSurfacePlaceable(g)).toBe(false);expect(directCeilingReferenceHostElevation(g,3.5)).toBeNull();expect(isValidFixtureSupport([g,host],g,host)).toBe(false);expect(isValidFixtureSupport([g,child],child,g)).toBe(false);}expect(isNkb120Reference(createFixture('shelf',3,2))).toBe(false);
 });
});
