import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createDefaultProject} from './data/templates';
import {makeDocument} from './lib/storage';
import {beginFloorPointPlacement,previewFloorPointPlacement,floorPointTicksFromNumeric} from './lib/floorPointPlacementIntentV1';
import {FloorPointPilotControls,FloorPointPilotGhost,parseFloorPointMmText} from './components/FloorPointPlacementPilotControls';
import {builtinAssetForPreset} from './lib/builtinAssets';
import {historyReducer,historyStateFromDocument} from './AppFloorPointPilot';
const id='hoshizaki-hr120bt-handle683',levelId='level_ground';
function setup(){
 const doc=makeDocument(createDefaultProject('retail'),[],[],[]);
 const state={past:[],present:historyStateFromDocument(doc),future:[],lastKey:null,lastTime:0};
 const start=beginFloorPointPlacement(doc,id,levelId,1);if(!start.ok)throw Error(start.reason);
 const point=floorPointTicksFromNumeric(22600,25002)!;
 const shown=previewFloorPointPlacement(start.lease,doc,1,point);if(!shown.ok)throw Error(shown.reason);
 const action={type:'commitFloorPointPilot' as const,requestId:2,expectedHistory:state,epoch:1,lease:start.lease,shown,fixtureId:'private-ui-fix1'};
 return {doc,state,start,point,shown,action};
}
describe('private 2D floor-point UI and native CAS integration',()=>{
 it('exact typed millimetres and no text coercion',()=>{
  expect(parseFloorPointMmText('2260.0')).toBe(22600);expect(parseFloorPointMmText('2500.2')).toBe(25002);expect(parseFloorPointMmText('-0.1')).toBe(-1);
  for(const bad of ['','3.21','1e3','NaN','1,2','500001','-','1.'])expect(parseFloorPointMmText(bad)).toBeNull();
 });
 it('one atomic native commit preserves exact point, source link, non-target refs and Undo/Redo',()=>{
  const {state,action}=setup(),before=JSON.stringify(state);
  const out=historyReducer(state,action);expect(out.floorPointPilotReceipt).toMatchObject({ok:true,fixtureId:'private-ui-fix1'});
  expect(out.present.fixtures).toHaveLength(1);expect(out.present.fixtures[0]).toMatchObject({id:'private-ui-fix1',x:1.66,y:2.1587,width:1.2,depth:.683,height:1.91,rotation:0,fixtureTypeId:'type_private-ui-fix1'});
  expect(out.present.fixtureTypes[0]?.assetModelId).toBe(builtinAssetForPreset(id)?.id);
  expect(out.present.assets).toEqual([builtinAssetForPreset(id)]);
  for(const key of ['project','levels','zones','walls','openings','ceilings','obstacles','materials','underlays','verticalConnections','viewSettings'] as const)expect(out.present[key]).toEqual(state.present[key]);
  expect(out.past).toEqual([state.present]);expect(out.future).toEqual([]);expect(JSON.stringify(state)).toBe(before);
  const u=historyReducer(out,{type:'undo'});expect(u.present).toEqual(state.present);
  const r=historyReducer(u,{type:'redo'});expect(r.present).toEqual(out.present);
 });
 it('rejects stale full-history identity, forged point, duplicate dispatch and native data mutation',()=>{
  const {state,action}=setup();
  for(const a of [{...action,expectedHistory:{...state}},{...action,shown:{...action.shown,cornerDeciMm:[0,0] as const}},{...action,epoch:2}]){
   const out=historyReducer(state,a);expect(out.floorPointPilotReceipt?.ok).toBe(false);expect(out.present).toBe(state.present);expect(out.past).toBe(state.past);
  }
  const done=historyReducer(state,action),duplicate=historyReducer(done,action);expect(duplicate.floorPointPilotReceipt?.ok).toBe(false);expect(duplicate.present).toBe(done.present);
  state.present.project.name+=' stale';const changed=historyReducer(state,action);expect(changed.floorPointPilotReceipt?.ok).toBe(false);expect(changed.present).toBe(state.present);
 });
 it('actual SSR markup is only the UI, pointer ghost uses unchanged exact body and does not confirm hover',()=>{
  const {shown,point}=setup();const confirm=vi.fn();const session={presetId:id as typeof id,label:'冷蔵庫',point,result:shown,chosen:false,onPoint:vi.fn(),onCancel:vi.fn(),onConfirm:confirm};
  const ghost=renderToStaticMarkup(<svg><FloorPointPilotGhost session={session} scale={40}/></svg>);
  expect(ghost).toContain('data-floor-point-ghost="valid"');expect(ghost).toContain('pointer-events="none"');expect(ghost).toContain('width="1.2"');
  const controls=renderToStaticMarkup(<FloorPointPilotControls session={session}/>);expect(controls).toContain('配置中心 X');expect(controls).toContain('施工・通路未確認');expect(controls).toMatch(/<button[^>]*disabled=""[^>]*>配置確定/);expect(confirm).not.toHaveBeenCalled();
 });
});
