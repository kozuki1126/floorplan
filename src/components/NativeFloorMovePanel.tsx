import {useState} from 'react';
import type {Fixture} from '../types';
import {parseNativeFloorMoveInput,type NativeFloorMoveInput} from '../lib/nativeFloorMove';
/** Explicit position only. Ordinary drag, free resize, type swaps remain disabled. */
export function NativeFloorMovePanel({fixture,readOnly,onMove}:{fixture:Fixture;readOnly:boolean;onMove?:(id:string,input:NativeFloorMoveInput)=>Promise<boolean>}){
 const [open,setOpen]=useState(false),[x,setX]=useState(String(Math.round(fixture.x*1000))),[y,setY]=useState(String(Math.round(fixture.y*1000))),[r,setR]=useState(String(fixture.rotation)),[busy,setBusy]=useState(false);
 const input=parseNativeFloorMoveInput(x,y,r),same=!!input&&input.xMm/1000===fixture.x&&input.yMm/1000===fixture.y&&input.rotationDeg===fixture.rotation;
 const disabled=readOnly||fixture.locked||busy||!onMove;
 const control={minHeight:44,minWidth:0,width:'100%'} as const;
 const apply=async()=>{if(!input||same||disabled||!onMove)return;setBusy(true);try{await onMove(fixture.id,input);}finally{setBusy(false);}};
 return <details onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary style={{minHeight:44}}>参考位置を変更（数値）</summary>
  {open&&<div style={{display:'grid',gap:6}}>
   <small className="hint">回転前左上座標。原寸固定、周辺余裕を再確認します。450mm計画余裕（通行・据付認証ではない）。</small>
   <label>X (mm)<input style={control} type="text" inputMode="numeric" value={x} disabled={disabled} onChange={e=>setX(e.target.value)}/></label>
   <label>Y (mm)<input style={control} type="text" inputMode="numeric" value={y} disabled={disabled} onChange={e=>setY(e.target.value)}/></label>
   <label>回転 (0–359°)<input style={control} type="text" inputMode="numeric" value={r} disabled={disabled} onChange={e=>setR(e.target.value)}/></label>
   <button style={control} type="button" className="secondary" disabled={disabled||!input||same} onClick={()=>void apply()}>この位置を確認する</button>
   {!input&&<small role="status">非負の整数mmと0〜359°の整数を入力してください。</small>}
  </div>}
 </details>;
}
