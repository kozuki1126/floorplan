import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {FLOOR_POINT_KEYBOARD_ANCHOR_FLAG_V1 as FLAG,FLOOR_POINT_KEYBOARD_ANCHOR_OTHER_FLAGS_V1 as OTHERS,resolveFloorPointKeyboardAnchorBuildV1 as resolve,transformFloorPointKeyboardEditorV1 as editor,transformFloorPointKeyboardControlsV1 as controls} from './floorPointKeyboardAnchorPrivateBuildV1';
const sha=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
const load=(name:string)=>readFileSync(new URL('../components/'+name,import.meta.url),'utf8');
describe('dormant keyboard anchor modifier',()=>{
 it('defaults disabled and requires existing pilot, allows extended variant, and rejects other flags',()=>{
  expect(resolve({})).toBe(false);expect(resolve({[FLAG]:'true'})).toBe(false);expect(()=>resolve({[FLAG]:'1'})).toThrow();
  expect(resolve({[FLAG]:'1',VITE_FLOOR_POINT_PLACEMENT_PILOT:'1'})).toBe(true);
  expect(resolve({[FLAG]:'1',VITE_FLOOR_POINT_PLACEMENT_PILOT:'1',VITE_FLOOR_POINT_EXTENDED_PRESETS_V2:'1'})).toBe(true);
  for(const flag of OTHERS)expect(()=>resolve({[FLAG]:'1',VITE_FLOOR_POINT_PLACEMENT_PILOT:'1',[flag]:'1'})).toThrow();
 });
 it('only exact editor transform adds explicit drafts and leaves original confirmation gate',()=>{
  const s=load('Editor2DFloorPointPilot.tsx'),t=editor(s,sha(s));expect(t).toContain("if(key==='Home'&&!event.repeat){chooseFloorPointVisibleCenter();return;}");
  expect(t).toContain("if(key==='Enter'){if(floorPointDraftMayCommit(floorPointPilot))floorPointPilot.onConfirm();return;}");
  expect(t).toContain('if(point){floorPointPilot.onPoint(point,true);svgRef.current?.focus();}');
  expect(t).toContain('if(target)floorPointPilot.onPoint(target,true);');
  expect(()=>editor(s+' ',sha(s+' '))).toThrow();expect(()=>editor(t,sha(t))).toThrow();
 });
 it('only exact controls transform introduces explicit centre and preserves dirty/commit safeguards',()=>{
  const s=load('FloorPointPlacementPilotControls.tsx'),t=controls(s,sha(s));expect(t).toContain('表示中央を配置候補にする（未配置）');
  expect(t).toContain('disabled={session.numericDirty}');expect(t).toContain('disabled={!floorPointDraftMayCommit(session)||!exactShown}');
  expect(()=>controls(s+' ',sha(s+' '))).toThrow();expect(()=>controls(t,sha(t))).toThrow();
 });
});
