import {describe,it,expect,vi} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {FloorPointPilotControls,type FloorPointPilotCanvasSession} from '../components/FloorPointPlacementPilotControls';
import {transformFloorPointKeyboardEditorV1,transformFloorPointKeyboardControlsV1} from './floorPointKeyboardAnchorPrivateBuildV1';
import {transformFloorPointImeEditorV1,transformFloorPointImeControlsV1} from './floorPointImePrivateBuildV1';
import {resolveFloorPointCompactTouchBuildV1 as resolve,FLOOR_POINT_COMPACT_TOUCH_FLAG_V1 as FLAG,transformFloorPointCompactEditorV1 as editor,transformFloorPointCompactControlsV1 as controls} from './floorPointCompactTouchPrivateBuildV1';
const sha=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
const load=(name:string)=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const paired={VITE_FLOOR_POINT_PLACEMENT_PILOT:'1',VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1:'1',VITE_FLOOR_POINT_IME_BOUNDARY_V1:'1',[FLAG]:'1'};
const keyboardIme=(name:string,keyboard:(s:string,h:string)=>string,ime:(s:string,h:string)=>string)=>{const s=load(name),k=keyboard(s,sha(s));return ime(k,sha(k));};
describe('opt-in compact tray exact IME source composition',()=>{
 it('default off and exact prerequisites/conflicts',()=>{
  expect(resolve({})).toBe(false);expect(resolve({...paired,[FLAG]:'0'})).toBe(false);expect(resolve(paired)).toBe(true);
  for(const k of ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1','VITE_FLOOR_POINT_IME_BOUNDARY_V1'])expect(()=>resolve({...paired,[k]:'0'})).toThrow();
  expect(resolve({...paired,VITE_FLOOR_POINT_EXTENDED_PRESETS_V2:'1'})).toBe(true);
  expect(()=>resolve({...paired,VITE_HIBIKI_FULL_NATIVE_PDF_V2:'1'})).toThrow();expect(()=>resolve({...paired,VITE_BUILTIN_EXTERNAL_DELIVERY_V1:'1'})).toThrow();
 });
 it('exact immutable pointer capture, keyboard commit and local notice only',()=>{
  const s=keyboardIme('components/Editor2DFloorPointPilot.tsx',transformFloorPointKeyboardEditorV1,transformFloorPointImeEditorV1),t=editor(s,sha(s));
  expect(()=>editor(s+' ',sha(s+' '))).toThrow();expect(()=>editor(load('components/Editor2DFloorPointPilot.tsx'),sha(load('components/Editor2DFloorPointPilot.tsx')))).toThrow();
  for(const marker of ['onPointerDownCapture={event=>{if(floorPointPilot){event.preventDefault()', 'onPointerMoveCapture={event=>{if(floorPointPilot)', 'onPointerUpCapture={event=>{if(floorPointPilot)', 'onPointerCancelCapture={event=>{if(floorPointPilot)', 'onKeyDownCapture={event=>{if(!floorPointPilot)return;']){
   const start=s.indexOf(marker);expect(start).toBeGreaterThanOrEqual(0);expect(t).toContain(s.slice(start,s.indexOf('\r\n',start)));
  }
  expect(t).toContain('floorPointCompactCenterV1(false,svgRef.current?.getBoundingClientRect()??null,containerRef.current?.getBoundingClientRect()??null,viewport,');
  expect(t).toContain('floorPointStatusRef.current?.getBoundingClientRect()??null');expect(t).toContain('setFloorPointCenterUnavailable(!point);if(point){floorPointPilot.onPoint(point,true);svgRef.current?.focus();}');
  expect(t).toContain("if(key==='Home'&&!event.repeat){chooseFloorPointVisibleCenter();return;}");
 });
 it('exact ghost and IME/commit guards retain authority; disclosure has no native mutation',()=>{
  const s=keyboardIme('components/FloorPointPlacementPilotControls.tsx',transformFloorPointKeyboardControlsV1,transformFloorPointImeControlsV1),t=controls(s,sha(s));
  expect(()=>controls(s+' ',sha(s+' '))).toThrow();
  expect(t.split('export function FloorPointPilotControls')[0]!.split('export function FloorPointPilotGhost')[1]).toBe(s.split('export function FloorPointPilotControls')[0]!.split('export function FloorPointPilotGhost')[1]);
  for(const term of ['disabled={compositionActive||!floorPointDraftMayCommit(session)||!exactShown}','target.setAttribute(\'data-floor-point-ime-active\',\'true\');setCompositionActive(true);session.onNumericEdit();','if(floorPointImeOwnsKeyV1(event.nativeEvent,compositionRef.current!==null))return;','hidden={!disclosure.open}','if(disclosure.mayToggle&&!compositionRef.current)setDetailsOpen(!disclosure.open);','施工・通路未確認','中央候補なし・図面を選択'])expect(t).toContain(term);
  expect(t.match(/session\.onConfirm\(/g)?.length).toBe(s.match(/session\.onConfirm\(/g)?.length);
  expect(t.match(/session\.onPoint\(/g)?.length).toBe(s.match(/session\.onPoint\(/g)?.length);
 });
 it('actual SSR private flag only; hidden advanced DOM retains exact controls and dirty disclosure is forced open; not real browser',()=>{
  const session:FloorPointPilotCanvasSession={presetId:'hoshizaki-hr120bt-handle683',label:'冷蔵庫',point:null,result:null,chosen:false,rotation:0,numericDirty:false,onNumericEdit:vi.fn(),onPoint:vi.fn(),onRotate:vi.fn(),onCancel:vi.fn(),onConfirm:vi.fn(),onNudge:vi.fn()};
  const normal=renderToStaticMarkup(<FloorPointPilotControls session={session}/>),dirty=renderToStaticMarkup(<FloorPointPilotControls session={{...session,numericDirty:true}}/>);
  const active=process.env[FLAG]==='1';
  expect(normal.includes('data-floor-point-compact-tray')).toBe(active);
  if(active){
   expect(normal).toContain('aria-expanded="false"');expect(normal).toMatch(/data-floor-point-advanced="" hidden=""/);
   expect(dirty).not.toMatch(/data-floor-point-advanced="" hidden=""/);expect(dirty).toMatch(/aria-expanded="true" disabled=""[^>]*>座標・微調整/);
   expect(normal).toContain('data-floor-point-primary-actions=""');expect(normal).toContain('座標・微調整');expect(normal).toContain('配置確定');
  }
  for(const markup of [normal,dirty]){expect(markup).toContain('施工・通路未確認');expect(markup).toContain('配置中心 X ミリメートル');expect(markup).toContain('配置候補を左へ10 mm');}
  expect(session.onConfirm).not.toHaveBeenCalled();expect(session.onPoint).not.toHaveBeenCalled();expect(session.onRotate).not.toHaveBeenCalled();
 });
});
