/** Compact, source-preserving support choice for the add-catalog only.
 * Native disclosure state is presentation; no layout/asset state is changed. */
export const CATALOG_SUPPORT_WARNING='卓上機器だけに適用します。指定台の空き位置を探し、収まらない場合は追加しません。';
export const CATALOG_SUPPORT_COMPACT_WARNING='卓上のみ・収まらなければ追加なし';
type SupportOption=Readonly<{id:string;label:string}>;
type Props=Readonly<{
 options:readonly SupportOption[];
 explicitId:string;
 automaticName:string;
 automaticSummary:string;
 readOnly:boolean;
 onChange:(id:string)=>void;
}>;
export function CatalogSupportPlacementDisclosure({options,explicitId,automaticName,automaticSummary,readOnly,onChange}:Props){
 const explicit=options.find(o=>o.id===explicitId);
 const current=explicitId?`指定（${explicit?.label??'支持台未確認'}）`:`自動（${automaticSummary}）`;
 return <details className="panel-disclosure" data-role="catalog-support-placement-disclosure">
  <summary aria-label={`卓上設置先、${current}、${CATALOG_SUPPORT_WARNING}`} style={{minHeight:44}}
   onKeyDown={event=>{if(event.key===' '||event.code==='Space')event.stopPropagation();}}>
   <span style={{minWidth:0,overflowWrap:'anywhere'}}>卓上設置先 · {current}</span>
   <span className="disclosure-summary-value" style={{whiteSpace:'normal',overflow:'visible',textOverflow:'clip'}}>{CATALOG_SUPPORT_COMPACT_WARNING}</span>
  </summary>
  <div className="panel-disclosure-content">
   <label className="field">
    <span>卓上設置先</span>
    <select aria-label="卓上設置先" aria-describedby="asset-catalog-support-scope" style={{minHeight:44,minWidth:0}} value={explicitId} disabled={readOnly} onChange={event=>onChange(event.target.value)}>
     <option value="">自動（{automaticName}）</option>
     {options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}
    </select>
   </label>
   <p className="hint" id="asset-catalog-support-scope">{CATALOG_SUPPORT_WARNING}</p>
  </div>
 </details>;
}
