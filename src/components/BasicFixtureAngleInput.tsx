import { useEffect, useId, useRef, useState } from 'react';

/** Preserve the basic control's existing 30° rounding and modulo semantics. */
export function resolveBasicFixtureAngle(raw:string):number|null {
  const trimmed=raw.trim();
  // Accept ordinary signed decimal/exponential numbers, not empty or JS-only syntax.
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed))return null;
  const value=Number(trimmed);
  if(!Number.isFinite(value))return null;
  const snapped=((Math.round(value/30)*30)%360+360)%360;
  return Number.isFinite(snapped)?snapped:null;
}

export interface BasicFixtureAngleInputProps {
  value:number;
  disabled?:boolean;
  onCommit:(value:number)=>void;
}

export function BasicFixtureAngleInput({value,disabled=false,onCommit}:BasicFixtureAngleInputProps){
  const [text,setText]=useState(String(value));
  const [drafting,setDrafting]=useState(false);
  const [error,setError]=useState(false);
  const dirty=useRef(false);
  const feedbackId=useId();
  useEffect(()=>{dirty.current=false;setText(String(value));setDrafting(false);setError(false);},[value,disabled]);
  const commit=(raw:string)=>{
    if(!dirty.current)return;
    dirty.current=false;setDrafting(false);setText(String(value));
    if(disabled){setError(false);return;}
    const next=resolveBasicFixtureAngle(raw);
    if(next===null){setError(true);return;}
    setError(false);
    if(next!==value)onCommit(next);
  };
  const preview=drafting?resolveBasicFixtureAngle(text):null;
  return <>
    <input type="text" inputMode="decimal" data-role="basic-fixture-angle-input"
      aria-label="回転角度（30°刻み）" aria-invalid={error}
      aria-describedby={drafting?feedbackId:undefined} aria-errormessage={error?feedbackId:undefined}
      className={error?'invalid':undefined}
      title="Enterまたはフォーカス移動で30°刻みに確定。任意角度は中心固定回転を使用してください。"
      disabled={disabled} value={text}
      onChange={event=>{dirty.current=true;setError(false);setDrafting(true);setText(event.currentTarget.value);}}
      onBlur={event=>commit(event.currentTarget.value)}
      onKeyDown={event=>{
        if(event.nativeEvent.isComposing)return;
        if(event.key==='Enter'){event.preventDefault();event.stopPropagation();event.currentTarget.blur();}
        else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();dirty.current=false;setError(false);setDrafting(false);setText(String(value));event.currentTarget.blur();}
      }}/>
    <span className="unit">°</span>
    {!disabled&&(error?<span id={feedbackId} className="basic-angle-feedback basic-angle-error" role="alert">角度を入力してください。元の値に戻しました。</span>
      :drafting?<span id={feedbackId} className="basic-angle-feedback" role="status">{preview===null?'数値を入力してください（未確定）':`確定時 ${preview}°（30°刻み・未確定）`}</span>:null)}
  </>;
}
