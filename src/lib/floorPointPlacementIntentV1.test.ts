import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {makeDocument,parseDocument} from './storage';
import {createDefaultProject} from '../data/templates';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectCatalogPresetPlacementPresence,beginFloorPointPlacement,previewFloorPointPlacement,prepareFloorPointConfirmation,floorPointTicksFromNumeric,floorPointTicksFromPointer,nextFloorPointQuarterTurn,floorPointRotateShortcut,type FloorPointQuarterTurn} from './floorPointPlacementIntentV1';
const HR='hoshizaki-hr120bt-handle683',TRE='tanico-tre-wt150nb',KZ='storeexpress-61-535-29-1-black-board-double';
const LEVEL='level_ground';
const blank=()=>makeDocument(createDefaultProject('retail'),[],[],[]);
const load=(path:string)=>{const d=parseDocument(readFileSync(new URL(path,import.meta.url),'utf8'));if(!d)throw Error('native source missing');return d;};
describe('private exact floor-point placement intent, no App/native mutation',()=>{
 it('pointer grid and explicit 0.1mm numeric anchors are separate, no hidden nearest search',()=>{
  expect(floorPointTicksFromPointer(2.263,2.503,.05)).toEqual({xDeciMm:22500,yDeciMm:25000,snap:'grid',gridDeciMm:500});
  expect(floorPointTicksFromPointer(2.26002,2.50019,null)).toEqual({xDeciMm:22600,yDeciMm:25002,snap:'point-0.1mm',gridDeciMm:null});
  expect(floorPointTicksFromNumeric(22600,25002)).toEqual({xDeciMm:22600,yDeciMm:25002,snap:'numeric-0.1mm',gridDeciMm:null});
  expect(floorPointTicksFromNumeric(22600.5,25002)).toBeNull();expect(floorPointTicksFromPointer(2,2,.000011)).toBeNull();expect(floorPointTicksFromPointer(NaN,0,null)).toBeNull();
 });
 it('exact HR source body, half-mm depth anchor, no preview/confirm mutations or asset registration',()=>{
  const d=blank(),before=JSON.stringify(d);const begin=beginFloorPointPlacement(d,HR,LEVEL,1);expect(begin.ok).toBe(true);if(!begin.ok)return;
  const point=floorPointTicksFromNumeric(22600,25002)!;const preview=previewFloorPointPlacement(begin.lease,d,1,point);expect(preview.ok).toBe(true);if(!preview.ok)return;
  expect(preview.cornerDeciMm).toEqual([16600,21587]);expect(preview.ghost.x).toBe(1.66);expect(preview.ghost.y).toBe(2.1587);expect(preview.dimensionsMm).toEqual([1200,683,1910]);expect(preview.rendererAdmission).toBe(false);expect(preview.physicalAdmission).toBe(false);expect(preview.ghost.fixtureTypeId).toBeUndefined();
  const factory=createFixtureFromPreset(findAssetPreset(HR)!,2.26,2.5002,LEVEL);
  const {id:fid,x:fx,y:fy,phase:fp,...f}=factory;const {id:g,x:gx,y:gy,phase:gp,...p}=preview.ghost;expect(p).toEqual(f);
  const out=prepareFloorPointConfirmation(begin.lease,d,1,preview,'new-cold-reference');expect(out.ok).toBe(true);if(!out.ok)return;
  expect(out.fixture).toEqual({...preview.ghost,id:'new-cold-reference'});expect(out.nativeCommitted).toBe(false);expect(out.expectedMetadata.nearSha).toBe('53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64');
  expect(JSON.stringify(d)).toBe(before);
 });
 it('quarter-turn before placement preserves exact native storage corner, center, dimensions and confirms same heading',()=>{
  const d=blank(),before=JSON.stringify(d),a=beginFloorPointPlacement(d,HR,LEVEL,9);if(!a.ok)throw Error(a.reason);
  const point=floorPointTicksFromNumeric(22600,25002)!;
  for(const heading of [0,90,180,270] as const){
   const p=previewFloorPointPlacement(a.lease,d,9,point,heading);expect(p.ok).toBe(true);if(!p.ok)throw Error(p.reason);
   expect(p.cornerDeciMm).toEqual([16600,21587]);expect(p.dimensionsMm).toEqual([1200,683,1910]);expect(p.ghost).toMatchObject({x:1.66,y:2.1587,width:1.2,depth:.683,height:1.91,rotation:heading});
   const lo=[Math.min(...p.polygon.map(q=>q.x)),Math.min(...p.polygon.map(q=>q.y))].map(q=>Math.round(q*10000));
   expect(lo).toEqual(heading%180===0?[16600,21587]:[19185,19002]);
   const prepared=prepareFloorPointConfirmation(a.lease,d,9,p,'rotated-reference');expect(prepared.ok).toBe(true);if(!prepared.ok)throw Error(prepared.reason);
   expect(prepared.fixture.rotation).toBe(heading);expect(prepared.fixture.x).toBe(1.66);expect(prepared.fixture.y).toBe(2.1587);expect(prepared.nativeCommitted).toBe(false);
  }
  expect(previewFloorPointPlacement(a.lease,d,9,point,45 as FloorPointQuarterTurn)).toMatchObject({ok:false,reason:'invalid'});
  expect(previewFloorPointPlacement(a.lease,d,9,point,360 as FloorPointQuarterTurn)).toMatchObject({ok:false,reason:'invalid'});
  expect(JSON.stringify(d)).toBe(before);
 });
 it('rotation rechecks exact same center against blocker; no fallback, forged ghost heading or stale lease rejected',()=>{
  const d=blank();d.obstacles.push({id:'quarter-turn-blocker',name:'quarter-turn-blocker',kind:'column',levelId:LEVEL,x:2.20,y:3.00,width:.12,depth:.16,locked:true});
  const before=JSON.stringify(d),a=beginFloorPointPlacement(d,HR,LEVEL,4);if(!a.ok)throw Error(a.reason);
  const point=floorPointTicksFromNumeric(22600,25002)!;
  const zero=previewFloorPointPlacement(a.lease,d,4,point,0);if(!zero.ok)throw Error(zero.reason);
  expect(previewFloorPointPlacement(a.lease,d,4,point,90)).toMatchObject({ok:false,reason:'obstacle',blocker:'quarter-turn-blocker'});
  expect(prepareFloorPointConfirmation(a.lease,d,4,{...zero,ghost:{...zero.ghost,rotation:90}},'forged')).toMatchObject({ok:false,reason:'obstacle'});
  expect(previewFloorPointPlacement(a.lease,d,5,point,270)).toMatchObject({ok:false,reason:'stale-lease'});
  expect(JSON.stringify(d)).toBe(before);
 });
 it('quarter-turn shortcut cycles without modifiers or repeated key',()=>{
  expect([0,90,180,270].map(x=>nextFloorPointQuarterTurn(x as FloorPointQuarterTurn))).toEqual([90,180,270,0]);
  const base={key:'r',ctrlKey:false,metaKey:false,altKey:false,repeat:false};
  expect(floorPointRotateShortcut(base)).toBe(true);expect(floorPointRotateShortcut({...base,key:'R'})).toBe(true);
  for(const field of ['ctrlKey','metaKey','altKey','repeat'] as const)expect(floorPointRotateShortcut({...base,[field]:true})).toBe(false);
  expect(floorPointRotateShortcut({...base,key:'Enter'})).toBe(false);
 });
 it('real YORU existing fridge is a chosen-point blocker, no relocation; real HIBIKI uncommitted positive point only',()=>{
  const y=load('../../evidence/fictional-store-audit-20261227/ramen.floorplan.json'),oldY=JSON.stringify(y),a=beginFloorPointPlacement(y,HR,LEVEL,2);expect(a.ok).toBe(true);if(!a.ok)return;
  const f=y.fixtures.find(x=>x.assetPresetId===HR)!;const p=floorPointTicksFromNumeric(Math.round((f.x+f.width/2)*10000),Math.round((f.y+f.depth/2)*10000))!;
  expect(previewFloorPointPlacement(a.lease,y,2,p)).toMatchObject({ok:false,reason:'fixture'});expect(JSON.stringify(y)).toBe(oldY);
  const h=load('../../evidence/fictional-bakery-foodretail-20261227/food-retail.project.json'),oldH=JSON.stringify(h),b=beginFloorPointPlacement(h,TRE,LEVEL,3);expect(b.ok).toBe(true);if(!b.ok)return;
  const v=previewFloorPointPlacement(b.lease,h,3,floorPointTicksFromNumeric(50000,135000)!);
  expect(v).toMatchObject({ok:true,scope:'planar-closed-envelope-preview-only',cornerDeciMm:[42500,132000],requirementFulfilled:false,physicalAdmission:false});expect(JSON.stringify(h)).toBe(oldH);
 });
 it('no out-of-floor placement and no arbitrary fallback when chosen point intersects wall/obstacle',()=>{
  const d=blank();d.walls.push({id:'wall-hit',name:'wall-hit',levelId:LEVEL,start:{x:1,y:1},end:{x:1,y:4},thickness:.09,height:2.7,baseOffset:0,phase:'new',locked:false});
  d.obstacles.push({id:'obstacle-hit',name:'obstacle-hit',kind:'column',levelId:LEVEL,x:3,y:3,width:.4,depth:.4,locked:false});
  const before=JSON.stringify(d),a=beginFloorPointPlacement(d,TRE,LEVEL,2);expect(a.ok).toBe(true);if(!a.ok)return;
  expect(previewFloorPointPlacement(a.lease,d,2,floorPointTicksFromNumeric(0,0)!)).toMatchObject({ok:false,reason:'outside'});
  expect(previewFloorPointPlacement(a.lease,d,2,floorPointTicksFromNumeric(10000,25000)!)).toMatchObject({ok:false,reason:'wall',blocker:'wall-hit'});
  expect(previewFloorPointPlacement(a.lease,d,2,floorPointTicksFromNumeric(32000,32000)!)).toMatchObject({ok:false,reason:'obstacle',blocker:'obstacle-hit'});
  expect(JSON.stringify(d)).toBe(before);
 });
 it('cancel means discard only; exact stale epoch even after Undo to equal native, in-place mutation and forged preview rejected',()=>{
  const d=blank(),a=beginFloorPointPlacement(d,KZ,LEVEL,3);expect(a.ok).toBe(true);if(!a.ok)return;
  const p=previewFloorPointPlacement(a.lease,d,3,floorPointTicksFromNumeric(20000,25000)!);expect(p.ok).toBe(true);if(!p.ok)return;
  const before=JSON.stringify(d);expect(previewFloorPointPlacement(a.lease,d,4,p.point)).toEqual({ok:false,reason:'stale-lease'});
  expect(prepareFloorPointConfirmation(a.lease,d,4,p,'new-1')).toEqual({ok:false,reason:'stale-lease'});
  expect(prepareFloorPointConfirmation(a.lease,d,3,{...p,cornerDeciMm:[0,0]},'new-1')).toEqual({ok:false,reason:'stale-lease'});
  expect(JSON.stringify(d)).toBe(before);d.project.name+='changed';
  expect(prepareFloorPointConfirmation(a.lease,d,3,p,'new-1')).toEqual({ok:false,reason:'stale-lease'});
 });
 it('unsupported surface/wall/ceiling, lock, unknown source or conflicting asset entry fail before ghost',()=>{
  const d=blank();
  for(const id of ['unknown','maruzen-meg066','panasonic-xfx450denle9','maruzen-mgtx-126e'])expect(beginFloorPointPlacement(d,id,LEVEL,0)).toEqual({ok:false,reason:'unsupported-preset'});
  d.levels[0]!.locked=true;expect(beginFloorPointPlacement(d,HR,LEVEL,0)).toEqual({ok:false,reason:'level-locked'});d.levels[0]!.locked=false;
  const asset=builtinAssetForPreset(HR)!;d.assets.push({...asset,byteLength:asset.byteLength+1});expect(beginFloorPointPlacement(d,HR,LEVEL,0)).toEqual({ok:false,reason:'asset-conflict'});
 });
 it('catalog metadata, placed records and renderer observation are independent',()=>{
  const d=blank(),old=JSON.stringify(d);
  expect(inspectCatalogPresetPlacementPresence(d,'unknown',LEVEL)).toMatchObject({catalogState:'no-preset',placed:null});
  expect(inspectCatalogPresetPlacementPresence(d,'maruzen-mgtx-126e',LEVEL)).toMatchObject({catalogState:'generic-dimension-only',placementState:'not-placed-on-current-level',placed:0,displayState:'not-observed'});
  expect(inspectCatalogPresetPlacementPresence(d,HR,LEVEL)).toMatchObject({catalogState:'registered-metadata-candidate',placementState:'not-placed-on-current-level',placed:0,displayState:'not-observed',requirementFulfilled:false});
  expect(JSON.stringify(d)).toBe(old);
  const fixture=createFixtureFromPreset(findAssetPreset(HR)!,2,2,LEVEL);fixture.phase='new';const type=fixtureTypeFromFixture(fixture);fixture.fixtureTypeId=type.id;d.fixtures.push(fixture);d.fixtureTypes.push(type);
  expect(inspectCatalogPresetPlacementPresence(d,HR,LEVEL)).toMatchObject({placed:1,counts:{unassigned:1,linkedMetadata:0},displayState:'not-observed'});
  const asset=builtinAssetForPreset(HR)!;type.assetModelId=asset.id;d.assets.push(asset);
  expect(inspectCatalogPresetPlacementPresence(d,HR,LEVEL,fixture.id)).toMatchObject({placed:1,selectedInstanceId:fixture.id,counts:{linkedMetadata:1},displayState:'not-observed',physicalAdmission:false});
  d.viewSettings.layers.fixtures=false;expect(inspectCatalogPresetPlacementPresence(d,HR,LEVEL,'other')).toMatchObject({placed:1,selectedInstanceId:null,editorFixtureLayer:'hidden-setting',displayState:'not-observed'});
  fixture.phase='demolish';expect(inspectCatalogPresetPlacementPresence(d,HR,LEVEL)).toMatchObject({placed:0,placementState:'not-placed-on-current-level'});
 });
});
