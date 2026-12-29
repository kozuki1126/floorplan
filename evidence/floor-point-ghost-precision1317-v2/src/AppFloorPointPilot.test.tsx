import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createDefaultProject} from './data/templates';
import {makeDocument} from './lib/storage';
import {beginFloorPointPlacement,previewFloorPointPlacement,floorPointTicksFromNumeric,type FloorPointQuarterTurn} from './lib/floorPointPlacementIntentV1';
import {FloorPointPilotControls,FloorPointPilotGhost,parseFloorPointMmText,floorPointDraftMayCommit,floorPointGhostPresentation,floorPointPreviewMatches,floorPointPointerSample} from './components/FloorPointPlacementPilotControls';
import {builtinAssetForPreset} from './lib/builtinAssets';
import {historyReducer,historyStateFromDocument} from './AppFloorPointPilot';
const id='hoshizaki-hr120bt-handle683',levelId='level_ground';
function setup(rotation:FloorPointQuarterTurn=0){
 const doc=makeDocument(createDefaultProject('retail'),[],[],[]);
 const state={past:[],present:historyStateFromDocument(doc),future:[],lastKey:null,lastTime:0};
 const start=beginFloorPointPlacement(doc,id,levelId,1);if(!start.ok)throw Error(start.reason);
 const point=floorPointTicksFromNumeric(22600,25002)!;
 const shown=previewFloorPointPlacement(start.lease,doc,1,point,rotation);if(!shown.ok)throw Error(shown.reason);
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
 it('one rotated native commit keeps exact source dimensions and asset identity, then one Undo/Redo',()=>{
  const {state,action}=setup(90),before=JSON.stringify(state);
  const out=historyReducer(state,action);expect(out.floorPointPilotReceipt?.ok).toBe(true);
  expect(out.present.fixtures).toHaveLength(1);expect(out.present.fixtures[0]).toMatchObject({x:1.66,y:2.1587,width:1.2,depth:.683,height:1.91,rotation:90,fixtureTypeId:'type_private-ui-fix1'});
  expect(out.present.fixtureTypes[0]?.assetModelId).toBe(builtinAssetForPreset(id)?.id);expect(out.present.assets).toEqual([builtinAssetForPreset(id)]);
  expect(out.past).toEqual([state.present]);expect(out.future).toEqual([]);expect(JSON.stringify(state)).toBe(before);
  const undo=historyReducer(out,{type:'undo'});expect(undo.present).toEqual(state.present);expect(historyReducer(undo,{type:'redo'}).present).toEqual(out.present);
  const forged=historyReducer(state,{...action,shown:{...action.shown,ghost:{...action.shown.ghost,rotation:180}}});
  expect(forged.floorPointPilotReceipt?.ok).toBe(false);expect(forged.present).toBe(state.present);
 });
 it('rotated ghost and compact accessible turn control remain reference only',()=>{
  const {shown,point}=setup(90);const confirm=vi.fn(),rotate=vi.fn();
  const session={presetId:id as typeof id,label:'冷蔵庫',point,result:shown,chosen:false,rotation:90 as const,numericDirty:false,onNumericEdit:vi.fn(),onPoint:vi.fn(),onRotate:rotate,onCancel:vi.fn(),onConfirm:confirm};
  const ghost=renderToStaticMarkup(<svg><FloorPointPilotGhost session={session} scale={40}/></svg>);
  expect(ghost).toContain('data-floor-point-rotation="90"');expect(ghost).toContain('rotate(90 2.26 2.5002)');expect(ghost).toContain('width="1.2"');expect(ghost).toContain('height="0.683"');
  const controls=renderToStaticMarkup(<FloorPointPilotControls session={session}/>);expect(controls).toContain('向き 90°');expect(controls).toContain('配置候補を90度回転、現在 90 度');expect(controls).toContain('aria-keyshortcuts="R"');expect(controls).toContain('施工・通路未確認');expect(controls).toMatch(/<button[^>]*disabled=""[^>]*>配置確定/);expect(rotate).not.toHaveBeenCalled();expect(confirm).not.toHaveBeenCalled();
  const mismatched=renderToStaticMarkup(<svg><FloorPointPilotGhost session={{...session,rotation:180}} scale={40}/></svg>);expect(mismatched).toContain('data-floor-point-ghost="blocked"');
 });
 it('unapplied numeric draft advertises no admitted ghost and disables the panel confirm even for a valid chosen prior point',()=>{
  const {shown,point}=setup(90);const confirm=vi.fn(),edit=vi.fn();
  const session={presetId:id as typeof id,label:'冷蔵庫',point,result:shown,chosen:true,rotation:90 as const,numericDirty:true,onNumericEdit:edit,onPoint:vi.fn(),onRotate:vi.fn(),onCancel:vi.fn(),onConfirm:confirm};
  expect(floorPointDraftMayCommit(session)).toBe(false);
  expect(floorPointDraftMayCommit({...session,numericDirty:false})).toBe(true);
  expect(floorPointDraftMayCommit({...session,numericDirty:false,chosen:false})).toBe(false);
  expect(floorPointDraftMayCommit({...session,numericDirty:false,rotation:180})).toBe(false);
  const ghost=renderToStaticMarkup(<svg><FloorPointPilotGhost session={session} scale={40}/></svg>);expect(ghost).toContain('data-floor-point-ghost="blocked"');expect(ghost).toContain('rotate(90 2.26 2.5002)');
  const controls=renderToStaticMarkup(<FloorPointPilotControls session={session}/>);expect(controls).toContain('座標未確認 · 座標確認を押す');expect(controls).toContain('施工・通路未確認');expect(controls).toMatch(/<button[^>]*disabled=""[^>]*>配置確定/);
  expect(confirm).not.toHaveBeenCalled();expect(edit).not.toHaveBeenCalled();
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
  const {shown,point}=setup();const confirm=vi.fn();const session={presetId:id as typeof id,label:'冷蔵庫',point,result:shown,chosen:false,rotation:0 as const,numericDirty:false,onNumericEdit:vi.fn(),onPoint:vi.fn(),onRotate:vi.fn(),onCancel:vi.fn(),onConfirm:confirm};
  const ghost=renderToStaticMarkup(<svg><FloorPointPilotGhost session={session} scale={40}/></svg>);
  expect(ghost).toContain('data-floor-point-ghost="valid"');expect(ghost).toContain('pointer-events="none"');expect(ghost).toContain('width="1.2"');
  const controls=renderToStaticMarkup(<FloorPointPilotControls session={session}/>);expect(controls).toContain('配置中心 X');expect(controls).toContain('施工・通路未確認');expect(controls).toMatch(/<button[^>]*disabled=""[^>]*>配置確定/);expect(confirm).not.toHaveBeenCalled();
 });
 it('distinguishes hover, selected-uncommitted and blocked ghosts without changing coordinates or confirmation authority',()=>{
  const {shown,point}=setup(90);const confirm=vi.fn(),onPoint=vi.fn();
  const hover={presetId:id as typeof id,label:'冷蔵庫',point,result:shown,chosen:false,rotation:90 as const,numericDirty:false,onNumericEdit:vi.fn(),onPoint,onRotate:vi.fn(),onCancel:vi.fn(),onConfirm:confirm};
  const selected={...hover,chosen:true},blocked={...selected,numericDirty:true},mismatch={...selected,rotation:180 as const};
  expect([hover,selected,blocked,mismatch,{...hover,point:null,result:null}].map(floorPointGhostPresentation)).toEqual(['hover','selected','blocked','blocked','none']);
  expect([hover,selected,blocked,mismatch].map(floorPointDraftMayCommit)).toEqual([false,true,false,false]);
  const markup=(session:typeof hover)=>renderToStaticMarkup(<svg><FloorPointPilotGhost session={session} scale={40}/></svg>);
  const h=markup(hover),r=markup(selected),b=markup(blocked);
  for(const g of [h,r,b]){expect(g).toContain('rotate(90 2.26 2.5002)');expect(g).toContain('width="1.2"');expect(g).toContain('height="0.683"');expect(g).toContain('pointer-events="none"');expect(g).toContain('aria-hidden="true"');}
  expect(h).toContain('data-floor-point-ghost="valid"');expect(r).toContain('data-floor-point-ghost="valid"');expect(b).toContain('data-floor-point-ghost="blocked"');
  expect(h).toContain('data-floor-point-commit-state="hover"');expect(r).toContain('data-floor-point-commit-state="selected"');expect(b).toContain('data-floor-point-commit-state="blocked"');
  expect(h).toContain('stroke-dasharray="0.175 0.1"');expect(r).not.toContain('stroke-dasharray');expect(b).toContain('stroke-dasharray="0.05 0.1"');
  for(const [session,text]of [[hover,'候補点をクリック・タップ'],[selected,'点を選択済み・未配置'],[blocked,'座標未確認 · 座標確認を押す']] as const){
   const controls=renderToStaticMarkup(<FloorPointPilotControls session={session}/>);expect(controls).toContain(text);expect(controls).toContain('施工・通路未確認');expect(controls).toContain('aria-live="polite"');
  }
  expect(confirm).not.toHaveBeenCalled();expect(onPoint).not.toHaveBeenCalled();
 });

 it('fails closed when the displayed centre, input provenance, model, or canonical body differs from the checked result',()=>{
  const {start,doc,point,shown}=setup(90);
  const base={presetId:id as typeof id,label:'冷蔵庫',point,result:shown,chosen:true,rotation:90 as const,numericDirty:false,onNumericEdit:vi.fn(),onPoint:vi.fn(),onRotate:vi.fn(),onCancel:vi.fn(),onConfirm:vi.fn()};
  expect(floorPointPreviewMatches(base)).toBe(true);
  expect(floorPointGhostPresentation(base)).toBe('selected');expect(floorPointDraftMayCommit(base)).toBe(true);
  const pointer=floorPointPointerSample({clientX:226,clientY:250.02},(x,y)=>({x:x/100,y:y/100}),null)!;
  expect(pointer).toEqual({...point,snap:'point-0.1mm'});
  const mismatch=[
   {...base,point:floorPointTicksFromNumeric(point.xDeciMm+1,point.yDeciMm)!},
   {...base,point:pointer}, // same coordinates, different source mode: re-preview before either can confirm
   {...base,presetId:'tanico-tre-wt150nb' as const},
   {...base,result:{...shown,cornerDeciMm:[shown.cornerDeciMm[0]+1,shown.cornerDeciMm[1]] as const}},
   {...base,result:{...shown,ghost:{...shown.ghost,x:shown.ghost.x+.0001}}},
   {...base,result:{...shown,dimensionsMm:[1201,683,1910] as const}},
  ];
  for(const s of mismatch){
   expect(floorPointPreviewMatches(s)).toBe(false);expect(floorPointDraftMayCommit(s)).toBe(false);expect(floorPointGhostPresentation(s)).toBe('blocked');
   expect(renderToStaticMarkup(<svg><FloorPointPilotGhost session={s} scale={40}/></svg>)).toContain('data-floor-point-commit-state="blocked"');
   expect(renderToStaticMarkup(<FloorPointPilotControls session={s}/>)).toMatch(/<button[^>]*disabled=""[^>]*>配置確定/);
  }
  const {presetId,...rest}=base;expect(presetId).toBe(start.lease.presetId);
  expect(floorPointDraftMayCommit({...rest,lease:{presetId:start.lease.presetId}})).toBe(true);
  expect(floorPointDraftMayCommit({...rest,lease:{presetId:'tanico-tre-wt150nb'}})).toBe(false);
  const fresh=previewFloorPointPlacement(start.lease,doc,1,pointer,90);if(!fresh.ok)throw Error(fresh.reason);
  expect(floorPointDraftMayCommit({...base,point:pointer,result:fresh})).toBe(true);
  const grid1=floorPointPointerSample({clientX:226,clientY:250.02},(x,y)=>({x:x/100,y:y/100}),.0001)!;
  const grid2=floorPointPointerSample({clientX:226,clientY:250.02},(x,y)=>({x:x/100,y:y/100}),.0002)!;
  expect(grid1).toEqual({...point,snap:'grid',gridDeciMm:1});expect(grid2).toEqual({...point,snap:'grid',gridDeciMm:2});
  const gridShown=previewFloorPointPlacement(start.lease,doc,1,grid1,90);if(!gridShown.ok)throw Error(gridShown.reason);
  expect(floorPointDraftMayCommit({...base,point:grid1,result:gridShown})).toBe(true);
  expect(floorPointDraftMayCommit({...base,point:grid2,result:gridShown})).toBe(false);
  expect(base.onConfirm).not.toHaveBeenCalled();expect(base.onPoint).not.toHaveBeenCalled();
 });
 it('samples a real control pointer conversion, applies a one-tick numeric nudge and exactly one native Undo/Redo transaction; no browser event',()=>{
  const {state,start,doc,action}=setup(),before=JSON.stringify(state);
  const point=floorPointPointerSample({clientX:326,clientY:450.02},(x,y)=>({x:(x-100)/100,y:(y-200)/100}),null)!;
  expect(point).toEqual({xDeciMm:22600,yDeciMm:25002,snap:'point-0.1mm',gridDeciMm:null});
  const hover=previewFloorPointPlacement(start.lease,doc,1,point);if(!hover.ok)throw Error(hover.reason);
  const session={presetId:id as typeof id,point,result:hover,chosen:false,rotation:0 as const,numericDirty:false};
  expect(floorPointDraftMayCommit(session)).toBe(false);
  expect(floorPointDraftMayCommit({...session,chosen:true})).toBe(true);
  const nudge=floorPointTicksFromNumeric(point.xDeciMm+1,point.yDeciMm)!; // same 0.1 mm lattice as canvas ArrowRight
  expect(floorPointDraftMayCommit({...session,chosen:true,point:nudge})).toBe(false);
  const fresh=previewFloorPointPlacement(start.lease,doc,1,nudge);if(!fresh.ok)throw Error(fresh.reason);
  expect(floorPointDraftMayCommit({...session,chosen:true,point:nudge,result:fresh})).toBe(true);
  const out=historyReducer(state,{...action,shown:fresh});
  expect(out.floorPointPilotReceipt?.ok).toBe(true);expect(out.present.fixtures).toHaveLength(1);
  expect(out.present.fixtures[0]).toMatchObject({x:1.6601,y:2.1587,width:1.2,depth:.683,height:1.91,rotation:0});
  expect(out.present.fixtureTypes[0]?.assetModelId).toBe(builtinAssetForPreset(id)?.id);expect(out.present.assets).toEqual([builtinAssetForPreset(id)]);
  expect(out.past).toEqual([state.present]);expect(out.future).toEqual([]);expect(JSON.stringify(state)).toBe(before);
  const u=historyReducer(out,{type:'undo'});expect(u.present).toEqual(state.present);expect(historyReducer(u,{type:'redo'}).present).toEqual(out.present);
 });
});
