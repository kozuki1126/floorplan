import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {builtinAssetForPreset} from './builtinAssets';
import {beginFloorPointPlacement,previewFloorPointPlacement,prepareFloorPointConfirmation,floorPointTicksFromNumeric,FLOOR_POINT_PILOT_PRESETS} from './floorPointPlacementIntentV1';
import {historyReducer,historyStateFromDocument} from '../AppFloorPointPilot';
import {FloorPointPilotGhost,floorPointDraftMayCommit} from '../components/FloorPointPlacementPilotControls';
import {FLOOR_POINT_EXTENDED_PINS_V2,FLOOR_POINT_EXTENDED_FLAG_V2,FLOOR_POINT_EXISTING_FLAG_V1} from './floorPointExtendedPrivateBuildV2';
const LEVEL='level_ground';
const EXTENDED=process.env[FLOOR_POINT_EXTENDED_FLAG_V2]==='1'&&process.env[FLOOR_POINT_EXISTING_FLAG_V1]==='1';
const newPins=FLOOR_POINT_EXTENDED_PINS_V2.slice(3);
const point=floorPointTicksFromNumeric(22601,25002)!;
const setup=()=>{const d=makeDocument(createDefaultProject('retail'),[],[],[]);return{d,h:{past:[],present:historyStateFromDocument(d),future:[],lastKey:null,lastTime:0}};};
describe.runIf(EXTENDED)('actual V2 private native placement paths with unchanged reducer/ghost',()=>{
 it('six newly eligible existing registered products, all four exact orientations, one native commit and Undo/Redo',()=>{
  expect(Object.keys(FLOOR_POINT_PILOT_PRESETS)).toHaveLength(9);
  for(const [i,p]of newPins.entries())for(const rotation of [0,90,180,270]as const){
   const {d,h}=setup(),before=JSON.stringify(h),s=beginFloorPointPlacement(d,p.presetId,LEVEL,1);if(!s.ok)throw Error(p.presetId+':'+s.reason);
   expect(s.lease.nearSha).toBe(p.sha256);const v=previewFloorPointPlacement(s.lease,d,1,point,rotation);if(!v.ok)throw Error(p.presetId+':'+v.reason);
   expect(v).toMatchObject({dimensionsMm:p.mm,point,cornerDeciMm:[point.xDeciMm-p.mm[0]*5,point.yDeciMm-p.mm[1]*5],rendererAdmission:false,physicalAdmission:false,requirementFulfilled:false});
   const span=v.polygon.map(q=>[Math.round(q.x*10000),Math.round(q.y*10000)]);expect(Math.max(...span.map(q=>q[0]!))-Math.min(...span.map(q=>q[0]!))).toBe((rotation%180===0?p.mm[0]:p.mm[1])*10);
   const id='extended-v2-'+i+'-'+rotation,planned=prepareFloorPointConfirmation(s.lease,d,1,v,id);if(!planned.ok)throw Error(planned.reason);
   expect(planned.nativeCommitted).toBe(false);expect(planned.fixture).not.toHaveProperty('supportFixtureId');
   const action={type:'commitFloorPointPilot' as const,requestId:2,expectedHistory:h,epoch:1,lease:s.lease,shown:v,fixtureId:id};
   const out=historyReducer(h,action);expect(out.floorPointPilotReceipt).toMatchObject({ok:true,fixtureId:id});
   expect(out.present.fixtures).toHaveLength(1);expect(out.present.fixtures[0]).toMatchObject({id,assetPresetId:p.presetId,x:(point.xDeciMm-p.mm[0]*5)/10000,y:(point.yDeciMm-p.mm[1]*5)/10000,width:p.mm[0]/1000,depth:p.mm[1]/1000,height:p.mm[2]/1000,rotation,placementMode:'floor'});
   expect(out.present.fixtures[0]?.supportFixtureId).toBeUndefined();expect(out.present.fixtureTypes[0]?.assetModelId).toBe(builtinAssetForPreset(p.presetId)?.id);expect(out.present.assets).toEqual([builtinAssetForPreset(p.presetId)]);
   expect(out.past).toEqual([h.present]);expect(out.future).toEqual([]);expect(JSON.stringify(h)).toBe(before);
   for(const k of ['project','levels','zones','walls','openings','ceilings','obstacles','materials','underlays','verticalConnections','viewSettings']as const)expect(out.present[k]).toEqual(h.present[k]);
   const undone=historyReducer(out,{type:'undo'});expect(undone.present).toEqual(h.present);expect(historyReducer(undone,{type:'redo'}).present).toEqual(out.present);
  }
 });
 it('actual newly supported ghost stays uncommitted, hover/numeric-dirty/stale cannot gain confirmation',()=>{
  const {d,h}=setup(),p=newPins[0]!,s=beginFloorPointPlacement(d,p.presetId,LEVEL,2);if(!s.ok)throw Error(s.reason);
  const v=previewFloorPointPlacement(s.lease,d,2,point,90);if(!v.ok)throw Error(v.reason);
  const session={presetId:s.lease.presetId,label:'作業台',point,result:v,chosen:false,rotation:90 as const,numericDirty:false,onNumericEdit:vi.fn(),onPoint:vi.fn(),onRotate:vi.fn(),onCancel:vi.fn(),onConfirm:vi.fn()};
  expect(floorPointDraftMayCommit(session)).toBe(false);expect(floorPointDraftMayCommit({...session,chosen:true})).toBe(true);expect(floorPointDraftMayCommit({...session,chosen:true,numericDirty:true})).toBe(false);
  const svg=renderToStaticMarkup(<svg><FloorPointPilotGhost session={{...session,chosen:true}} scale={40}/></svg>);expect(svg).toContain('data-floor-point-commit-state="selected"');expect(svg).toContain('rotate(90 2.2601 2.5002)');expect(session.onConfirm).not.toHaveBeenCalled();
  const action={type:'commitFloorPointPilot' as const,requestId:3,expectedHistory:h,epoch:2,lease:s.lease,shown:v,fixtureId:'extended-stale'};
  expect(historyReducer(h,{...action,expectedHistory:{...h}}).floorPointPilotReceipt?.ok).toBe(false);
  expect(historyReducer(h,{...action,shown:{...v,cornerDeciMm:[0,0]as const}}).floorPointPilotReceipt?.ok).toBe(false);
  h.present.project.name+=' changed';expect(historyReducer(h,action).floorPointPilotReceipt?.ok).toBe(false);
 });
 it('wall, fixture, outside and locked/asset conflict fail closed, unsupported source/ceiling/surface never enters native path',()=>{
  const {d}=setup(),p=newPins[1]!;
  for(const id of ['unknown','maruzen-meg066','panasonic-xfx450denle9','rakudana-fos-1200-880-1500-double-4shelf-isolated-reference','sdrs-tsr-b090xb-v001-closed','cleansui-mp02-2-v002-external'])expect(beginFloorPointPlacement(d,id,LEVEL,0)).toEqual({ok:false,reason:'unsupported-preset'});
  const f=createFixtureFromPreset(findAssetPreset(p.presetId)!,3,4,LEVEL);d.fixtures.push(f);
  d.walls.push({id:'w',name:'wall',levelId:LEVEL,start:{x:1,y:1},end:{x:1,y:4},thickness:.1,height:2.7,baseOffset:0,phase:'new',locked:false});
  const s=beginFloorPointPlacement(d,p.presetId,LEVEL,1);if(!s.ok)throw Error(s.reason);
  expect(previewFloorPointPlacement(s.lease,d,1,floorPointTicksFromNumeric(0,0)!,0)).toMatchObject({ok:false,reason:'outside'});
  expect(previewFloorPointPlacement(s.lease,d,1,floorPointTicksFromNumeric(10000,22000)!,0)).toMatchObject({ok:false,reason:'wall'});
  expect(previewFloorPointPlacement(s.lease,d,1,floorPointTicksFromNumeric(Math.round((f.x+f.width/2)*10000),Math.round((f.y+f.depth/2)*10000))!,0)).toMatchObject({ok:false,reason:'fixture'});
  d.levels[0]!.locked=true;expect(beginFloorPointPlacement(d,p.presetId,LEVEL,1)).toMatchObject({ok:false,reason:'level-locked'});
  d.levels[0]!.locked=false;const a=builtinAssetForPreset(p.presetId)!;d.assets.push({...a,byteLength:a.byteLength-1});expect(beginFloorPointPlacement(d,p.presetId,LEVEL,1)).toMatchObject({ok:false,reason:'asset-conflict'});
 });
});
