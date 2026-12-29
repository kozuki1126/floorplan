import type {ReactNode} from 'react';
import type {ExactFloorCenterResult} from '../lib/fixtureAutoPlacement';
type WallTarget=Readonly<{id:string;name:string}>;
export type WallGapReadoutInputV1=Readonly<{target:WallTarget|null;targetMm:number|null;preview:ExactFloorCenterResult|null;nominalReference?:boolean}>;
/** Presentation of exact existing Inspector inputs only. No geometry, commit,
 * input normalization, synthetic measured clearance or wall-selection fallback. */
export function compactWallGapStatusV1({target,targetMm,preview,nominalReference=false}:WallGapReadoutInputV1):string{
 if(targetMm===null)return '0～3000mm・小数1桁まで入力';
 if(!target)return '基準壁を選択';
 if(preview?.ok)return `指定離れ ${targetMm} mm に${nominalReference?'公称参考':'外形'}配置可能`;
 if(preview)return `配置不可：${{invalid:'対象/壁端/形状未確認',outside:'建物外形・空洞',fixture:'他の床置き什器',wall:'壁外形',obstacle:'障害物',core:'階段・EV等'}[preview.reason]}${preview.blocker?' '+preview.blocker:''}`;
 return '未確認';
}
/** Existing compact pilot only. State belongs to Inspector; this native
 * disclosure never resets drafts, chooses a wall or executes placement. */
export function InspectorCompactWallGapDisclosureV1({target,targetMm,preview,nominalReference=false,disabled,children}:WallGapReadoutInputV1&{disabled:boolean;children:ReactNode}){
 const status=compactWallGapStatusV1({target,targetMm,preview,nominalReference});
 // A successful existing preview already includes the exact intended dimension.
 const showSeparateTarget=targetMm!==null&&(!target||preview?.ok!==true);
 return <details className="model-reference-details" data-role="inspector-compact-wall-gap-disclosure">
  <summary style={{minHeight:48,boxSizing:'border-box'}} onKeyDown={event=>{
   if(event.key==='Enter'||event.key===' '||event.code==='Space')event.stopPropagation();
  }}>
   <span style={{display:'grid',gap:4,minWidth:0,overflowWrap:'anywhere'}}>
    <strong>壁面離れ（指定）</strong>
    <span data-role="compact-wall-gap-target">
     {target?<span title={target.id}>壁：{target.name||'名称未設定'}（{target.id.slice(-6)}）<span className="sr-only"> ID {target.id}</span></span>:'基準壁未選択'}
     {showSeparateTarget&&<span> ／ 指定 {targetMm} mm</span>}
     {targetMm===null&&<span> ／ 入力要確認</span>}
     {disabled&&<span> ／ 編集不可</span>}
    </span>
    <small role="status" aria-label="壁面離れ配置確認" className={targetMm===null||(target&&preview?.ok===false)?'model-reference-warning':undefined}>{status}</small>
    <small data-role="compact-wall-gap-safety">図面外形のみ・開口操作／通路幅／施工離隔未確認</small>
    {nominalReference&&<small className="hint model-reference-warning" data-role="mgtx-nominal-precision-scope">公称図面外形のみ確認。実前面突出・全占有・安全離隔は未確認です。</small>}
   </span>
  </summary>
  <div className="model-reference-detail-body" data-role="compact-wall-gap-expanded">{children}</div>
 </details>;
}
