import {Box} from 'lucide-react';
import type {SectionBox} from '../types';
import './ViewSectionBoxControls.css';

const RANGE_FIELDS = [
  ['X最小', 'minX'], ['X最大', 'maxX'], ['高さ最小', 'minY'], ['高さ最大', 'maxY'], ['Y最小', 'minZ'], ['Y最大', 'maxZ'],
] as const;

/** Display-only controls. The off-state disclosure does not write view settings. */
export function ViewSectionBoxControls({box,onChange}: {box:SectionBox;onChange:(value:SectionBox)=>void}) {
  const fields=<div className="field-grid section-box-range-fields">
    {RANGE_FIELDS.map(([label,key])=>(
      <label className="field" key={key}><span>{label}</span><div className="field-input">
        <input type="number" step={0.1} value={box[key]} onChange={event=>onChange({...box,[key]:Number(event.target.value)})}/><span className="unit">m</span>
      </div></label>
    ))}
  </div>;
  return <section className="panel-block view-section-box-controls" aria-label="3D断面ボックス" data-role="view-section-box-controls">
    <h2><Box size={14} aria-hidden="true"/> 3D断面ボックス</h2>
    <label className="check section-box-enable"><input type="checkbox" checked={box.enabled} onChange={event=>onChange({...box,enabled:event.target.checked})}/>断面を有効化</label>
    {box.enabled?fields:<details className="section-box-range-disclosure" data-role="section-box-range-disclosure">
      <summary onKeyDown={event=>{if(event.key===' '||event.code==='Space'||event.key==='Enter')event.stopPropagation();}}>断面範囲を設定（m）</summary>
      {fields}
    </details>}
  </section>;
}
