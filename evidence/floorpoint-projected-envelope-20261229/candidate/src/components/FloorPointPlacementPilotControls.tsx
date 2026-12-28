import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react';
import {FLOOR_POINT_PILOT_PRESETS,floorPointTicksFromNumeric,floorPointTicksFromPointer,type FloorPointTicks,type FloorPointQuarterTurn,floorPointRotateShortcut,previewFloorPointPlacement} from '../lib/floorPointPlacementIntentV1';
export type FloorPointPreview=ReturnType<typeof previewFloorPointPlacement>;
export interface FloorPointPilotCanvasSession {
 presetId:keyof typeof FLOOR_POINT_PILOT_PRESETS;
 label:string; point:FloorPointTicks|null; result:FloorPointPreview|null; chosen:boolean; rotation:FloorPointQuarterTurn;
 onPoint:(point:FloorPointTicks|null,chosen:boolean)=>void;onRotate:()=>void;onCancel:()=>void;onConfirm:()=>void;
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
 const valid=session.result?.ok===true&&session.result.ghost.rotation===session.rotation;
 return <g pointerEvents="none" aria-hidden="true" data-floor-point-ghost={valid?'valid':'blocked'} data-floor-point-rotation={session.rotation} transform={`rotate(${session.rotation} ${cx} ${cy})`}><rect x={x} y={y} width={w/1000} height={d/1000} fill={valid?'#26b986':'#e25454'} fillOpacity={.22} stroke={valid?'#118459':'#bf2626'} strokeWidth={2/scale} strokeDasharray={`${7/scale} ${4/scale}`}/><path d={`M ${x+w/2000-5/scale} ${y+d/2000} h ${10/scale} M ${x+w/2000} ${y+d/2000-5/scale} v ${10/scale}`} stroke={valid?'#118459':'#bf2626'} strokeWidth={1.5/scale}/><path d={`M ${cx-5/scale} ${y+5/scale} L ${cx} ${y} L ${cx+5/scale} ${y+5/scale}`} fill="none" stroke={valid?'#118459':'#bf2626'} strokeWidth={2/scale}/></g>
}
/** Display-only plan-axis envelope of the current asymmetric quarter-turn
 * ghost. Never modifies placement, source dimensions, or exported metadata.
 * Closed-envelope only; no installed or circulation clearance claim. */
export function floorPointProjectedEnvelopeLabel(session:FloorPointPilotCanvasSession):string|null{
 const r=session.result,p=session.point,[w,d,h]=FLOOR_POINT_PILOT_PRESETS[session.presetId].mm;
 if((session.rotation!==90&&session.rotation!==270)||Number(w)===Number(d)||!p||r?.ok!==true||
    r.presetId!==session.presetId||r.ghost.rotation!==session.rotation||
    r.point.xDeciMm!==p.xDeciMm||r.point.yDeciMm!==p.yDeciMm||r.point.snap!==p.snap||r.point.gridDeciMm!==p.gridDeciMm||
    r.dimensionsMm[0]!==w||r.dimensionsMm[1]!==d||r.dimensionsMm[2]!==h||r.ghost.width!==w/1000||r.ghost.depth!==d/1000||r.ghost.height!==h/1000||
    r.cornerDeciMm[0]!==p.xDeciMm-w*5||r.cornerDeciMm[1]!==p.yDeciMm-d*5||r.ghost.x!==r.cornerDeciMm[0]/10000||r.ghost.y!==r.cornerDeciMm[1]/10000||r.polygon.length!==4)return null;
 // At quarter turns the exact source rectangle lies on the 0.1mm lattice.
 // Only remove floating arithmetic noise; no rounding arbitrary geometry.
 const ticks=r.polygon.map(q=>[q.x*10000,q.y*10000]);
 if(ticks.some(pair=>pair.some(t=>!Number.isFinite(t)||!Number.isSafeInteger(Math.round(t))||Math.abs(t-Math.round(t))>1e-6)))return null;
 const xs=ticks.map(q=>Math.round(q[0]!)),ys=ticks.map(q=>Math.round(q[1]!));
 const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 if(minX!==p.xDeciMm-d*5||maxX!==p.xDeciMm+d*5||minY!==p.yDeciMm-w*5||maxY!==p.yDeciMm+w*5||
    new Set(xs.map((x,i)=>x+':'+ys[i])).size!==4||xs.some(x=>x!==minX&&x!==maxX)||ys.some(y=>y!==minY&&y!==maxY))return null;
 return `図面 X×Y ${(maxX-minX)/10}×${(maxY-minY)/10} mm`;
}
export function FloorPointPilotControls({session}:{session:FloorPointPilotCanvasSession}){
 const [x,setX]=useState(''),[y,setY]=useState('');
 const xRef=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(session.point){setX(floorPointMmText(session.point.xDeciMm));setY(floorPointMmText(session.point.yDeciMm));}},[session.point]);
 const [w,d,h]=FLOOR_POINT_PILOT_PRESETS[session.presetId].mm;
 const currentX=parseFloorPointMmText(x),currentY=parseFloorPointMmText(y);
 const exactShown=!!session.point&&currentX===session.point.xDeciMm&&currentY===session.point.yDeciMm;
 const planEnvelope=floorPointProjectedEnvelopeLabel(session);
 const status=session.result?.ok?'閉形状の位置候補':session.result?issues[session.result.reason]??'位置未確認':'図面をタップ・クリック';
 const apply=()=>{const px=parseFloorPointMmText(x),py=parseFloorPointMmText(y);session.onPoint(px===null||py===null?null:floorPointTicksFromNumeric(px,py),true);};
 const key=(event:KeyboardEvent)=>{event.stopPropagation();if(event.key==='Escape'){event.preventDefault();session.onCancel();return;}if((event.target as HTMLElement).tagName!=='INPUT'&&floorPointRotateShortcut(event)){event.preventDefault();session.onRotate();}};
 return <section data-floor-point-controls="" aria-label="図面配置候補" onKeyDown={key} style={{position:'absolute',left:8,right:8,bottom:8,zIndex:6,background:'var(--panel-bg,#fff)',color:'var(--text,#202830)',border:'1px solid #87929c',borderRadius:8,padding:8,display:'grid',gap:6,maxWidth:480,margin:'auto',boxShadow:'0 3px 12px #0003'}}>
  <strong style={{fontSize:13,overflowWrap:'anywhere'}}>{session.label} · {w}×{d}×{h} mm</strong>
  <div role="status" aria-live="polite" aria-atomic="true" style={{fontSize:12}}>{status} · 向き {session.rotation}°{planEnvelope?<> · <span data-floor-point-projected-envelope="">{planEnvelope}</span></>:null} ／ 施工・通路未確認</div>
  <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)',gap:6}}>
   <label>中心 X (mm)<input ref={xRef} aria-label="配置中心 X ミリメートル" inputMode="decimal" value={x} style={{width:'100%',minWidth:0,minHeight:44,boxSizing:'border-box'}} onChange={e=>setX(e.target.value)}/></label>
   <label>中心 Y (mm)<input aria-label="配置中心 Y ミリメートル" inputMode="decimal" value={y} style={{width:'100%',minWidth:0,minHeight:44,boxSizing:'border-box'}} onChange={e=>setY(e.target.value)}/></label>
  </div><div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:6}}>
   <button type="button" style={{minHeight:44,minWidth:0}} disabled={currentX===null||currentY===null} onClick={apply}>座標確認</button>
   <button type="button" aria-label={`配置候補を90度回転、現在 ${session.rotation} 度`} aria-keyshortcuts="R" style={{minHeight:44,minWidth:0,padding:'4px 2px',overflowWrap:'anywhere'}} onClick={session.onRotate}>90°回転</button>
   <button type="button" style={{minHeight:44,minWidth:0}} disabled={!session.chosen||!exactShown||session.result?.ok!==true||session.result.ghost.rotation!==session.rotation} onClick={session.onConfirm}>配置確定</button>
   <button type="button" style={{minHeight:44,minWidth:0}} onClick={session.onCancel}>取消</button>
  </div>
 </section>;
}
