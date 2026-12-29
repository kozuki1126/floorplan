import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {builtinAssetForPreset} from './builtinAssets';
import {beginFloorPointPlacement,previewFloorPointPlacement,floorPointTicksFromNumeric,floorPointTicksFromPointer} from './floorPointPlacementIntentV1';
import {floorPointNudgeTarget,isFloorPointNudgeStep,type FloorPointNudgeDirection,type FloorPointNudgeStep} from './floorPointNudgeIntentV1';
import {FloorPointPilotControls,floorPointDraftMayCommit} from '../components/FloorPointPlacementPilotControls';
import {historyReducer,historyStateFromDocument} from '../AppFloorPointPilot';
const ID='hoshizaki-hr120bt-handle683',LEVEL='level_ground',EPOCH=7;
const draft=(point=floorPointTicksFromNumeric(22600,25002))=>({lease:{epoch:EPOCH},point,chosen:true,numericDirty:false});
const blank=()=>makeDocument(createDefaultProject('retail'),[],[],[]);
describe('private selected floor-point direction adjustment',()=>{
 it('exact 0.1 / 10 / 100 mm lattice in all four directions; no snap fallback or hidden position',()=>{
  const p=floorPointTicksFromPointer(2.26,2.5,.01)!;const d=draft(p);const before=JSON.stringify(d);
  for(const [direction,dx,dy]of [['left',-1,0],['right',1,0],['up',0,-1],['down',0,1]]as const){
   for(const step of [1,100,1000]as const)expect(floorPointNudgeTarget(d,EPOCH,direction,step)).toEqual({xDeciMm:p.xDeciMm+dx*step,yDeciMm:p.yDeciMm+dy*step,snap:'numeric-0.1mm',gridDeciMm:null});
  }
  expect(JSON.stringify(d)).toBe(before);expect([1,10,100,1000,NaN].map(isFloorPointNudgeStep)).toEqual([true,false,true,true,false]);
 });
 it('no starting point, hover, dirty text, stale lease, forged step/direction or out-of-domain target is accepted',()=>{
  const p=draft();
  for(const d of [{...p,point:null},{...p,chosen:false},{...p,numericDirty:true},{...p,point:floorPointTicksFromNumeric(5000000,0)},{...p,point:{...p.point!,xDeciMm:NaN}}])expect(floorPointNudgeTarget(d,EPOCH,'right',1)).toBeNull();
  expect(floorPointNudgeTarget(p,EPOCH+1,'right',100)).toBeNull();
  expect(floorPointNudgeTarget(p,NaN,'right',100)).toBeNull();
  expect(floorPointNudgeTarget(p,EPOCH,'right',5 as FloorPointNudgeStep)).toBeNull();
  expect(floorPointNudgeTarget(p,EPOCH,'diagonal' as FloorPointNudgeDirection,100)).toBeNull();
 });
 it('repeat consumes the latest draft, not the first sampled coordinate',()=>{
  let d=draft();for(let i=0;i<10;i++){const target=floorPointNudgeTarget(d,EPOCH,'right',100)!;d={...d,point:target};}
  expect(d.point?.xDeciMm).toBe(23600);
  const fine=floorPointNudgeTarget(d,EPOCH,'left',1)!;expect(fine.xDeciMm).toBe(23599);
  expect(fine.yDeciMm).toBe(25002);
 });
 it('outside and obstacle are shown blocked at the new position; stale, locked and conflicting identity remain rejected, no source write',()=>{
  const doc=blank();doc.obstacles.push({id:'nudge-blocker',name:'nudge-blocker',kind:'column',levelId:LEVEL,x:2.9,y:2.45,width:.05,depth:.1,locked:true});
  const a=beginFloorPointPlacement(doc,ID,LEVEL,EPOCH);if(!a.ok)throw Error(a.reason);
  const before=JSON.stringify(doc);const origin=floorPointTicksFromNumeric(22600,25002)!;
  const initial=previewFloorPointPlacement(a.lease,doc,EPOCH,origin);if(!initial.ok)throw Error(initial.reason);
  const p=floorPointNudgeTarget(draft(origin),EPOCH,'right',1000)!;
  expect(previewFloorPointPlacement(a.lease,doc,EPOCH,p)).toMatchObject({ok:false,reason:'obstacle',blocker:'nudge-blocker'});
  const edge=floorPointTicksFromNumeric(6500,25002)!;const outside=floorPointNudgeTarget(draft(edge),EPOCH,'left',1000)!;
  expect(previewFloorPointPlacement(a.lease,doc,EPOCH,outside)).toMatchObject({ok:false,reason:'outside'});
  expect(previewFloorPointPlacement(a.lease,doc,EPOCH+1,p)).toEqual({ok:false,reason:'stale-lease'});
  expect(JSON.stringify(doc)).toBe(before);
  doc.levels[0]!.locked=true;expect(previewFloorPointPlacement(a.lease,doc,EPOCH,p)).toEqual({ok:false,reason:'level-locked'});doc.levels[0]!.locked=false;
  const asset=builtinAssetForPreset(ID)!;doc.assets.push({...asset,byteLength:asset.byteLength+1});
  const conflictingBefore=JSON.stringify(doc);expect(previewFloorPointPlacement(a.lease,doc,EPOCH,p)).toEqual({ok:false,reason:'asset-conflict'});expect(JSON.stringify(doc)).toBe(conflictingBefore);
 });
 it('fresh nudge preview preserves rotated native dimensions and explicit one history commit/Undo/Redo; no support or metadata before confirmation',()=>{
  const doc=blank(),state={past:[],present:historyStateFromDocument(doc),future:[],lastKey:null,lastTime:0},before=JSON.stringify(state);
  const a=beginFloorPointPlacement(doc,ID,LEVEL,EPOCH);if(!a.ok)throw Error(a.reason);
  const origin=floorPointTicksFromNumeric(22600,25002)!;const old=previewFloorPointPlacement(a.lease,doc,EPOCH,origin,90);if(!old.ok)throw Error(old.reason);
  const point=floorPointNudgeTarget(draft(origin),EPOCH,'right',1000)!;
  const x={...draft(point),presetId:ID as typeof ID,rotation:90 as const,result:old};expect(floorPointDraftMayCommit(x)).toBe(false);
  const fresh=previewFloorPointPlacement(a.lease,doc,EPOCH,point,90);if(!fresh.ok)throw Error(fresh.reason);
  expect(floorPointDraftMayCommit({...x,result:fresh})).toBe(true);
  expect(fresh.ghost).toMatchObject({x:1.76,y:2.1587,width:1.2,depth:.683,height:1.91,rotation:90});
  expect(fresh.ghost.supportFixtureId).toBeUndefined();expect(fresh.ghost.fixtureTypeId).toBeUndefined();expect(JSON.stringify(state)).toBe(before);
  const action={type:'commitFloorPointPilot' as const,requestId:8,expectedHistory:state,epoch:EPOCH,lease:a.lease,shown:fresh,fixtureId:'nudge-actual-fixture'};
  const next=historyReducer(state,action);expect(next.floorPointPilotReceipt).toMatchObject({ok:true});
  expect(next.present.fixtures).toHaveLength(1);expect(next.present.fixtures[0]).toMatchObject({x:1.76,y:2.1587,width:1.2,depth:.683,height:1.91,rotation:90});
  expect(next.present.fixtures[0]?.supportFixtureId).toBeUndefined();expect(next.present.assets).toEqual([builtinAssetForPreset(ID)]);expect(next.past).toEqual([state.present]);expect(JSON.stringify(state)).toBe(before);
  const undo=historyReducer(next,{type:'undo'});expect(undo.present).toEqual(state.present);expect(historyReducer(undo,{type:'redo'}).present).toEqual(next.present);
  const stale=historyReducer(next,action);expect(stale.floorPointPilotReceipt?.ok).toBe(false);expect(stale.present).toBe(next.present);
 });
 it('actual SSR controls visible once each, accessible 44px targets; dirty and hover directions disabled, no implicit callback',()=>{
  const doc=blank(),a=beginFloorPointPlacement(doc,ID,LEVEL,EPOCH);if(!a.ok)throw Error(a.reason);
  const point=floorPointTicksFromNumeric(22600,25002)!;const result=previewFloorPointPlacement(a.lease,doc,EPOCH,point);if(!result.ok)throw Error(result.reason);
  const nudge=vi.fn(),confirm=vi.fn();const session={presetId:ID as typeof ID,label:'冷蔵庫',point,result,chosen:true,rotation:0 as const,numericDirty:false,onNumericEdit:vi.fn(),onPoint:vi.fn(),onRotate:vi.fn(),onCancel:vi.fn(),onConfirm:confirm,onNudge:nudge};
  const markup=(s:typeof session)=>renderToStaticMarkup(<FloorPointPilotControls session={s}/>);
  const normal=markup(session);expect(normal).toContain('data-floor-point-nudge=""');expect(normal).toContain('配置候補の方向調整');expect(normal).toContain('配置候補の移動量');
  for(const [dir,arrow]of [['左','←'],['上','↑'],['下','↓'],['右','→']]as const){expect(normal).toContain('配置候補を'+dir+'へ10 mm');expect(normal).toContain('>'+arrow+'</button>');}
  for(const step of ['0.1 mm','10 mm','100 mm'])expect(normal).toContain(step);
  const group=normal.split('data-floor-point-nudge=""')[1]!.split('</div>')[0]!;
  expect(group.match(/min-height:44px/g)).toHaveLength(5);expect(group.match(/<button/g)).toHaveLength(4);expect(group.match(/disabled=""/g)).toBeNull();
  for(const blocked of [{...session,chosen:false},{...session,numericDirty:true}])expect(markup(blocked).split('data-floor-point-nudge=""')[1]!.split('</div>')[0]!.match(/disabled=""/g)).toHaveLength(4);
  expect(normal).toContain('施工・通路未確認');expect(nudge).not.toHaveBeenCalled();expect(confirm).not.toHaveBeenCalled();
 });
});
