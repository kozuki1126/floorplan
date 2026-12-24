import { useEffect, useId, useRef, useState } from 'react';
import { formatLengthInput, parseLengthExpression, type LengthInputUnit } from '../lib/units';

interface LengthInputProps {
  value: number;
  onCommit: (value: number) => void;
  min?: number;
  title?: string;
  unit?: LengthInputUnit;
  rejectBelowMin?: boolean;
  unassigned?: boolean;
}

export function resolveLengthInputCommit(raw:string,unit:LengthInputUnit,min?:number,rejectBelowMin=false):{ok:true;value:number}|{ok:false;reason:'format'|'minimum'} {
  const parsed=parseLengthExpression(raw,unit);
  if(parsed===null)return {ok:false,reason:'format'};
  // Tolerance is only for floating-point arithmetic at the exact lower boundary.
  if(rejectBelowMin&&min!==undefined&&parsed<min-1e-12)return {ok:false,reason:'minimum'};
  return {ok:true,value:min===undefined?parsed:Math.max(min,parsed)};
}

export function LengthInput({ value, onCommit, min, unit = 'm', rejectBelowMin=false, unassigned=false, title = `数値のみは${unit}、m・cm・mmと四則演算に対応` }: LengthInputProps) {
  const displayed=unassigned?'':formatLengthInput(value,unit);
  const [text, setText] = useState(displayed);
  const [error, setError] = useState<string|null>(null);
  const errorId = useId();
  const dirty = useRef(false);
  useEffect(() => { dirty.current = false; setText(displayed); if(rejectBelowMin)setError(null); }, [displayed, value, unit, rejectBelowMin, unassigned]);
  const commit = (raw: string) => {
    if (!dirty.current) return;
    dirty.current = false;
    const result=resolveLengthInputCommit(raw,unit,min,rejectBelowMin);
    setText(displayed);
    if(!result.ok){
      setError(result.reason==='minimum'&&min!==undefined
        ?`最小${formatLengthInput(min,unit)}${unit}です。元の値に戻しました。`
        :'長さの入力形式が正しくありません。元の値へ戻しました。');
      return;
    }
    setError(null);
    if(unassigned||result.value!==value)onCommit(result.value);
  };
  return <>
    <input
      className={error ? 'invalid' : undefined}
      value={text}
      title={title}
      inputMode="decimal"
      aria-invalid={Boolean(error)}
      aria-errormessage={error ? errorId : undefined}
      onChange={(event) => { dirty.current = true; setError(null); setText(event.currentTarget.value); }}
      onBlur={(event) => commit(event.currentTarget.value)}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Enter') {
          event.preventDefault();
          event.currentTarget.blur();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          dirty.current = false;
          setError(null);
          setText(displayed);
          event.currentTarget.blur();
        }
      }}
    />
    {error && <span id={errorId} className={rejectBelowMin?'length-input-error':'sr-only'} role="alert">{error}</span>}
  </>;
}
