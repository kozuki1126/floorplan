// Private modifier; source inputs stay byte-exact unless explicitly enabled.
export const FLOOR_POINT_KEYBOARD_ANCHOR_FLAG_V1='VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1';
export const FLOOR_POINT_KEYBOARD_ANCHOR_OTHER_FLAGS_V1=["VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1", "VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V2", "VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE", "VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE", "VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE", "VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE", "VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1", "VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE", "VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE", "VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE", "VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1", "VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE", "VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE", "VITE_BUILTIN_EXTERNAL_DELIVERY_V1"] as const;
export function resolveFloorPointKeyboardAnchorBuildV1(env:Readonly<Record<string,string|undefined>>){
 const enabled=env[FLOOR_POINT_KEYBOARD_ANCHOR_FLAG_V1]==='1';
 if(enabled&&env.VITE_FLOOR_POINT_PLACEMENT_PILOT!=='1')throw Error('Keyboard anchor requires the private floor-point pilot.');
 if(enabled&&FLOOR_POINT_KEYBOARD_ANCHOR_OTHER_FLAGS_V1.some(k=>env[k]==='1'))throw Error('Keyboard anchor cannot be combined with another private pilot.');
 return enabled;
}
export const FLOOR_POINT_KEYBOARD_EDITOR_SHA_V1='12b8555f63455e8e5e5e99d37f97baadb4e0f0697387e1fede7e71b3c8498735';
export const FLOOR_POINT_KEYBOARD_CONTROLS_SHA_V1='59ec9a6d37ed60130bf085548e3f4d7b0cf5800852248d0d15ce37377c3c6ea9';
const EDITOR_EDITS=[
  {
    "before": "import {floorPointTicksFromNumeric,floorPointRotateShortcut} from '../lib/floorPointPlacementIntentV1';",
    "after": "import {floorPointRotateShortcut} from '../lib/floorPointPlacementIntentV1';\r\nimport {floorPointVisibleCenterV1,floorPointKeyboardNudgeV1} from '../lib/floorPointKeyboardAnchorV1';"
  },
  {
    "before": "  useEffect(()=>{if(!floorPointPilot)return;if(readOnly||footprintDraft",
    "after": "  const chooseFloorPointVisibleCenter=()=>{if(!floorPointPilot||readOnly)return;const point=floorPointVisibleCenterV1(floorPointPilot.numericDirty,svgRef.current?.getBoundingClientRect()??null,toMeters,snapEnabled?snapStep:null);if(point){floorPointPilot.onPoint(point,true);svgRef.current?.focus();}};\r\n  useEffect(()=>{if(!floorPointPilot)return;if(readOnly||footprintDraft"
  },
  {
    "before": "          if(floorPointPilot.numericDirty)return; // Unapplied numeric text must not be silently replaced by keyboard nudge.\r\n          const p=floorPointPilot.point;if(!p)return;\r\n          const n=event.shiftKey?10:1;const dx=key==='ArrowLeft'?-n:key==='ArrowRight'?n:0,dy=key==='ArrowUp'?-n:key==='ArrowDown'?n:0;\r\n          if(dx||dy)floorPointPilot.onPoint(floorPointTicksFromNumeric(p.xDeciMm+dx,p.yDeciMm+dy),true);",
    "after": "          if(floorPointPilot.numericDirty||event.ctrlKey||event.metaKey||event.altKey)return;\r\n          if(key==='Home'&&!event.repeat){chooseFloorPointVisibleCenter();return;}\r\n          const target=floorPointKeyboardNudgeV1(floorPointPilot.point,false,event);\r\n          if(target)floorPointPilot.onPoint(target,true);"
  },
  {
    "before": "aria-keyshortcuts={`B O H Enter Escape Backspace + - 0 N P${focusSource?' F':''}`}",
    "after": "aria-keyshortcuts={floorPointPilot?'Home ArrowLeft ArrowRight ArrowUp ArrowDown Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown R Enter Escape':`B O H Enter Escape Backspace + - 0 N P${focusSource?' F':''}`}"
  },
  {
    "before": "<FloorPointPilotControls key={floorPointPilot.presetId} session={floorPointPilot}/>",
    "after": "<FloorPointPilotControls key={floorPointPilot.presetId} session={floorPointPilot} onVisibleCenter={chooseFloorPointVisibleCenter}/>"
  }
] as const;
const CONTROL_EDITS=[
  {
    "before": "export function FloorPointPilotControls({session}:{session:FloorPointPilotCanvasSession})",
    "after": "export function FloorPointPilotControls({session,onVisibleCenter}:{session:FloorPointPilotCanvasSession;onVisibleCenter?:()=>void})"
  },
  {
    "before": "  <div role=\"status\" aria-live=\"polite\" aria-atomic=\"true\" style={{fontSize:12}}>{status} · 向き {session.rotation}° ／ 施工・通路未確認</div>",
    "after": "  <div style={{display:'flex',alignItems:'center',gap:6}}><div role=\"status\" aria-live=\"polite\" aria-atomic=\"true\" style={{fontSize:12,flex:1,minWidth:0}}>{status} · 向き {session.rotation}° ／ 施工・通路未確認</div>{onVisibleCenter&&<button type=\"button\" aria-label=\"表示中央を配置候補にする（未配置）\" title=\"表示中央を候補に・Home。矢印10 mm、Shift＋矢印100 mm\" disabled={session.numericDirty} style={{minHeight:44,minWidth:44,padding:'4px 8px'}} onClick={onVisibleCenter}>中央</button>}</div>"
  }
] as const;
function transform(source:string,sha:string,pin:string,edits:ReadonlyArray<Readonly<{before:string;after:string}>>){
 if(sha!==pin)throw Error('Keyboard anchor source mismatch.');
 let result=source;
 for(const e of edits){const i=result.indexOf(e.before);if(i<0||i!==result.lastIndexOf(e.before)||result.includes(e.after))throw Error('Keyboard anchor source anchor mismatch.');result=result.replace(e.before,()=>e.after);}
 let inverse=result;
 for(const e of [...edits].reverse()){const i=inverse.indexOf(e.after);if(i<0||i!==inverse.lastIndexOf(e.after))throw Error('Keyboard anchor inverse mismatch.');inverse=inverse.replace(e.after,()=>e.before);}
 if(inverse!==source)throw Error('Keyboard anchor source inverse differs.');
 return result;
}
export const transformFloorPointKeyboardEditorV1=(s:string,h:string)=>transform(s,h,FLOOR_POINT_KEYBOARD_EDITOR_SHA_V1,EDITOR_EDITS);
export const transformFloorPointKeyboardControlsV1=(s:string,h:string)=>transform(s,h,FLOOR_POINT_KEYBOARD_CONTROLS_SHA_V1,CONTROL_EDITS);
