import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile,ASSET_CATEGORY_LABELS,ASSET_CATEGORY_ORDER} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import type {Fixture,Level} from '../types';
import {VTB20_PRESET_ID,VTB20_SHAPE,vtb20Identity,vtb20Nominal,vtb20ExplicitFloor,isVtb20Reference,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,measureFixtureAuthoredEnvelope,directCeilingReferenceHostElevation} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
import {fixtureSpecificationAudit} from './fixtureSpecificationAudit';
import {manufacturerReferencePriceAudit} from './manufacturerReferenceBudget';
const p=findAssetPreset(VTB20_PRESET_ID)!;
const f=():Fixture=>({...createFixtureFromPreset(p,3,2),phase:'new',rotation:37.125});
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const levels:Level[]=[{id:'level_ground',name:'1F',elevation:0,height:3.5,locked:false}];
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
describe('VT-B20 fixed estimated reference, not POS or manufacturer overall maximum',()=>{
 it('separate catalog ticketing group, custom kind, source body/estimate and floor only',()=>{
  const q=f();expect(p).toMatchObject({model:'VT-B20',manufacturer:'グローリー株式会社',kind:'custom',category:'ticketing',widthMm:600,depthMm:360,heightMm:1600});expect(ASSET_CATEGORY_ORDER).toContain('ticketing');expect(ASSET_CATEGORY_LABELS.ticketing).toBe('券売機・発券機');expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:VTB20_SHAPE,placementMode:'floor'});expect(vtb20Identity(q)).toBe(true);expect(vtb20Nominal(q)).toBe(true);expect(vtb20ExplicitFloor(q)).toBe(true);
  const a=fixtureSpecificationAudit(q);expect(a.sourceDimensionReference).toMatchObject({scope:'estimated-front-rear-projection-reference',manufacturerBodyMm:[600,300,1600],frontOnlyReferenceEnvelopeMm:[600,350,1600],frontProjectionReferenceMm:50,rearProjectionEstimateMm:10,modeledEnvelopeMm:[600,360,1600],editedVsManufacturerBodyMm:[0,60,0]});expect(a.priceBasis).toBe('category-estimate');expect(manufacturerReferencePriceAudit(q)).toEqual({status:'price-unconfirmed',reference:null});
  const before=JSON.stringify(q);expect(measureFixtureAuthoredEnvelope(q,[q],3.5)?.fl).toEqual({bottom:0,top:1.6,reference:'floor',withinStorey:true});expect(findFreeFixturePlacement(q,{x:3,y:2},context).found).toBe(true);expect(JSON.stringify(q)).toBe(before);expect(vtb20Nominal(parseDocument(JSON.stringify(makeDocument(project,[],[q],[])))!.fixtures[0])).toBe(true);
 });
 it('preserves generic and actual POS profiles, rejects all aliases and changed dimensions, floor hosts/support in both directions',()=>{
  const q=f(),host={...createFixture('counter',3,2),id:'host',width:2,depth:2,height:.8},child={...createFixture('custom',3,2),id:'child',placementMode:'surface' as const,supportFixtureId:q.id};
  const bad:Partial<Fixture>[]=[{width:.6001},{depth:.3},{depth:.35},{depth:.3599},{height:1.6001},{height:undefined},{x:NaN},{rotation:Infinity},{levelId:''},{assetPresetId:undefined},{assetPresetId:'toshibatec-qt30h-12-black-18deg'},{shapeKey:undefined},{shapeKey:'pos-portrait-156-fixed20'},{manufacturer:'GLORY'},{model:'VT-S20'},{model:'VT-B10'},{sourceUrl:undefined},{kind:'register'},{adjustment:{kind:'custom-dimension',reason:'edited'}},{placementMode:undefined},{placementMode:'wall'},{placementMode:'surface'},{placementMode:'ceiling'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{supportFixtureId:''},{phase:'demolish'}];
  for(const e of bad){const g={...q,...e};expect(isVtb20Reference(g)).toBe(true);expect(vtb20Nominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();expect(isSurfacePlaceable(g)).toBe(false);expect(directCeilingReferenceHostElevation(g,3.5)).toBeNull();expect(isValidFixtureSupport([g,host],g,host)).toBe(false);expect(isValidFixtureSupport([g,child],child,g)).toBe(false);}
  expect(isVtb20Reference(createFixture('register',3,2))).toBe(false);expect(findAssetPreset('toshibatec-qt30h-12-black-18deg')?.category).toBe('pos');expect(p.category).not.toBe('pos');
 });
});
