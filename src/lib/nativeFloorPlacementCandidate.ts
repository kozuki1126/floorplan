import type {AssetModel,Fixture,FixtureTypeDefinition,FloorplanDocument,Point} from '../types';
import {fixtureTypeFromFixture} from '../data/architecture';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
import {fixturePolygon,orientedSegmentRect,polygonInsidePolygon,polygonInsideProjectFootprint,polygonIntersectionArea,zonePolygon} from './geometry';
import {ceilingFootprint2D} from './fixturePlacement';
import {verticalConnectionOccupancyPolygons} from './verticalConnectionPlacement';
import {floorNativeEnvelope,type CatalogEntry} from './nativeCatalogRelease';
import {resolveNativeFloorQualification,nativeFloorAssetMetadata,sameNativeFloorAsset,nativeFloorFixtureIdentity,nativeFloorPlanningHeight} from './nativeFloorQualification';
const PLANNING_MARGIN=.45,NUMERIC_AREA=1e-9;
const expanded=(f:Fixture,margin:number):Point[]=>fixturePolygon({...f,x:f.x-margin,y:f.y-margin,width:f.width+2*margin,depth:f.depth+2*margin});
const rect=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
const overlap=(a:Point[],b:Point[])=>polygonIntersectionArea(a,b)>NUMERIC_AREA;
const finite=(p:Point[])=>p.length>=3&&p.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y));
/** Independent strict geometric screening: never use the ordinary planner's 50mm or out-of-zone fallback.
 * Fixed 450mm is a private planning criterion, not an egress/installation certification. */
export function nativeFloorGeometryValid(d:FloorplanDocument,f:Fixture,hostZoneId?:string):boolean{
 const planningHeight=nativeFloorPlanningHeight(f);
 const level=d.levels.filter(l=>l.id===f.levelId);if(level.length!==1||level[0].locked||!Number.isFinite(level[0].height)||level[0].height<=0||f.placementMode!=='floor'||f.supportFixtureId||!Number.isFinite(f.height)||f.height!<=0||planningHeight!>level[0].height)return false;
 const body=fixturePolygon(f),grown=expanded(f,PLANNING_MARGIN);
 if(!finite(body)||!finite(grown)||!polygonInsideProjectFootprint(grown,d.project,f.levelId,0))return false;
 if(hostZoneId){const zones=d.zones.filter(z=>z.id===hostZoneId&&z.levelId===f.levelId);if(zones.length!==1||!polygonInsidePolygon(body,zonePolygon(zones[0]),0))return false;}
 for(const c of d.ceilings.filter(c=>c.levelId===f.levelId)){
  const cp=ceilingFootprint2D(c);if(!finite(cp)||!Number.isFinite(c.elevation)||c.elevation<=0)return false;
  if(overlap(body,cp)&&planningHeight!>c.elevation)return false;
 }
 const blockers=[
  ...d.walls.filter(w=>w.levelId===f.levelId&&w.phase!=='demolish').map(w=>orientedSegmentRect(w.start,w.end,Math.max(.04,w.thickness))),
  ...d.obstacles.filter(o=>o.levelId===f.levelId).map(o=>rect(o.x,o.y,o.width,o.depth)),
  ...(verticalConnectionOccupancyPolygons(d.verticalConnections,d.levels).get(f.levelId)??[]),
 ];
 if(blockers.some(p=>!finite(p)||overlap(grown,p)))return false;
 // Conservative projected check for all other authored fixtures; unknown overhead/mounting must not be presumed safe.
 for(const other of d.fixtures.filter(o=>o.levelId===f.levelId&&o.id!==f.id&&o.phase!=='demolish')){
  if(![other.x,other.y,other.width,other.depth,other.rotation].every(Number.isFinite)||other.width<=0||other.depth<=0)return false;
  const q=expanded(other,PLANNING_MARGIN);if(!finite(q)||overlap(grown,q))return false;
 }
 return true;
}
export type NativeFloorDraft=Readonly<{entry:CatalogEntry;fixture:Fixture;type:FixtureTypeDefinition;asset:AssetModel;hostZoneId?:string;warning:string}>;
/** Read-only draft: valid result is not a commit. No collision fallback or generic proxy. */
export function planNativeFloorCandidate(d:FloorplanDocument,entry:CatalogEntry,levelId:string,newId:string,hostZoneId?:string):NativeFloorDraft|null{
 const e=resolveNativeFloorQualification(entry),a=nativeFloorAssetMetadata(entry);if(!e||!a||!newId||d.fixtures.some(x=>x.id===newId)||d.fixtureTypes.some(t=>t.id==='type_'+newId))return null;
 const dim=floorNativeEnvelope(e);if(!dim)return null;
 const levels=d.levels.filter(l=>l.id===levelId);if(levels.length!==1||levels[0].locked)return null;
 const zones=hostZoneId?d.zones.filter(z=>z.id===hostZoneId&&z.levelId===levelId):[];if(hostZoneId&&zones.length!==1)return null;
 const host=zones[0],preferred=host?{x:host.x+host.width/2,y:host.y+host.depth/2}:{x:d.project.frontage/2,y:d.project.depth/2};
 const f:Fixture={id:newId,name:e.label+'（床置参考・見積未確認）',levelId,...dim,assetPresetId:e.id,manufacturer:e.manufacturer,model:e.model,x:preferred.x-dim.width/2,y:preferred.y-dim.depth/2,rotation:0,color:'#c3c6c8',locked:false,phase:'new'};
 const result=findFreeFixturePlacement(f,preferred,{project:d.project,levelId,levels:d.levels,fixtures:d.fixtures,walls:d.walls,obstacles:d.obstacles,verticalConnections:d.verticalConnections,hostZone:host,clearance:PLANNING_MARGIN});
 if(!result.found||(hostZoneId&&result.scope!=='zone'))return null;
 Object.assign(f,{x:result.x,y:result.y,rotation:result.rotation});
 if(!nativeFloorGeometryValid(d,f,hostZoneId))return null;
 const t={...fixtureTypeFromFixture(f),assetModelId:a.id};f.fixtureTypeId=t.id;
 if(!nativeFloorFixtureIdentity(e,f,t,a))return null;
 return {entry:e,fixture:f,type:t,asset:a,hostZoneId,warning:e.warning};
}
/** Single pure append delta only; caller must additionally CAS history/level/selection and verify committed IDB. */
export function prepareNativeFloorCommit(d:FloorplanDocument,draft:NativeFloorDraft):Pick<FloorplanDocument,'fixtures'|'fixtureTypes'|'assets'>|null{
 const {entry,fixture,type,asset,hostZoneId}=draft;
 if(d.fixtures.some(x=>x.id===fixture.id)||d.fixtureTypes.some(t=>t.id===type.id)||!nativeFloorFixtureIdentity(entry,fixture,type,asset)||!nativeFloorGeometryValid(d,fixture,hostZoneId))return null;
 const conflicting=d.assets.filter(x=>x.id===asset.id||x.storageKey===asset.storageKey);
 if(conflicting.length>1||conflicting.some(x=>!sameNativeFloorAsset(x,asset)))return null;
 return {fixtures:[...d.fixtures,{...fixture}],fixtureTypes:[...d.fixtureTypes,{...type}],assets:conflicting.length?[...d.assets]:[...d.assets,{...asset}]};
}
