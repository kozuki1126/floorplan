import { useState } from 'react';
import type { Fixture } from '../types';
import { planSurfaceFixtureInPlaceRotation, SURFACE_ROTATION_ANGLES } from '../lib/fixturePlacement';

type State = 'current'|'current-arbitrary'|'blocked'|'ready';
export function resolveSurfaceQuickRotation(fixture:Fixture, fixtures:Fixture[], requested:number, disabled:boolean):{state:State;canConfirm:boolean} {
  if(requested===fixture.rotation)return {state:SURFACE_ROTATION_ANGLES.includes(requested)?'current':'current-arbitrary',canConfirm:false};
  if(disabled||!SURFACE_ROTATION_ANGLES.includes(requested)||!planSurfaceFixtureInPlaceRotation(fixture,fixtures,requested))return {state:'blocked',canConfirm:false};
  return {state:'ready',canConfirm:true};
}

/** Prevent an uncommitted angle from surviving a selection, Undo/Redo, support or pose change. */
export function surfaceQuickRotationDraftKey(fixture:Fixture,disabled:boolean):string{
  return JSON.stringify([fixture.levelId,fixture.id,fixture.supportFixtureId,fixture.placementMode,fixture.x,fixture.y,fixture.width,fixture.depth,fixture.height,fixture.rotation,fixture.locked,fixture.phase,disabled]);
}
interface Props {
  fixture:Fixture;
  fixtures:Fixture[];
  disabled:boolean;
  onCommit:(id:string,rotation:number)=>void;
}
export function SurfaceQuickRotationControls(props:Props){
  return <SurfaceQuickRotationSession key={surfaceQuickRotationDraftKey(props.fixture,props.disabled)} {...props}/>;
}
function SurfaceQuickRotationSession({fixture,fixtures,disabled,onCommit}:Props){
  const [draft,setDraft]=useState<number|null>(null);
  const requested=draft??fixture.rotation;
  const result=resolveSurfaceQuickRotation(fixture,fixtures,requested,disabled);
  const status=result.state==='current-arbitrary'?'現在の任意角度を保持（クイック操作は30°刻み）':result.state==='current'?'現在の角度を保持':result.state==='ready'?'指定角で外形配置可能':'指定角では配置不可';
  return <fieldset className="property-fields" disabled={disabled}>
    <label className="field"><span>台上で中心回転</span>
      <select aria-label="台上指定回転角" value={requested} onChange={event=>setDraft(Number(event.target.value))}>
        {!SURFACE_ROTATION_ANGLES.includes(fixture.rotation)&&<option value={fixture.rotation}>{fixture.rotation}°（現在値保持）</option>}
        {SURFACE_ROTATION_ANGLES.map(angle=><option key={angle} value={angle}>{angle}°</option>)}
      </select>
    </label>
    <small role="status" aria-label="台上回転確認">{status}</small>
    <button type="button" className="secondary" disabled={!result.canConfirm} onClick={()=>{
      // Recheck the latest rendered source; the existing App mutator independently
      // checks the current project, footprint, support and sibling overlap again.
      if(!resolveSurfaceQuickRotation(fixture,fixtures,requested,disabled).canConfirm)return;
      onCommit(fixture.id,requested);setDraft(null);
    }}>同じ位置で回転</button>
    <small className="hint">現在の中心・天板・FLを維持し、指定角（30°刻み）で回転します。天板外形と同面他機器の重なりを確認し、合わない場合は移動も回転もしません。施工・操作条件は未認証です。</small>
  </fieldset>;
}
