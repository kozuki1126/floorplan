import { useId, type KeyboardEvent } from 'react';
import type { LengthInputUnit } from '../lib/units';
import './FixturePlacementModeControls.css';

type Anchor='corner'|'center';
interface FixturePlacementModeControlsProps {
  unit:LengthInputUnit;
  anchor:Anchor;
  onChangeUnit:(unit:LengthInputUnit)=>void;
  onChangeAnchor:(anchor:Anchor)=>void;
}

// Keep the native radio group mechanics, including Arrow and Space defaults.
// Editor-level pan/nudge shortcuts must not also see these group keys.
function stopEditorRadioKeys(event:KeyboardEvent<HTMLInputElement>){
  if(event.code==='Space'||event.key===' '||['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))event.stopPropagation();
}

function ModeChoice<T extends string>({name,value,current,label,full,onChange}:{name:string;value:T;current:T;label:string;full:string;onChange:(value:T)=>void}){
  return <label className="fixture-placement-mode-choice" title={full}>
    <input type="radio" name={name} value={value} checked={current===value} aria-label={full}
      onKeyDown={stopEditorRadioKeys} onChange={event=>{if(event.currentTarget.checked)onChange(value);}}/>
    <span>{label}</span>
  </label>;
}

/** Session display controls only. Existing enclosing fieldset owns read-only/lock. */
export function FixturePlacementModeControls({unit,anchor,onChangeUnit,onChangeAnchor}:FixturePlacementModeControlsProps){
  const id=useId();
  return <>
    <div className="fixture-placement-mode-row" role="radiogroup" aria-label="什器寸法の入力単位">
      <span className="fixture-placement-mode-caption" aria-hidden="true">入力単位</span>
      <ModeChoice<LengthInputUnit> name={id+'-unit'} value="m" current={unit} label="m" full="m（メートル）" onChange={onChangeUnit}/>
      <ModeChoice<LengthInputUnit> name={id+'-unit'} value="mm" current={unit} label="mm" full="mm（ミリメートル）" onChange={onChangeUnit}/>
    </div>
    <div className="fixture-placement-mode-row" role="radiogroup" aria-label="什器座標基準">
      <span className="fixture-placement-mode-caption" aria-hidden="true">座標基準</span>
      <ModeChoice<Anchor> name={id+'-anchor'} value="corner" current={anchor} label="回転前左上" full="回転前左上（既定）" onChange={onChangeAnchor}/>
      <ModeChoice<Anchor> name={id+'-anchor'} value="center" current={anchor} label="中心" full="中心（幅・奥行変更時も固定）" onChange={onChangeAnchor}/>
    </div>
    <p className="hint" data-role="fixture-placement-input-rule" style={{position:'relative'}}>
      <span aria-hidden="true" title="数値のみは選択単位。m・cm・mmと四則演算も可。座標入力はグリッド間隔に依存しません。">数値のみは選択単位。m/cm/mm・四則演算可。座標はグリッド非依存。</span>
      <span className="sr-only">数値のみは選択単位。m・cm・mmと四則演算も可。座標入力はグリッド間隔に依存しません。</span>
    </p>
  </>;
}
