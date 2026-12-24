import { useEffect, useId, useRef, useState } from 'react';
import { FIXTURE_KINDS } from '../data/fixtures';
import type { Fixture, FixtureTypeDefinition } from '../types';

/** Match the selected fixture's persisted price domain. Blank explicitly removes the override. */
export function resolveFixtureUnitCost(raw:string):{ok:true;value:number|undefined}|{ok:false;reason:'format'|'range'} {
  const text=raw.trim();
  if(text==='')return {ok:true,value:undefined};
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text))return {ok:false,reason:'format'};
  const value=Number(text);
  if(!Number.isFinite(value))return {ok:false,reason:'format'};
  if(value<0||value>1_000_000_000)return {ok:false,reason:'range'};
  return {ok:true,value:value===0?0:value};
}

/** Display-only, same nullish precedence used by analysis buildCostLines; no market price inference. */
export function fixtureUnitCostReference(fixture:Pick<Fixture,'kind'|'unitCostYen'|'fixtureTypeId'>,fixtureTypes:readonly FixtureTypeDefinition[]) {
  const typePrice=fixtureTypes.find(item=>item.id===fixture.fixtureTypeId)?.unitCostYen;
  if(fixture.unitCostYen!==undefined)return {source:'個別指定',price:fixture.unitCostYen};
  if(typePrice!==undefined)return {source:'登録型',price:typePrice};
  return {source:'種別既定',price:FIXTURE_KINDS[fixture.kind].unitPriceYen};
}

interface Props {
  value:number|undefined;
  effectivePrice:number;
  source:string;
  disabled?:boolean;
  onCommit:(value:number|undefined)=>void;
}

export function FixtureUnitCostInput({value,effectivePrice,source,disabled=false,onCommit}:Props){
  const shown=value===undefined?'':String(value);
  const [text,setText]=useState(shown);
  const [error,setError]=useState<string|null>(null);
  const dirty=useRef(false);
  const feedbackId=useId(),referenceId=useId();
  useEffect(()=>{dirty.current=false;setText(shown);setError(null);},[shown,disabled]);
  const commit=(raw:string)=>{
    if(!dirty.current)return;
    dirty.current=false;setText(shown);
    if(disabled){setError(null);return;}
    const parsed=resolveFixtureUnitCost(raw);
    if(!parsed.ok){setError(parsed.reason==='range'?'0～1,000,000,000円の範囲で入力してください。元の値に戻しました。':'数値または空欄を入力してください。元の値に戻しました。');return;}
    setError(null);
    if(parsed.value!==value)onCommit(parsed.value);
  };
  return <>
    <div className="field-input">
      <input type="text" inputMode="decimal" data-role="fixture-unit-cost-input" aria-label="概算単価"
        value={text} placeholder="個別指定なし" disabled={disabled} aria-invalid={Boolean(error)}
        aria-describedby={referenceId} aria-errormessage={error?feedbackId:undefined} className={error?'invalid':undefined}
        title="Enterまたはフォーカス移動で確定。空欄は個別指定解除。0円は個別指定0円です。"
        onChange={event=>{dirty.current=true;setError(null);setText(event.currentTarget.value);}}
        onBlur={event=>commit(event.currentTarget.value)}
        onKeyDown={event=>{
          if(event.nativeEvent.isComposing)return;
          if(event.key==='Enter'){event.preventDefault();event.stopPropagation();event.currentTarget.blur();}
          else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();dirty.current=false;setError(null);setText(shown);event.currentTarget.blur();}
        }}/>
      <span className="unit">円</span>
    </div>
    <small id={referenceId} className="fixture-unit-cost-reference" data-role="fixture-unit-cost-reference">{value===undefined?'個別指定なし ／ ':''}{source}・概算参考：{String(effectivePrice)}円</small>
    {error&&<small id={feedbackId} className="fixture-unit-cost-error" role="alert">{error}</small>}
  </>;
}
