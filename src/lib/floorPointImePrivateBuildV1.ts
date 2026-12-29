// This private modifier is compositional: keyboard anchor transformations must run first.
export const FLOOR_POINT_IME_FLAG_V1='VITE_FLOOR_POINT_IME_BOUNDARY_V1';
export function resolveFloorPointImeBuildV1(env:Readonly<Record<string,string|undefined>>){
 const enabled=env[FLOOR_POINT_IME_FLAG_V1]==='1';
 if(enabled&&(env.VITE_FLOOR_POINT_PLACEMENT_PILOT!=='1'||env.VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1!=='1'))throw Error('IME boundary requires the private floor-point and keyboard anchor pilots.');
 if(enabled&&env.VITE_HIBIKI_FULL_NATIVE_PDF_V2==='1')throw Error('IME boundary cannot combine with private full native PDF V2.');
 // Existing keyboard resolver separately rejects all other incompatible private flags including external.
 return enabled;
}
export const FLOOR_POINT_IME_APP_SHA_V1='11683c9db9618b4547b60d00a2ddf17fc25fdd93bc1787b0fc6aa52c1f32adc2';
export const FLOOR_POINT_IME_EDITOR_SHA_V1='4dd8379b6ce3c4aa52867c329e7c97030535e19e19f12c3d0b6a1e7ddd3f875e';
export const FLOOR_POINT_IME_CONTROLS_SHA_V1='38fb068c2a4a8a1fcb5610d7b46b9496555591af6b3b383722e184b1bc69b7ab';
const APP_EDITS=[
  {
    "before": "import {floorPointDraftMayCommit,type FloorPointPilotCanvasSession,type FloorPointPreview} from './components/FloorPointPlacementPilotControls';",
    "after": "import {floorPointDraftMayCommit,type FloorPointPilotCanvasSession,type FloorPointPreview} from './components/FloorPointPlacementPilotControls';\r\nimport {floorPointImeCoordinateOwnsKeyV1,floorPointImeCoordinateTargetV1,floorPointImeTargetActiveV1} from './lib/floorPointImeBoundaryV1';"
  },
  {
    "before": "const key=(e:KeyboardEvent)=>{if(!floorPointDraftRef.current)return;if(e.key==='Escape')",
    "after": "const key=(e:KeyboardEvent)=>{if(!floorPointDraftRef.current||floorPointImeCoordinateOwnsKeyV1(e,floorPointImeCoordinateTargetV1(e.target),floorPointImeTargetActiveV1(e.target)))return;if(e.key==='Escape')"
  }
] as const;
const EDITOR_EDITS=[
  {
    "before": "import {floorPointVisibleCenterV1,floorPointKeyboardNudgeV1} from '../lib/floorPointKeyboardAnchorV1';",
    "after": "import {floorPointVisibleCenterV1,floorPointKeyboardNudgeV1} from '../lib/floorPointKeyboardAnchorV1';\r\nimport {floorPointImeOwnsKeyV1,floorPointImeTargetActiveV1} from '../lib/floorPointImeBoundaryV1';"
  },
  {
    "before": "onKeyDownCapture={event=>{if(!floorPointPilot)return;const key=event.key;",
    "after": "onKeyDownCapture={event=>{if(!floorPointPilot)return;if(floorPointImeOwnsKeyV1(event.nativeEvent,floorPointImeTargetActiveV1(event.target))){event.stopPropagation();return;}const key=event.key;"
  }
] as const;
const CONTROL_EDITS=[
 {"before":" const status=session.numericDirty?","after":" const status=compositionActive?\"変換中・未配置\":session.numericDirty?"},
  {
    "before": "import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react';",
    "after": "import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react';\nimport {floorPointImeOwnsKeyV1,normalizeFloorPointImeNumericV1} from '../lib/floorPointImeBoundaryV1';"
  },
  {
    "before": "export function parseFloorPointMmText(s:string):number|null{\n if(!/",
    "after": "export function parseFloorPointMmText(s:string):number|null{\n s=normalizeFloorPointImeNumericV1(s);\n if(!/"
  },
  {
    "before": " const xRef=useRef<HTMLInputElement>(null);",
    "after": " const xRef=useRef<HTMLInputElement>(null);\n const compositionRef=useRef<HTMLInputElement|null>(null);\n const [compositionActive,setCompositionActive]=useState(false);\n const startComposition=(target:EventTarget|null)=>{if(!(target instanceof HTMLInputElement)||!target.hasAttribute('data-floor-point-ime-coordinate'))return;compositionRef.current?.removeAttribute('data-floor-point-ime-active');compositionRef.current=target;target.setAttribute('data-floor-point-ime-active','true');setCompositionActive(true);session.onNumericEdit();};\n const endComposition=(target:EventTarget|null)=>{if(!(target instanceof HTMLInputElement)||!target.hasAttribute('data-floor-point-ime-coordinate'))return;target.removeAttribute('data-floor-point-ime-active');if(compositionRef.current===target){compositionRef.current=null;setCompositionActive(false);}};"
  },
  {
    "before": " const apply=()=>{const px=parseFloorPointMmText(x)",
    "after": " const apply=()=>{if(compositionRef.current)return;const px=parseFloorPointMmText(x)"
  },
  {
    "before": " const key=(event:KeyboardEvent)=>{event.stopPropagation();if(event.key==='Escape')",
    "after": " const key=(event:KeyboardEvent)=>{event.stopPropagation();if(floorPointImeOwnsKeyV1(event.nativeEvent,compositionRef.current!==null))return;if(event.key==='Escape')"
  },
  {
    "before": "const canNudge=!!session.point&&session.chosen&&!session.numericDirty;",
    "after": "const canNudge=!!session.point&&session.chosen&&!session.numericDirty&&!compositionActive;"
  },
  {
    "before": "aria-label=\"図面配置候補\" onKeyDown={key}",
    "after": "aria-label=\"図面配置候補\" onKeyDown={key} onCompositionStart={e=>startComposition(e.target)} onCompositionEnd={e=>endComposition(e.target)} onBlur={e=>endComposition(e.target)}"
  },
  {
    "before": "disabled={session.numericDirty} style={{minHeight:44,minWidth:44,padding:'4px 8px'}} onClick={onVisibleCenter}",
    "after": "disabled={session.numericDirty||compositionActive} style={{minHeight:44,minWidth:44,padding:'4px 8px'}} onClick={()=>{if(!compositionRef.current)onVisibleCenter();}}"
  },
  {
    "before": "<input ref={xRef} aria-label=\"配置中心 X ミリメートル\"",
    "after": "<input ref={xRef} data-floor-point-ime-coordinate=\"\" aria-label=\"配置中心 X ミリメートル\""
  },
  {
    "before": "<input aria-label=\"配置中心 Y ミリメートル\"",
    "after": "<input data-floor-point-ime-coordinate=\"\" aria-label=\"配置中心 Y ミリメートル\""
  },
  {
    "before": "disabled={currentX===null||currentY===null} onClick={apply}",
    "after": "disabled={compositionActive||currentX===null||currentY===null} onClick={apply}"
  },
  {
    "before": "overflowWrap:'anywhere'}} onClick={session.onRotate}>90°回転",
    "after": "overflowWrap:'anywhere'}} disabled={compositionActive} onClick={()=>{if(!compositionRef.current)session.onRotate();}}>90°回転"
  },
  {
    "before": "disabled={!floorPointDraftMayCommit(session)||!exactShown} onClick={session.onConfirm}",
    "after": "disabled={compositionActive||!floorPointDraftMayCommit(session)||!exactShown} onClick={()=>{if(!compositionRef.current)session.onConfirm();}}"
  }
] as const;
function transform(source:string,sha:string,pin:string,edits:ReadonlyArray<Readonly<{before:string;after:string}>>){
 if(sha!==pin)throw Error('IME boundary source mismatch.');
 let result=source;
 for(const e of edits){const i=result.indexOf(e.before);if(i<0||i!==result.lastIndexOf(e.before)||result.includes(e.after))throw Error('IME boundary anchor mismatch.');result=result.replace(e.before,()=>e.after);}
 let inverse=result;
 for(const e of [...edits].reverse()){const i=inverse.indexOf(e.after);if(i<0||i!==inverse.lastIndexOf(e.after))throw Error('IME boundary inverse mismatch.');inverse=inverse.replace(e.after,()=>e.before);}
 if(inverse!==source)throw Error('IME boundary source inverse differs.');
 return result;
}
export const transformFloorPointImeAppV1=(s:string,h:string)=>transform(s,h,FLOOR_POINT_IME_APP_SHA_V1,APP_EDITS);
export const transformFloorPointImeEditorV1=(s:string,h:string)=>transform(s,h,FLOOR_POINT_IME_EDITOR_SHA_V1,EDITOR_EDITS);
export const transformFloorPointImeControlsV1=(s:string,h:string)=>transform(s,h,FLOOR_POINT_IME_CONTROLS_SHA_V1,CONTROL_EDITS);
