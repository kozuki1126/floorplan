import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react';
import {FLOOR_POINT_PILOT_PRESETS,floorPointTicksFromNumeric,floorPointTicksFromPointer,type FloorPointTicks,type FloorPointQuarterTurn,floorPointRotateShortcut,previewFloorPointPlacement} from '../lib/floorPointPlacementIntentV1';
import {FLOOR_POINT_NUDGE_STEPS,isFloorPointNudgeStep,type FloorPointNudgeDirection,type FloorPointNudgeStep} from '../lib/floorPointNudgeIntentV1';
export type FloorPointPreview=ReturnType<typeof previewFloorPointPlacement>;
export interface FloorPointPilotCanvasSession {
 presetId:keyof typeof FLOOR_POINT_PILOT_PRESETS;
 label:string; point:FloorPointTicks|null; result:FloorPointPreview|null; chosen:boolean; rotation:FloorPointQuarterTurn; numericDirty:boolean; onNumericEdit:()=>void;
 onPoint:(point:FloorPointTicks|null,chosen:boolean)=>void;onNudge?:(direction:FloorPointNudgeDirection,step:FloorPointNudgeStep)=>void;onRotate:()=>void;onCancel:()=>void;onConfirm:()=>void;
}
type PreviewDraft=Pick<FloorPointPilotCanvasSession,'point'|'result'|'rotation'|'numericDirty'>&(
 {presetId:FloorPointPilotCanvasSession['presetId']}|{lease:{presetId:FloorPointPilotCanvasSession['presetId']}}
);
/** A visible or confirmable draft must represent the exact preview sample, not
 * a previously valid result at a different centre or acquisition mode. App's
 * lease selects the expected preset; the canvas provides the same preset ID. */
export function floorPointPreviewMatches(draft:PreviewDraft):boolean{
 const point=draft.point,result=draft.result;
 const presetId='presetId'in draft?draft.presetId:draft.lease.presetId;
 const mm=FLOOR_POINT_PILOT_PRESETS[presetId]?.mm;
 if(draft.numericDirty||!point||result?.ok!==true||!mm||result.presetId!==presetId||result.ghost.assetPresetId!==presetId||result.ghost.rotation!==draft.rotation)return false;
 const p=result.point,[w,d,h]=mm,x=point.xDeciMm-w*5,y=point.yDeciMm-d*5;
 return p.xDeciMm===point.xDeciMm&&p.yDeciMm===point.yDeciMm&&p.snap===point.snap&&p.gridDeciMm===point.gridDeciMm
  &&result.dimensionsMm[0]===w&&result.dimensionsMm[1]===d&&result.dimensionsMm[2]===h
  &&result.cornerDeciMm[0]===x&&result.cornerDeciMm[1]===y&&result.ghost.x===x/10000&&result.ghost.y===y/10000
  &&result.ghost.width===w/1000&&result.ghost.depth===d/1000&&result.ghost.height===h/1000;
}
export function floorPointDraftMayCommit(draft:PreviewDraft&Pick<FloorPointPilotCanvasSession,'chosen'>):boolean{return draft.chosen&&floorPointPreviewMatches(draft);}
/** Presentation only. Selected is an uncommitted draft, never placement/physical admission. */
export function floorPointGhostPresentation(session:Pick<FloorPointPilotCanvasSession,'presetId'|'point'|'result'|'numericDirty'|'chosen'|'rotation'>):'none'|'hover'|'selected'|'blocked' {
 if(!session.point)return 'none';
 if(!floorPointPreviewMatches(session))return 'blocked';
 return floorPointDraftMayCommit(session)?'selected':'hover';
}
export function floorPointMmText(t:number){return (t/10).toFixed(1);}
export function parseFloorPointMmText(s:string):number|null{
 if(!/^-?\d{1,6}(?:\.\d)?$/.test(s.trim()))return null;
 const [whole,fraction='0']=s.trim().replace(/^-/,'').split('.');
 const ticks=(Number(whole)*10+Number(fraction))*(s.trim().startsWith('-')?-1:1);
 return Number.isSafeInteger(ticks)&&Math.abs(ticks)<=5000000?(ticks===0?0:ticks):null;
}
export function floorPointPointerSample(e:Pick<PointerEvent<SVGSVGElement>,'clientX'|'clientY'>,toMeters:(x:number,y:number)=>{x:number;y:number},snapStep:number|null){
 const p=toMeters(e.clientX,e.clientY);return floorPointTicksFromPointer(p.x,p.y,snapStep);
}
const issues:Record<string,string>={'unsupported-preset':'対象外モデル','source-unconfirmed':'原本未確認','level-locked':'階ロック','stale-lease':'図面が変更されました','invalid-point':'座標未確認','outside':'外形外','fixture':'什器重複','wall':'壁重複','obstacle':'障害物重複','core':'コア重複','invalid':'位置未確認','asset-conflict':'モデル情報不一致','invalid-id':'識別子不一致'};
export function FloorPointPilotGhost({session,scale}:{session:FloorPointPilotCanvasSession;scale:number}){
 if(!session.point)return null;
 const [w,d]=FLOOR_POINT_PILOT_PRESETS[session.presetId].mm;
 const cx=session.point.xDeciMm/10000,cy=session.point.yDeciMm/10000;
 const x=cx-w/2000,y=cy-d/2000;
 const state=floorPointGhostPresentation(session);
 const valid=state==='hover'||state==='selected';
 const stroke=state==='hover'?'#185b9f':state==='selected'?'#118459':'#bf2626';
 const fill=state==='hover'?'#4c9edb':state==='selected'?'#26b986':'#e25454';
 const dash=state==='selected'?undefined:state==='hover'?`${7/scale} ${4/scale}`:`${2/scale} ${4/scale}`;
 return <g pointerEvents="none" aria-hidden="true" data-floor-point-ghost={valid?'valid':'blocked'} data-floor-point-commit-state={state} data-floor-point-rotation={session.rotation} transform={`rotate(${session.rotation} ${cx} ${cy})`}><rect x={x} y={y} width={w/1000} height={d/1000} fill={fill} fillOpacity={.22} stroke={stroke} strokeWidth={2/scale} strokeDasharray={dash}/><path d={`M ${x+w/2000-5/scale} ${y+d/2000} h ${10/scale} M ${x+w/2000} ${y+d/2000-5/scale} v ${10/scale}`} stroke={stroke} strokeWidth={1.5/scale}/><path d={`M ${cx-5/scale} ${y+5/scale} L ${cx} ${y} L ${cx+5/scale} ${y+5/scale}`} fill="none" stroke={stroke} strokeWidth={2/scale}/></g>
}
export function FloorPointPilotControls({session}:{session:FloorPointPilotCanvasSession}){
 const [x,setX]=useState(''),[y,setY]=useState('');
 const [nudgeStep,setNudgeStep]=useState<FloorPointNudgeStep>(100);
 const xRef=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(session.point){setX(floorPointMmText(session.point.xDeciMm));setY(floorPointMmText(session.point.yDeciMm));}},[session.point]);
 const [w,d,h]=FLOOR_POINT_PILOT_PRESETS[session.presetId].mm;
 const currentX=parseFloorPointMmText(x),currentY=parseFloorPointMmText(y);
 const exactShown=!!session.point&&currentX===session.point.xDeciMm&&currentY===session.point.yDeciMm;
 const presentation=floorPointGhostPresentation(session);
 const status=session.numericDirty?'座標未確認 · 座標確認を押す':presentation==='selected'?'点を選択済み・未配置':presentation==='hover'?'候補点をクリック・タップ':session.result&&!session.result.ok?issues[session.result.reason]??'位置未確認':presentation==='blocked'?'位置未確認':'図面をタップ・クリック';
 const apply=()=>{const px=parseFloorPointMmText(x),py=parseFloorPointMmText(y);if(px===null||py===null)return;session.onPoint(floorPointTicksFromNumeric(px,py),true);};
 const key=(event:KeyboardEvent)=>{event.stopPropagation();if(event.key==='Escape'){event.preventDefault();session.onCancel();return;}const tag=(event.target as HTMLElement).tagName;if(tag==='SELECT')return;if(tag==='INPUT'&&event.key==='Enter'){event.preventDefault();apply();return;}if(tag!=='INPUT'&&floorPointRotateShortcut(event)){event.preventDefault();session.onRotate();}};
 const canNudge=!!session.point&&session.chosen&&!session.numericDirty;
 return <section data-floor-point-controls="" aria-label="図面配置候補" onKeyDown={key} style={{position:'absolute',left:8,right:8,bottom:8,zIndex:6,background:'var(--panel-bg,#fff)',color:'var(--text,#202830)',border:'1px solid #87929c',borderRadius:8,padding:8,display:'grid',gap:6,maxWidth:480,margin:'auto',boxShadow:'0 3px 12px #0003'}}>
  <strong style={{fontSize:13,overflowWrap:'anywhere'}}>{session.label} · {w}×{d}×{h} mm</strong>
  <div role="status" aria-live="polite" aria-atomic="true" style={{fontSize:12}}>{status} · 向き {session.rotation}° ／ 施工・通路未確認</div>
  <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)',gap:6}}>
   <label>中心 X (mm)<input ref={xRef} aria-label="配置中心 X ミリメートル" inputMode="decimal" value={x} style={{width:'100%',minWidth:0,minHeight:44,boxSizing:'border-box'}} onChange={e=>{session.onNumericEdit();setX(e.target.value);}}/></label>
   <label>中心 Y (mm)<input aria-label="配置中心 Y ミリメートル" inputMode="decimal" value={y} style={{width:'100%',minWidth:0,minHeight:44,boxSizing:'border-box'}} onChange={e=>{session.onNumericEdit();setY(e.target.value);}}/></label>
  </div>
  {session.onNudge&&<div data-floor-point-nudge="" role="group" aria-label="配置候補の方向調整" style={{display:'grid',gridTemplateColumns:'minmax(65px,1.6fr) repeat(4,minmax(44px,1fr))',gap:4}}>
   <select aria-label="配置候補の移動量" value={nudgeStep} style={{minHeight:44,minWidth:0,width:'100%'}} onChange={e=>{const v=Number(e.target.value);if(isFloorPointNudgeStep(v))setNudgeStep(v);}}>
    {FLOOR_POINT_NUDGE_STEPS.map(step=><option key={step} value={step}>{step/10} mm</option>)}
   </select>
   {([['left','左','←'],['up','上','↑'],['down','下','↓'],['right','右','→']] as const).map(([direction,ja,arrow])=><button key={direction} type="button" aria-label={`配置候補を${ja}へ${nudgeStep/10} mm`} style={{minHeight:44,minWidth:44,padding:0}} disabled={!canNudge} onClick={()=>session.onNudge?.(direction,nudgeStep)}>{arrow}</button>)}
  </div>}
  <div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:6}}>
   <button type="button" style={{minHeight:44,minWidth:0}} disabled={currentX===null||currentY===null} onClick={apply}>座標確認</button>
   <button type="button" aria-label={`配置候補を90度回転、現在 ${session.rotation} 度`} aria-keyshortcuts="R" style={{minHeight:44,minWidth:0,padding:'4px 2px',overflowWrap:'anywhere'}} onClick={session.onRotate}>90°回転</button>
   <button type="button" style={{minHeight:44,minWidth:0}} disabled={!floorPointDraftMayCommit(session)||!exactShown} onClick={session.onConfirm}>配置確定</button>
   <button type="button" style={{minHeight:44,minWidth:0}} onClick={session.onCancel}>取消</button>
  </div>
 </section>;
}
